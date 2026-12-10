/**
 * Pure builders for the Slips explain/comparador view-model, extracted 1:1
 * from the `Slips.tsx` memos (visual-refresh fase 3). The backend explain
 * payload is schema-flexible (snake_case or camelCase, cents or units); these
 * builders tolerate both shapes so the comparador never crashes on a
 * partially-populated response.
 */

import type { GasReading } from "../types";
import { parseGasReadingFromUi } from "./gasReadingParser";
import {
  DEFAULT_SYNDIC_SHARED_TOTAL_CENTS,
  formatCentsToPtBr,
  getFirstNumericValue,
  getFirstStringValue,
  getNumericBySubstring,
  normalizeUnitToken,
  parsePtBrCurrencyToCents,
  syndicSharedEqualPartsByUnitId,
} from "./slipPresentation";

export type ExplainPayload = {
  targetMonth?: string;
  gasFromEventsCalendarMonth?: string;
  components?: Record<string, unknown>;
  totals?: Record<string, unknown>;
  units?: Array<Record<string, unknown>>;
  warnings?: string[];
  unallocatedLines?: Array<Record<string, unknown>>;
};

export interface ExplainNormalizedUnit {
  id: string;
  unitLabel: string;
  idealFraction: number | null;
  base: number;
  syndic: number;
  extra: number;
  extraIsLocal: boolean;
  reserve: number;
  reserveIsLocal: boolean;
  gas: number;
  gasIsLocal: boolean;
  total: number;
}

export interface ExplainComponentMap {
  base: number;
  syndic: number;
  extra: number;
  reserve: number;
  gas: number;
}

export interface ExplainSummary {
  totalCents: number;
  unitsTotalCents: number;
  componentsTotalCents: number;
  explicitDifference: number | null;
  componentMap: ExplainComponentMap;
  missingFromBackend: string[];
  warnings: string[];
  unallocatedLines: Array<Record<string, unknown>>;
  units: ExplainNormalizedUnit[];
  gasFromEventsCalendarMonth: string | null;
}

export interface ExpectedCentsInputs {
  total: string;
  gas: string;
  syndic: string;
  syndicShared: string;
  syndicIndividual: string;
  extra: string;
  reserve: string;
  base: string;
}

export type ExpectedCents = { [K in keyof ExpectedCentsInputs]: number | null };

export type ExpectedCentsKey = "total" | "gas" | "syndic" | "extra" | "reserve" | "base";

/** Parses the 8 comparador objective inputs into cents (null when invalid/empty). */
export function buildExpectedCents(inputs: ExpectedCentsInputs): ExpectedCents {
  return {
    total: parsePtBrCurrencyToCents(inputs.total),
    gas: parsePtBrCurrencyToCents(inputs.gas),
    syndic: parsePtBrCurrencyToCents(inputs.syndic),
    syndicShared: parsePtBrCurrencyToCents(inputs.syndicShared),
    syndicIndividual: parsePtBrCurrencyToCents(inputs.syndicIndividual),
    extra: parsePtBrCurrencyToCents(inputs.extra),
    reserve: parsePtBrCurrencyToCents(inputs.reserve),
    base: parsePtBrCurrencyToCents(inputs.base),
  };
}

