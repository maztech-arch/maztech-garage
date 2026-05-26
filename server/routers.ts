import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import * as db from "./db";

// ============== CUSTOMER ROUTER ==============

const customerRouter = router({
  list: publicProcedure
    .input(z.object({ search: z.string().optional(), isActive: z.boolean().optional() }).optional())
    .query(async ({ input }) => db.getCustomers(input)),

  get: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => db.getCustomerById(input.id)),

  create: protectedProcedure
    .input(z.object({
      name: z.string().min(1, "กรุณากรอกชื่อลูกค้า"),
      phone: z.string().min(1, "กรุณากรอกเบอร์โทรศัพท์"),
      lineId: z.string().optional(),
      customerType: z.enum(["individual", "company"]).optional(),
      remark: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const customerCode = await db.generateCustomerCode();
      const result = await db.createCustomer({ customerCode, ...input });
      // Audit log
      await db.addAuditLog({ userId: ctx.user.id, module: "customers", action: "create", recordId: (result as any).insertId, newValue: { customerCode, ...input } });
      return { ...result, customerCode };
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      name: z.string().optional(),
      phone: z.string().optional(),
      lineId: z.string().optional(),
      customerType: z.enum(["individual", "company"]).optional(),
      remark: z.string().optional(),
      isActive: z.boolean().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      const old = await db.getCustomerById(id);
      const result = await db.updateCustomer(id, data);
      await db.addAuditLog({ userId: ctx.user.id, module: "customers", action: "update", recordId: id, oldValue: old, newValue: data });
      return result;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const old = await db.getCustomerById(input.id);
      const result = await db.deleteCustomer(input.id);
      await db.addAuditLog({ userId: ctx.user.id, module: "customers", action: "delete", recordId: input.id, oldValue: old });
      return result;
    }),
});

// ============== VEHICLE ROUTER ==============

const vehicleRouter = router({
  list: publicProcedure
    .input(z.object({ customerId: z.number().optional(), search: z.string().optional() }).optional())
    .query(async ({ input }) => db.getVehicles(input)),

  get: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => db.getVehicleById(input.id)),

  create: protectedProcedure
    .input(z.object({
      customerId: z.number().min(1, "กรุณาเลือกลูกค้า"),
      licensePlate: z.string().min(1, "กรุณากรอกทะเบียนรถ"),
      brand: z.string().min(1, "กรุณากรอกยี่ห้อรถ"),
      model: z.string().min(1, "กรุณากรอกรุ่นรถ"),
      year: z.number().optional(),
      color: z.string().optional(),
      lastMileage: z.number().optional(),
      remark: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const result = await db.createVehicle(input);
      await db.addAuditLog({ userId: ctx.user.id, module: "vehicles", action: "create", recordId: (result as any).insertId, newValue: input });
      return result;
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      licensePlate: z.string().optional(),
      brand: z.string().optional(),
      model: z.string().optional(),
      year: z.number().optional(),
      color: z.string().optional(),
      lastMileage: z.number().optional(),
      remark: z.string().optional(),
      isActive: z.boolean().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      const old = await db.getVehicleById(id);
      const result = await db.updateVehicle(id, data);
      await db.addAuditLog({ userId: ctx.user.id, module: "vehicles", action: "update", recordId: id, oldValue: old, newValue: data });
      return result;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const old = await db.getVehicleById(input.id);
      const result = await db.deleteVehicle(input.id);
      await db.addAuditLog({ userId: ctx.user.id, module: "vehicles", action: "delete", recordId: input.id, oldValue: old });
      return result;
    }),
});

// ============== JOB ROUTER ==============

