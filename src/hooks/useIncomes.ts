import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authFetchRaw } from "../utils/authFetch";
import {
  API_INCOME_TYPES,
  CATALOG_STORAGE_KEYS,
  parseListResponse,
  readCachedIncomeTypes,
} from "../utils/catalogCache";
import {
  extractIncomeRows,
  normalizeIncomeRow,
  yearMonthFromDateField,
  type Income,
  type IncomeType,
  type ResidentUnit,
} from "../utils/incomes";

export const incomesQueryKey = ["incomes"] as const;
export const residentUnitsQueryKey = ["resident-units"] as const;
export const incomeTypesQueryKey = ["income-types"] as const;
/**
 * Lightweight account list used by the "Novo Ingresso" modal dropdown.
 * Kept separate from `accountsQueryKey` (useAccounts) so the two pages never
 * share cache entries with different shapes (plain list vs. list+balances).
 */
export const accountOptionsQueryKey = ["account-options"] as const;

interface AccountOption {
  id: string;
  name: string;
}

async function fetchResidentUnits(): Promise<ResidentUnit[]> {
  const response = await authFetchRaw("/api/v1/resident-unit/actives");
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  return parseListResponse<ResidentUnit>(await response.json());
}

/**
 * Fetches income types and mirrors the list into localStorage so the modal
 * catalog survives offline reloads. On failure the cached copy is used.
 */
async function fetchIncomeTypes(): Promise<IncomeType[]> {
  const response = await authFetchRaw(API_INCOME_TYPES);
  if (response.ok) {
    const list = parseListResponse<IncomeType>(await response.json());
    try {
      localStorage.setItem(
        CATALOG_STORAGE_KEYS.incomeTypes,
        JSON.stringify(list),
      );
    } catch {
      // Storage unavailable — the cache mirror is best-effort.
    }
    return list;
  }
  const cached = readCachedIncomeTypes<IncomeType>();
  if (cached.length > 0) return cached;
  throw new Error(`HTTP error! status: ${response.status}`);
}

async function fetchAccountOptions(): Promise<AccountOption[]> {
  const response = await authFetchRaw("/api/v1/accounts");
  if (!response.ok) return [];
  const data = await response.json();
  const list = data?.accounts ?? data ?? [];
  return Array.isArray(list) ? list : [];
}

/**
 * Fetches raw income rows for the selected period.
 *
 * Tries the date-range endpoint first; a 404 there means the endpoint does not
 * exist, so it falls through to the general endpoint (legacy behaviour). A 404
 * on the general endpoint yields an empty list instead of an error.
 */
async function fetchRawIncomes(
  period: string,
): Promise<Record<string, unknown>[]> {
  const [yearRaw, monthRaw] = period.split("-");
  const year = Number(yearRaw);
  const month = Number(monthRaw);

  let response: Response | null = null;
  if (year && month) {
    try {
      const rangeResp = await authFetchRaw(
        `/api/v1/incomes/date-range/${year}/${month}`,
      );
      if (rangeResp.ok || rangeResp.status !== 404) {
        response = rangeResp;
      }
    } catch {
      // Network failure on the range endpoint — fall through to the general one.
    }
  }

  if (!response) {
    response = await authFetchRaw("/api/v1/incomes");
  }

  if (response.status === 404) {
    // Endpoint not found — legacy behaviour shows an empty list.
    return [];
  }
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return extractIncomeRows(await response.json());
}

/**
 * Server state for the Incomes page (ARCHITECTURE.md §3).
 *
 * - One query per catalog resource (resident units, income types, account
 *   options) plus the period-scoped incomes query.
 * - Raw rows are normalized against the income-types map, so rows whose type
 *   arrives later are re-normalized automatically (same as the legacy page).
 * - `filteredIncomes` applies the client-side year/month filter on top of the
 *   API response (the general endpoint returns every period).
 * - `refreshIncomes` invalidates every cached period after a new income is
 *   added through the modal.
 */
export function useIncomes(period: string) {
  const queryClient = useQueryClient();

  const residentUnitsQuery = useQuery({
    queryKey: residentUnitsQueryKey,
    queryFn: fetchResidentUnits,
  });

  const incomeTypesQuery = useQuery({
    queryKey: incomeTypesQueryKey,
    queryFn: fetchIncomeTypes,
    initialData: () => readCachedIncomeTypes<IncomeType>(),
  });

  const accountsQuery = useQuery({
    queryKey: accountOptionsQueryKey,
    queryFn: fetchAccountOptions,
  });

  const incomesQuery = useQuery({
    queryKey: [...incomesQueryKey, period],
    queryFn: () => fetchRawIncomes(period),
  });

  const incomeTypesById = useMemo(() => {
    const map = new Map<string, IncomeType>();
    for (const type of incomeTypesQuery.data ?? []) {
      map.set(type.id, type);
    }
    return map;
  }, [incomeTypesQuery.data]);

  const incomes = useMemo<Income[]>(
    () =>
      (incomesQuery.data ?? [])
        .map((row) => normalizeIncomeRow(row, incomeTypesById))
        .filter((income): income is Income => income !== null),
    [incomesQuery.data, incomeTypesById],
  );

  const filteredIncomes = useMemo(() => {
    const [year, month] = period.split("-");
    if (!year || !month) return incomes;
    return incomes.filter((income) => {
      const ym =
        yearMonthFromDateField(income.dueDate) ??
        (income.paidAt ? yearMonthFromDateField(income.paidAt) : null);
      if (!ym) return false;
      return ym.y === year && ym.m === month;
    });
  }, [incomes, period]);

  const refreshIncomes = () =>
    queryClient.invalidateQueries({ queryKey: incomesQueryKey });

  return {
    incomes,
    filteredIncomes,
    residentUnits: residentUnitsQuery.data ?? [],
    incomeTypes: incomeTypesQuery.data ?? [],
    accounts: accountsQuery.data ?? [],
    isLoading: incomesQuery.isPending,
    error: incomesQuery.error,
    refreshIncomes,
  };
}