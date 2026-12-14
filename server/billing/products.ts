import { PREMIUM_PRODUCT } from "../../shared/premium";

export { PREMIUM_PRODUCT };

export function hasActivePremiumEntitlement(
  status: string,
  currentPeriodStart: Date | null | undefined,
  currentPeriodEnd: Date | null | undefined,
  lastPaymentAt: Date | null | undefined,
  now = new Date()
): boolean {
  if (status !== "active") return false;
  if (!currentPeriodStart || !lastPaymentAt) return false;
  if (currentPeriodEnd && currentPeriodEnd.getTime() <= now.getTime()) return false;
  // Stripe can timestamp a successful renewal just before it advances the
  // subscription period; allow a small clock/ordering margin, not a prior cycle.
  return lastPaymentAt.getTime() + 10 * 60_000 >= currentPeriodStart.getTime();
}
