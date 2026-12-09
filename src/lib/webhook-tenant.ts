export function hasWebhookBusiness<T extends { id?: string | null }>(
  business: T | null | undefined
): business is T & { id: string } {
  return typeof business?.id === "string" && business.id.trim().length > 0;
}
