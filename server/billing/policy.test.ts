import { afterEach, describe, expect, it, vi } from "vitest";
import { requiresPremiumPreference } from "../../shared/realtime";
import { hasActivePremiumEntitlement } from "./products";
import { createCheckoutSession } from "./stripe";

describe("Premium preference eligibility", () => {
  it("requires Premium for men looking only for women", () => {
    expect(requiresPremiumPreference({ gender: "man", lookingFor: "women" })).toBe(true);
  });

  it("requires Premium for women looking only for men", () => {
    expect(requiresPremiumPreference({ gender: "woman", lookingFor: "men" })).toBe(true);
  });

  it("does not gate other preference combinations", () => {
    expect(requiresPremiumPreference({ gender: "man", lookingFor: "everyone" })).toBe(false);
    expect(requiresPremiumPreference({ gender: "woman", lookingFor: "women" })).toBe(false);
    expect(requiresPremiumPreference({ gender: "nonbinary", lookingFor: "men" })).toBe(false);
    expect(requiresPremiumPreference({ gender: "secret", lookingFor: "women" })).toBe(false);
  });
});

describe("Premium Checkout Session", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("creates a recurring embedded form session and preserves account metadata", async () => {
    vi.stubEnv("EMBER_STRIPE_SECRET_KEY", "sk_test_checkout_request");
    const requests: Array<{ url: string; init?: RequestInit }> = [];
    vi.stubGlobal(
      "fetch",
      async (input: RequestInfo | URL, init?: RequestInit) => {
        requests.push({ url: String(input), init });
        return new Response(
          JSON.stringify({
            id: "cs_test_embedded",
            client_secret: "cs_test_secret",
            customer: "cus_test_existing",
            subscription: null,
            url: null,
          }),
          { headers: { "Content-Type": "application/json" } }
        );
      }
    );

    const session = await createCheckoutSession({
      origin: "https://yikki.example",
      userId: 42,
      email: "member@example.com",
      name: "Member",
      existingCustomerId: "cus_test_existing",
    });

    expect(session.client_secret).toBe("cs_test_secret");
    expect(requests).toHaveLength(1);
    expect(requests[0]?.url).toBe(
      "https://api.stripe.com/v1/checkout/sessions"
    );
    expect(requests[0]?.init?.headers).toMatchObject({
      Authorization: "Bearer sk_test_checkout_request",
      "Stripe-Version": "2026-03-25.dahlia",
    });

    const form = new URLSearchParams(String(requests[0]?.init?.body));
    expect(form.get("ui_mode")).toBe("form");
    expect(form.get("mode")).toBe("subscription");
    expect(form.get("billing_address_collection")).toBe("auto");
    expect(form.get("phone_number_collection[enabled]")).toBe("false");
    expect(form.get("automatic_tax[enabled]")).toBe("false");
    expect(form.get("payment_method_collection")).toBe("always");
    expect(form.get("submit_type")).toBe("auto");
    expect(form.get("integration_identifier")).toBe(
      "custom_embedded_web_0001"
    );
    expect(form.get("allow_promotion_codes")).toBe("true");
    expect(form.get("client_reference_id")).toBe("42");
    expect(form.get("customer")).toBe("cus_test_existing");
    expect(form.get("metadata[user_id]")).toBe("42");
    expect(form.get("subscription_data[metadata][user_id]")).toBe("42");
    expect(form.get("metadata[customer_email]")).toBe("member@example.com");
    expect(form.get("metadata[customer_name]")).toBe("Member");
    expect(form.get("return_url")).toBe(
      "https://yikki.example/?checkout=success&session_id={CHECKOUT_SESSION_ID}"
    );
    expect(form.get("success_url")).toBeNull();
    expect(form.get("cancel_url")).toBeNull();
    expect(form.get("line_items[0][price_data][currency]")).toBe("usd");
    expect(form.get("line_items[0][price_data][unit_amount]")).toBe("399");
    expect(form.get("line_items[0][price_data][recurring][interval]")).toBe(
      "month"
    );
  });
});

describe("Active Premium entitlement", () => {
  const now = new Date("2026-12-01T00:00:00.000Z");
  const periodStart = new Date("2026-11-15T00:00:00.000Z");
  const periodEnd = new Date("2026-12-15T00:00:00.000Z");

  it("grants access only while active and after a payment in the current period", () => {
    expect(hasActivePremiumEntitlement("active", periodStart, periodEnd, new Date("2026-11-15T00:01:00.000Z"), now)).toBe(true);
    expect(hasActivePremiumEntitlement("canceled", periodStart, periodEnd, new Date("2026-11-15T00:01:00.000Z"), now)).toBe(false);
    expect(hasActivePremiumEntitlement("past_due", periodStart, periodEnd, new Date("2026-11-15T00:01:00.000Z"), now)).toBe(false);
    expect(hasActivePremiumEntitlement("active", periodStart, periodEnd, null, now)).toBe(false);
    expect(hasActivePremiumEntitlement("active", periodStart, periodEnd, new Date("2026-11-01T00:00:00.000Z"), now)).toBe(false);
  });

  it("does not treat an expired active subscription as entitled", () => {
    expect(hasActivePremiumEntitlement("active", periodStart, new Date("2026-11-30T23:59:59.000Z"), new Date("2026-11-15T00:01:00.000Z"), now)).toBe(false);
  });
});
