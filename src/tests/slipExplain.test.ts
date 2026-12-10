import { describe, expect, it } from "vitest";
import type { GasReading } from "../types";
import { formatCentsToPtBr } from "../utils/slipPresentation";
import {
  buildAiInsights,
  buildDisplayedCreditTotal,
  buildExplainSyndicComparableCents,
  buildExplainSummary,
  buildExpectedCents,
  buildSyndicValidation,
  computeQuadraturaDifference,
  type ExplainSummary,
} from "../utils/slipExplain";

const reading = (over: Partial<GasReading> = {}): GasReading => ({
  residentUnitId: "u1",
  unit: "Apto 101",
  previousReading: 100,
  // "110,000" -> 110 m³ (el parser trata enteros sin separador como milésimas)
  currentReading: "110,000",
  ...over,
});

const unitRow = (over: Record<string, unknown> = {}) => ({
  residentUnitId: "u1",
  unit: "Apto 101",
  equalShareCents: 10000,
  fractionShareCents: 5000,
  extraFeeCents: 2000,
  reserveFundCents: 1000,
  totalCents: 18000,
  ...over,
});

describe("buildExpectedCents", () => {
  it("convierte los 8 objetivos pt-BR a centavos", () => {
    const cents = buildExpectedCents({
      total: "1.234,56",
      gas: "600,00",
      syndic: "600,00",
      syndicShared: "500,00",
      syndicIndividual: "50,00",
      extra: "100,00",
      reserve: "200,00",
      base: "300,00",
    });
    expect(cents).toEqual({
      total: 123456,
      gas: 60000,
      syndic: 60000,
      syndicShared: 50000,
      syndicIndividual: 5000,
      extra: 10000,
      reserve: 20000,
      base: 30000,
    });
  });

  it("devuelve null para entradas vacías o inválidas", () => {
    const cents = buildExpectedCents({
      total: "",
      gas: "abc",
      syndic: "   ",
      syndicShared: "",
      syndicIndividual: "",
      extra: "",
      reserve: "",
      base: "",
    });
    expect(Object.values(cents).every((v) => v === null)).toBe(true);
  });
});