/** Normalizes the explain payload: per-unit rows, component map, totals and consistency flags. */
export function buildExplainSummary(
  explainData: ExplainPayload | null | undefined,
  gasUnitPrice: string,
  gasReadings: GasReading[],
): ExplainSummary | null {
  if (!explainData) return null;
  const totals = explainData.totals;
  const components = explainData.components;
  const units = Array.isArray(explainData.units) ? explainData.units : [];

  const normalizedUnits = units.map((unit, index) => {
    const row = unit as Record<string, unknown>;
    const rowTotal =
      getFirstNumericValue(row, ["totalCents", "amountCents", "grandTotalCents"]) ??
      getFirstNumericValue(row, ["total", "amount"]) ??
      0;
    const base =
      getFirstNumericValue(row, [
        "equalShareCents",
        "expenseEqualCents",
        "baseCents",
        "despesasPrevistasCents",
      ]) ??
      getNumericBySubstring(row, ["equalShare", "base", "despesas"]) ??
      0;
    const syndic =
      getFirstNumericValue(row, [
        "fractionShareCents",
        "expenseFractionCents",
        "syndicCents",
        "rateioSindicoCents",
      ]) ??
      getNumericBySubstring(row, ["fraction", "syndic", "sindico", "rateio"]) ??
      0;
    const extraFromBackend =
      getFirstNumericValue(row, [
        "extraFeeApplied",
        "extraFeeCents",
        "taxaExtraCents",
        "recurringEqualCents",
      ]) ??
      getNumericBySubstring(row, ["extraFee", "taxaExtra"]);
    const extra = extraFromBackend ?? 0;

    const reserveFromBackend =
      getFirstNumericValue(row, [
        "reserveFundApplied",
        "reserveFundCents",
        "reserveFundPerUnitCents",
        "reserveFundPerUnitApplied",
        "reserveFundPerUnitAppliedCents",
        "fundoReservaCents",
        "fundoReservaApplied",
        "fundoReservaPerUnitCents",
        "recurringFractionCents",
      ]) ??
      getNumericBySubstring(row, ["reserveFund", "fundoReserva", "reserve"]);
    const reserve = reserveFromBackend ?? 0;

    const gasFromBackend =
      getFirstNumericValue(row, ["gasCents", "gasTotalCents", "gas"]) ??
      getNumericBySubstring(row, ["gas"]);

    const unitId = getFirstStringValue(row, ["residentUnitId", "unitId", "id"]) ?? `unit-${index}`;
    const unitLabel =
      getFirstStringValue(row, ["unit", "residentUnit", "apartment", "unitName"]) ??
      `Unidade ${index + 1}`;
    const gasPriceCents = parsePtBrCurrencyToCents(gasUnitPrice);
    const labelToken = normalizeUnitToken(unitLabel);
    const reading = gasReadings.find((r) => {
      if (r.residentUnitId === unitId) return true;
      const readingToken = normalizeUnitToken(r.unit);
      return !!labelToken && !!readingToken && (readingToken.includes(labelToken) || labelToken.includes(readingToken));
    });
    let gasLocal: number | null = null;
    if (typeof gasPriceCents === "number" && reading) {
      const currentReading = parseGasReadingFromUi(reading.currentReading);
      if (typeof currentReading === "number" && reading.previousReading !== null) {
        const consumptionM3 = currentReading - reading.previousReading;
        if (consumptionM3 > 0) {
          gasLocal = Math.round(consumptionM3 * gasPriceCents);
        }
      }
    }
    const gas =
      typeof gasFromBackend === "number" && gasFromBackend > 0
        ? gasFromBackend
        : gasLocal ?? gasFromBackend ?? 0;

    return {
      id: unitId,
      unitLabel,
      idealFraction:
        getFirstNumericValue(row, ["idealFraction", "fraction", "fractionIdeal"]) ??
        getFirstNumericValue(row, ["ideal_fraction"]) ??
        null,
      base,
      syndic,
      extra,
      extraIsLocal: extraFromBackend === null,
      reserve,
      reserveIsLocal: reserveFromBackend === null,
      gas,
      gasIsLocal: !(typeof gasFromBackend === "number" && gasFromBackend > 0),
      total: rowTotal,
    };
  });

  const unitBreakdownTotals = normalizedUnits.reduce(
    (acc, row) => {
      acc.base += row.base;
      acc.syndic += row.syndic;
      acc.extra += row.extra;
      acc.reserve += row.reserve;
      acc.gas += row.gas;
      acc.total += row.total;
      return acc;
    },
    { base: 0, syndic: 0, extra: 0, reserve: 0, gas: 0, total: 0 },
  );

  const totalCents =
    getFirstNumericValue(totals, ["totalCents", "grandTotalCents", "overallTotalCents"]) ??
    unitBreakdownTotals.total;
  const unitsTotalCents = unitBreakdownTotals.total;
  const componentsTotalCents =
    getFirstNumericValue(totals, ["componentsTotalCents"]) ??
    getFirstNumericValue(components, ["expenseGrandTotalCents", "grandTotalCents"]) ??
    unitBreakdownTotals.total;
  const explicitDifference =
    getFirstNumericValue(totals, ["differenceCents", "reconciliationDifferenceCents"]) ??
    (typeof totalCents === "number" ? totalCents - unitsTotalCents : null);

  const backendComponentMap = {
    base:
      getFirstNumericValue(components, ["expenseEqualCents", "equalCents", "despesasPrevistasCents"]) ??
      getNumericBySubstring(components, ["equalShare", "base", "despesas"]),
    syndic:
      getFirstNumericValue(components, ["expenseFractionCents", "fractionCents", "syndicCents"]) ??
      getNumericBySubstring(components, ["fraction", "syndic", "sindico"]),
    extra:
      getFirstNumericValue(components, [
        "recurringEqualCents",
        "taxaExtraCents",
        "extraFeeCents",
        "extraFeeTotalCents",
      ]) ??
      getNumericBySubstring(components, ["extraFee", "taxaExtra"]),
    reserve:
      getFirstNumericValue(components, [
        "recurringFractionCents",
        "reserveFundCents",
        "reserveFundPerUnitCents",
        "reserveFundTotalCents",
        "fundoReservaCents",
        "fundoReservaTotalCents",
      ]) ??
      getNumericBySubstring(components, ["reserveFund", "fundoReserva", "reserve"]),
    gas:
      getFirstNumericValue(components, ["gasTotalCents", "gasCents"]) ??
      getNumericBySubstring(components, ["gas"]),
  };

  const pickConsistentComponent = (backendValue: number | null, unitValue: number): number => {
    if (typeof backendValue !== "number") return unitValue;
    // Se backend divergir da soma das unidades, prioriza as unidades para não exibir números contraditórios.
    if (Math.abs(backendValue - unitValue) > 1) return unitValue;
    return backendValue;
  };

  const componentMap = {
    base: pickConsistentComponent(backendComponentMap.base, unitBreakdownTotals.base),
    syndic: pickConsistentComponent(backendComponentMap.syndic, unitBreakdownTotals.syndic),
    extra: pickConsistentComponent(backendComponentMap.extra, unitBreakdownTotals.extra),
    reserve: pickConsistentComponent(backendComponentMap.reserve, unitBreakdownTotals.reserve),
    gas: pickConsistentComponent(backendComponentMap.gas, unitBreakdownTotals.gas),
  };

  const missingFromBackend: string[] = [];
  if (normalizedUnits.length > 0) {
    if (normalizedUnits[0].extraIsLocal) missingFromBackend.push("Taxa Extra");
    if (normalizedUnits[0].reserveIsLocal) missingFromBackend.push("Fundo de Reserva");
    if (normalizedUnits[0].gasIsLocal) missingFromBackend.push("Gás");
    if (
      typeof backendComponentMap.extra === "number" &&
      Math.abs(backendComponentMap.extra - unitBreakdownTotals.extra) > 1
    ) {
      missingFromBackend.push("Totais de Taxa Extra inconsistentes");
    }
    if (
      typeof backendComponentMap.reserve === "number" &&
      Math.abs(backendComponentMap.reserve - unitBreakdownTotals.reserve) > 1
    ) {
      missingFromBackend.push("Totais de Fundo de Reserva inconsistentes");
    }
  }

  return {
    totalCents,
    unitsTotalCents: unitBreakdownTotals.total,
    componentsTotalCents,
    explicitDifference,
    componentMap,
    missingFromBackend,
    warnings: explainData.warnings ?? [],
    unallocatedLines: Array.isArray(explainData.unallocatedLines) ? explainData.unallocatedLines : [],
    units: normalizedUnits,
    gasFromEventsCalendarMonth: explainData.gasFromEventsCalendarMonth ?? null,
  };
}