const jobRouter = router({
  list: publicProcedure
    .input(z.object({
      customerId: z.number().optional(),
      vehicleId: z.number().optional(),
      status: z.string().optional(),
      paymentStatus: z.string().optional(),
      dateFrom: z.date().optional(),
      dateTo: z.date().optional(),
      search: z.string().optional(),
    }).optional())
    .query(async ({ input }) => db.getJobs(input)),

  get: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => db.getJobById(input.id)),

  getByJobNo: publicProcedure
    .input(z.object({ jobNo: z.string() }))
    .query(async ({ input }) => db.getJobByJobNo(input.jobNo)),

  generateJobNumber: publicProcedure.query(async () => db.generateJobNumber()),

  create: protectedProcedure
    .input(z.object({
      jobDate: z.date(),
      customerId: z.number().min(1, "กรุณาเลือกลูกค้า"),
      vehicleId: z.number().min(1, "กรุณาเลือกรถ"),
      customerName: z.string().min(1),
      phone: z.string().optional(),
      licensePlate: z.string().min(1),
      carModel: z.string().optional(),
      mileage: z.number().optional(),
      problem: z.string().optional(),
      receptionist: z.string().optional(),
      dueDate: z.date().optional(),
      remark: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (input.customerId <= 0) throw new Error("กรุณาเลือกลูกค้า");
      if (input.vehicleId <= 0) throw new Error("กรุณาเลือกรถ");
      const jobNo = await db.generateJobNumber();
      const result = await db.createJob({ jobNo, ...input });
      await db.addAuditLog({ userId: ctx.user.id, module: "jobs", action: "create", recordId: (result as any).insertId, newValue: { jobNo, ...input } });
      return { ...result, jobNo };
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      status: z.enum(["received", "in_progress", "waiting_parts", "waiting_approval", "inspection", "completed", "ready_delivery", "delivered", "cancelled"]).optional(),
      paymentStatus: z.enum(["unpaid", "partial", "paid", "overdue", "cancelled"]).optional(),
      problem: z.string().optional(),
      receptionist: z.string().optional(),
      dueDate: z.date().optional(),
      mileage: z.number().optional(),
      remark: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      const old = await db.getJobById(id);
      const result = await db.updateJob(id, data);
      const action = data.status ? "status_change" : "update";
      await db.addAuditLog({ userId: ctx.user.id, module: "jobs", action, recordId: id, oldValue: old ? { status: old.status } : undefined, newValue: data });
      return result;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const old = await db.getJobById(input.id);
      const result = await db.deleteJob(input.id);
      await db.addAuditLog({ userId: ctx.user.id, module: "jobs", action: "delete", recordId: input.id, oldValue: old });
      return result;
    }),

  recalcTotals: protectedProcedure
    .input(z.object({ jobId: z.number() }))
    .mutation(async ({ input }) => db.recalcJobTotals(input.jobId)),
});

// ============== JOB ITEM ROUTER ==============

const jobItemRouter = router({
  list: publicProcedure
    .input(z.object({ jobId: z.number() }))
    .query(async ({ input }) => db.getJobItems(input.jobId)),

  get: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => db.getJobItemById(input.id)),

  create: protectedProcedure
    .input(z.object({
      jobId: z.number(),
      partId: z.number().optional(),
      itemType: z.enum(["labor", "parts", "discount"]),
      itemName: z.string().min(1),
      qty: z.string(),
      unitCost: z.string().optional(),
      unitPrice: z.string(),
      totalCost: z.string().optional(),
      totalPrice: z.string(),
      grossProfit: z.string().optional(),
      gpPercent: z.string().optional(),
      remark: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const result = await db.createJobItem(input);
      await db.addAuditLog({ userId: ctx.user.id, module: "job_items", action: "create", recordId: (result as any).insertId, newValue: input });
      return result;
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      itemName: z.string().optional(),
      qty: z.string().optional(),
      unitCost: z.string().optional(),
      unitPrice: z.string().optional(),
      totalCost: z.string().optional(),
      totalPrice: z.string().optional(),
      grossProfit: z.string().optional(),
      gpPercent: z.string().optional(),
      remark: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      const result = await db.updateJobItem(id, data);
      await db.addAuditLog({ userId: ctx.user.id, module: "job_items", action: "update", recordId: id, newValue: data });
      return result;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const result = await db.deleteJobItem(input.id);
      await db.addAuditLog({ userId: ctx.user.id, module: "job_items", action: "delete", recordId: input.id });
      return result;
    }),
});

// ============== PARTS ROUTER ==============

const partsRouter = router({
  list: publicProcedure
    .input(z.object({
      search: z.string().optional(),
      category: z.string().optional(),
      isActive: z.boolean().optional(),
      lowStock: z.boolean().optional(),
    }).optional())
    .query(async ({ input }) => db.getParts(input)),

  get: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => db.getPartById(input.id)),

  create: protectedProcedure
    .input(z.object({
      partCode: z.string().min(1),
      partName: z.string().min(1),
      category: z.string().optional(),
      costPrice: z.string(),
      sellPrice: z.string(),
      stockQty: z.number().optional(),
      minStockQty: z.number().optional(),
      unit: z.string().optional(),
      supplier: z.string().optional(),
      remark: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const result = await db.createPart(input);
      await db.addAuditLog({ userId: ctx.user.id, module: "parts", action: "create", recordId: (result as any).insertId, newValue: input });
      return result;
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      partName: z.string().optional(),
      category: z.string().optional(),
      costPrice: z.string().optional(),
      sellPrice: z.string().optional(),
      minStockQty: z.number().optional(),
      supplier: z.string().optional(),
      remark: z.string().optional(),
      isActive: z.boolean().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      const old = await db.getPartById(id);
      const result = await db.updatePart(id, data);
      await db.addAuditLog({ userId: ctx.user.id, module: "parts", action: "update", recordId: id, oldValue: old, newValue: data });
      return result;
    }),

  adjustStock: protectedProcedure
    .input(z.object({ id: z.number(), quantity: z.number(), reason: z.string().optional() }))
    .mutation(async ({ input, ctx }) => {
      const old = await db.getPartById(input.id);
      const result = await db.adjustPartStock(input.id, input.quantity);
      await db.addAuditLog({ userId: ctx.user.id, module: "parts", action: "update", recordId: input.id, oldValue: { stockQty: old?.stockQty }, newValue: { stockQty: (old?.stockQty || 0) + input.quantity, reason: input.reason } });
      return result;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const old = await db.getPartById(input.id);
      const result = await db.deletePart(input.id);
      await db.addAuditLog({ userId: ctx.user.id, module: "parts", action: "delete", recordId: input.id, oldValue: old });
      return result;
    }),
});

