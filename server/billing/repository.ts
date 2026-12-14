import { and, desc, eq, gte, isNotNull, lte, sql } from "drizzle-orm";
import {
  stripeCustomers,
  stripePayments,
  stripeSubscriptions,
  stripeWebhookEvents,
  users,
} from "../../drizzle/schema";
import { getDb } from "../db";
import { hasActivePremiumEntitlement } from "./products";

export interface StripeCustomerMapping {
  userId: number;
  stripeCustomerId: string;
}

export interface SubscriptionWrite {
  userId: number;
  stripeSubscriptionId: string;
  stripeCustomerId: string;
  stripePriceId: string | null;
  stripeProductId: string | null;
  status: string;
  stripeEventCreatedAt: number;
  currentPeriodStart: Date | null;
  currentPeriodEnd: Date | null;
  lastPaymentAt: Date | null;
  cancelAtPeriodEnd: boolean;
}

export interface PaymentWrite {
  userId: number;
  stripeCustomerId: string;
  stripePaymentIntentId: string;
  stripeInvoiceId: string | null;
  amountCents: number;
  currency: string;
  status: "succeeded" | "failed";
  paidAt: Date | null;
  createdAt: Date;
}

export interface StripeWebhookEffect {
  customer?: StripeCustomerMapping;
  subscription?: SubscriptionWrite;
  payment?: PaymentWrite;
}

async function requireDb() {
  const database = await getDb();
  if (!database) throw new Error("Managed database is unavailable.");
  return database;
}

export async function getUserExists(userId: number): Promise<boolean> {
  const database = await requireDb();
  const rows = await database
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return rows.length > 0;
}

export async function getStripeCustomerForUser(
  userId: number
): Promise<StripeCustomerMapping | null> {
  const database = await requireDb();
  const rows = await database
    .select({ userId: stripeCustomers.userId, stripeCustomerId: stripeCustomers.stripeCustomerId })
    .from(stripeCustomers)
    .where(eq(stripeCustomers.userId, userId))
    .limit(1);
  return rows[0] ?? null;
}

export async function getUserIdForStripeCustomer(
  stripeCustomerId: string
): Promise<number | null> {
  const database = await requireDb();
  const rows = await database
    .select({ userId: stripeCustomers.userId })
    .from(stripeCustomers)
    .where(eq(stripeCustomers.stripeCustomerId, stripeCustomerId))
    .limit(1);
  return rows[0]?.userId ?? null;
}

export async function saveStripeCustomerMapping(
  mapping: StripeCustomerMapping
): Promise<void> {
  const database = await requireDb();
  await database
    .insert(stripeCustomers)
    .values(mapping)
    .onDuplicateKeyUpdate({
      // Never reassign an existing Stripe customer to another application user.
      set: { stripeCustomerId: sql`${stripeCustomers.stripeCustomerId}` },
    });
}

export async function getBillingSnapshot(userId: number) {
  const database = await requireDb();
  const subscriptions = await database
    .select({
      status: stripeSubscriptions.status,
      currentPeriodStart: stripeSubscriptions.currentPeriodStart,
      currentPeriodEnd: stripeSubscriptions.currentPeriodEnd,
      lastPaymentAt: stripeSubscriptions.lastPaymentAt,
      cancelAtPeriodEnd: stripeSubscriptions.cancelAtPeriodEnd,
      updatedAt: stripeSubscriptions.updatedAt,
    })
    .from(stripeSubscriptions)
    .where(eq(stripeSubscriptions.userId, userId))
    .orderBy(desc(stripeSubscriptions.updatedAt));

  const active = subscriptions.find(subscription =>
    hasActivePremiumEntitlement(
      subscription.status,
      subscription.currentPeriodStart,
      subscription.currentPeriodEnd,
      subscription.lastPaymentAt
    )
  );
  const current = active ?? subscriptions[0] ?? null;
  const customer = await getStripeCustomerForUser(userId);

  return {
    isPremiumActive: Boolean(active),
    subscriptionStatus: current?.status ?? null,
    currentPeriodEnd: current?.currentPeriodEnd ?? null,
    cancelAtPeriodEnd: Boolean(current?.cancelAtPeriodEnd),
    hasStripeCustomer: Boolean(customer),
  };
}

export async function hasActivePremiumSubscription(
  userId: number
): Promise<boolean> {
  const snapshot = await getBillingSnapshot(userId);
  return snapshot.isPremiumActive;
}

export async function getPaymentHistory(userId: number) {
  const database = await requireDb();
  return database
    .select({
      id: stripePayments.id,
      stripePaymentIntentId: stripePayments.stripePaymentIntentId,
      stripeInvoiceId: stripePayments.stripeInvoiceId,
      amountCents: stripePayments.amountCents,
      currency: stripePayments.currency,
      status: stripePayments.status,
      paidAt: stripePayments.paidAt,
      createdAt: stripePayments.createdAt,
    })
    .from(stripePayments)
    .where(eq(stripePayments.userId, userId))
    .orderBy(desc(stripePayments.createdAt))
    .limit(25);
}

function isDuplicateKeyError(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === "ER_DUP_ENTRY";
}