export interface SyndicValidationResult {
  enabled: true;
  blocking: boolean;
  equalRuleDiffersFromBackend: boolean;
  backendSyndicTotalCents: number;
  perUnit: number;
  expectedTotal: number;
  mismatches: ExplainNormalizedUnit[];
  expectedByUnit: Record<string, number>;
  totalDiff: number;
  message: string;
}

/**
 * Validación de «rateio síndico» con partes iguais: reparte el total pactuado
 * (o R$ 600 por defecto) entre las unidades ordenadas por label, suma el bono
 * individual de la unidad seleccionada y compara contra el backend.
 */
export function buildSyndicValidation(
  explainSummary: ExplainSummary | null,
  sharedParsed: number | null,
  individualParsed: number | null,
  selectedUnitRaw: string,
): SyndicValidationResult | null {
  if (!explainSummary) return null;
  const units = explainSummary.units;
  if (!units || units.length === 0) return null;
  const shared =
    typeof sharedParsed === "number" && sharedParsed > 0
      ? sharedParsed
      : DEFAULT_SYNDIC_SHARED_TOTAL_CENTS;
  const individual = typeof individualParsed === "number" ? individualParsed : 0;
  const selectedUnit = selectedUnitRaw.trim().toLowerCase();
  const equalPartByUnit = syndicSharedEqualPartsByUnitId(shared, units);
  const expectedByUnit: Record<string, number> = {};
  for (const row of units) {
    const rowKey = `${row.unitLabel} ${row.id}`.toLowerCase();
    const bonus = selectedUnit && rowKey.includes(selectedUnit) ? individual : 0;
    expectedByUnit[row.id] = (equalPartByUnit[row.id] ?? Math.floor(shared / units.length)) + bonus;
  }
  const perUnit = units.length > 0 ? shared / units.length : 0;
  const backendSyndicTotal =
    typeof explainSummary.componentMap.syndic === "number"
      ? explainSummary.componentMap.syndic
      : units.reduce((acc, row) => acc + row.syndic, 0);
  const mismatches = units.filter((row) => {
    const expected = expectedByUnit[row.id];
    return Math.abs((row.syndic ?? 0) - expected) > 1;
  });
  const expectedTotal = shared + individual;
  const totalDiff = Math.abs(backendSyndicTotal - expectedTotal);
  const equalRuleDiffersFromBackend = mismatches.length > 0 || totalDiff > 1;
  return {
    enabled: true,
    blocking: false,
    equalRuleDiffersFromBackend,
    backendSyndicTotalCents: backendSyndicTotal,
    perUnit,
    expectedTotal,
    mismatches,
    expectedByUnit,
    totalDiff,
    message: equalRuleDiffersFromBackend
      ? `Informação (é normal se a API só fracionar despesas no JSON): nos totais do explain vem ${formatCentsToPtBr(backendSyndicTotal)} como «síndico». Esta tabela aplica já «partes iguais»: total na coluna = ${formatCentsToPtBr(expectedTotal)}.`
      : "OK: o backend e as partes iguais coincidem no síndico total.",
  };
}

