# Architecture

## Existing application

- React 19 and Vite deliver the browser client; Tailwind CSS v4 provides the Yikki dark background, rose/pink accent, and shared component styling.
- Express serves the app and API. tRPC procedures use the existing server context and protected-procedure middleware.
- The app already has Manus OAuth session scaffolding and a `users` table schema. Normal free matching remains usable without login; paid checkout requires a validated Manus account.
- WebSocket matchmaking, WebRTC signaling, and real-time chat are hosted by the Express server. Shared profile and compatibility rules live in `shared/realtime.ts`.
- Browser-only dating profiles remain in local storage. Billing identity and Premium entitlement are separate, durable account records.

## Premium billing

- The managed MySQL-compatible database is enabled. Additive Drizzle migrations create Stripe customer mappings, subscription entitlements, payment history, and processed-event IDs. Development and production share this database, so migration tests run against an isolated ephemeral database first.
- Stripe Checkout and the billing portal are created server-side through Stripe's HTTPS API. The product is centrally defined as USD 399 cents recurring monthly. The browser receives only the hosted Checkout/portal URL.
- Stripe credentials use app-specific protected environment keys (`EMBER_STRIPE_SECRET_KEY` and `EMBER_STRIPE_WEBHOOK_SECRET`). They must never be placed in source, logs, or chat. The managed Stripe enable operation failed with `country_not_supported`; this project therefore requires owner-managed Stripe keys and a manually registered Stripe Dashboard webhook at `/api/stripe/webhook`.
- The webhook route is mounted before JSON body parsing, verifies the exact raw request bytes, and processes subscribed events in a database transaction with a unique event-ID record. Re-delivery is a no-op. Only active persisted subscription state grants access.
- Premium preference eligibility is shared between client and server. A short-lived server-signed account ticket accompanies eligible WebSocket queue requests; the matchmaking server verifies it and checks the active subscription in the database before admitting the profile.
- Checkout return URLs are built from the browser's same-origin `Origin` header. Return-query parameters only control status messaging; they never unlock Premium.

## Admin and moderation

- `/admin` is a client route backed by the `admin` tRPC router. Every operation is guarded by `adminProcedure`; the server accepts either the stored `admin` role or an exact case-insensitive match against comma-separated addresses in protected `EMBER_ADMIN_EMAIL`. The browser cannot grant access.
- Dashboard statistics and account/subscription listings come directly from persisted user, Stripe subscription and payment tables. Account and billing views are read-only; only moderation report status may be updated.
- WebSocket report messages are persisted to `reports` with nullable user foreign keys, target display name, reason, timestamp and a constrained review status. Anonymous participation is preserved. Reports are not trusted as proof and do not automatically penalize anyone.
- Additive schema changes are tested using `manus-test-db run --empty` before any managed database migration.

## Subscription data model

- `stripe_customers`: one Stripe customer ID per application user.
- `stripe_subscriptions`: Stripe subscription/customer IDs, application user ID, price/product IDs, status, current period end and cancellation-at-period-end state.
- `stripe_payments`: Stripe PaymentIntent and optional invoice IDs, amount/currency, status and payment timestamp for account history.
- `stripe_webhook_events`: Stripe event ID/type and processing timestamp for transactional idempotency.
