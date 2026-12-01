/** Shared email check for the sign-up form (browser) and /api/subscribe (server). Simple on purpose. */
export const isValidEmail = (value: string) =>
  value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)

/** What /api/subscribe answers with. */
export type SubscribeStatus = "ok" | "invalid" | "not_configured" | "too_many" | "error"
