import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authFetch } from "../utils/authFetch";
import { Account } from "../types/accountApi";

export const accountsQueryKey = ["accounts"] as const;

async function fetchAccountsWithBalances(): Promise<Account[]> {
  const response = await authFetch("/api/v1/accounts");
  const data = await response.json();
  const initialAccounts: Account[] = Array.isArray(data) ? data : (data?.accounts || []);

  const balanceResults = await Promise.all(
    initialAccounts.map((account) =>
      authFetch(`/api/v1/accounts/${account.id}/balance`)
        .then((res) => res.json())
        .catch(() => null),
    ),
  );

  return initialAccounts.map((account) => {
    const balanceData = balanceResults.find((b) => b && b.account_id === account.id);
    return balanceData ? { ...account, balance: balanceData.balance } : account;
  });
}

/**
 * Server state for the Accounts page (ARCHITECTURE.md §3).
 *
 * - `accounts` query fetches the account list and merges each account balance.
 * - `toggleAccount` mutation enables/disables an account and invalidates the
 *   list on settle (replacing the previous manual refetch-on-error).
 * - `refreshAccounts` is the invalidation callback handed to child modals.
 */
export function useAccounts() {
  const queryClient = useQueryClient();

  const accountsQuery = useQuery({
    queryKey: accountsQueryKey,
    queryFn: fetchAccountsWithBalances,
  });

  const toggleAccount = useMutation({
    mutationFn: async ({
      accountId,
      isActive,
    }: {
      accountId: string;
      isActive: boolean;
    }) => {
      const endpoint = isActive
        ? `/api/v1/accounts/enable/${accountId}`
        : `/api/v1/accounts/disable/${accountId}`;

      try {
        await authFetch(endpoint, { method: "PATCH" });
      } catch (error) {
        console.error("Failed to toggle account:", error);
        throw new Error("Failed to update account status. Please try again.");
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: accountsQueryKey });
    },
  });

  const refreshAccounts = () =>
    queryClient.invalidateQueries({ queryKey: accountsQueryKey });

  return {
    accounts: accountsQuery.data ?? [],
    isLoading: accountsQuery.isPending,
    error:
      (accountsQuery.error instanceof Error
        ? accountsQuery.error.message
        : null) ??
      (toggleAccount.error instanceof Error ? toggleAccount.error.message : null),
    toggleAccount,
    refreshAccounts,
  };
}