/**
 * Total da coluna «Rateio síndico» exibível no comparador: com partes iguais
 * coincide com o total definido em `syndicValidation.expectedTotal`.
 */
export function buildExplainSyndicComparableCents(
  syndicValidation: SyndicValidationResult | null,
): number | undefined {
  if (!syndicValidation) return undefined;
  const map = syndicValidation.expectedByUnit ?? {};
  if (Object.keys(map).length === 0) return undefined;
  const t = syndicValidation.expectedTotal;
  return typeof t === "number" && Number.isFinite(t) ? t : undefined;
}

/** Soma da coluna «Crédito» tal como aparece na tabela (≠ soma dos `total` brutos da API quando recompomos síndico/gás no cliente). */
export function buildDisplayedCreditTotal(
  explainSummary: ExplainSummary | null,
  syndicValidation: SyndicValidationResult | null,
): number | null {
  if (!explainSummary) return null;
  const useEqualSyndicRecompute = syndicValidation?.enabled === true;

  return explainSummary.units.reduce((sum, row) => {
    if (useEqualSyndicRecompute) {
      const displaySyndic = syndicValidation!.expectedByUnit[row.id] ?? row.syndic;
      return sum + row.base + displaySyndic + row.extra + row.reserve + row.gas;
    }
    return sum + row.total;
  }, 0);
}

