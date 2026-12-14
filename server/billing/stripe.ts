import { PREMIUM_PRODUCT } from "./products";

const STRIPE_API_BASE = "https://api.stripe.com/v1";

export type StripeCustomer = string | { id: string } | null;

export interface StripeCheckoutSession {
  id: string;
  url: string | null;
  client_secret: string | null;
  customer: StripeCustomer;
  subscription: string | { id: string } | null;
}

export interface StripeSubscription {
  id: string;
  customer: StripeCustomer;
  status: string;
  current_period_end?: number | null;
  cancel_at_period_end?: boolean;
  metadata?: Record<string, string>;
  items?: {
    data?: Array<{
      price?: {
        id?: string;
        product?: string | { id: string } | null;
      };
    }>;
  };
}

export interface StripePaymentIntent {
  id: string;
  customer: StripeCustomer;
  invoice?: string | { id: string } | null;
  amount?: number;
  amount_received?: number;
  currency?: string;
  created?: number;
}

export interface StripeEvent {
  id: string;
  type: string;
  created?: number;
  data: { object: Record<string, unknown> };
}

export class StripeConfigurationError extends Error {
  constructor() {
    super("Stripe payments are not configured for this project.");
    this.name = "StripeConfigurationError";
  }
}

export class StripeRequestError extends Error {
  constructor(readonly status: number) {
    super(`Stripe request failed with status ${status}.`);
    this.name = "StripeRequestError";
  }
}

export function isStripePaymentsConfigured(): boolean {
  return Boolean(
    process.env.EMBER_STRIPE_SECRET_KEY &&
      process.env.EMBER_STRIPE_WEBHOOK_SECRET &&
      process.env.VITE_YIKKI_STRIPE_PUBLISHABLE_KEY
  );
}

export function getStripeWebhookSecret(): string {
  const secret = process.env.EMBER_STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new StripeConfigurationError();
  return secret;
}

function getStripeSecretKey(): string {
  const secret = process.env.EMBER_STRIPE_SECRET_KEY;
  if (!secret) throw new StripeConfigurationError();
  return secret;
}

async function stripeRequest<T>(
  path: string,
  options: {
    method?: "GET" | "POST";
    form?: URLSearchParams;
    idempotencyKey?: string;
    apiVersion?: string;
  } = {}
): Promise<T> {
  const method = options.method ?? "GET";
  const headers: Record<string, string> = {
    Authorization: `Bearer ${getStripeSecretKey()}`,
  };
  if (options.form) headers["Content-Type"] = "application/x-www-form-urlencoded";
  if (options.apiVersion) headers["Stripe-Version"] = options.apiVersion;
  if (options.idempotencyKey) {
    headers["Idempotency-Key"] = options.idempotencyKey;
  }

  const response = await fetch(`${STRIPE_API_BASE}/${path}`, {
    method,
    headers,
    body: options.form?.toString(),
  });
  if (!response.ok) throw new StripeRequestError(response.status);
  return (await response.json()) as T;
}

function customerId(customer: StripeCustomer | undefined): string | null {
  if (typeof customer === "string") return customer;
  if (customer && typeof customer.id === "string") return customer.id;
  return null;
}

export function stripeCustomerId(customer: StripeCustomer | undefined): string | null {
  return customerId(customer);
}

export async function createCheckoutSession(input: {
  origin: string;
  userId: number;
  email: string | null;
  name: string | null;
  existingCustomerId: string | null;
}): Promise<StripeCheckoutSession> {
  const form = new URLSearchParams();
  form.set("mode", "subscription");
  form.set("ui_mode", "form");
  form.set("billing_address_collection", "auto");
  form.set("phone_number_collection[enabled]", "false");
  form.set("automatic_tax[enabled]", "false");
  form.set("payment_method_collection", "always");
  form.set("submit_type", "auto");
  form.set("integration_identifier", "custom_embedded_web_0001");
  form.set("allow_promotion_codes", "true");
  form.set("client_reference_id", String(input.userId));
  form.set("return_url", `${input.origin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`);
  form.set("line_items[0][price_data][currency]", PREMIUM_PRODUCT.currencyCode);
  form.set("line_items[0][price_data][unit_amount]", String(PREMIUM_PRODUCT.unitAmountCents));
  form.set("line_items[0][price_data][recurring][interval]", PREMIUM_PRODUCT.interval);
  form.set("line_items[0][price_data][product_data][name]", PREMIUM_PRODUCT.name);
  form.set("metadata[user_id]", String(input.userId));
  form.set("subscription_data[metadata][user_id]", String(input.userId));

  if (input.email) {
    form.set("metadata[customer_email]", input.email);
    if (!input.existingCustomerId) form.set("customer_email", input.email);
  }
  if (input.name) form.set("metadata[customer_name]", input.name);

  if (input.existingCustomerId) {
    form.set("customer", input.existingCustomerId);
  }

  return stripeRequest<StripeCheckoutSession>("checkout/sessions", {
    method: "POST",
    form,
    apiVersion: "2026-03-25.dahlia",
  });
}

export async function createBillingPortalSession(input: {
  customerId: string;
  returnUrl: string;
}): Promise<{ url: string }> {
  const form = new URLSearchParams({
    customer: input.customerId,
    return_url: input.returnUrl,
  });
  return stripeRequest<{ url: string }>("billing_portal/sessions", {
    method: "POST",
    form,
  });
}

export async function retrieveSubscription(
  subscriptionId: string
): Promise<StripeSubscription> {
  return stripeRequest<StripeSubscription>(
    `subscriptions/${encodeURIComponent(subscriptionId)}`
  );
}

export async function listCustomerSubscriptions(
  customer: string
): Promise<StripeSubscription[]> {
  const query = new URLSearchParams({ customer, limit: "100" });
  const result = await stripeRequest<{ data: StripeSubscription[] }>(
    `subscriptions?${query.toString()}`
  );
  return result.data;
}
