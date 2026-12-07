/**
 * Accounting-period helpers shared by every period-scoped page
 * (Ingressos, Despesas, Previsão...). Kept out of the domain utils so pages do
 * not have to import period math from an unrelated feature module.
 */

const MONTH_NAMES_PT = [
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

/** `2026-01` -> `janeiro de 2026`; unparseable input is returned verbatim. */
export function formatPeriodLabel(period: string): string {
  const [year, month] = period.split("-");
  if (!year || !month) return period;
  const monthIndex = Number(month) - 1;
  if (monthIndex < 0 || monthIndex > 11) return period;
  return `${MONTH_NAMES_PT[monthIndex]} de ${year}`;
}

/**
 * `YYYY-MM` values walking backwards from the current month, most recent first.
 * Used to fill the «Mês/Ano» selector.
 */
export function buildPeriodOptions(count: number): string[] {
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
}

/** `YYYY-MM` of the previous calendar month (accounting flows default to it). */
export function getInitialPeriod(): string {
  const now = new Date();
  now.setMonth(now.getMonth() - 1);
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${now.getFullYear()}-${month}`;
}