/** Diferencia «por cuadrar»: total backend menos crédito mostrado. */
export function computeQuadraturaDifference(
  explainSummary: ExplainSummary | null,
  displayedCreditTotal: number | null,
): number | null {
  if (!explainSummary || displayedCreditTotal === null) return null;
  if (typeof explainSummary.totalCents !== "number") return explainSummary.explicitDifference ?? null;
  return explainSummary.totalCents - displayedCreditTotal;
}

/** Líneas de insights del comparador (IA «local»): cuadratura + desviaciones por componente > R$ 1,00. */
export function buildAiInsights(
  expectedCents: ExpectedCents,
  explainSummary: ExplainSummary | null,
  quadraturaDifference: number | null,
  syndicComparableCents: number | undefined,
): string[] {
  if (!explainSummary) return [];
  const lines: string[] = [];
  const quad =
    typeof quadraturaDifference === "number"
      ? quadraturaDifference
      : explainSummary.explicitDifference;
  if (typeof quad === "number") {
    if (Math.abs(quad) <= 1) {
      lines.push(
        "Quadratura automática OK: o total do backend fecha com a soma da coluna Crédito exibida na tabela.",
      );
    } else {
      lines.push(
        `Atenção: diferença de ${formatCentsToPtBr(quad)} entre total do backend e soma da coluna Crédito (valores visíveis na validação).`,
      );
    }
  }
  const comparePairs: Array<{ key: ExpectedCentsKey; label: string }> = [
    { key: "total", label: "Total geral" },
    { key: "gas", label: "Gás" },
    { key: "syndic", label: "Síndico/Fração" },
    { key: "extra", label: "Taxa extra" },
    { key: "reserve", label: "Fundo de reserva" },
    { key: "base", label: "Base EQUAL" },
  ];
  const syndicComparable =
    typeof syndicComparableCents === "number"
      ? syndicComparableCents
      : explainSummary.componentMap.syndic;
  const realMap = {
    total: explainSummary.totalCents,
    gas: explainSummary.componentMap.gas,
    syndic: syndicComparable,
    extra: explainSummary.componentMap.extra,
    reserve: explainSummary.componentMap.reserve,
    base: explainSummary.componentMap.base,
  };
  for (const item of comparePairs) {
    const expected = expectedCents[item.key];
    const actual = realMap[item.key];
    if (typeof expected === "number" && typeof actual === "number") {
      const delta = actual - expected;
      if (Math.abs(delta) > 100) {
        lines.push(`${item.label}: diferença de ${formatCentsToPtBr(delta)} vs objetivo informado.`);
      }
    }
  }
  if ((explainSummary.warnings?.length ?? 0) > 0) {
    lines.push("Existem avisos de alocação no backend; revise a seção de avisos/não alocados.");
  }
  if (lines.length === 0) {
    lines.push("Sem divergências óbvias com os dados preenchidos no comparador.");
  }
  return lines;
}