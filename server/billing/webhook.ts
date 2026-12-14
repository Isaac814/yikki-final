import type { StripeEvent } from "./stripe";
import {
  applyStripeWebhookEvent,
  getUserIdForStripeCustomer,
  type StripeWebhookEffect,
} from "./repository";

function secondsDate(value: unknown): Date | null {
  return typeof value === "number" && Number.isFinite(value)
    ? new Date(value * 1000)
    : null;
}

function identifier(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && typeof (value as { id?: unknown }).id === "string")
    return (value as { id: string }).id;
  return null;
}

async function findUserId(customerId: string | null, metadata: unknown): Promise<number | null> {
  const fromMetadata = metadata && typeof metadata === "object"
    ? Number((metadata as Record<string, unknown>).user_id)
    : NaN;
  if (Number.isSafeInteger(fromMetadata) && fromMetadata > 0) return fromMetadata;
  return customerId ? getUserIdForStripeCustomer(customerId) : null;
}

export async function processStripeEvent(event: StripeEvent): Promise<"processed" | "duplicate"> {
  const obj = event.data.object as Record<string, any>;
  const type = event.type;
  const effect: StripeWebhookEffect = {};
  if (type === "checkout.session.completed") {
    const customerId = identifier(obj.customer);
    const userId = await findUserId(customerId, obj.metadata);
    if (customerId && userId) effect.customer = { userId, stripeCustomerId: customerId };
  } else if (type.startsWith("customer.subscription.")) {
    const customerId = identifier(obj.customer);
    const userId = await findUserId(customerId, obj.metadata);
    if (customerId && userId) {
      effect.customer = { userId, stripeCustomerId: customerId };
      const item = obj.items?.data?.[0];
      effect.subscription = {
        userId,
        stripeSubscriptionId: String(obj.id),
        stripeCustomerId: customerId,
        stripePriceId: item?.price?.id ?? null,
        stripeProductId: identifier(item?.price?.product),
        status: String(obj.status ?? "unknown"),
        stripeEventCreatedAt: event.created ?? 0,
        currentPeriodStart: secondsDate(obj.current_period_start),
        currentPeriodEnd: secondsDate(obj.current_period_end),
        lastPaymentAt: null,
        cancelAtPeriodEnd: obj.cancel_at_period_end === true,
      };
    }
  } else if (type === "payment_intent.succeeded" || type === "payment_intent.payment_failed") {
    const customerId = identifier(obj.customer);
    const userId = await findUserId(customerId, obj.metadata);
    if (customerId && userId) {
      effect.payment = {
        userId,
        stripeCustomerId: customerId,
        stripePaymentIntentId: String(obj.id),
        stripeInvoiceId: identifier(obj.invoice),
        amountCents: Number(obj.amount_received ?? obj.amount ?? 0),
        currency: String(obj.currency ?? "usd"),
        status: type.endsWith("succeeded") ? "succeeded" : "failed",
        paidAt: type.endsWith("succeeded") ? secondsDate(obj.created) : null,
        createdAt: secondsDate(obj.created) ?? new Date(),
      };
    }
  }
  return applyStripeWebhookEvent(event.id, type, effect);
}
