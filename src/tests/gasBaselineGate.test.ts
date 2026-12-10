import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import type { ResidentUnit } from "../types/residentUnit";
import {
  findYmWhereAllUnitsHaveReading,
  resolveBaselineGasGate,
} from "../utils/gasBaselineGate";
import { GAS_BASELINE_REFERENCE_YM_KEY } from "../utils/gasBaselineReference";

const UNITS: ResidentUnit[] = [
  { id: "u1", unit: "Apto 1" } as ResidentUnit,
  { id: "u2", unit: "Apto 2" } as ResidentUnit,
];

/** Mock de fetch: `okMonths` son meses "YYYY-MM" con lectura (200); el resto 404. */
function mockFetch(okMonths: Set<string>) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      calls.push(url);
      const match = url.match(/\/reading\/(\d{4})\/(\d+)\b/);
      const ym = match ? `${match[1]}-${String(match[2]).padStart(2, "0")}` : "";
      return { status: okMonths.has(ym) ? 200 : 404 } as Response;
    }),
  );
  return calls;
}

describe("gasBaselineGate utils", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe("findYmWhereAllUnitsHaveReading", () => {
    it("devuelve el mismo mes cuando todas las unidades tienen lectura", async () => {
      mockFetch(new Set(["2026-03"]));
      const ym = await findYmWhereAllUnitsHaveReading(UNITS, "tok", "2026-03");
      expect(ym).toBe("2026-03");
    });

    it("retrocede meses hasta encontrar uno completo", async () => {
      mockFetch(new Set(["2026-02"]));
      const ym = await findYmWhereAllUnitsHaveReading(UNITS, "tok", "2026-03");
      expect(ym).toBe("2026-02");
    });

    it("cruza el límite de año (enero → diciembre del año anterior)", async () => {
      mockFetch(new Set(["2025-12"]));
      const ym = await findYmWhereAllUnitsHaveReading(UNITS, "tok", "2026-01");
      expect(ym).toBe("2025-12");
    });

    it("devuelve null con unidades vacías o ym inválido", async () => {
      mockFetch(new Set());
      expect(await findYmWhereAllUnitsHaveReading([], "tok", "2026-03")).toBeNull();
      expect(await findYmWhereAllUnitsHaveReading(UNITS, "tok", "basura")).toBeNull();
    });

    it("respeta maxMonthsBack", async () => {
      mockFetch(new Set(["2024-06"]));
      const ym = await findYmWhereAllUnitsHaveReading(UNITS, "tok", "2026-03", 2);
      expect(ym).toBeNull();
    });
  });

  describe("resolveBaselineGasGate", () => {
    it("sin unidades → needsInput con missing vacío (sin llamadas)", async () => {
      const calls = mockFetch(new Set());
      const gate = await resolveBaselineGasGate([], "tok", "2026-03");
      expect(gate).toEqual({ kind: "needsInput", ym: "2026-03", missing: [] });
      expect(calls).toHaveLength(0);
    });

    it("gate completo → kind complete y guarda el ym en localStorage", async () => {
      mockFetch(new Set(["2026-03"]));
      const gate = await resolveBaselineGasGate(UNITS, "tok", "2026-03");
      expect(gate).toEqual({ kind: "complete", ym: "2026-03" });
      expect(localStorage.getItem(GAS_BASELINE_REFERENCE_YM_KEY)).toBe("2026-03");
    });

    it("sin lecturas → needsInput con la lista completa de unidades faltantes", async () => {
      mockFetch(new Set());
      const gate = await resolveBaselineGasGate(UNITS, "tok", "2026-03");
      expect(gate.kind).toBe("needsInput");
      if (gate.kind === "needsInput") {
        expect(gate.ym).toBe("2026-03");
        expect(gate.missing).toHaveLength(2);
      }
    });

    it("needsInput con ym inválido → missing vacío", async () => {
      mockFetch(new Set());
      const gate = await resolveBaselineGasGate(UNITS, "tok", "no-ym");
      expect(gate).toEqual({ kind: "needsInput", ym: "no-ym", missing: [] });
    });
  });
});