describe("buildExplainSummary", () => {
  it("devuelve null cuando no hay payload", () => {
    expect(buildExplainSummary(null, "0,00", [])).toBeNull();
    expect(buildExplainSummary(undefined, "0,00", [])).toBeNull();
  });

  it("normaliza filas de unidad con claves camelCase en centavos", () => {
    const summary = buildExplainSummary({ units: [unitRow()] }, "0,00", []);
    expect(summary).not.toBeNull();
    const unit = summary!.units[0];
    expect(unit.id).toBe("u1");
    expect(unit.unitLabel).toBe("Apto 101");
    expect(unit.base).toBe(10000);
    expect(unit.syndic).toBe(5000);
    expect(unit.extra).toBe(2000);
    expect(unit.extraIsLocal).toBe(false);
    expect(unit.reserve).toBe(1000);
    expect(unit.reserveIsLocal).toBe(false);
    expect(unit.total).toBe(18000);
    expect(summary!.totalCents).toBe(18000);
    expect(summary!.unitsTotalCents).toBe(18000);
    expect(summary!.explicitDifference).toBe(0);
  });

  it("usa fallbacks unit-N y Unidade N+1 cuando faltan id y label", () => {
    const summary = buildExplainSummary(
      { units: [{ equalShareCents: 100, total: 100 }] },
      "0,00",
      [],
    );
    expect(summary!.units[0].id).toBe("unit-0");
    expect(summary!.units[0].unitLabel).toBe("Unidade 1");
  });

  it("hace fallback de idealFraction a ideal_fraction (snake_case)", () => {
    const summary = buildExplainSummary(
      { units: [unitRow({ ideal_fraction: 0.5 })] },
      "0,00",
      [],
    );
    expect(summary!.units[0].idealFraction).toBe(0.5);
  });

  it("prioriza totalCents sobre total/amount para el total de la fila", () => {
    const summary = buildExplainSummary(
      { units: [{ totalCents: 15000, total: 999 }] },
      "0,00",
      [],
    );
    expect(summary!.units[0].total).toBe(15000);
  });

  it("recalcula el gas localmente a partir de la lectura cuando el backend no trae gas", () => {
    const summary = buildExplainSummary(
      { units: [unitRow({ gasCents: undefined })] },
      "6,00",
      [reading()],
    );
    const unit = summary!.units[0];
    // 110 - 100 = 10 m³ × 600 centavos = 6000
    expect(unit.gas).toBe(6000);
    expect(unit.gasIsLocal).toBe(true);
  });

  it("el gas del backend tiene prioridad cuando es mayor que cero", () => {
    const summary = buildExplainSummary(
      { units: [unitRow({ gasCents: 9999 })] },
      "6,00",
      [reading()],
    );
    const unit = summary!.units[0];
    expect(unit.gas).toBe(9999);
    expect(unit.gasIsLocal).toBe(false);
  });

  it("empareja lecturas por contención de tokens normalizados del label", () => {
    const summary = buildExplainSummary(
      { units: [unitRow({ unit: "Apto 101" })] },
      "6,00",
      [reading({ residentUnitId: "otro-id", unit: "101" })],
    );
    expect(summary!.units[0].gas).toBe(6000);
  });

  it("no recalcula gas cuando el precio es inválido", () => {
    const summary = buildExplainSummary(
      { units: [unitRow()] },
      "abc",
      [reading()],
    );
    expect(summary!.units[0].gas).toBe(0);
  });

  it("mantiene el valor del backend cuando coincide con la suma de unidades", () => {
    const summary = buildExplainSummary(
      {
        units: [unitRow()],
        components: {
          expenseEqualCents: 10000,
          expenseFractionCents: 5000,
          recurringEqualCents: 2000,
          reserveFundCents: 1000,
        },
      },
      "0,00",
      [],
    );
    expect(summary!.componentMap).toEqual({
      base: 10000,
      syndic: 5000,
      extra: 2000,
      reserve: 1000,
      gas: 0,
    });
  });

  it("prioriza la suma de unidades cuando el backend diverge más de 1 centavo", () => {
    const summary = buildExplainSummary(
      {
        units: [unitRow()],
        components: { expenseEqualCents: 999999 },
      },
      "0,00",
      [],
    );
    expect(summary!.componentMap.base).toBe(10000);
  });

  it("reporta componentes faltantes en missingFromBackend", () => {
    const summary = buildExplainSummary(
      { units: [{ residentUnitId: "u1", unit: "101", totalCents: 100 }] },
      "0,00",
      [],
    );
    expect(summary!.missingFromBackend).toContain("Taxa Extra");
    expect(summary!.missingFromBackend).toContain("Fundo de Reserva");
    expect(summary!.missingFromBackend).toContain("Gás");
  });

  it("marca inconsistencia de totales de Taxa Extra contra el backend", () => {
    const summary = buildExplainSummary(
      {
        units: [unitRow()],
        components: { recurringEqualCents: 5000 },
      },
      "0,00",
      [],
    );
    expect(summary!.missingFromBackend).toContain("Totais de Taxa Extra inconsistentes");
    // el componente mostrado prioriza la suma de unidades
    expect(summary!.componentMap.extra).toBe(2000);
  });

  it("usa differenceCents explícito del backend cuando existe", () => {
    const summary = buildExplainSummary(
      {
        units: [unitRow()],
        totals: { totalCents: 20000, differenceCents: 2000 },
      },
      "0,00",
      [],
    );
    expect(summary!.totalCents).toBe(20000);
    expect(summary!.explicitDifference).toBe(2000);
  });

  it("aplica valores por defecto para warnings y unallocatedLines", () => {
    const summary = buildExplainSummary({ units: [] }, "0,00", []);
    expect(summary!.warnings).toEqual([]);
    expect(summary!.unallocatedLines).toEqual([]);
    expect(summary!.gasFromEventsCalendarMonth).toBeNull();
  });
});

