/**
 * Shared TanStack Query keys.
 *
 * Centralizing them lets pages and hooks invalidate the same cache entries
 * (e.g. after a successful insert) without importing constants from an
 * unrelated feature hook.
 */

export const residentUnitsQueryKey = ["resident-units"] as const;

/**
 * Lightweight account list used by the «Novo Ingresso» / «Nova Despesa» modal
 * dropdowns. Kept separate from `accountsQueryKey` (useAccounts) so the two
 * pages never share cache entries with different shapes (plain list vs.
 * list+balances).
 */
export const accountOptionsQueryKey = ["account-options"] as const;

export const incomeTypesQueryKey = ["income-types"] as const;
export const expenseTypesQueryKey = ["expense-types"] as const;

export const incomesQueryKey = ["incomes"] as const;
export const expensesQueryKey = ["expenses"] as const;
export const usersQueryKey = ["users"] as const;

/**
 * Recurring-expense definitions, scoped per year via
 * `[...recurringExpensesQueryKey, year]` (same pattern as `expensesQueryKey`).
 */
export const recurringExpensesQueryKey = ["recurring-expenses"] as const;

/**
 * Slips page server state. Gas price is a single global value; gas readings
 * and monthly billing params are scoped per `YYYY-MM` via
 * `[...key, ym]` (same pattern as `recurringExpensesQueryKey`).
 */
export const gasPriceQueryKey = ["gas-price"] as const;
export const gasReadingsQueryKey = ["gas-readings"] as const;
export const billingParamsQueryKey = ["billing-params"] as const;
export const latestExpenseMonthQueryKey = ["latest-expense-month"] as const;