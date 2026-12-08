import { useQuery } from "@tanstack/react-query";
import { authFetchRaw } from "../utils/authFetch";
import { usersQueryKey } from "./queryKeys";
import type { User } from "../types/userApi";

const API_USERS = "/api/v1/users";

/**
 * The user list is only served to the síndico; a 403 means the current account
 * lacks that permission, so the page shows the pt-BR message instead of the
 * generic HTTP error.
 */
async function fetchUsers(): Promise<User[]> {
  const response = await authFetchRaw(API_USERS);
  if (response.status === 403) {
    throw new Error(
      "Apenas o síndico tem permissão para visualizar e gerenciar a lista de usuários.",
    );
  }
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  const data = await response.json();
  return Array.isArray(data) ? (data as User[]) : [];
}

/**
 * Server state for the Usuários page: the full user list from `/api/v1/users`.
 *
 * `authFetchRaw` throws "Authentication token not found." when the JWT is
 * missing, which the page surfaces as the load error, matching the legacy
 * manual fetch behavior.
 */
export function useUsers() {
  const usersQuery = useQuery({
    queryKey: usersQueryKey,
    queryFn: fetchUsers,
  });

  return {
    users: usersQuery.data ?? [],
    isLoading: usersQuery.isPending,
    error: usersQuery.error,
  };
}