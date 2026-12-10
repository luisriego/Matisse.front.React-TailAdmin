import { fetchUnitsMissingBaselineGas, parseYm } from "./gasBaselineSetup";
import { GAS_BASELINE_REFERENCE_YM_KEY } from "./gasBaselineReference";

/**
 * Retrocede desde startYm até encontrar um mês em que todas as unidades já tenham leitura.
 * Evita pedir de novo "contadores iniciais" quando o armazenamento local aponta para um mês
 * diferente do período já gravado no servidor (ex.: leituras em 2025-12 mas picker em 2026-01).
 */
export async function findYmWhereAllUnitsHaveReading<T extends { id: string; unit: string }>(
  units: T[],
  token: string,
  startYm: string,
  maxMonthsBack = 48,
): Promise<string | null> {
  if (units.length === 0) return null;
  const parsed = parseYm(startYm);
  if (!parsed) return null;
  let y = parsed.year;
  let m = parsed.month;
  for (let i = 0; i < maxMonthsBack; i++) {
    const missing = await fetchUnitsMissingBaselineGas(units, token, y, m);
    if (missing.length === 0) {
      return `${y}-${String(m).padStart(2, "0")}`;
    }
    m -= 1;
    if (m < 1) {
      m = 12;
      y -= 1;
    }
  }
  return null;
}

/**
 * Decide o estado do gate de gás base: `complete` quando existe um mês com leitura
 * em todas as unidades (grava-o em localStorage), ou `needsInput` com a lista de
 * unidades sem contador inicial no mês preferido.
 */
export async function resolveBaselineGasGate<T extends { id: string; unit: string }>(
  units: T[],
  token: string,
  preferredYm: string,
): Promise<
  | { kind: "complete"; ym: string }
  | { kind: "needsInput"; ym: string; missing: T[] }
> {
  if (units.length === 0) {
    return { kind: "needsInput", ym: preferredYm, missing: [] };
  }
  const completeYm = await findYmWhereAllUnitsHaveReading(units, token, preferredYm);
  if (completeYm) {
    localStorage.setItem(GAS_BASELINE_REFERENCE_YM_KEY, completeYm);
    return { kind: "complete", ym: completeYm };
  }
  const p = parseYm(preferredYm);
  const missing = p ? await fetchUnitsMissingBaselineGas(units, token, p.year, p.month) : [];
  return { kind: "needsInput", ym: preferredYm, missing };
}