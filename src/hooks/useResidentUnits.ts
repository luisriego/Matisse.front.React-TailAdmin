import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authFetchRaw } from "../utils/authFetch";
import { mapResidentUnitsFromRaw } from "../utils/normalizeResidentUnitsResponse";
import { residentUnitsQueryKey } from "./queryKeys";
import type { ResidentUnit } from "../types/residentUnit";

const API_RESIDENT_UNITS = "/api/v1/resident-unit/actives";

/**
 * GET /api/v1/resident-unit/actives — full unit list for the ResidentUnits
 * page. Rows go through the shared envelope-tolerant normalizer (the same
 * mapping the legacy page used via `fetchActiveResidentUnits`), so string
 * fractions, hydra/pagination envelopes and `isActive` variants all map to
 * the `ResidentUnit` shape.
 */
async function fetchResidentUnits(): Promise<ResidentUnit[]> {
  const response = await authFetchRaw(API_RESIDENT_UNITS);
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  const data: unknown = await response.json();
  return mapResidentUnitsFromRaw(data);
}

/**
 * Server state for the ResidentUnits page (ARCHITECTURE.md §3).
 *
 * Shares `residentUnitsQueryKey` with the Expenses/RecurringExpenses catalog
 * queries: it is the same endpoint, so a single cache entry serves the page
 * list and the modal dropdowns, and invalidating the key after an edit or a
 * bulk insert refreshes every consumer at once.
 *
 * `authFetchRaw` throws "Authentication token not found." when the JWT is
 * missing; the page surfaces a static pt-BR load-failure message instead.
 */
export function useResidentUnits() {
  const queryClient = useQueryClient();

  const residentUnitsQuery = useQuery({
    queryKey: residentUnitsQueryKey,
    queryFn: fetchResidentUnits,
  });

  const refreshResidentUnits = () =>
    queryClient.invalidateQueries({ queryKey: residentUnitsQueryKey });

  return {
    residentUnits: residentUnitsQuery.data ?? [],
    isLoading: residentUnitsQuery.isPending,
    error: residentUnitsQuery.error,
    refreshResidentUnits,
  };
}