// ============== APPOINTMENT ROUTER ==============

const appointmentRouter = router({
  list: publicProcedure
    .input(z.object({
      customerId: z.number().optional(),
      dateFrom: z.date().optional(),
      dateTo: z.date().optional(),
      status: z.string().optional(),
    }).optional())
    .query(async ({ input }) => db.getAppointments(input)),

  get: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => db.getAppointmentById(input.id)),

  create: protectedProcedure
    .input(z.object({
      customerId: z.number().min(1, "กรุณาเลือกลูกค้า"),
      vehicleId: z.number(),
      appointmentDate: z.date(),
      serviceType: z.string().optional(),
      description: z.string().optional(),
      estimatedDuration: z.number().optional(),
      status: z.enum(["scheduled","confirmed","arrived","rescheduled","cancelled","no_show","converted"]).optional(),
      remark: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { serviceType, estimatedDuration, ...rest } = input;
      const result = await db.createAppointment({ ...rest, description: serviceType ? `[${serviceType}] ${rest.description || ""}`.trim() : rest.description });
      await db.addAuditLog({ userId: ctx.user.id, module: "appointments", action: "create", recordId: (result as any).insertId, newValue: input });
      return result;
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      customerId: z.number().optional(),
      vehicleId: z.number().optional(),
      appointmentDate: z.date().optional(),
      serviceType: z.string().optional(),
      estimatedDuration: z.number().optional(),
      status: z.enum(["scheduled","confirmed","arrived","rescheduled","cancelled","no_show","converted"]).optional(),
      description: z.string().optional(),
      remark: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { id, serviceType, estimatedDuration, ...data } = input;
      const updateData: any = { ...data };
      if (serviceType) updateData.description = `[${serviceType}] ${data.description || ""}`.trim();
      const old = await db.getAppointmentById(id);
      const result = await db.updateAppointment(id, updateData);
      await db.addAuditLog({ userId: ctx.user.id, module: "appointments", action: "update", recordId: id, oldValue: old, newValue: input });
      return result;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const result = await db.deleteAppointment(input.id);
      await db.addAuditLog({ userId: ctx.user.id, module: "appointments", action: "delete", recordId: input.id });
      return result;
    }),

  convertToJob: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const appt = await db.getAppointmentById(input.id);
      if (!appt) throw new Error("ไม่พบนัดหมาย");
      const jobNo = await db.generateJobNumber();
      // Need customer + vehicle info to fill required fields
      const customer = await db.getCustomerById(appt.customerId);
      const vehicle = appt.vehicleId ? await db.getVehicleById(appt.vehicleId) : null;
      const jobResult = await db.createJob({
        jobNo,
        jobDate: new Date(),
        customerId: appt.customerId,
        vehicleId: appt.vehicleId ?? 0,
        customerName: customer?.name || "",
        licensePlate: vehicle?.licensePlate || "",
        carModel: vehicle ? `${vehicle.brand || ""} ${vehicle.model || ""}`.trim() : "",
        problem: appt.description || "งานซ่อมจากนัดหมาย",
        status: "received",
      });
      const jobId = (jobResult as any).insertId;
      await db.updateAppointment(input.id, { status: "converted" });
      await db.addAuditLog({ userId: ctx.user.id, module: "appointments", action: "status_change", recordId: input.id, newValue: { convertedToJobId: jobId, jobNo } });
      return { jobId, jobNo };
    }),
});

// ============== CASHFLOW ROUTER (2 accounts: KBank-225, KBank-051) ==============

