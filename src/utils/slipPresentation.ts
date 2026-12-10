/**
 * Pure presentation helpers for the Slips module, extracted 1:1 from
 * `src/pages/Slips.tsx` (visual-refresh fase 3). Semantics are preserved
 * exactly — the page remains the source of truth; this file only de-duplicates
 * logic so it can be unit-tested.
 */

/** Total pactuado de «rateio síndico» a repartir (Matisse / partes iguais = R$ 600). Não usar o campo «objetivo síndico» aqui — costuma guardar outros totais da previsão. */
export const DEFAULT_SYNDIC_SHARED_TOTAL_CENTS = 60000;

/** Parses "1.234,56" / "1234,56" / "1234" into integer cents (null when invalid). */
export function parsePtBrCurrencyToCents(raw: string): number | null {
  const t = raw.trim();
  if (!t) return null;
  const sanitized = t.replace(/[^0-9.,]/g, "");
  if (!sanitized) return null;
  const normalized = sanitized.replace(/\./g, "").replace(",", ".");
  const n = Number(normalized);
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100);
}

/** Like {@link parsePtBrCurrencyToCents} but throws a pt-BR error when invalid. */
export function parseRequiredCurrencyToCents(raw: string, label: string): number {
  const parsed = parsePtBrCurrencyToCents(raw);
  if (parsed === null) {
    throw new Error(`Valor inválido em "${label}". Use formato como 250,00.`);
  }
  return parsed;
}

/** "12345" -> "123,45" (plain decimal, no currency symbol). */
export function formatReaisFromCents(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** "12345" -> "R$ 123,45"; non-number/non-finite -> "—". */
export function formatCentsToPtBr(cents: number | null | undefined): string {
  if (typeof cents !== "number" || !Number.isFinite(cents)) return "—";
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Slip-row amount formatting: identical BRL currency formatting with the "—" fallback. */
export function formatSlipAmount(amount: number | null | undefined): string {
  if (typeof amount !== "number" || !Number.isFinite(amount)) return "—";
  return (amount / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** "2026-03-15" -> localized pt-BR date; empty -> "—"; invalid -> raw string. */
export function formatIsoDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("pt-BR");
}

/** Removes accents and non-alphanumerics for stable unit matching. */
export function normalizeUnitToken(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/** Returns the first finite numeric value among `source[keys]`, else null. */
export function getFirstNumericValue(
  source: Record<string, unknown> | undefined,
  keys: string[],
): number | null {
  if (!source) return null;
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() !== "") {
      const n = Number(value);
      if (Number.isFinite(n)) return n;
    }
  }
  return null;
}

/** Returns the first numeric value found under a key containing any of `substrings`, else null. */
export function getNumericBySubstring(
  source: Record<string, unknown> | undefined,
  substrings: string[],
): number | null {
  if (!source) return null;
  const lowKeys = Object.keys(source);
  for (const sub of substrings) {
    const s = sub.toLowerCase();
    for (const key of lowKeys) {
      if (!key.toLowerCase().includes(s)) continue;
      const value = source[key];
      if (typeof value === "number" && Number.isFinite(value)) return value;
      if (typeof value === "string") {
        const n = Number(value);
        if (Number.isFinite(n)) return n;
      }
    }
  }
  return null;
}

/** Returns the first non-empty trimmed string among `source[keys]`, else null. */
export function getFirstStringValue(
  source: Record<string, unknown> | undefined,
  keys: string[],
): string | null {
  if (!source) return null;
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim() !== "") return value.trim();
  }
  return null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Recursively collects UUID strings (bare strings, or values under id/slip-ish keys) into `bucket`. */
export function collectUuidCandidates(value: unknown, bucket: Set<string>): void {
  if (typeof value === "string") {
    if (UUID_RE.test(value)) bucket.add(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectUuidCandidates(item, bucket);
    return;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (
        typeof v === "string" &&
        UUID_RE.test(v) &&
        (k.toLowerCase().includes("id") || k.toLowerCase().includes("slip"))
      ) {
        bucket.add(v);
      } else {
        collectUuidCandidates(v, bucket);
      }
    }
  }
}

/**
 * Divide `totalCents` inteiro igualmente pelo número de unidades (ordena por `unitLabel`
 * para repartir o resto de forma estável; o resto vai às primeiras unidades da ordem).
 */
export function syndicSharedEqualPartsByUnitId(
  totalCents: number,
  unitRows: Array<{ id: string; unitLabel: string }>,
): Record<string, number> {
  const ordered = [...unitRows].sort((a, b) => {
    const c = a.unitLabel.localeCompare(b.unitLabel, "pt-BR");
    return c !== 0 ? c : String(a.id).localeCompare(String(b.id));
  });
  const n = ordered.length;
  if (n <= 0) return {};
  const baseEach = Math.floor(totalCents / n);
  const remainder = totalCents - baseEach * n;
  const byId: Record<string, number> = {};
  ordered.forEach((row, idx) => {
    byId[row.id] = baseEach + (idx < remainder ? 1 : 0);
  });
  return byId;
}