/**
 * Shared presentation formatters used across pages and components.
 * Centralizing them avoids the duplicated `formatBrl` copies that existed
 * in several dashboard widgets.
 */

/**
 * Formats an amount stored in cents as Brazilian Real currency.
 *
 * @param cents - Amount in cents (e.g. 123456 -> R$ 1.234,56).
 * @returns Currency string following pt-BR locale.
 */
export function formatBrl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}