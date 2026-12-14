import {
  int,
  index,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const stripeCustomers = mysqlTable("stripe_customers", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  stripeCustomerId: varchar("stripeCustomerId", { length: 64 })
    .notNull()
    .unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const stripeSubscriptions = mysqlTable(
  "stripe_subscriptions",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    stripeSubscriptionId: varchar("stripeSubscriptionId", { length: 64 })
      .notNull()
      .unique(),
    stripeCustomerId: varchar("stripeCustomerId", { length: 64 }).notNull(),
    stripePriceId: varchar("stripePriceId", { length: 64 }),
    stripeProductId: varchar("stripeProductId", { length: 64 }),
    status: varchar("status", { length: 32 }).notNull(),
    stripeEventCreatedAt: int("stripeEventCreatedAt").default(0).notNull(),
    currentPeriodStart: timestamp("currentPeriodStart"),
    currentPeriodEnd: timestamp("currentPeriodEnd"),
    lastPaymentAt: timestamp("lastPaymentAt"),
    cancelAtPeriodEnd: int("cancelAtPeriodEnd").default(0).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("stripe_subscriptions_user_idx").on(table.userId)]
);

export const stripePayments = mysqlTable(
  "stripe_payments",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    stripeCustomerId: varchar("stripeCustomerId", { length: 64 }).notNull(),
    stripePaymentIntentId: varchar("stripePaymentIntentId", { length: 64 })
      .notNull()
      .unique(),
    stripeInvoiceId: varchar("stripeInvoiceId", { length: 64 }),
    amountCents: int("amountCents").notNull(),
    currency: varchar("currency", { length: 3 }).notNull(),
    status: varchar("status", { length: 20 }).notNull(),
    paidAt: timestamp("paidAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("stripe_payments_user_created_idx").on(table.userId, table.createdAt)]
);

export const stripeWebhookEvents = mysqlTable("stripe_webhook_events", {
  eventId: varchar("eventId", { length: 255 }).primaryKey(),
  eventType: varchar("eventType", { length: 128 }).notNull(),
  processedAt: timestamp("processedAt").defaultNow().notNull(),
});

export const reports = mysqlTable(
  "reports",
  {
    id: int("id").autoincrement().primaryKey(),
    reporterUserId: int("reporterUserId").references(() => users.id, { onDelete: "set null" }),
    targetUserId: int("targetUserId").references(() => users.id, { onDelete: "set null" }),
    targetName: varchar("targetName", { length: 64 }).notNull(),
    reason: varchar("reason", { length: 120 }).notNull(),
    status: mysqlEnum("status", ["open", "reviewed", "dismissed"]).default("open").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    reviewedAt: timestamp("reviewedAt"),
  },
  table => [index("reports_status_created_idx").on(table.status, table.createdAt)]
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
