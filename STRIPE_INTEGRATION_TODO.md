# Stripe Checkout integration — remaining setup

## Values to replace

There are no `sample_only` placeholders in the existing Checkout Session call. The recurring `mode`, inline Premium price data, and return destination use real application values. Do not replace them with sample `price_...` IDs or URLs.

Production credentials are still pending. Enter them only through the protected secret-input flow. Do not put secret values in this file, source code, Git, logs, or chat.

## Configured parameters

**Files containing the Checkout parameters and flow:**

- [server/billing/stripe.ts](server/billing/stripe.ts)
- [server/billing/router.ts](server/billing/router.ts)
- [client/index.html](client/index.html)
- [client/src/components/ember/Lobby.tsx](client/src/components/ember/Lobby.tsx)

| Parameter | Configured value |
|---|---|
| `ui_mode` | `form` |
| `mode` | `subscription` |
| `billing_address_collection` | `auto` |
| `phone_number_collection[enabled]` | `false` |
| `automatic_tax[enabled]` | `false` |
| `payment_method_collection` | `always` |
| `submit_type` | `auto` |
| `integration_identifier` | `custom_embedded_web_0001` |
| `return_url` | Browser-visible app origin plus `/?checkout=success&session_id={CHECKOUT_SESSION_ID}`; reuses the existing success destination |
| `line_items` | Existing inline price data: USD 399 cents recurring monthly |
| Stripe API version | `2026-03-25.dahlia` on the Checkout Session request |

Existing promotion-code, customer, client reference, and user/account metadata values remain in place. The authenticated checkout mutation now returns `client_secret` to the existing Premium UI, which mounts Stripe's Checkout Form SDK.

## Setup and next steps

1. **Complete the already-open Production secret request.** It requests `EMBER_STRIPE_SECRET_KEY` and `EMBER_STRIPE_WEBHOOK_SECRET`. Use keys from the same Stripe mode and keep them in the protected input flow. That request must settle before another secret request can be opened.
2. **Add the publishable key securely.** After the current request settles, configure `VITE_YIKKI_STRIPE_PUBLISHABLE_KEY` through a separate protected Production input. It is the only Stripe key exposed to the browser, through the allowlisted runtime config. Never expose the secret or webhook signing key.
3. **Use an owner-controlled Stripe account.** The attempt to provision Manus-managed Stripe failed with `country_not_supported`; no managed Stripe integration or webhook was provisioned. Continue only with an account that Stripe permits to accept payments in its jurisdiction.
4. **Register the production webhook in Stripe.** Endpoint: [`https://ember-ixo5r5ae.manus.space/api/stripe/webhook`](https://ember-ixo5r5ae.manus.space/api/stripe/webhook). Subscribe it to `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `payment_intent.succeeded`, and `payment_intent.payment_failed`. Set the webhook endpoint API version to `2026-03-25.dahlia` or later and store its signing secret as `EMBER_STRIPE_WEBHOOK_SECRET` through protected input. The handler verifies the raw request body and deduplicates event IDs.
5. **Test only with matching test-mode keys before going live.** Use a test publishable key with its matching test secret key and Stripe's test card `4242 4242 4242 4242`, a future expiry date, and any three-digit CVC. Do not use real card details in test mode or perform an unapproved live charge. See [Stripe testing](https://docs.stripe.com/testing).
6. **Add a repeated-session throttle before accepting live traffic.** The current endpoint is authenticated and checks Premium eligibility and existing entitlement, but it does not apply an explicit per-user rate limit to repeated Checkout Session creation.
7. **Publish only after keys and webhook setup are confirmed.** This checkout code is not yet in a new published release. Premium access is granted from persisted, signed webhook state, not from the return URL.

Resources: [Stripe API keys](https://dashboard.stripe.com/apikeys), [Stripe Workbench webhooks](https://dashboard.stripe.com/workbench/webhooks), and [Stripe key-management best practices](https://docs.stripe.com/keys-best-practices).
