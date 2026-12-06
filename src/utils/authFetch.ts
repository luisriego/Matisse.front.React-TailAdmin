/**
 * Minimal authenticated fetch helper for the TanStack Query hooks.
 *
 * Attaches the JWT stored by the auth flow and throws on non-OK responses.
 * The global fetch wrapper in `main.tsx` still handles 401/403 side effects.
 */
export async function authFetch(input: string, init?: RequestInit): Promise<Response> {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("Authentication token not found.");
  }

  const response = await fetch(input, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.headers as Record<string, string> | undefined),
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response;
}