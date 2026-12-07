import { parseLedgerSourceList } from "./buildAccountLedger";
import { isBankYieldBundleMemo } from "./ofxBankYieldMemo";
import { parseListResponse } from "./catalogCache";
import { formatDateDMY } from "./dateFormat";

export interface ResidentUnit {
  id: string;
  unit: string;
}

export interface IncomeType {
  id: string;
  name: string;
  code: string;
  description: string;
}

export interface Income {
  id: string;
  description: string;
  amount: number;
  dueDate: string;
  paidAt?: string | null;
  createdAt?: string;
  residentUnitId: string;
  type: IncomeType;
}

export function extractIncomeRows(raw: unknown): Record<string, unknown>[] {
  const nested = parseLedgerSourceList(raw);
  if (nested.length > 0) return nested;
  return parseListResponse<Record<string, unknown>>(raw);
}

export function pickString(
  row: Record<string, unknown>,
  keys: string[],
): string {
  for (const k of keys) {
    const v = row[k];
    if (v === undefined || v === null) continue;
    const s = String(v).trim();
    if (s !== "" && s !== "null") return s;
  }
  return "";
}

/** YYYY-MM del vencimiento (evita desvios de fuso con strings sólo-data). */
export function yearMonthFromDateField(
  raw: string,
): { y: string; m: string } | null {
  const trimmed = raw.trim();
  const isoDay = /^(\d{4})-(\d{2})(?:-\d{2})?/.exec(trimmed);
  if (isoDay) return { y: isoDay[1], m: isoDay[2] };
  const t = new Date(trimmed).getTime();
  if (Number.isNaN(t)) return null;
  const d = new Date(t);
  return {
    y: String(d.getUTCFullYear()),
    m: String(d.getUTCMonth() + 1).padStart(2, "0"),
  };
}

export function normalizeIncomeRow(
  row: Record<string, unknown>,
  typesById: Map<string, IncomeType>,
): Income | null {
  const id = pickString(row, ["id"]);
  if (!id) return null;
  const residentUnitId = pickString(row, ["residentUnitId", "resident_unit_id"]);
  const amountRaw = row.amount;
  const amount =
    typeof amountRaw === "number" && Number.isFinite(amountRaw)
      ? amountRaw
      : Number(amountRaw);
  if (!Number.isFinite(amount)) return null;

  const dueDate = pickString(row, ["dueDate", "due_date"]);
  const paidAtRaw = pickString(row, ["paidAt", "paid_at"]);
  const paidAt = paidAtRaw || null;
  const description = pickString(row, ["description", "memo"]) || "";

  const nestedType = row.type;
  let type: IncomeType;
  if (
    nestedType &&
    typeof nestedType === "object" &&
    nestedType !== null &&
    "id" in (nestedType as object)
  ) {
    const t = nestedType as Record<string, unknown>;
    type = {
      id: pickString(t, ["id"]) || "unknown",
      name: pickString(t, ["name"]) || "Não especificado",
      code: pickString(t, ["code"]) || "",
      description: pickString(t, ["description"]) || "",
    };
  } else {
    const typeId = pickString(row, ["typeId", "type_id"]);
    const found = typeId ? typesById.get(typeId) : undefined;
    type =
      found ?? {
        id: typeId || "?",
        name: "Não especificado",
        code: "",
        description: "",
      };
  }

  return {
    id,
    description,
    amount,
    dueDate: dueDate || paidAtRaw || "",
    paidAt,
    createdAt: pickString(row, ["createdAt", "created_at"]) || undefined,
    residentUnitId,
    type,
  };
}