describe("buildSyndicValidation", () => {
  const threeUnitsSummary = (): ExplainSummary =>
    buildExplainSummary(
      {
        units: [
          unitRow({ residentUnitId: "u1", unit: "Apto 101", fractionShareCents: 20000, totalCents: 20000 }),
          unitRow({ residentUnitId: "u2", unit: "Apto 102", fractionShareCents: 20000, totalCents: 20000 }),
          unitRow({ residentUnitId: "u3", unit: "Apto 103", fractionShareCents: 20000, totalCents: 20000 }),
        ],
      },
      "0,00",
      [],
    )!;

  it("devuelve null sin resumen o sin unidades", () => {
    expect(buildSyndicValidation(null, 60000, 0, "")).toBeNull();
    expect(buildSyndicValidation(buildExplainSummary({ units: [] }, "0,00", []), 60000, 0, "")).toBeNull();
  });

  it("usa R$ 600 por defecto y reparte en partes iguales", () => {
    const result = buildSyndicValidation(threeUnitsSummary(), null, null, "");
    expect(result).not.toBeNull();
    expect(result!.expectedTotal).toBe(60000);
    expect(result!.perUnit).toBe(20000);
    expect(result!.expectedByUnit).toEqual({ u1: 20000, u2: 20000, u3: 20000 });
    expect(result!.equalRuleDiffersFromBackend).toBe(false);
    expect(result!.message).toBe("OK: o backend e as partes iguais coincidem no síndico total.");
  });

  it("suma el bono individual a la unidad seleccionada", () => {
    const result = buildSyndicValidation(threeUnitsSummary(), 60000, 5000, "102");
    expect(result!.expectedByUnit.u2).toBe(25000);
    expect(result!.expectedByUnit.u1).toBe(20000);
    expect(result!.expectedTotal).toBe(65000);
  });

  it("detecta desajustes contra el backend y genera mensaje pt-BR", () => {
    const summary = buildExplainSummary(
      {
        units: [
          unitRow({ residentUnitId: "u1", unit: "Apto 101", fractionShareCents: 19000, totalCents: 19000 }),
        ],
      },
      "0,00",
      [],
    )!;
    const result = buildSyndicValidation(summary, 60000, 0, "");
    expect(result!.equalRuleDiffersFromBackend).toBe(true);
    expect(result!.mismatches).toHaveLength(1);
    expect(result!.message).toContain(formatCentsToPtBr(60000));
    expect(result!.message).toContain(formatCentsToPtBr(19000));
  });

  it("usa el total del backend cuando componentMap.syndic es numérico", () => {
    const summary = buildExplainSummary(
      {
        units: [unitRow({ residentUnitId: "u1", unit: "101", fractionShareCents: 60000, totalCents: 60000 })],
      },
      "0,00",
      [],
    )!;
    const result = buildSyndicValidation(summary, 60000, 0, "");
    expect(result!.backendSyndicTotalCents).toBe(60000);
    expect(result!.totalDiff).toBe(0);
  });
});

describe("buildExplainSyndicComparableCents", () => {
  it("devuelve undefined sin validación", () => {
    expect(buildExplainSyndicComparableCents(null)).toBeUndefined();
  });

  it("devuelve expectedTotal cuando hay unidades mapeadas", () => {
    const summary = buildExplainSummary(
      { units: [unitRow({ residentUnitId: "u1", unit: "101" })] },
      "0,00",
      [],
    )!;
    const validation = buildSyndicValidation(summary, 60000, 0, "");
    expect(buildExplainSyndicComparableCents(validation)).toBe(60000);
  });
});

describe("buildDisplayedCreditTotal", () => {
  const mismatchedSummary = (): ExplainSummary =>
    buildExplainSummary(
      {
        units: [
          unitRow({
            residentUnitId: "u1",
            unit: "101",
            equalShareCents: 10000,
            fractionShareCents: 20000,
            extraFeeCents: 2000,
            reserveFundCents: 1000,
            totalCents: 999999,
          }),
        ],
      },
      "0,00",
      [],
    )!;

  it("suma los totales brutos sin validación de partes iguales", () => {
    expect(buildDisplayedCreditTotal(mismatchedSummary(), null)).toBe(999999);
  });

  it("recompone la columna Crédito con partes iguales cuando la validación está activa", () => {
    const summary = mismatchedSummary();
    const validation = buildSyndicValidation(summary, 60000, 0, "")!;
    // 10000 base + 60000 síndico igualado + 2000 extra + 1000 reserva + 0 gas
    expect(buildDisplayedCreditTotal(summary, validation)).toBe(73000);
  });

  it("devuelve null sin resumen", () => {
    expect(buildDisplayedCreditTotal(null, null)).toBeNull();
  });
});

