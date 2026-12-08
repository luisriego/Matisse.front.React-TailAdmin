import { describe, it, expect, beforeEach } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import { delay, http, HttpResponse } from "msw";
import { server } from "./mocks/server";
import { renderWithQuery } from "./test-utils";
import RecurringExpenses from "../pages/RecurringExpenses";

/** Row shape returned by `/api/v1/recurring-expenses/year/:year`. */
function recurringExpenseRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "re-1",
    description: "Condomínio",
    amount: 150000,
    dueDay: 10,
    startDate: "2026-01-01 00:00:00",
    endDate: "2026-12-31 00:00:00",
    monthsOfYear: [1, 2, 3],
    isActive: true,
    hasPredefinedAmount: true,
    type: "Condomínio",
    accountId: null,
    ...overrides,
  };
}

function renderRecurringExpenses() {
  return renderWithQuery(
    <HelmetProvider>
      <MemoryRouter>
        <RecurringExpenses />
      </MemoryRouter>
    </HelmetProvider>,
  );
}

describe("RecurringExpenses", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("token", "mock-token");
  });

  it("muestra error de carga cuando falta el token", async () => {
    localStorage.removeItem("token");
    renderRecurringExpenses();

    expect(
      await screen.findByText(
        /Falha ao carregar as definições de gastos recorrentes/i,
      ),
    ).toBeInTheDocument();
  });

  it("renderiza las definiciones con monto, día, meses y badges", async () => {
    server.use(
      http.get("/api/v1/recurring-expenses/year/:year", () =>
        HttpResponse.json({
          expenses: [
            recurringExpenseRow(),
            recurringExpenseRow({
              id: "re-2",
              description: "Água",
              amount: 8990,
              dueDay: 5,
              monthsOfYear: [],
              isActive: false,
              hasPredefinedAmount: false,
            }),
            recurringExpenseRow({
              id: "re-3",
              description: "Energia",
              amount: 8990,
              dueDay: 20,
              monthsOfYear: [6, 12],
              isActive: true,
              hasPredefinedAmount: true,
            }),
          ],
        }),
      ),
      http.get("/api/v1/expense-types", () => HttpResponse.json([])),
    );

    renderRecurringExpenses();

    expect(await screen.findByText("Condomínio")).toBeInTheDocument();
    expect(screen.getByText("R$ 1.500,00")).toBeInTheDocument();
    expect(screen.getByText("R$ 89,90")).toBeInTheDocument();
    expect(screen.getByText("N/A")).toBeInTheDocument();
    expect(screen.getByText("10")).toBeInTheDocument();
    expect(screen.getByText("1, 2, 3")).toBeInTheDocument();
    expect(screen.getByText("6, 12")).toBeInTheDocument();
    expect(screen.getAllByText("Ativo")).toHaveLength(2);
    expect(screen.getByText("Inativo")).toBeInTheDocument();
    expect(screen.getAllByText("Fixo")).toHaveLength(2);
    expect(screen.getByText("Variável")).toBeInTheDocument();
  });

  it("muestra estado vacío cuando la API devuelve lista vacía", async () => {
    server.use(
      http.get("/api/v1/recurring-expenses/year/:year", () =>
        HttpResponse.json({ expenses: [] }),
      ),
      http.get("/api/v1/expense-types", () => HttpResponse.json([])),
    );

    renderRecurringExpenses();

    expect(
      await screen.findByText(/Nenhuma definição de gasto recorrente/i),
    ).toBeInTheDocument();
  });

  it("muestra el estado de carga mientras consulta la API", async () => {
    server.use(
      http.get("/api/v1/recurring-expenses/year/:year", async () => {
        await delay(50);
        return HttpResponse.json({ expenses: [] });
      }),
      http.get("/api/v1/expense-types", () => HttpResponse.json([])),
    );

    renderRecurringExpenses();

    expect(screen.getByText(/Carregando definições/i)).toBeInTheDocument();
    expect(
      await screen.findByText(/Nenhuma definição de gasto recorrente/i),
    ).toBeInTheDocument();
  });

  it("navega al año anterior/siguiente y refetcha", async () => {
    const currentYear = new Date().getFullYear();
    const requestedYears: number[] = [];
    server.use(
      http.get("/api/v1/recurring-expenses/year/:year", ({ params }) => {
        requestedYears.push(Number(params.year));
        return HttpResponse.json({ expenses: [] });
      }),
      http.get("/api/v1/expense-types", () => HttpResponse.json([])),
    );

    const user = userEvent.setup();
    renderRecurringExpenses();

    await waitFor(() => {
      expect(requestedYears).toContain(currentYear);
    });

    await user.click(screen.getByRole("button", { name: /Próximo ano/i }));
    await waitFor(() => {
      expect(requestedYears).toContain(currentYear + 1);
    });
    expect(screen.getByText(String(currentYear + 1))).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Ano anterior/i }));
    await waitFor(() => {
      expect(requestedYears).toContain(currentYear);
    });
  });

  it("ordena las definiciones por descripción", async () => {
    server.use(
      http.get("/api/v1/recurring-expenses/year/:year", () =>
        HttpResponse.json({
          expenses: [
            recurringExpenseRow({ id: "re-b", description: "Zela" }),
            recurringExpenseRow({ id: "re-a", description: "Água" }),
          ],
        }),
      ),
      http.get("/api/v1/expense-types", () => HttpResponse.json([])),
    );

    renderRecurringExpenses();

    expect(await screen.findByText("Água")).toBeInTheDocument();
    const rows = screen.getAllByRole("row");
    // Header row first, then data rows sorted alphabetically.
    expect(within(rows[1]).getByText("Água")).toBeInTheDocument();
    expect(within(rows[2]).getByText("Zela")).toBeInTheDocument();
  });

  it("abre el modal en modo gasto recorrente", async () => {
    server.use(
      http.get("/api/v1/recurring-expenses/year/:year", () =>
        HttpResponse.json({ expenses: [] }),
      ),
      http.get("/api/v1/expense-types", () => HttpResponse.json([])),
    );

    const user = userEvent.setup();
    renderRecurringExpenses();

    await waitFor(() => {
      expect(
        screen.queryByText(/Nenhuma definição de gasto recorrente/i),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /Nova Definição/i }));

    expect(screen.getByText("Gasto Recorrente")).toBeInTheDocument();
    expect(screen.getByText("Meses de Recorrência")).toBeInTheDocument();
  });
});