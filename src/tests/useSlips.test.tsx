import type { ReactNode } from "react";
import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { server } from "./mocks/server";
import { createTestQueryClient } from "./test-utils";
import {
  useBillingParams,
  useExpenseTypes,
  useGasPrice,
  useGasReadingsForMonth,
  useLatestExpenseMonth,
} from "../hooks/useSlips";
import type { ResidentUnit } from "../types/residentUnit";

function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={createTestQueryClient()}>
      {children}
    </QueryClientProvider>
  );
}

const unit101: ResidentUnit = {
  id: "u101",
  unit: "101",
  idealFraction: 0.005,
  isActive: true,
  createdAt: "2026-01-01T00:00:00+00:00",
  updatedAt: null,
  notificationRecipients: [],
};

describe("useSlips query hooks", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("token", "mock-token");
  });

  describe("useGasPrice", () => {
    it("devolve o preço efectivo por m³ en céntimos", async () => {
      server.use(
        http.get("/api/v1/gas/price", () =>
          HttpResponse.json({ price_per_m3_in_cents: 2600 }),
        ),
      );

      const { result } = renderHook(() => useGasPrice(), { wrapper });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(result.current.gasPricePerM3Cents).toBe(2600);
      expect(result.current.error).toBeNull();
    });

    it("devolve null cuando el precio aún no está definido (404)", async () => {
      // Handler por defecto: GET /api/v1/gas/price → 404.
      const { result } = renderHook(() => useGasPrice(), { wrapper });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(result.current.gasPricePerM3Cents).toBeNull();
      expect(result.current.error).toBeNull();
    });

    it("reporta error cuando falta el token", async () => {
      localStorage.removeItem("token");

      const { result } = renderHook(() => useGasPrice(), { wrapper });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(result.current.error).toMatch(/Authentication token not found/i);
    });
  });

  describe("useExpenseTypes", () => {
    it("normaliza el catálogo desde un envelope hydra", async () => {
      server.use(
        http.get("/api/v1/expense-types", () =>
          HttpResponse.json({
            "hydra:member": [{ id: "t1", name: "Condomínio" }],
          }),
        ),
      );

      const { result } = renderHook(() => useExpenseTypes(), { wrapper });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(result.current.expenseTypes).toHaveLength(1);
      expect(result.current.expenseTypes[0].name).toBe("Condomínio");
    });

    it("devolve lista vacía sin blankar el catálogo cacheado", async () => {
      localStorage.setItem(
        "catalog.expenseTypes.v1",
        JSON.stringify([{ id: "t9", name: "Fundo reservado" }]),
      );
      server.use(
        http.get("/api/v1/expense-types", () =>
          HttpResponse.json({ message: "erro" }, { status: 500 }),
        ),
      );

      const { result } = renderHook(() => useExpenseTypes(), { wrapper });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(result.current.expenseTypes[0].name).toBe("Fundo reservado");
    });
  });

  describe("useGasReadingsForMonth", () => {
    it("mapea lectura anterior y actual por unidad", async () => {
      server.use(
        http.get("/api/v1/gas/resident-units/u101/reading/2025/12", () =>
          HttpResponse.json({ reading: 100.5 }),
        ),
        http.get("/api/v1/gas/resident-units/u101/reading/2026/1", () =>
          HttpResponse.json({ reading: 250.25 }),
        ),
      );

      const { result } = renderHook(
        () => useGasReadingsForMonth([unit101], new Date(2026, 0, 1)),
        { wrapper },
      );

      await waitFor(() => expect(result.current.gasReadings).toHaveLength(1));

      expect(result.current.gasReadings[0]).toMatchObject({
        residentUnitId: "u101",
        unit: "101",
        previousReading: 100.5,
        currentReading: "250,250",
      });
    });

    it("trata 404 como lectura ausente (null / cadena vacía)", async () => {
      server.use(
        http.get(/\/api\/v1\/gas\/resident-units\/.*\/reading\/\d+\/\d+/, () =>
          HttpResponse.json({ message: "sin lectura" }, { status: 404 }),
        ),
      );

      const { result } = renderHook(
        () => useGasReadingsForMonth([unit101], new Date(2026, 0, 1)),
        { wrapper },
      );

      await waitFor(() => expect(result.current.gasReadings).toHaveLength(1));

      expect(result.current.gasReadings[0].previousReading).toBeNull();
      expect(result.current.gasReadings[0].currentReading).toBe("");
    });

    it("no consulta nada sin unidades o sin mes destino", async () => {
      const { result } = renderHook(
        () => useGasReadingsForMonth([], new Date(2026, 0, 1)),
        { wrapper },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(result.current.gasReadings).toHaveLength(0);
    });
  });

  describe("useBillingParams", () => {
    it("resuelve los parámetros del mes desde la API", async () => {
      const { result } = renderHook(() => useBillingParams("2026-01"), {
        wrapper,
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(result.current.billingParams?.source).toBe("api");
      expect(result.current.billingParams?.syndicFee).toBe("600,00");
    });

    it("no consulta nada sin mes destino", async () => {
      const { result } = renderHook(() => useBillingParams(null), {
        wrapper,
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(result.current.billingParams).toBeNull();
    });
  });

  describe("useLatestExpenseMonth", () => {
    it("devuelve el mes más reciente con actividad", async () => {
      const current = new Date();
      const y = current.getFullYear();
      const m = current.getMonth() + 1;
      server.use(
        http.get(/\/api\/v1\/expenses\/date-range\/\d+\/\d+/, ({ request }) => {
          const isCurrentMonth = new URL(request.url).pathname.endsWith(`/${y}/${m}`);
          return HttpResponse.json(isCurrentMonth ? [{ id: "e1" }] : []);
        }),
        http.get(/\/api\/v1\/recurring-expenses\/pending-monthly\/\d+\/\d+/, () =>
          HttpResponse.json([]),
        ),
      );

      const { result } = renderHook(() => useLatestExpenseMonth(), { wrapper });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(result.current.latestExpenseMonth).toBeInstanceOf(Date);
      expect(result.current.latestExpenseMonth?.getFullYear()).toBe(y);
      expect(result.current.latestExpenseMonth?.getMonth()).toBe(m - 1);
    });

    it("devuelve null cuando no hay actividad en 36 meses", async () => {
      server.use(
        http.get(/\/api\/v1\/recurring-expenses\/pending-monthly\/\d+\/\d+/, () =>
          HttpResponse.json([]),
        ),
        http.get(/\/api\/v1\/expenses\/date-range\/\d+\/\d+/, () =>
          HttpResponse.json([]),
        ),
      );

      const { result } = renderHook(() => useLatestExpenseMonth(), { wrapper });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(result.current.latestExpenseMonth).toBeNull();
    });
  });
});