export const RATE_LIMIT_MESSAGES = {
  hour: "You've sent quite a few messages this hour. Please try again later.",
  day: "You've reached today's message limit. Please try again tomorrow.",
  month: "You've reached this month's message limit. Please try again later.",
} as const;

export function getRateLimitMessage(limitType: unknown): string | undefined {
  if (typeof limitType !== "string" || !Object.hasOwn(RATE_LIMIT_MESSAGES, limitType)) return undefined;
  return RATE_LIMIT_MESSAGES[limitType as keyof typeof RATE_LIMIT_MESSAGES];
}
