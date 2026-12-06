export function formatDateDMY(
  value: string | Date | null | undefined,
  fallback = "N/A"
): string {
  if (!value) return fallback;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Formats a date-only ISO string (YYYY-MM-DD) as pt-BR (DD/MM/YYYY) without
 * timezone drift. Returns the fallback for malformed input.
 */
export function formatDateBr(isoDate: string, fallback = "—"): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return fallback;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/**
 * Whole days elapsed since a YYYY-MM-DD due date (0 when not yet due).
 */
export function daysOverdue(dueDate: string): number {
  const due = new Date(dueDate + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.max(0, Math.floor((now.getTime() - due.getTime()) / 86400000));
}