export function sortIncomesByDueDateAsc(list: Income[]): Income[] {
  return [...list].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

const monthNamesPt = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export const getInitialPeriod = (): string => {
  const now = new Date();
  now.setMonth(now.getMonth() - 1);
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${now.getFullYear()}-${month}`;
};

export const formatPeriodLabel = (period: string): string => {
  const [year, month] = period.split("-");
  if (!year || !month) return period;
  const monthIndex = Number(month) - 1;
  if (monthIndex < 0 || monthIndex > 11) return period;
  return `${monthNamesPt[monthIndex]} de ${year}`;
};

export const buildPeriodOptions = (count: number): string[] => {
  const options: string[] = [];
  const cursor = new Date();
  cursor.setDate(1);
  for (let i = 0; i < count; i += 1) {
    const year = cursor.getFullYear();
    const month = String(cursor.getMonth() + 1).padStart(2, "0");
    options.push(`${year}-${month}`);
    cursor.setMonth(cursor.getMonth() - 1);
  }
  return options;
};

export const INCOMES_SELECTED_PERIOD_KEY = "ingressos.selectedPeriodYm";

export function resolveIncomesSelectedPeriod(): string {
  const valid = new Set(buildPeriodOptions(24));
  try {
    const raw = localStorage.getItem(INCOMES_SELECTED_PERIOD_KEY);
    if (raw && /^\d{4}-\d{2}$/.test(raw) && valid.has(raw)) return raw;
  } catch {
    // localStorage unavailable — fall back to the default period.
  }
  return getInitialPeriod();
}

export interface YieldBundleInfo {
  yieldBundleRows: Income[];
  singlesRows: Income[];
  yieldBundleTotalCents: number;
  yieldDueLabel: string;
  yieldBundleDescText: string;
  yieldUnitLabel: string;
}

/**
 * Splits incomes into the bank-yield bundle (grouped, expandable) and the
 * regular single rows, plus the pre-computed bundle display values.
 */
export function computeYieldBundle(
  filteredIncomes: Income[],
  residentUnits: ResidentUnit[],
): YieldBundleInfo {
  const unitDisplay = (inc: Income): string => {
    const unit = residentUnits.find((u) => u.id === inc.residentUnitId);
    return unit ? unit.unit : "Geral";
  };

  const bundle: Income[] = [];
  const singles: Income[] = [];
  for (const inc of filteredIncomes) {
    if (isBankYieldBundleMemo(inc.description)) bundle.push(inc);
    else singles.push(inc);
  }

  const yieldBundleRows = sortIncomesByDueDateAsc(bundle);
  const singlesRows = sortIncomesByDueDateAsc(singles);

  const yieldBundleTotalCents =
    yieldBundleRows.length > 0
      ? yieldBundleRows.reduce((sum, r) => sum + r.amount, 0)
      : 0;

  const yieldDueLabel =
    yieldBundleRows.length === 0
      ? ""
      : (() => {
          const a = yieldBundleRows[0]!;
          const b = yieldBundleRows[yieldBundleRows.length - 1]!;
          const da = formatDateDMY(a.dueDate);
          const db = formatDateDMY(b.dueDate);
          return da === db ? da : `${da} — ${db}`;
        })();

  const yieldBundleDescText = (() => {
    if (yieldBundleRows.length === 0) return "";
    const uniq = [
      ...new Set(
        yieldBundleRows.map((r) => r.description.trim()).filter(Boolean),
      ),
    ];
    if (uniq.length === 1) return uniq[0]!;
    if (uniq.length === 0) return "Rendimentos agrupados.";
    return uniq.slice(0, 2).join(" · ") + (uniq.length > 2 ? "…" : "");
  })();

  const yieldUnitsUniq = [...new Set(yieldBundleRows.map(unitDisplay))];
  const yieldUnitLabel =
    yieldUnitsUniq.length === 0
      ? "—"
      : yieldUnitsUniq.length === 1
        ? yieldUnitsUniq[0]!
        : "várias";

  return {
    yieldBundleRows,
    singlesRows,
    yieldBundleTotalCents,
    yieldDueLabel,
    yieldBundleDescText,
    yieldUnitLabel,
  };
}