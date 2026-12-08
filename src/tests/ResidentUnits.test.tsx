import { describe, it, expect, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { server } from "./mocks/server";
import { renderWithQuery } from "./test-utils";
import ResidentUnits from "../pages/ResidentUnits";

/** Row shape returned by `/api/v1/resident-unit/actives`. */
function residentUnitRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "unit-1",
    unit: "Apto 101",
    idealFraction: "0.005",
    isActive: true,
    notificationRecipients: [{ name: "Juan Perez", email: "juan@example.com" }],
    ...overrides,
  };
}

function renderResidentUnits() {
  return renderWithQuery(
    <HelmetProvider>
      <MemoryRouter>
        <ResidentUnits />
      </MemoryRouter>
    </HelmetProvider>,
  );
}

describe("ResidentUnits", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("token", "mock-token");
  });

  it("muestra error de carga cuando falta el token", async () => {
    localStorage.removeItem("token");
    renderResidentUnits();

    expect(
      await screen.findByText(/Falha ao carregar as unidades residenciais/i),
    ).toBeInTheDocument();
  });

  it("muestra estado vacío cuando la API devuelve lista vacía", async () => {
    server.use(
      http.get("/api/v1/resident-unit/actives", () => HttpResponse.json([])),
    );
    renderResidentUnits();

    expect(
      await screen.findByText(/Nenhuma unidade residencial registrada/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Configurar Edifício (Ações em Massa)",
      }),
    ).toBeInTheDocument();
  });

  it("renderiza la lista con fracción, destinatarios y badges Sim/Não", async () => {
    server.use(
      http.get("/api/v1/resident-unit/actives", () =>
        HttpResponse.json([
          residentUnitRow(),
          residentUnitRow({
            id: "unit-2",
            unit: "Apto 102",
            idealFraction: "0.006",
            isActive: false,
            notificationRecipients: [],
          }),
        ]),
      ),
    );
    renderResidentUnits();

    expect(await screen.findByText("Apto 101")).toBeInTheDocument();
    expect(screen.getByText("0.005")).toBeInTheDocument();
    expect(screen.getByText("Juan Perez")).toBeInTheDocument();
    expect(screen.getByText("Apto 102")).toBeInTheDocument();
    expect(screen.getByText("0.006")).toBeInTheDocument();
    expect(screen.getByText("Sim")).toBeInTheDocument();
    expect(screen.getByText("Não")).toBeInTheDocument();
    // Bulk setup only appears in the empty state.
    expect(
      screen.queryByRole("button", {
        name: "Configurar Edifício (Ações em Massa)",
      }),
    ).not.toBeInTheDocument();
  });

  it("normaliza envelope hydra y snake_case", async () => {
    server.use(
      http.get("/api/v1/resident-unit/actives", () =>
        HttpResponse.json({
          "hydra:member": [
            {
              id: "unit-9",
              unit: "Cobertura 201",
              ideal_fraction: "0,0075",
              is_active: 1,
              notification_recipients: [{ name: "Ana Souza" }],
            },
          ],
        }),
      ),
    );
    renderResidentUnits();

    expect(await screen.findByText("Cobertura 201")).toBeInTheDocument();
    expect(screen.getByText("0.0075")).toBeInTheDocument();
    expect(screen.getByText("Ana Souza")).toBeInTheDocument();
    expect(screen.getByText("Sim")).toBeInTheDocument();
  });

  it("abre el modal de edición al pulsar el lápiz", async () => {
    server.use(
      http.get("/api/v1/resident-unit/actives", () =>
        HttpResponse.json([residentUnitRow()]),
      ),
      http.get("/api/v1/gas/resident-units/:unitId/reading/:year/:month", () =>
        HttpResponse.json({ reading: 10.25 }),
      ),
    );
    renderResidentUnits();

    const pencil = await screen.findByRole("button", { name: /Editar/i });
    await userEvent.click(pencil);

    expect(
      await screen.findByText(/Editar Unidade: Apto 101/i),
    ).toBeInTheDocument();
  });
});