/**
 * Minimal authenticated fetch helper for the TanStack Query hooks.
 *
 * Attaches the JWT stored by the auth flow and throws on non-OK responses.
 * The global fetch wrapper in `main.tsx` still handles 401/403 side effects.
 */
function withAuthHeaders(
  input: string,
  init?: RequestInit,
): { url: string; requestInit: RequestInit } {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("Authentication token not found.");
  }

  return {
    url: input,
    requestInit: {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(init?.headers as Record<string, string> | undefined),
      },
    },
  };
}

export async function authFetch(input: string, init?: RequestInit): Promise<Response> {
  const { url, requestInit } = withAuthHeaders(input, init);
  const response = await fetch(url, requestInit);

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response;
}

/**
 * Like `authFetch` but returns the raw response without throwing on non-OK
 * statuses, so callers can branch on `response.status` (e.g. the incomes
 * date-range endpoint treats 404 as "fall through to the general endpoint").
 */
export async function authFetchRaw(
  input: string,
  init?: RequestInit,
): Promise<Response> {
  const { url, requestInit } = withAuthHeaders(input, init);
  return fetch(url, requestInit);
}
