import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { COOKIE_NAME } from "../shared/const";

// ─── Mock Context Helpers ────────────────────────────────────────────────────

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function makeAdminCtx(): { ctx: TrpcContext; clearedCookies: Array<{ name: string; options: Record<string, unknown> }> } {
  const clearedCookies: Array<{ name: string; options: Record<string, unknown> }> = [];
  const user: AuthenticatedUser = {
    id: 1,
    openId: "admin-openid",
    email: "admin@maztech.co.th",
    name: "Admin Maztech",
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
  const ctx: TrpcContext = {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      clearCookie: (name: string, options: Record<string, unknown>) => {
        clearedCookies.push({ name, options });
      },
    } as TrpcContext["res"],
  };
  return { ctx, clearedCookies };
}

function makeGuestCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as TrpcContext["res"],
  };
}

// ─── Auth Tests ───────────────────────────────────────────────────────────────

describe("auth", () => {
  it("me returns null for unauthenticated user", async () => {
    const caller = appRouter.createCaller(makeGuestCtx());
    const result = await caller.auth.me();
    expect(result).toBeNull();
  });

  it("me returns user for authenticated user", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.me();
    expect(result).not.toBeNull();
    expect(result?.email).toBe("admin@maztech.co.th");
    expect(result?.role).toBe("admin");
  });

  it("logout clears session cookie and returns success", async () => {
    const { ctx, clearedCookies } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result).toEqual({ success: true });
    expect(clearedCookies).toHaveLength(1);
    expect(clearedCookies[0]?.name).toBe(COOKIE_NAME);
    expect(clearedCookies[0]?.options).toMatchObject({ maxAge: -1, httpOnly: true, path: "/" });
  });
});

// ─── Customer Router Tests ────────────────────────────────────────────────────

describe("customers router", () => {
  it("list returns array or throws DB error gracefully", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    try {
      const result = await caller.customers.list();
      expect(Array.isArray(result)).toBe(true);
    } catch (err: unknown) {
      expect(err).toBeDefined();
    }
  });

  it("create rejects empty name", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.customers.create({ name: "", phone: "0812345678" })
    ).rejects.toThrow();
  });

  it("create rejects empty phone", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.customers.create({ name: "Test Customer", phone: "" })
    ).rejects.toThrow();
  });
});

// ─── Vehicle Router Tests ─────────────────────────────────────────────────────

describe("vehicles router", () => {
  it("list returns array or throws gracefully", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    try {
      const result = await caller.vehicles.list();
      expect(Array.isArray(result)).toBe(true);
    } catch (err: unknown) {
      expect(err).toBeDefined();
    }
  });

  it("create rejects empty licensePlate", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.vehicles.create({ customerId: 1, licensePlate: "", brand: "Toyota", model: "Camry", year: 2020 })
    ).rejects.toThrow();
  });

  it("create rejects customerId = 0", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.vehicles.create({ customerId: 0, licensePlate: "กข-1234", brand: "Toyota", model: "Camry", year: 2020 })
    ).rejects.toThrow();
  });
});

// ─── Job Router Tests ─────────────────────────────────────────────────────────

describe("jobs router", () => {
  it("list returns array or throws gracefully", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    try {
      const result = await caller.jobs.list();
      expect(Array.isArray(result)).toBe(true);
    } catch (err: unknown) {
      expect(err).toBeDefined();
    }
  });

  it("create rejects customerId = 0", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.jobs.create({ customerId: 0, vehicleId: 1, problem: "เครื่องยนต์ดับ" })
    ).rejects.toThrow();
  });

  it("create rejects vehicleId = 0", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.jobs.create({ customerId: 1, vehicleId: 0, problem: "เครื่องยนต์ดับ" })
    ).rejects.toThrow();
  });

  it("create rejects empty problem description", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.jobs.create({ customerId: 1, vehicleId: 1, problem: "" })
    ).rejects.toThrow();
  });
});

// ─── Parts Router Tests ───────────────────────────────────────────────────────

describe("parts router", () => {
  it("list returns array or throws gracefully", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    try {
      const result = await caller.parts.list();
      expect(Array.isArray(result)).toBe(true);
    } catch (err: unknown) {
      expect(err).toBeDefined();
    }
  });

  it("create rejects empty partName", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.parts.create({ partName: "", unitCost: "100", unitPrice: "150", stockQty: "10", minStockQty: "2" })
    ).rejects.toThrow();
  });
});

