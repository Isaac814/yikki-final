import { and, count, desc, eq, like, or, sum } from "drizzle-orm";
import { z } from "zod";
import {
  reports,
  stripePayments,
  stripeSubscriptions,
  users,
} from "../../drizzle/schema";
import { adminProcedure, router } from "../_core/trpc";
import { getDb } from "../db";

const unavailable = () => {
  throw new Error("Database is not available");
};

export const adminRouter = router({
  overview: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return unavailable();
    const [[userCount], [openReports], [activeSubs], [paidTotals]] =
      await Promise.all([
        db.select({ value: count() }).from(users),
        db
          .select({ value: count() })
          .from(reports)
          .where(eq(reports.status, "open")),
        db
          .select({ value: count() })
          .from(stripeSubscriptions)
          .where(eq(stripeSubscriptions.status, "active")),
        db
          .select({
            value: count(),
            amountCents: sum(stripePayments.amountCents),
          })
          .from(stripePayments)
          .where(eq(stripePayments.status, "succeeded")),
      ]);
    return {
      users: userCount.value,
      openReports: openReports.value,
      activeSubscriptions: activeSubs.value,
      successfulPayments: paidTotals.value,
      grossPaidCents: Number(paidTotals.amountCents ?? 0),
    };
  }),
  users: adminProcedure
    .input(
      z
        .object({
          search: z.string().trim().max(120).optional(),
          page: z.number().int().min(1).max(10000).default(1),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return unavailable();
      const search = input?.search?.trim();
      const condition = search
        ? or(
            like(users.name, `%${search}%`),
            like(users.email, `%${search}%`),
            like(users.openId, `%${search}%`)
          )
        : undefined;
      const page = input?.page ?? 1;
      const items = await db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          createdAt: users.createdAt,
          lastSignedIn: users.lastSignedIn,
        })
        .from(users)
        .where(condition)
        .orderBy(desc(users.createdAt))
        .limit(25)
        .offset((page - 1) * 25);
      const [total] = await db
        .select({ value: count() })
        .from(users)
        .where(condition);
      return { items, total: total.value, page, pageSize: 25 };
    }),
  reports: adminProcedure
    .input(
      z
        .object({
          status: z
            .enum(["open", "reviewed", "dismissed", "all"])
            .default("open"),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return unavailable();
      const status = input?.status ?? "open";
      return db
        .select({
          id: reports.id,
          targetName: reports.targetName,
          reason: reports.reason,
          status: reports.status,
          createdAt: reports.createdAt,
          reviewedAt: reports.reviewedAt,
          reporterEmail: users.email,
        })
        .from(reports)
        .leftJoin(users, eq(reports.reporterUserId, users.id))
        .where(status === "all" ? undefined : eq(reports.status, status))
        .orderBy(desc(reports.createdAt))
        .limit(100);
    }),
  updateReport: adminProcedure
    .input(
      z.object({
        id: z.number().int().positive(),
        status: z.enum(["reviewed", "dismissed"]),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return unavailable();
      await db
        .update(reports)
        .set({ status: input.status, reviewedAt: new Date() })
        .where(and(eq(reports.id, input.id), eq(reports.status, "open")));
      return { success: true };
    }),
  subscriptions: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return unavailable();
    return db
      .select({
        userId: users.id,
        email: users.email,
        name: users.name,
        status: stripeSubscriptions.status,
        currentPeriodEnd: stripeSubscriptions.currentPeriodEnd,
        cancelAtPeriodEnd: stripeSubscriptions.cancelAtPeriodEnd,
        createdAt: stripeSubscriptions.createdAt,
      })
      .from(stripeSubscriptions)
      .innerJoin(users, eq(stripeSubscriptions.userId, users.id))
      .orderBy(desc(stripeSubscriptions.createdAt))
      .limit(100);
  }),
});
