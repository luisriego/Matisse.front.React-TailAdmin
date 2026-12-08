import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authFetchRaw } from "../utils/authFetch";
import {
  API_EXPENSE_TYPES,
  parseListResponse,
  readCachedExpenseTypes,
} from "../utils/catalogCache";
import {
  accountOptionsQueryKey,
  expenseTypesQueryKey,
  recurringExpensesQueryKey,
  residentUnitsQueryKey,
} from "./queryKeys";
import type { ExpenseType, ResidentUnit } from "../types";

/**
 * Recurring-expense definition as returned by
 * `GET /api/v1/recurring-expenses/year/:year` (amount stored in cents).
 */
export interface RecurringExpense {
  id: string;
  description: string;
  amount: number;
  dueDay: number;
  startDate: string;
  endDate: string;
  monthsOfYear: number[];
  isActive: boolean;
  hasPredefinedAmount: boolean;
  type: string;
  accountId: string | null;
}

interface AccountOption {
  id: string;
  name: string;
}

async function fetchResidentUnits(): Promise<ResidentUnit[]> {
  const response = await authFetchRaw("/api/v1/resident-unit/actives");
  if (!response.ok) return [];
  const data = await response.json();
  return Array.isArray(data) ? (data as ResidentUnit[]) : [];
}

/**
 * Fetches expense types and keeps the cache written by the bank-statement
 * import flow when the API returns an empty or failed response, so the
 * «Nova Definição» modal catalog never blanks out.
 */
async function fetchExpenseTypes(): Promise<ExpenseType[]> {
  const response = await authFetchRaw(API_EXPENSE_TYPES);
  if (response.ok) {
    const list = parseListResponse<ExpenseType>(await response.json());
    if (list.length > 0) return list;
  }
  return readCachedExpenseTypes<ExpenseType>();
}

async function fetchAccountOptions(): Promise<AccountOption[]> {
  const response = await authFetchRaw("/api/v1/accounts");
  if (!response.ok) return [];
  const data = await response.json();
  const list = Array.isArray(data)
    ? data
    : ((data as { accounts?: unknown }).accounts ?? []);
  return parseListResponse<AccountOption>(list);
}

async function fetchRecurringExpenses(
  year: number,
): Promise<RecurringExpense[]> {
  const response = await authFetchRaw(`/api/v1/recurring-expenses/year/${year}`);
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  const data = await response.json();
  const list = (data as { expenses?: unknown }).expenses;
  return Array.isArray(list) ? (list as RecurringExpense[]) : [];
}

/**
 * Server state for the RecurringExpenses page (ARCHITECTURE.md §3).
 *
 * - One query per catalog resource (resident units, expense types, account
 *   options) plus the year-scoped definitions query, mirroring `useExpenses`.
 * - Definitions are sorted by description, preserving the legacy order.
 * - `refreshRecurringExpenses` invalidates every cached year after a new
 *   definition is added through the modal.
 */
export function useRecurringExpenses(year: number) {
  const queryClient = useQueryClient();

  const residentUnitsQuery = useQuery({
    queryKey: residentUnitsQueryKey,
    queryFn: fetchResidentUnits,
  });

  const expenseTypesQuery = useQuery({
    queryKey: expenseTypesQueryKey,
    queryFn: fetchExpenseTypes,
    initialData: () => readCachedExpenseTypes<ExpenseType>(),
  });

  const accountsQuery = useQuery({
    queryKey: accountOptionsQueryKey,
    queryFn: fetchAccountOptions,
  });

  const recurringExpensesQuery = useQuery({
    queryKey: [...recurringExpensesQueryKey, year],
    queryFn: () => fetchRecurringExpenses(year),
  });

  const definitions = useMemo<RecurringExpense[]>(
    () =>
      [...(recurringExpensesQuery.data ?? [])].sort((a, b) =>
        a.description.localeCompare(b.description),
      ),
    [recurringExpensesQuery.data],
  );

  const refreshRecurringExpenses = () =>
    queryClient.invalidateQueries({ queryKey: recurringExpensesQueryKey });

  return {
    definitions,
    residentUnits: residentUnitsQuery.data ?? [],
    expenseTypes: expenseTypesQuery.data ?? [],
    accounts: accountsQuery.data ?? [],
    isLoading: recurringExpensesQuery.isPending,
    error: recurringExpensesQuery.error,
    refreshRecurringExpenses,
  };
}