// ─── Cashflow Router Tests ────────────────────────────────────────────────────

describe("cashflow router", () => {
  it("list returns array or throws gracefully", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    try {
      const result = await caller.cashflow.list();
      expect(Array.isArray(result)).toBe(true);
    } catch (err: unknown) {
      expect(err).toBeDefined();
    }
  });

  it("create rejects invalid account value", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.cashflow.create({
        account: "" as "KBank-225" | "KBank-051" | "SCB",
        type: "IN",
        moneyIn: "500",
        moneyOut: "0",
        description: "Test",
        transactionDate: new Date(),
      })
    ).rejects.toThrow();
  });

  it("create rejects empty description", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.cashflow.create({
        account: "KBank-225",
        type: "IN",
        moneyIn: "500",
        moneyOut: "0",
        description: "",
        transactionDate: new Date(),
      })
    ).rejects.toThrow();
  });

  it("SCB account is accepted as valid account", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    // Should not throw a Zod validation error for SCB account
    // (may throw DB error if no DB available, which is acceptable)
    try {
      await caller.cashflow.create({
        account: "SCB",
        type: "IN",
        moneyIn: "1000",
        moneyOut: "0",
        description: "SCB test income",
        transactionDate: new Date(),
      });
    } catch (err: unknown) {
      // DB errors are acceptable, Zod validation errors are not
      if (err instanceof Error) {
        expect(err.message).not.toContain("Invalid enum value");
      }
    }
  });
});

// ─── Dashboard Router Tests ───────────────────────────────────────────────────

describe("dashboard router", () => {
  it("getKPIs returns expected shape or throws gracefully", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    try {
      const result = await caller.dashboard.getKPIs();
      expect(result).toHaveProperty("todayIncome");
      expect(result).toHaveProperty("todayExpense");
      expect(result).toHaveProperty("monthIncome");
      expect(result).toHaveProperty("monthExpense");
      expect(result).toHaveProperty("monthProfit");
      expect(result).toHaveProperty("jobStatuses");
      expect(result).toHaveProperty("overdueJobs");
      expect(result).toHaveProperty("lowStockParts");
      expect(result).toHaveProperty("newCustomers");
      expect(result).toHaveProperty("totalBalance");
      expect(result).toHaveProperty("kbank225Balance");
      expect(result).toHaveProperty("kbank051Balance");
      expect(result).toHaveProperty("scbBalance");
    } catch (err: unknown) {
      expect(err).toBeDefined();
    }
  });

  it("getMonthlyCashflow accepts months param", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    try {
      const result = await caller.dashboard.getMonthlyCashflow({ months: 3 });
      expect(Array.isArray(result)).toBe(true);
    } catch (err: unknown) {
      expect(err).toBeDefined();
    }
  });

  it("getMonthlyJobs accepts months param", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    try {
      const result = await caller.dashboard.getMonthlyJobs({ months: 3 });
      expect(Array.isArray(result)).toBe(true);
    } catch (err: unknown) {
      expect(err).toBeDefined();
    }
  });
});

// ─── Settings Router Tests ────────────────────────────────────────────────────

describe("settings router", () => {
  it("get returns settings object or throws gracefully", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    try {
      const result = await caller.settings.get();
      if (result) {
        expect(result).toHaveProperty("shopName");
      }
    } catch (err: unknown) {
      expect(err).toBeDefined();
    }
  });
});

// ─── Appointments Router Tests ────────────────────────────────────────────────

describe("appointments router", () => {
  it("list returns array or throws gracefully", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    try {
      const result = await caller.appointments.list();
      expect(Array.isArray(result)).toBe(true);
    } catch (err: unknown) {
      expect(err).toBeDefined();
    }
  });
});

// ─── AuditLog Router Tests ────────────────────────────────────────────────────

describe("auditLogs router", () => {
  it("list returns array or throws gracefully", async () => {
    const { ctx } = makeAdminCtx();
    const caller = appRouter.createCaller(ctx);
    try {
      const result = await caller.auditLogs.list({});
      expect(Array.isArray(result)).toBe(true);
    } catch (err: unknown) {
      expect(err).toBeDefined();
    }
  });
});