export async function applyStripeWebhookEvent(
  eventId: string,
  eventType: string,
  effect: StripeWebhookEffect
): Promise<"processed" | "duplicate"> {
  const database = await requireDb();

  try {
    await database.transaction(async transaction => {
      await transaction
        .insert(stripeWebhookEvents)
        .values({ eventId, eventType });

      if (effect.customer) {
        await transaction
          .insert(stripeCustomers)
          .values(effect.customer)
          .onDuplicateKeyUpdate({
            set: {
              // Keep the original ownership if either unique key already exists.
              stripeCustomerId: sql`${stripeCustomers.stripeCustomerId}`,
            },
          });
      }

      if (effect.subscription) {
        const item = effect.subscription;
        const periodPayments = item.currentPeriodStart
          ? await transaction
              .select({ paidAt: stripePayments.paidAt })
              .from(stripePayments)
              .where(
                and(
                  eq(stripePayments.userId, item.userId),
                  eq(stripePayments.stripeCustomerId, item.stripeCustomerId),
                  eq(stripePayments.status, "succeeded"),
                  isNotNull(stripePayments.paidAt),
                  gte(stripePayments.paidAt, item.currentPeriodStart),
                  ...(item.currentPeriodEnd
                    ? [lte(stripePayments.paidAt, item.currentPeriodEnd)]
                    : [])
                )
              )
              .orderBy(desc(stripePayments.paidAt))
              .limit(1)
          : [];
        const lastPaymentAt = periodPayments[0]?.paidAt ?? null;
        await transaction
          .insert(stripeSubscriptions)
          .values({
            userId: item.userId,
            stripeSubscriptionId: item.stripeSubscriptionId,
            stripeCustomerId: item.stripeCustomerId,
            stripePriceId: item.stripePriceId,
            stripeProductId: item.stripeProductId,
            status: item.status,
            stripeEventCreatedAt: item.stripeEventCreatedAt,
            currentPeriodStart: item.currentPeriodStart,
            currentPeriodEnd: item.currentPeriodEnd,
            lastPaymentAt,
            cancelAtPeriodEnd: item.cancelAtPeriodEnd ? 1 : 0,
          })
          .onDuplicateKeyUpdate({
            set: {
              userId: item.userId,
              stripeCustomerId: item.stripeCustomerId,
              stripePriceId: item.stripePriceId,
              stripeProductId: item.stripeProductId,
              status: sql`IF(${stripeSubscriptions.stripeEventCreatedAt} <= ${item.stripeEventCreatedAt}, ${item.status}, ${stripeSubscriptions.status})`,
              currentPeriodStart: sql`IF(${stripeSubscriptions.stripeEventCreatedAt} <= ${item.stripeEventCreatedAt}, ${item.currentPeriodStart}, ${stripeSubscriptions.currentPeriodStart})`,
              currentPeriodEnd: sql`IF(${stripeSubscriptions.stripeEventCreatedAt} <= ${item.stripeEventCreatedAt}, ${item.currentPeriodEnd}, ${stripeSubscriptions.currentPeriodEnd})`,
              lastPaymentAt: sql`IF(${stripeSubscriptions.stripeEventCreatedAt} <= ${item.stripeEventCreatedAt}, ${lastPaymentAt}, ${stripeSubscriptions.lastPaymentAt})`,
              cancelAtPeriodEnd: sql`IF(${stripeSubscriptions.stripeEventCreatedAt} <= ${item.stripeEventCreatedAt}, ${item.cancelAtPeriodEnd ? 1 : 0}, ${stripeSubscriptions.cancelAtPeriodEnd})`,
              stripeEventCreatedAt: sql`GREATEST(${stripeSubscriptions.stripeEventCreatedAt}, ${item.stripeEventCreatedAt})`,
              updatedAt: new Date(),
            },
          });
      }

      if (effect.payment) {
        const item = effect.payment;
        await transaction
          .insert(stripePayments)
          .values({
            userId: item.userId,
            stripeCustomerId: item.stripeCustomerId,
            stripePaymentIntentId: item.stripePaymentIntentId,
            stripeInvoiceId: item.stripeInvoiceId,
            amountCents: item.amountCents,
            currency: item.currency.slice(0, 3).toLowerCase(),
            status: item.status,
            paidAt: item.paidAt,
            createdAt: item.createdAt,
          })
          .onDuplicateKeyUpdate({
            set: {
              userId: item.userId,
              stripeCustomerId: item.stripeCustomerId,
              stripeInvoiceId: item.stripeInvoiceId,
              amountCents: item.amountCents,
              currency: item.currency.slice(0, 3).toLowerCase(),
              status: item.status,
              paidAt: item.paidAt,
              createdAt: item.createdAt,
            },
          });
        if (item.status === "succeeded" && item.paidAt) {
          await transaction
            .update(stripeSubscriptions)
            .set({
              lastPaymentAt: sql`CASE WHEN ${stripeSubscriptions.lastPaymentAt} IS NULL OR ${stripeSubscriptions.lastPaymentAt} < ${item.paidAt} THEN ${item.paidAt} ELSE ${stripeSubscriptions.lastPaymentAt} END`,
            })
            .where(
              and(
                eq(stripeSubscriptions.userId, item.userId),
                eq(stripeSubscriptions.stripeCustomerId, item.stripeCustomerId)
              )
            );
        }
      }
    });
    return "processed";
  } catch (error) {
    if (isDuplicateKeyError(error)) return "duplicate";
    throw error;
  }
}
