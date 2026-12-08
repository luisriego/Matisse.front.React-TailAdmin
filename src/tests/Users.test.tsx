import { describe, it, expect, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { server } from "./mocks/server";
import { renderWithQuery } from "./test-utils";
import Users from "../pages/Users";

/** Row shape returned by `/api/v1/users`. */
function userRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "user-1",
    email: "ana@matisse.com",
    name: "Ana",
    lastName: "Souza",
    gender: null,
    phoneNumber: null,
    roles: ["ROLE_ADMIN"],
    isActive: true,
    createdAt: { date: "2026-01-02 00:00:00", timezone_type: 3, timezone: "UTC" },
    updatedAt: { date: "2026-01-02 00:00:00", timezone_type: 3, timezone: "UTC" },
    residentUnit: {
      id: "unit-1",
      unit: "101",
      idealFraction: 1,
      isActive: true,
      createdAt: "2026-01-01 00:00:00",
      updatedAt: "2026-01-01 00:00:00",
      notificationRecipients: [],
    },
    ...overrides,
  };
}

function renderUsers() {
  return renderWithQuery(
    <HelmetProvider>
      <MemoryRouter>
        <Users />
      </MemoryRouter>
    </HelmetProvider>,
  );
}

describe("Users", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("muestra error de carga cuando falta el token", async () => {
    renderUsers();

    expect(
      await screen.findByText(/Authentication token not found/i),
    ).toBeInTheDocument();
  });

  it("muestra el mensaje pt-BR cuando la API responde 403", async () => {
    localStorage.setItem("token", "mock-token");
    server.use(
      http.get("/api/v1/users", () => new HttpResponse(null, { status: 403 })),
    );

    renderUsers();

    expect(
      await screen.findByText(
        /Apenas o síndico tem permissão para visualizar e gerenciar a lista de usuários/i,
      ),
    ).toBeInTheDocument();
  });

  it("muestra error HTTP cuando la API responde 500", async () => {
    localStorage.setItem("token", "mock-token");
    server.use(
      http.get("/api/v1/users", () => new HttpResponse(null, { status: 500 })),
    );

    renderUsers();

    expect(
      await screen.findByText(/HTTP error! status: 500/i),
    ).toBeInTheDocument();
  });

  it("renderiza la lista con nombre, email, unidad y estado", async () => {
    localStorage.setItem("token", "mock-token");
    server.use(
      http.get("/api/v1/users", () =>
        HttpResponse.json([
          userRow(),
          userRow({
            id: "user-2",
            email: "bruno@matisse.com",
            name: "Bruno",
            lastName: null,
            isActive: false,
            residentUnit: null,
          }),
        ]),
      ),
    );

    renderUsers();

    await waitFor(() => {
      expect(screen.queryByText(/Carregando/i)).not.toBeInTheDocument();
    });

    expect(screen.getByText("Ana Souza")).toBeInTheDocument();
    expect(screen.getByText("ana@matisse.com")).toBeInTheDocument();
    expect(screen.getByText("101")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByText(/Bruno/)).toBeInTheDocument();
    expect(screen.getByText("bruno@matisse.com")).toBeInTheDocument();
    expect(screen.getByText("Inactive")).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("muestra estado vacío cuando la API devuelve lista vacía", async () => {
    localStorage.setItem("token", "mock-token");
    server.use(
      http.get("/api/v1/users", () => HttpResponse.json([])),
    );

    renderUsers();

    expect(
      await screen.findByText(/Nenhum usuário/i),
    ).toBeInTheDocument();
  });
});