import { useQuery } from "@tanstack/react-query";
import { authFetchRaw } from "../utils/authFetch";
import {
  API_EXPENSE_TYPES,
  parseListResponse,
  readCachedExpenseTypes,
} from "../utils/catalogCache";
import { loadMonthBillingParams } from "../utils/billingPolicyService";
import { findLatestMonthWithExpenseActivity } from "../utils/defaultAccountingMonth";
import { fetchExistingGasPriceCents } from "../utils/fetchExistingGasPriceCents";
import {
  formatGasReadingForUi,
  getGasPeriodsForTargetMonth,
} from "../utils/gasPeriods";
import {
  billingParamsQueryKey,
  expenseTypesQueryKey,
  gasPriceQueryKey,
  gasReadingsQueryKey,
  latestExpenseMonthQueryKey,
} from "./queryKeys";
import type { ExpenseType, GasReading, ResidentUnit } from "../types";

/** `YYYY-MM` key for a billing month, used to scope readings/params queries. */
function monthKey(target: Date): string {
  return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, "0")}`;
}

async function fetchGasPriceCents(): Promise<number | null> {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("Authentication token not found.");
  }
  // `fetchExistingGasPriceCents` already treats 404/invalid bodies as null
  // ("price not defined yet"), which the page renders as an empty input.
  return fetchExistingGasPriceCents(token);
}

/**
 * Expense types for the MonthlyExpensesTable catalog, seeded from the cache
 * written by the bank-statement import flow so the table never blanks out on
 * a cold start (same convention as `useExpenses`).
 */
async function fetchExpenseTypes(): Promise<ExpenseType[]> {
  const response = await authFetchRaw(API_EXPENSE_TYPES);
  if (response.ok) {
    const list = parseListResponse<ExpenseType>(await response.json());
    if (list.length > 0) return list;
  }
  return readCachedExpenseTypes<ExpenseType>();
}

/** One meter reading; any non-OK status (incl. 404) means "no record yet". */
async function fetchReadingCents(
  unitId: string,
  year: number,
  month: number,
): Promise<number | null> {
  const response = await authFetchRaw(
    `/api/v1/gas/resident-units/${unitId}/reading/${year}/${month}`,
  );
  if (!response.ok) return null;
  const data = (await response.json()) as { reading?: unknown };
  const reading = data.reading;
  return typeof reading === "number" && Number.isFinite(reading)
    ? reading
    : null;
}

async function fetchGasReadingsForMonth(
  residentUnits: ResidentUnit[],
  targetMonth: Date,
): Promise<GasReading[]> {
  const {
    previousReadingYear,
    previousReadingMonth,
    currentReadingYear,
    currentReadingMonth,
  } = getGasPeriodsForTargetMonth(targetMonth);

  return Promise.all(
    residentUnits.map(async (unit) => {
      const [previousReading, currentReading] = await Promise.all([
        fetchReadingCents(unit.id, previousReadingYear, previousReadingMonth),
        fetchReadingCents(unit.id, currentReadingYear, currentReadingMonth),
      ]);
      return {
        residentUnitId: unit.id,
        unit: unit.unit,
        previousReading,
        currentReading: formatGasReadingForUi(currentReading),
      };
    }),
  );
}

/**
 * Server state for the Slips (boletos) page data layer.
 *
 * - `useGasPrice`: effective gas price in cents; null when never defined.
 * - `useExpenseTypes`: catalog for the monthly expenses table, cache-seeded.
 * - `useGasReadingsForMonth`: previous/current meter reading per resident
 *   unit for the billing month (404 readings stay null/empty, never faked).
 * - `useBillingParams`: resolved month convention values (API with local
 *   fallback), scoped per `YYYY-MM`.
 * - `useLatestExpenseMonth`: most recent month with expense activity, used
 *   to pick the default billing month on first load.
 */
export function useGasPrice() {
  const query = useQuery({
    queryKey: gasPriceQueryKey,
    queryFn: fetchGasPriceCents,
  });

  return {
    gasPricePerM3Cents: query.data ?? null,
    isLoading: query.isLoading,
    // Pages consume `error` as a display string (legacy `pageError` shape).
    error: query.error?.message ?? null,
  };
}

export function useExpenseTypes() {
  const query = useQuery({
    queryKey: expenseTypesQueryKey,
    queryFn: fetchExpenseTypes,
    initialData: () => readCachedExpenseTypes<ExpenseType>(),
  });

  return {
    expenseTypes: query.data ?? [],
    // Cache seeding means there is always "some" data on first render, so
    // `isLoading` must also cover the background fetch that settles the list.
    isLoading: query.isPending || query.isFetching,
  };
}

export function useGasReadingsForMonth(
  residentUnits: ResidentUnit[],
  targetMonth: Date | null,
) {
  const query = useQuery({
    queryKey: [...gasReadingsQueryKey, targetMonth ? monthKey(targetMonth) : null],
    queryFn: () =>
      fetchGasReadingsForMonth(residentUnits, targetMonth as Date),
    enabled: residentUnits.length > 0 && targetMonth !== null,
  });

  return {
    gasReadings: query.data ?? [],
    isLoading: query.isLoading,
  };
}

export function useBillingParams(ym: string | null) {
  const query = useQuery({
    queryKey: [...billingParamsQueryKey, ym],
    queryFn: () => loadMonthBillingParams(ym as string),
    enabled: ym !== null,
  });

  return {
    billingParams: query.data ?? null,
    isLoading: query.isLoading,
  };
}

export function useLatestExpenseMonth() {
  const query = useQuery({
    queryKey: latestExpenseMonthQueryKey,
    queryFn: async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("Authentication token not found.");
      }
      return findLatestMonthWithExpenseActivity(token);
    },
  });

  return {
    latestExpenseMonth: query.data ?? null,
    isLoading: query.isLoading,
  };
}