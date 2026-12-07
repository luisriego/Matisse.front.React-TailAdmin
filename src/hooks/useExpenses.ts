import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authFetchRaw } from "../utils/authFetch";
import { extractApiRows } from "../utils/apiRows";
import {
  parseListResponse,
  readCachedExpenseTypes,
} from "../utils/catalogCache";
import { expenseDateRangeUrl, normalizeExpenseRow } from "../utils/expenses";
import {
  accountOptionsQueryKey,
  expenseTypesQueryKey,
  expensesQueryKey,
  residentUnitsQueryKey,
} from "./queryKeys";
import type { Expense, ExpenseType, ResidentUnit } from "../types";

const API_EXPENSE_TYPES = "/api/v1/expense-types";
const API_RESIDENT_UNITS = "/api/v1/resident-unit/actives";
const API_ACCOUNTS = "/api/v1/accounts";

interface AccountOption {
  id: string;
  name: string;
}

async function fetchResidentUnits(): Promise<ResidentUnit[]> {
  const response = await authFetchRaw(API_RESIDENT_UNITS);
  if (!response.ok) return [];
  const data = await response.json();
  return Array.isArray(data) ? (data as ResidentUnit[]) : [];
}

async function fetchExpenseTypes(): Promise<ExpenseType[]> {
  const response = await authFetchRaw(API_EXPENSE_TYPES);
  if (response.ok) {
    const list = parseListResponse<ExpenseType>(await response.json());
    if (list.length > 0) return list;
  }
  // An empty or failed response must not blank the modal catalog: keep the
  // cache written by the bank-statement import flow when available.
  return readCachedExpenseTypes<ExpenseType>();
}

async function fetchAccountOptions(): Promise<AccountOption[]> {
  const response = await authFetchRaw(API_ACCOUNTS);
  if (!response.ok) return [];
  const data = await response.json();
  const list = Array.isArray(data) ? data : ((data as { accounts?: unknown }).accounts ?? []);
  return parseListResponse<AccountOption>(list);
}

async function fetchPeriodExpenses(period: string): Promise<Record<string, unknown>[]> {
  const response = await authFetchRaw(expenseDateRangeUrl(period));
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  return extractApiRows(await response.json());
}

/**
 * Server state for the Despesas page: the period-scoped expense list plus the
 * catalogs the «Nova Despesa» modal needs (types, resident units, accounts).
 *
 * Expense types are seeded from the catalog cache written by the bank-statement
 * import flow, so the modal opens populated even on a cold start. An empty or
 * failed API response keeps that cache instead of blanking the catalog.
 */
export function useExpenses(period: string) {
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

  const expensesQuery = useQuery({
    queryKey: [...expensesQueryKey, period],
    queryFn: () => fetchPeriodExpenses(period),
  });

  const expenseTypesById = useMemo(() => {
    const map = new Map<string, ExpenseType>();
    for (const type of expenseTypesQuery.data ?? []) {
      map.set(type.id, type);
    }
    return map;
  }, [expenseTypesQuery.data]);

  const expenses = useMemo<Expense[]>(
    () =>
      (expensesQuery.data ?? [])
        .map((row) => normalizeExpenseRow(row, expenseTypesById))
        .filter((expense): expense is Expense => expense !== null),
    [expensesQuery.data, expenseTypesById],
  );

  const refreshExpenses = () =>
    queryClient.invalidateQueries({ queryKey: expensesQueryKey });

  return {
    expenses,
    residentUnits: residentUnitsQuery.data ?? [],
    expenseTypes: expenseTypesQuery.data ?? [],
    accounts: accountsQuery.data ?? [],
    isLoading: expensesQuery.isPending,
    error: expensesQuery.error,
    refreshExpenses,
  };
}