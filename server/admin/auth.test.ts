import { afterEach, describe, expect, it, vi } from "vitest";
import { adminProcedure, router } from "../_core/trpc";
import type { TrpcContext } from "../_core/context";

const authorizationRouter = router({
  check: adminProcedure.query(({ ctx }) => ({ userId: ctx.user.id })),
});

function createContext(
  user: TrpcContext["user"]
): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

function createUser(overrides: Partial<NonNullable<TrpcContext["user"]>> = {}) {
  const now = new Date();
  return {
    id: 12,
    openId: "test-user",
    email: "member@example.com",
    name: "Test Member",
    loginMethod: "manus",
    role: "user" as const,
    createdAt: now,
    updatedAt: now,
    lastSignedIn: now,
    ...overrides,
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("admin authorization", () => {
  it("allows the configured owner email case-insensitively", async () => {
    vi.stubEnv("EMBER_ADMIN_EMAIL", "Owner@Example.com");
    const caller = authorizationRouter.createCaller(
      createContext(createUser({ email: "owner@example.com" }))
    );

    await expect(caller.check()).resolves.toEqual({ userId: 12 });
  });

  it("denies a regular user whose email is not allowlisted", async () => {
    vi.stubEnv("EMBER_ADMIN_EMAIL", "owner@example.com");
    const caller = authorizationRouter.createCaller(
      createContext(createUser())
    );

    await expect(caller.check()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("allows an account with the persisted admin role", async () => {
    vi.stubEnv("EMBER_ADMIN_EMAIL", "");
    const caller = authorizationRouter.createCaller(
      createContext(createUser({ role: "admin" }))
    );

    await expect(caller.check()).resolves.toEqual({ userId: 12 });
  });

  it("denies unauthenticated requests", async () => {
    vi.stubEnv("EMBER_ADMIN_EMAIL", "owner@example.com");
    const caller = authorizationRouter.createCaller(createContext(null));

    await expect(caller.check()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
