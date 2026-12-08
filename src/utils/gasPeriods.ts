/**
 * Gas consumption for a billing month is derived from two meter readings:
 * the current month's reading minus the previous month's. These helpers keep
 * that period math (and the pt-BR reading formatting) in one place so the
 * Slips page and its query hooks never disagree about which months they mean.
 */

export interface GasPeriods {
  previousReadingYear: number;
  previousReadingMonth: number;
  currentReadingYear: number;
  currentReadingMonth: number;
}

/** Previous/current reading years+months for a billing month (pt-BR, 1-based months). */
export function getGasPeriodsForTargetMonth(target: Date): GasPeriods {
  const previousReadingDate = new Date(target);
  previousReadingDate.setMonth(target.getMonth() - 1);
  const currentReadingDate = new Date(target);
  return {
    previousReadingYear: previousReadingDate.getFullYear(),
    previousReadingMonth: previousReadingDate.getMonth() + 1,
    currentReadingYear: currentReadingDate.getFullYear(),
    currentReadingMonth: currentReadingDate.getMonth() + 1,
  };
}

/** Formats a reading for the grid; a `null` from the API stays empty (never faked as 0 m³). */
export function formatGasReadingForUi(value: number | null): string {
  if (value === null) return "";
  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
}