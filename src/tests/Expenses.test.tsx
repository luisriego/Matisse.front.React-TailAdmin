import { describe, it, expect, beforeEach } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import { delay, http, HttpResponse } from "msw";
import { server } from "./mocks/server";
import { renderWithQuery } from "./test-utils";
import Expenses from "../pages/Expenses";

/** Row shape returned by `/api/v1/expenses/date-range/:year/:month`. */
function expenseRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "exp-1",
    description: "Conta de luz",
    amount: 123456,
    dueDate: { date: "2026-01-10 00:00:00" },
    paidAt: null,
    createdAt: { date: "2026-01-02 00:00:00" },
    residentUnitId: null,
    accountId: "acc-1",
    type: {
      id: "type-1",
      code: "LUZ",
      name: "Energia elétrica",
      description: "",
      distributionMethod: "Rateio por unidade",
    },
    ...overrides,
  };
}

function renderExpenses() {
  return renderWithQuery(
    <HelmetProvider>
      <MemoryRouter>
        <Expenses />
      </MemoryRouter>
    </HelmetProvider>,
  );
}

/** Puts the page on a deterministic accounting period. */
function useFixedPeriod(period = "2026-01") {
  localStorage.setItem("token", "mock-token");
  localStorage.setItem("bank.lastImportedStatementPeriod", period);
}

describe("Expenses", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("muestra error de carga cuando falta el token", async () => {
    renderExpenses();

    expect(
      await screen.findByText(/Falha ao carregar as despesas/i),
    ).toBeInTheDocument();
  });

  it("arranca en el período del último extracto importado", async () => {
    useFixedPeriod("2026-01");
    server.use(
      http.get("/api/v1/expenses/date-range/2026/1", () =>
        HttpResponse.json([expenseRow()]),
      ),
      http.get("/api/v1/expense-types", () => HttpResponse.json([])),
    );

    renderExpenses();

    await waitFor(() => {
      expect(
        screen.queryByText(/Carregando gastos/i),
      ).not.toBeInTheDocument();
    });

    expect(screen.getByText(/Despesas de janeiro de 2026/i)).toBeInTheDocument();
    expect((screen.getByLabelText(/Mês\/Ano/i) as HTMLSelectElement).value).toBe(
      "2026-01",
    );
  });

  it("muestra estado vacío cuando la API devuelve lista vacía", async () => {
    useFixedPeriod();
    server.use(
      http.get("/api/v1/expenses/date-range/2026/1", () => HttpResponse.json([])),
      http.get("/api/v1/expense-types", () => HttpResponse.json([])),
    );

    renderExpenses();

    expect(
      await screen.findByText(/Nenhum gasto para este mês/i),
    ).toBeInTheDocument();
  });

  it("normaliza el tipo anidado y formatea monto, vencimiento y unidad", async () => {
    useFixedPeriod();
    server.use(
      http.get("/api/v1/expenses/date-range/2026/1", () =>
        HttpResponse.json({
          data: [
            expenseRow(),
            expenseRow({
              id: "exp-2",
              description: "Taxa de limpeza",
              amount: 5000,
              dueDate: { date: "2026-01-15 00:00:00" },
              residentUnitId: "unit-9",
              type: {
                id: "type-2",
                code: "LIM",
                name: "Limpeza",
                description: "",
                distributionMethod: "Igualitário",
              },
            }),
          ],
        }),
      ),
      http.get("/api/v1/resident-unit/actives", () =>
        HttpResponse.json([{ id: "unit-9", unit: "Casa 09" }]),
      ),
      http.get("/api/v1/expense-types", () => HttpResponse.json([])),
    );

    renderExpenses();

    expect(await screen.findByText("Energia elétrica")).toBeInTheDocument();
    expect(screen.getByText("Conta de luz")).toBeInTheDocument();
    expect(screen.getByText("R$ 1.234,56")).toBeInTheDocument();
    expect(screen.getByText("10/01/2026")).toBeInTheDocument();
    expect(screen.getByText("Rateio por unidade")).toBeInTheDocument();
    expect(screen.getByText("Geral")).toBeInTheDocument();
    expect(screen.getByText("Casa 09")).toBeInTheDocument();
  });

  it("muestra los tipos cached al abrir el modal sin esperar la red", async () => {
    useFixedPeriod();
    localStorage.setItem(
      "catalog.expenseTypes.v1",
      JSON.stringify([
        { id: "cached-1", name: "Manutenção cached", distributionMethod: "—" },
      ]),
    );
    let calls = 0;
    server.use(
      http.get("/api/v1/expenses/date-range/2026/1", () => HttpResponse.json([])),
      http.get("/api/v1/expense-types", async () => {
        calls += 1;
        await delay(50);
        return HttpResponse.json([]);
      }),
    );

    const user = userEvent.setup();
    renderExpenses();
    await waitFor(() => {
      expect(
        screen.queryByText(/Nenhum gasto para este mês/i),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /Novo Gasto/i }));

    const typeSelect = screen.getByLabelText(/Tipo de Despesa/i);
    expect(
      within(typeSelect).getByText(/Manutenção cached/i),
    ).toBeInTheDocument();

    await waitFor(() => expect(calls).toBe(1));
  });

  it("registra un gasto en centavos y refresca la lista", async () => {
    useFixedPeriod();
    let listCalls = 0;
    const submitted: Record<string, unknown>[] = [];
    server.use(
      http.get("/api/v1/expenses/date-range/2026/1", () => {
        listCalls += 1;
        return HttpResponse.json(listCalls === 1 ? [] : [expenseRow()]);
      }),
      http.get("/api/v1/expense-types", () =>
        HttpResponse.json([
          { id: "type-1", name: "Energia elétrica", distributionMethod: "Rateio" },
        ]),
      ),
      http.get("/api/v1/accounts", () =>
        HttpResponse.json({ accounts: [{ id: "acc-1", name: "Conta Illuminate" }] }),
      ),
      http.put("/api/v1/expenses/enter", async ({ request }) => {
        submitted.push((await request.json()) as Record<string, unknown>);
        return HttpResponse.json({ status: "created" }, { status: 201 });
      }),
    );

    const user = userEvent.setup();
    renderExpenses();
    await waitFor(() => {
      expect(
        screen.queryByText(/Nenhum gasto para este mês/i),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /Novo Gasto/i }));
    await user.type(screen.getByLabelText(/Monto/i), "1234.56");
    await user.selectOptions(screen.getByLabelText(/Tipo de Despesa/i), "type-1");
    await user.selectOptions(screen.getByLabelText(/^Conta$/i), "acc-1");
    await user.type(screen.getByLabelText(/Descrição/i), "Conta de luz");
    await user.click(screen.getByRole("button", { name: /Salvar Despesa/i }));

    await waitFor(() => expect(submitted).toHaveLength(1));
    expect(submitted[0]).toMatchObject({
      description: "Conta de luz",
      amount: 123456,
      type: "type-1",
      accountId: "acc-1",
      residentUnitId: null,
    });

    // The successful insert invalidates the period query and refetches it.
    await waitFor(() => expect(listCalls).toBeGreaterThanOrEqual(2));
    expect(await screen.findByText("Energia elétrica")).toBeInTheDocument();
  });
});