describe("computeQuadraturaDifference", () => {
  it("devuelve null sin resumen o sin crédito mostrado", () => {
    expect(computeQuadraturaDifference(null, 100)).toBeNull();
    const summary = buildExplainSummary({ units: [] }, "0,00", [])!;
    expect(computeQuadraturaDifference(summary, null)).toBeNull();
  });

  it("resta el total backend menos el crédito mostrado", () => {
    const summary = buildExplainSummary(
      { units: [unitRow()], totals: { totalCents: 100000 } },
      "0,00",
      [],
    )!;
    expect(computeQuadraturaDifference(summary, 99000)).toBe(1000);
  });
});

describe("buildAiInsights", () => {
  it("devuelve array vacío sin resumen", () => {
    const cents = buildExpectedCents({
      total: "",
      gas: "",
      syndic: "",
      syndicShared: "",
      syndicIndividual: "",
      extra: "",
      reserve: "",
      base: "",
    });
    expect(buildAiInsights(cents, null, null, undefined)).toEqual([]);
  });

  it("informa cuadratura correcta cuando la diferencia es ≤ R$ 1,00", () => {
    const summary = buildExplainSummary({ units: [unitRow()] }, "0,00", [])!;
    const cents = buildExpectedCents({
      total: "",
      gas: "",
      syndic: "",
      syndicShared: "",
      syndicIndividual: "",
      extra: "",
      reserve: "",
      base: "",
    });
    const lines = buildAiInsights(cents, summary, 0, undefined);
    expect(lines).toContain(
      "Quadratura automática OK: o total do backend fecha com a soma da coluna Crédito exibida na tabela.",
    );
  });

  it("alerta cuando la cuadratura supera R$ 1,00", () => {
    const summary = buildExplainSummary({ units: [unitRow()] }, "0,00", [])!;
    const cents = buildExpectedCents({
      total: "",
      gas: "",
      syndic: "",
      syndicShared: "",
      syndicIndividual: "",
      extra: "",
      reserve: "",
      base: "",
    });
    const lines = buildAiInsights(cents, summary, 5000, undefined);
    expect(lines[0]).toContain("Atenção: diferença de");
    expect(lines[0]).toContain(formatCentsToPtBr(5000));
  });

  it("señala desviaciones por componente mayores a R$ 1,00", () => {
    const summary = buildExplainSummary(
      { units: [unitRow({ totalCents: 150000, equalShareCents: 150000 })], totals: { totalCents: 150000 } },
      "0,00",
      [],
    )!;
    const cents = buildExpectedCents({
      total: "1.000,00",
      gas: "",
      syndic: "",
      syndicShared: "",
      syndicIndividual: "",
      extra: "",
      reserve: "",
      base: "",
    });
    const lines = buildAiInsights(cents, summary, 0, undefined);
    expect(lines.some((l) => l.startsWith("Total geral: diferença de"))).toBe(true);
    expect(lines.some((l) => l.includes(formatCentsToPtBr(50000)))).toBe(true);
  });

  it("incluye línea de avisos del backend cuando existen", () => {
    const summary = buildExplainSummary(
      { units: [unitRow()], warnings: ["linha no alocada"] },
      "0,00",
      [],
    )!;
    const cents = buildExpectedCents({
      total: "",
      gas: "",
      syndic: "",
      syndicShared: "",
      syndicIndividual: "",
      extra: "",
      reserve: "",
      base: "",
    });
    const lines = buildAiInsights(cents, summary, 0, undefined);
    expect(lines).toContain("Existem avisos de alocação no backend; revise a seção de avisos/não alocados.");
  });

  it("usa el mensaje de respaldo cuando no hay divergencias", () => {
    const emptySummary = {
      totalCents: undefined,
      unitsTotalCents: 0,
      componentsTotalCents: 0,
      explicitDifference: null,
      componentMap: { base: 0, syndic: 0, extra: 0, reserve: 0, gas: 0 },
      missingFromBackend: [],
      warnings: [],
      unallocatedLines: [],
      units: [],
      gasFromEventsCalendarMonth: null,
    } as unknown as ExplainSummary;
    const cents = buildExpectedCents({
      total: "",
      gas: "",
      syndic: "",
      syndicShared: "",
      syndicIndividual: "",
      extra: "",
      reserve: "",
      base: "",
    });
    expect(buildAiInsights(cents, emptySummary, null, undefined)).toEqual([
      "Sem divergências óbvias com os dados preenchidos no comparador.",
    ]);
  });
});