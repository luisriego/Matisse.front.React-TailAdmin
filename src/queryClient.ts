import { QueryClient } from "@tanstack/react-query";

/**
 * Shared TanStack Query client (ARCHITECTURE.md §3).
 *
 * Defaults:
 * - `staleTime: 30s` avoids refetch storms when navigating between pages
 *   that share the same query keys.
 * - `retry: 1` keeps the UX fast on real failures; the app-level fetch
 *   wrapper already handles 401 redirects.
 * - `refetchOnWindowFocus: false` matches the previous manual-fetch behavior.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});