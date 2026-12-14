import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { requiresPremiumPreference } from "../../shared/realtime";
import { protectedProcedure, router } from "../_core/trpc";
import {
  getBillingSnapshot,
  getPaymentHistory,
  getStripeCustomerForUser,
  saveStripeCustomerMapping,
} from "./repository";
import {
  createBillingPortalSession,
  createCheckoutSession,
  isStripePaymentsConfigured,
  StripeConfigurationError,
  StripeRequestError,
  stripeCustomerId,
} from "./stripe";

const premiumPreferenceInput = z.object({
  gender: z.enum(["woman", "man", "nonbinary", "secret"]),
  lookingFor: z.enum(["everyone", "women", "men", "nonbinary"]),
});

function getBrowserOrigin(originHeader: string | undefined): string {
  if (!originHeader) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Could not confirm the current Yikki page origin.",
    });
  }

  try {
    const url = new URL(originHeader);
    const localHttp =
      url.protocol === "http:" &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1");
    if (
      url.origin !== originHeader ||
      (url.protocol !== "https:" && !localHttp) ||
      url.username ||
      url.password
    ) {
      throw new Error("invalid origin");
    }
    return url.origin;
  } catch {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Could not confirm the current Yikki page origin.",
    });
  }
}

function mapStripeError(error: unknown): never {
  if (error instanceof StripeConfigurationError) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "Stripe payments are not configured yet. Please try again later.",
    });
  }
  if (error instanceof StripeRequestError) {
    throw new TRPCError({
      code: "BAD_GATEWAY",
      message:
        error.status === 400 || error.status === 401 || error.status === 403
          ? "Stripe rejected the billing setup. Please contact the site owner."
          : "Stripe could not complete this request. Please try again shortly.",
    });
  }
  throw new TRPCError({
    code: "INTERNAL_SERVER_ERROR",
    message: "The billing request could not be completed.",
  });
}

export const billingRouter = router({
  status: protectedProcedure.query(async ({ ctx }) => {
    try {
      const snapshot = await getBillingSnapshot(ctx.user.id);
      return {
        ...snapshot,
        paymentsReady: isStripePaymentsConfigured(),
      };
    } catch {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Your Premium status is temporarily unavailable.",
      });
    }
  }),

  history: protectedProcedure.query(async ({ ctx }) => {
    try {
      return await getPaymentHistory(ctx.user.id);
    } catch {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Your payment history is temporarily unavailable.",
      });
    }
  }),

  checkout: protectedProcedure
    .input(premiumPreferenceInput)
    .mutation(async ({ ctx, input }) => {
      if (!requiresPremiumPreference(input)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "This preference does not require Premium.",
        });
      }
      if (!isStripePaymentsConfigured()) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Stripe payments are not configured yet. Please try again later.",
        });
      }

      const origin = getBrowserOrigin(ctx.req.get("origin"));
      try {
        const subscription = await getBillingSnapshot(ctx.user.id);
        if (subscription.isPremiumActive) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "Your account already has an active Premium subscription.",
          });
        }

        const customer = await getStripeCustomerForUser(ctx.user.id);
        const session = await createCheckoutSession({
          origin,
          userId: ctx.user.id,
          email: ctx.user.email,
          name: ctx.user.name,
          existingCustomerId: customer?.stripeCustomerId ?? null,
        });
        const customerId = stripeCustomerId(session.customer);
        if (customerId && !customer) {
          try {
            await saveStripeCustomerMapping({
              userId: ctx.user.id,
              stripeCustomerId: customerId,
            });
          } catch {
            // The signed webhook also persists this association after Checkout.
          }
        }
        if (!session.client_secret) {
          throw new TRPCError({
            code: "BAD_GATEWAY",
            message: "Stripe did not return a Checkout client secret. Please try again.",
          });
        }
        return { client_secret: session.client_secret };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        return mapStripeError(error);
      }
    }),

  portal: protectedProcedure.mutation(async ({ ctx }) => {
    if (!isStripePaymentsConfigured()) {
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message: "Stripe payments are not configured yet. Please try again later.",
      });
    }
    try {
      const customer = await getStripeCustomerForUser(ctx.user.id);
      if (!customer) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "No Stripe subscription was found for this account yet.",
        });
      }
      const session = await createBillingPortalSession({
        customerId: customer.stripeCustomerId,
        returnUrl: getBrowserOrigin(ctx.req.get("origin")) + "/",
      });
      return { url: session.url };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      return mapStripeError(error);
    }
  }),

  socketTicket: protectedProcedure.query(async ({ ctx }) => ({
    ticket: ctx.user.openId
      ? await (await import("../_core/sdk")).sdk.createWebSocketTicket(ctx.user)
      : (() => {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Authenticated account is missing its ID.",
          });
        })(),
  })),
});
