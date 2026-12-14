# Product requirements

## Core experience

Yikki is a random video-dating experience for adults 18 and over. Users can meet through real-time video calls or text-only chat, send real-time chat messages, skip or leave a conversation, and report/block another user. Shared interests are used to prioritize compatible matches. The landing page keeps the dark, pink-accented Yikki visual identity across the app. Presence counts must reflect live connections; do not display a fabricated “12,000+ online now” figure.

## Profiles and matching

A profile records a display name, age, gender, gender preference, optional short bio, and interests. Matching must remain mutually compatible with both users' preferences. The free experience does not require an account.

## Premium eligibility and subscription

Premium applies only to these self-selected profile combinations:

- `man` whose `lookingFor` is `women`.
- `woman` whose `lookingFor` is `men`.

Only those combinations require Premium; all other gender/preference combinations retain free access. Show an actionable Premium marker to eligible profiles and take the user to a clear payment section when they choose it. An eligible profile cannot enter the matchmaking queue without an active Premium entitlement; enforce this on the server, not only in the interface.

Premium costs **$3.99 USD per month** as a recurring Stripe subscription. A user must sign in with a Manus account before checkout so the Stripe customer, subscription, and entitlement can be attached to that account. The subscription is the Premium unlock; there is no separate identity-verification requirement. Gender and preference are user-entered profile choices, not verified identity claims.

Grant or revoke Premium only from verified, idempotently processed Stripe webhook events and persisted subscription state. Do not grant access from Checkout return parameters or browser state. Persist the account/customer association, subscription and price/product identifiers, current status and renewal period, payment-intent/invoice identifiers where available, and processed webhook-event IDs. Never store card details or raw webhook payloads. Provide a signed-in payment-history/status view and a route to Stripe's subscription-management portal.

The current project region cannot provision Manus-managed Stripe (`country_not_supported`). Use owner-managed Stripe credentials supplied through the project's protected secret-input flow, and configure the webhook in the owner's Stripe Dashboard. Until valid keys and a webhook are configured, checkout must fail closed with an understandable setup message; free matching must remain available.

## Administration and moderation

- Provide an `/admin` console for authorized administrators only. Authorization is enforced by server-side tRPC middleware using the persisted admin role or the protected `EMBER_ADMIN_EMAIL` owner allowlist; hiding the page in the browser is not a security control.
- Show database-backed user, open-report, active-subscription and successful-payment totals. Provide bounded, read-only account search and read-only Premium status/renewal records.
- Persist submitted in-call reports with reporter/target account references when available, target display name, reason, submission time and review state. Allow authorized staff to mark a report reviewed or dismissed; this console does not delete accounts, suspend users, or alter subscriptions.
- The report queue is durable; anonymous users remain supported and report account IDs may therefore be absent. Do not expose OAuth open IDs or payment secrets in the console.
