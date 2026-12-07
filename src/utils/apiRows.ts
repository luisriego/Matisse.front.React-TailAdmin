import { parseLedgerSourceList } from "./buildAccountLedger";
import { parseListResponse } from "./catalogCache";

/**
 * The API returns list payloads in several shapes depending on the endpoint
 * (bare array, `{ data: [...] }`, `{ hydra:member: [...] }`, `{ accounts: [...] }`,
 * ...). Every list query funnels through this single tolerant extractor instead
 * of repeating the envelope dance per feature.
 */
export function extractApiRows(raw: unknown): Record<string, unknown>[] {
  const nested = parseLedgerSourceList(raw);
  if (nested.length > 0) return nested;
  return parseListResponse<Record<string, unknown>>(raw);
}

/**
 * Reads a text field trying several backend spellings (camelCase and
 * snake_case), returning `""` when none is present.
 */
export function pickString(
  row: Record<string, unknown>,
  keys: string[],
): string {
  for (const k of keys) {
    const value = row[k];
    if (typeof value === "string" && value.length > 0) return value;
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

/**
 * Reads a date field that may arrive as a plain string or as a
 * `{ date }` / `{ dateTime }` wrapper object, normalizing to `YYYY-MM-DD`.
 */
export function pickDateString(
  row: Record<string, unknown>,
  keys: string[],
): string {
  for (const k of keys) {
    const value = row[k];
    if (typeof value === "string" && value.length > 0) {
      return value.split(" ")[0] ?? value;
    }
    if (value && typeof value === "object") {
      const nested = value as Record<string, unknown>;
      const inner = pickString(nested, ["date", "dateTime"]);
      if (inner) return inner.split(" ")[0] ?? inner;
    }
  }
  return "";
}

/** `{ y: "2026", m: "01" }` for a `YYYY-MM-DD…` string, or `null`. */
export function yearMonthFromDateField(value: string): { y: string; m: string } | null {
  const match = /^(\d{4})-(\d{2})/.exec(value.trim());
  return match ? { y: match[1]!, m: match[2]! } : null;
}