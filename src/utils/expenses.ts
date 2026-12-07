import { pickDateString, pickString } from "./apiRows";
import type { Expense, ExpenseType, ResidentUnit } from "../types";

/**
 * Period-scoped expense list endpoint (`/api/v1/expenses/date-range/:year/:month`).
 * The route takes unpadded integers (e.g. `2026/1`), same convention as the
 * incomes date-range endpoint.
 */
export function expenseDateRangeUrl(period: string): string {
  const [year, month] = period.split("-");
  return `/api/v1/expenses/date-range/${Number(year)}/${Number(month)}`;
}

/**
 * Maps a raw row from the date-range endpoint onto the canonical `Expense`
 * shape. The backend nests the type (`row.type`) while the app expects
 * `expenseType`, wraps dates in `{ date }` objects, and mixes camelCase with
 * snake_case — this is the only place that knows about those quirks.
 *
 * Returns `null` for rows without an identifier so the caller can drop them.
 */
export function normalizeExpenseRow(
  row: Record<string, unknown>,
  typesById: Map<string, ExpenseType>,
): Expense | null {
  const id = pickString(row, ["id"]);
  if (!id) return null;

  const amountRaw = row.amount;
  const amount =
    typeof amountRaw === "number" && Number.isFinite(amountRaw)
      ? amountRaw
      : Number(amountRaw);

  const nestedType = row.type;
  let expenseType: ExpenseType;
  if (nestedType && typeof nestedType === "object") {
    const t = nestedType as Record<string, unknown>;
    expenseType = {
      id: pickString(t, ["id"]),
      name: pickString(t, ["name"]) || "Não especificado",
      distributionMethod: pickString(t, [
        "distributionMethod",
        "distribution_method",
      ]),
    };
  } else {
    const typeId = pickString(row, ["typeId", "type_id", "type"]);
    expenseType =
      (typeId ? typesById.get(typeId) : undefined) ?? {
        id: typeId,
        name: "Não especificado",
      };
  }

  const residentUnitId = pickString(row, ["residentUnitId", "resident_unit_id"]);
  const accountId = pickString(row, [
    "accountId",
    "account_id",
    "chartAccountId",
    "chart_account_id",
  ]);

  return {
    id,
    description: pickString(row, ["description", "memo"]),
    amount: Number.isFinite(amount) ? amount : 0,
    dueDate: pickDateString(row, ["dueDate", "due_date"]),
    paidAt: pickDateString(row, ["paidAt", "paid_at"]) || null,
    createdAt: pickDateString(row, ["createdAt", "created_at"]),
    residentUnitId: residentUnitId || null,
    expenseType,
    // The list endpoint does not expose the flag; the modal flow marks every
    // manually entered expense as predefined.
    hasPredefinedAmount: true,
    accountId: accountId || null,
  };
}

/** Unit label for a row; expenses without a unit are billed to «Geral». */
export function residentUnitLabel(
  expense: Expense,
  residentUnits: ResidentUnit[],
): string {
  const unit = residentUnits.find((u) => u.id === expense.residentUnitId);
  return unit ? unit.unit : "Geral";
}

/** Distribution method label, mirroring the legacy «N/A» placeholder. */
export function distributionMethodLabel(expense: Expense): string {
  return expense.expenseType?.distributionMethod || "N/A";
}