const cashflowRouter = router({
  list: publicProcedure
    .input(z.object({
      account: z.enum(["KBank-225", "KBank-051", "SCB"]).optional(),
      type: z.enum(["IN", "OUT"]).optional(),
      dateFrom: z.date().optional(),
      dateTo: z.date().optional(),
      category: z.string().optional(),
      jobId: z.number().optional(),
    }).optional())
    .query(async ({ input }) => db.getCashflows(input)),

  get: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => db.getCashflowById(input.id)),

  getAccountBalance: publicProcedure
    .input(z.object({ account: z.enum(["KBank-225", "KBank-051", "SCB"]) }))
    .query(async ({ input }) => db.getAccountBalance(input.account)),

  getAllBalances: publicProcedure
    .query(async () => {
      const [k225, k051, scb] = await Promise.all([
        db.getAccountBalance("KBank-225"),
        db.getAccountBalance("KBank-051"),
        db.getAccountBalance("SCB"),
      ]);
      return { "KBank-225": k225, "KBank-051": k051, "SCB": scb, total: k225.balance + k051.balance + scb.balance };
    }),

  create: protectedProcedure
    .input(z.object({
      transactionDate: z.date(),
      account: z.enum(["KBank-225", "KBank-051", "SCB"]),
      type: z.enum(["IN", "OUT"]),
      category: z.string().min(1),
      description: z.string().optional(),
      moneyIn: z.string().optional(),
      moneyOut: z.string().optional(),
      jobId: z.number().optional(),
      reNo: z.string().optional(),
      payee: z.string().optional(),
      remark: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const result = await db.createCashflow(input);
      await db.addAuditLog({ userId: ctx.user.id, module: "cashflow", action: "create", recordId: (result as any).insertId, newValue: input });
      return result;
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      transactionDate: z.date().optional(),
      account: z.enum(["KBank-225", "KBank-051", "SCB"]).optional(),
      type: z.enum(["IN", "OUT"]).optional(),
      category: z.string().optional(),
      description: z.string().optional(),
      moneyIn: z.string().optional(),
      moneyOut: z.string().optional(),
      reNo: z.string().optional(),
      payee: z.string().optional(),
      remark: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      const old = await db.getCashflowById(id);
      const result = await db.updateCashflow(id, data);
      await db.addAuditLog({ userId: ctx.user.id, module: "cashflow", action: "update", recordId: id, oldValue: old, newValue: data });
      return result;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const old = await db.getCashflowById(input.id);
      const result = await db.deleteCashflow(input.id);
      await db.addAuditLog({ userId: ctx.user.id, module: "cashflow", action: "delete", recordId: input.id, oldValue: old });
      return result;
    }),
});

// ============== DASHBOARD ROUTER ==============

const dashboardRouter = router({
  getKPIs: publicProcedure.query(async () => db.getDashboardKPIs()),
  getMonthlyCashflow: publicProcedure
    .input(z.object({ months: z.number().optional() }).optional())
    .query(async ({ input }) => db.getMonthlyCashflowSummary(input?.months || 6)),
  getMonthlyJobs: publicProcedure
    .input(z.object({ months: z.number().optional() }).optional())
    .query(async ({ input }) => db.getMonthlyJobSummary(input?.months || 6)),
});

// ============== AUDIT LOG ROUTER ==============

const auditLogRouter = router({
  list: protectedProcedure
    .input(z.object({
      module: z.string().optional(),
      action: z.string().optional(),
      recordId: z.number().optional(),
      limit: z.number().optional(),
      offset: z.number().optional(),
    }).optional())
    .query(async ({ input }) => db.getAuditLogs(input)),
});

// ============== SETTINGS ROUTER ==============

const settingsRouter = router({
  get: publicProcedure.query(async () => db.getSettings()),

  update: protectedProcedure
    .input(z.object({
      shopName: z.string().optional(),
      shopAddress: z.string().optional(),
      shopPhone: z.string().optional(),
      shopEmail: z.string().optional(),
      reservePercent: z.string().optional(),
      partnerOh: z.string().optional(),
      partnerGuy: z.string().optional(),
      partnerOil: z.string().optional(),
      partnerPong: z.string().optional(),
      fixedRent: z.string().optional(),
      fixedMechanicSalary: z.string().optional(),
      fixedUtilities: z.string().optional(),
      defaultReceiveAccount: z.string().optional(),
      defaultPaymentAccount: z.string().optional(),
    }))
    .mutation(async ({ input }) => db.updateSettings(input)),
});

// ============== MAIN ROUTER ==============

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  customers: customerRouter,
  vehicles: vehicleRouter,
  jobs: jobRouter,
  jobItems: jobItemRouter,
  parts: partsRouter,
  appointments: appointmentRouter,
  cashflow: cashflowRouter,
  dashboard: dashboardRouter,
  auditLogs: auditLogRouter,
  settings: settingsRouter,
});

export type AppRouter = typeof appRouter;
