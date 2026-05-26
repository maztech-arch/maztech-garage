import { eq, and, like, desc, asc, between, sql, or, gte, lte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  customers,
  InsertCustomer,
  Customer,
  vehicles,
  InsertVehicle,
  jobs,
  InsertJob,
  jobItems,
  InsertJobItem,
  parts,
  InsertPart,
  appointments,
  InsertAppointment,
  cashflow,
  InsertCashflow,
  auditLogs,
  InsertAuditLog,
  settings,
  Setting,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============== USER OPERATIONS ==============

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot upsert user: database not available"); return; }

  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];
    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);
    if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
    if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
    else if (user.openId === ENV.ownerOpenId) { values.role = "admin"; updateSet.role = "admin"; }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot get user: database not available"); return undefined; }
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============== CUSTOMER OPERATIONS ==============

export async function generateCustomerCode(): Promise<string> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const currentYear = new Date().getFullYear();
  const setting = await db.select().from(settings).limit(1);
  let lastCustomerNumber = setting[0]?.lastCustomerNumber || 0;
  lastCustomerNumber++;
  await db.update(settings).set({ lastCustomerNumber }).where(eq(settings.id, 1));
  return `CUST-${currentYear}-${String(lastCustomerNumber).padStart(5, "0")}`;
}

export async function createCustomer(data: InsertCustomer) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(customers).values(data);
}

export async function getCustomers(filters?: { search?: string; isActive?: boolean }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  let query: any = db.select().from(customers);
  if (filters?.isActive !== undefined) query = query.where(eq(customers.isActive, filters.isActive));
  if (filters?.search) {
    query = query.where(
      sql`${customers.name} LIKE ${`%${filters.search}%`} OR ${customers.phone} LIKE ${`%${filters.search}%`} OR ${customers.customerCode} LIKE ${`%${filters.search}%`}`
    );
  }
  return query.orderBy(desc(customers.createdAt));
}

export async function getCustomerById(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
  return result[0];
}

export async function updateCustomer(id: number, data: Partial<InsertCustomer>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(customers).set(data).where(eq(customers.id, id));
}

export async function deleteCustomer(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Check for related vehicles/jobs - soft delete instead
  const relatedVehicles = await db.select({ id: vehicles.id }).from(vehicles).where(eq(vehicles.customerId, id)).limit(1);
  const relatedJobs = await db.select({ id: jobs.id }).from(jobs).where(eq(jobs.customerId, id)).limit(1);
  if (relatedVehicles.length > 0 || relatedJobs.length > 0) {
    // Soft delete
    return db.update(customers).set({ isActive: false }).where(eq(customers.id, id));
  }
  return db.delete(customers).where(eq(customers.id, id));
}

// ============== VEHICLE OPERATIONS ==============

export async function createVehicle(data: InsertVehicle) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(vehicles).values(data);
}

export async function getVehicles(filters?: { customerId?: number; search?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  let query: any = db.select().from(vehicles);
  if (filters?.customerId) query = query.where(eq(vehicles.customerId, filters.customerId));
  if (filters?.search) {
    query = query.where(
      sql`${vehicles.licensePlate} LIKE ${`%${filters.search}%`} OR ${vehicles.brand} LIKE ${`%${filters.search}%`} OR ${vehicles.model} LIKE ${`%${filters.search}%`}`
    );
  }
  return query.orderBy(desc(vehicles.createdAt));
}

export async function getVehicleById(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(vehicles).where(eq(vehicles.id, id)).limit(1);
  return result[0];
}

export async function updateVehicle(id: number, data: Partial<InsertVehicle>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(vehicles).set(data).where(eq(vehicles.id, id));
}

export async function deleteVehicle(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Check for related jobs - soft delete instead
  const relatedJobs = await db.select({ id: jobs.id }).from(jobs).where(eq(jobs.vehicleId, id)).limit(1);
  if (relatedJobs.length > 0) {
    return db.update(vehicles).set({ isActive: false }).where(eq(vehicles.id, id));
  }
  return db.delete(vehicles).where(eq(vehicles.id, id));
}

// ============== JOB OPERATIONS ==============

export async function generateJobNumber(): Promise<string> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const currentYear = new Date().getFullYear();
  const setting = await db.select().from(settings).limit(1);
  let lastJobNumber = setting[0]?.lastJobNumber || 0;
  lastJobNumber++;
  await db.update(settings).set({ lastJobNumber }).where(eq(settings.id, 1));
  return `JOB-${currentYear}-${String(lastJobNumber).padStart(5, "0")}`;
}

export async function createJob(data: InsertJob) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Validate customerId and vehicleId must be > 0
  if (!data.customerId || data.customerId <= 0) throw new Error("กรุณาเลือกลูกค้า");
  if (!data.vehicleId || data.vehicleId <= 0) throw new Error("กรุณาเลือกรถ");
  return db.insert(jobs).values(data);
}

export async function getJobs(filters?: {
  customerId?: number;
  vehicleId?: number;
  status?: string;
  paymentStatus?: string;
  dateFrom?: Date;
  dateTo?: Date;
  search?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  let query: any = db.select().from(jobs);
  const conditions: any[] = [];
  if (filters?.customerId) conditions.push(eq(jobs.customerId, filters.customerId));
  if (filters?.vehicleId) conditions.push(eq(jobs.vehicleId, filters.vehicleId));
  if (filters?.status) conditions.push(eq(jobs.status, filters.status as any));
  if (filters?.paymentStatus) conditions.push(eq(jobs.paymentStatus, filters.paymentStatus as any));
  if (filters?.dateFrom) conditions.push(gte(jobs.jobDate, filters.dateFrom));
  if (filters?.dateTo) conditions.push(lte(jobs.jobDate, filters.dateTo));
  if (filters?.search) {
    conditions.push(
      sql`(${jobs.jobNo} LIKE ${`%${filters.search}%`} OR ${jobs.customerName} LIKE ${`%${filters.search}%`} OR ${jobs.licensePlate} LIKE ${`%${filters.search}%`})`
    );
  }
  if (conditions.length > 0) query = query.where(and(...conditions));
  return query.orderBy(desc(jobs.createdAt));
}

export async function getJobById(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1);
  return result[0];
}

export async function getJobByJobNo(jobNo: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(jobs).where(eq(jobs.jobNo, jobNo)).limit(1);
  return result[0];
}

export async function updateJob(id: number, data: Partial<InsertJob>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(jobs).set(data).where(eq(jobs.id, id));
}

export async function deleteJob(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Check for related cashflow - soft delete (cancel) instead
  const relatedCashflow = await db.select({ id: cashflow.id }).from(cashflow).where(eq(cashflow.jobId, id)).limit(1);
  if (relatedCashflow.length > 0) {
    return db.update(jobs).set({ status: "cancelled" }).where(eq(jobs.id, id));
  }
  // Hard delete only if no cashflow
  await db.delete(jobItems).where(eq(jobItems.jobId, id));
  return db.delete(jobs).where(eq(jobs.id, id));
}

/** Recalculate job totals from job_items and update jobs table */
export async function recalcJobTotals(jobId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const items = await db.select().from(jobItems).where(eq(jobItems.jobId, jobId));

  let totalLabor = 0;
  let totalParts = 0;
  let totalCost = 0;
  let discount = 0;

  for (const item of items) {
    const tp = Number(item.totalPrice);
    const tc = Number(item.totalCost);
    if (item.itemType === "labor") { totalLabor += tp; totalCost += tc; }
    else if (item.itemType === "parts") { totalParts += tp; totalCost += tc; }
    else if (item.itemType === "discount") { discount += Math.abs(tp); }
  }

  // Correct formula: no double-deducting discount
  const grossSell = totalLabor + totalParts;
  const netTotal = grossSell - discount;
  const grossProfit = netTotal - totalCost;
  const gpPercent = netTotal > 0 ? (grossProfit / netTotal) * 100 : 0;
  const totalSell = grossSell;

  await db.update(jobs).set({
    totalSell: String(totalSell),
    totalCost: String(totalCost),
    totalLabor: String(totalLabor),
    totalParts: String(totalParts),
    discount: String(discount),
    netTotal: String(netTotal),
    grossProfit: String(grossProfit),
    gpPercent: String(gpPercent.toFixed(2)),
  }).where(eq(jobs.id, jobId));

  return { totalSell, totalCost, totalLabor, totalParts, discount, netTotal, grossProfit, gpPercent };
}

// ============== JOB ITEM OPERATIONS ==============

export async function createJobItem(data: InsertJobItem) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(jobItems).values(data);
  // If it's a parts item linked to a part, deduct stock
  if (data.itemType === "parts" && data.partId) {
    const qty = Number(data.qty);
    await adjustPartStock(data.partId, -qty);
  }
  // Recalculate job totals
  await recalcJobTotals(data.jobId);
  return result;
}

export async function getJobItems(jobId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.select().from(jobItems).where(eq(jobItems.jobId, jobId)).orderBy(asc(jobItems.createdAt));
}

export async function getJobItemById(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(jobItems).where(eq(jobItems.id, id)).limit(1);
  return result[0];
}

export async function updateJobItem(id: number, data: Partial<InsertJobItem>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const existing = await getJobItemById(id);
  if (!existing) throw new Error("Job item not found");
  await db.update(jobItems).set(data).where(eq(jobItems.id, id));
  // Recalculate job totals
  await recalcJobTotals(existing.jobId);
}

export async function deleteJobItem(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const existing = await getJobItemById(id);
  if (!existing) throw new Error("Job item not found");
  // If it's a parts item, restore stock
  if (existing.itemType === "parts" && existing.partId) {
    const qty = Number(existing.qty);
    await adjustPartStock(existing.partId, qty);
  }
  await db.delete(jobItems).where(eq(jobItems.id, id));
  // Recalculate job totals
  await recalcJobTotals(existing.jobId);
}

// ============== PARTS OPERATIONS ==============

export async function createPart(data: InsertPart) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(parts).values(data);
}

export async function getParts(filters?: { search?: string; category?: string; isActive?: boolean; lowStock?: boolean }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  let query: any = db.select().from(parts);
  const conditions: any[] = [];
  if (filters?.isActive !== undefined) conditions.push(eq(parts.isActive, filters.isActive));
  if (filters?.category) conditions.push(eq(parts.category, filters.category));
  if (filters?.lowStock) conditions.push(sql`${parts.stockQty} <= ${parts.minStockQty}`);
  if (filters?.search) {
    conditions.push(
      sql`(${parts.partName} LIKE ${`%${filters.search}%`} OR ${parts.partCode} LIKE ${`%${filters.search}%`})`
    );
  }
  if (conditions.length > 0) query = query.where(and(...conditions));
  return query.orderBy(desc(parts.createdAt));
}

export async function getPartById(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(parts).where(eq(parts.id, id)).limit(1);
  return result[0];
}

export async function updatePart(id: number, data: Partial<InsertPart>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(parts).set(data).where(eq(parts.id, id));
}

export async function adjustPartStock(id: number, quantity: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const part = await getPartById(id);
  if (!part) throw new Error("Part not found");
  const newStock = (part.stockQty || 0) + quantity;
  if (newStock < 0) throw new Error(`สต็อกไม่เพียงพอ (มีอยู่ ${part.stockQty} ชิ้น)`);
  return db.update(parts).set({ stockQty: newStock }).where(eq(parts.id, id));
}

export async function getCustomerByPhone(phone: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(customers).where(eq(customers.phone, phone)).limit(1);
  return result[0];
}

export async function getVehicleByLicensePlate(licensePlate: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(vehicles).where(eq(vehicles.licensePlate, licensePlate)).limit(1);
  return result[0];
}

export async function deletePart(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Check if part has been used in any job item - soft delete instead
  const usedInJob = await db.select({ id: jobItems.id }).from(jobItems).where(eq(jobItems.partId, id)).limit(1);
  if (usedInJob.length > 0) {
    return db.update(parts).set({ isActive: false }).where(eq(parts.id, id));
  }
  return db.delete(parts).where(eq(parts.id, id));
}

// ============== APPOINTMENT OPERATIONS ==============

export async function createAppointment(data: InsertAppointment) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(appointments).values(data);
}

export async function getAppointments(filters?: {
  customerId?: number;
  dateFrom?: Date;
  dateTo?: Date;
  status?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  let query: any = db.select().from(appointments);
  const conditions: any[] = [];
  if (filters?.customerId) conditions.push(eq(appointments.customerId, filters.customerId));
  if (filters?.status) conditions.push(eq(appointments.status, filters.status as any));
  if (filters?.dateFrom) conditions.push(gte(appointments.appointmentDate, filters.dateFrom));
  if (filters?.dateTo) conditions.push(lte(appointments.appointmentDate, filters.dateTo));
  if (conditions.length > 0) query = query.where(and(...conditions));
  return query.orderBy(asc(appointments.appointmentDate));
}

export async function getAppointmentById(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(appointments).where(eq(appointments.id, id)).limit(1);
  return result[0];
}

export async function updateAppointment(id: number, data: Partial<InsertAppointment>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(appointments).set(data).where(eq(appointments.id, id));
}

export async function deleteAppointment(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.delete(appointments).where(eq(appointments.id, id));
}

// ============== CASHFLOW OPERATIONS (2 accounts: KBank-225, KBank-051) ==============

export async function createCashflow(data: InsertCashflow) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(cashflow).values(data);
  // Recalculate running balance for this account
  if (data.account) await recalcRunningBalance(data.account);
  return result;
}

export async function getCashflows(filters?: {
  account?: "KBank-225" | "KBank-051" | "SCB";
  type?: "IN" | "OUT";
  dateFrom?: Date;
  dateTo?: Date;
  category?: string;
  jobId?: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  let query: any = db.select().from(cashflow);
  const conditions: any[] = [];
  if (filters?.account) conditions.push(eq(cashflow.account, filters.account));
  if (filters?.type) conditions.push(eq(cashflow.type, filters.type));
  if (filters?.category) conditions.push(eq(cashflow.category, filters.category));
  if (filters?.jobId) conditions.push(eq(cashflow.jobId, filters.jobId));
  if (filters?.dateFrom) conditions.push(gte(cashflow.transactionDate, filters.dateFrom));
  if (filters?.dateTo) conditions.push(lte(cashflow.transactionDate, filters.dateTo));
  if (conditions.length > 0) query = query.where(and(...conditions));
  return query.orderBy(desc(cashflow.transactionDate));
}

export async function getCashflowById(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(cashflow).where(eq(cashflow.id, id)).limit(1);
  return result[0];
}

export async function updateCashflow(id: number, data: Partial<InsertCashflow>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const existing = await getCashflowById(id);
  await db.update(cashflow).set(data).where(eq(cashflow.id, id));
  // Recalculate running balance for affected account(s)
  const acct = (data.account || existing?.account) as "KBank-225" | "KBank-051" | "SCB" | undefined;
  if (acct) await recalcRunningBalance(acct);
  if (existing?.account && existing.account !== acct) await recalcRunningBalance(existing.account as any);
}

export async function deleteCashflow(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const existing = await getCashflowById(id);
  await db.delete(cashflow).where(eq(cashflow.id, id));
  if (existing?.account) await recalcRunningBalance(existing.account as any);
}

/** Recalculate running_balance for all rows of a specific account in date order */
export async function recalcRunningBalance(account: "KBank-225" | "KBank-051" | "SCB") {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const rows = await db
    .select()
    .from(cashflow)
    .where(eq(cashflow.account, account))
    .orderBy(asc(cashflow.transactionDate), asc(cashflow.id));

  let running = 0;
  for (const row of rows) {
    running += Number(row.moneyIn || 0) - Number(row.moneyOut || 0);
    await db.update(cashflow)
      .set({ runningBalance: String(running) })
      .where(eq(cashflow.id, row.id));
  }
}

/** Get account balance for a specific account */
export async function getAccountBalance(account: "KBank-225" | "KBank-051" | "SCB") {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db
    .select({
      totalIn: sql<number>`COALESCE(SUM(money_in), 0)`,
      totalOut: sql<number>`COALESCE(SUM(money_out), 0)`,
    })
    .from(cashflow)
    .where(eq(cashflow.account, account));
  const totalIn = Number(result[0]?.totalIn || 0);
  const totalOut = Number(result[0]?.totalOut || 0);
  return { totalIn, totalOut, balance: totalIn - totalOut };
}

// ============== AUDIT LOG OPERATIONS ==============

export async function addAuditLog(params: {
  userId?: number;
  module: string;
  action: "create" | "update" | "delete" | "status_change";
  recordId: number;
  oldValue?: unknown;
  newValue?: unknown;
  ipAddress?: string;
}) {
  const db = await getDb();
  if (!db) return; // audit log failure should not block main operation
  try {
    await db.insert(auditLogs).values({
      userId: params.userId,
      module: params.module,
      action: params.action,
      recordId: params.recordId,
      oldValue: params.oldValue as any,
      newValue: params.newValue as any,
      ipAddress: params.ipAddress,
    });
  } catch (e) {
    console.warn("[AuditLog] Failed to write audit log:", e);
  }
}

export async function getAuditLogs(filters?: { module?: string; action?: string; recordId?: number; limit?: number; offset?: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  let query: any = db.select().from(auditLogs);
  const conditions: any[] = [];
  if (filters?.module) conditions.push(eq(auditLogs.module, filters.module));
  if (filters?.action) conditions.push(eq(auditLogs.action, filters.action as any));
  if (filters?.recordId) conditions.push(eq(auditLogs.recordId, filters.recordId));
  if (conditions.length > 0) query = query.where(and(...conditions));
  query = query.orderBy(desc(auditLogs.createdAt));
  if (filters?.limit) query = query.limit(filters.limit);
  if (filters?.offset) query = query.offset(filters.offset);
  return query;
}

// ============== SETTINGS OPERATIONS ==============

export async function getSettings() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(settings).limit(1);
  // Auto-seed if no settings row
  if (result.length === 0) {
    await db.insert(settings).values({ id: 1 });
    const seeded = await db.select().from(settings).limit(1);
    return seeded[0];
  }
  return result[0];
}

export async function updateSettings(data: Partial<Setting>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(settings).set(data).where(eq(settings.id, 1));
}

// ============== DASHBOARD KPI OPERATIONS ==============

export async function getDashboardKPIs() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayEnd = new Date(today);
  todayEnd.setHours(23, 59, 59, 999);

  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  monthEnd.setHours(23, 59, 59, 999);

  // Get today's income (money_in) and expense (money_out) from cashflow
  const todayCashflow = await db
    .select({
      totalIn: sql<number>`COALESCE(SUM(money_in), 0)`,
      totalOut: sql<number>`COALESCE(SUM(money_out), 0)`,
    })
    .from(cashflow)
    .where(and(gte(cashflow.transactionDate, today), lte(cashflow.transactionDate, todayEnd)));

  // Get month's income and expense
  const monthCashflow = await db
    .select({
      totalIn: sql<number>`COALESCE(SUM(money_in), 0)`,
      totalOut: sql<number>`COALESCE(SUM(money_out), 0)`,
    })
    .from(cashflow)
    .where(and(gte(cashflow.transactionDate, monthStart), lte(cashflow.transactionDate, monthEnd)));

  // Get account balances
  const kbank225 = await getAccountBalance("KBank-225");
  const kbank051 = await getAccountBalance("KBank-051");

  // Get job status counts
  const jobStatuses = await db
    .select({ status: jobs.status, count: sql<number>`COUNT(*) as count` })
    .from(jobs)
    .groupBy(jobs.status);

  // Get overdue invoices
  const overdueJobs = await db
    .select({ count: sql<number>`COUNT(*) as count` })
    .from(jobs)
    .where(eq(jobs.paymentStatus, "overdue"));

  // Get low stock parts
  const lowStockParts = await db
    .select({ count: sql<number>`COUNT(*) as count` })
    .from(parts)
    .where(sql`${parts.stockQty} <= ${parts.minStockQty}`);

  // Get new customers this month
  const newCustomers = await db
    .select({ count: sql<number>`COUNT(*) as count` })
    .from(customers)
    .where(and(gte(customers.createdAt, monthStart), lte(customers.createdAt, monthEnd)));

  // Get total customers
  const totalCustomers = await db
    .select({ count: sql<number>`COUNT(*) as count` })
    .from(customers)
    .where(eq(customers.isActive, true));

  // Get month gross profit from jobs
  const monthProfit = await db
    .select({ total: sql<number>`COALESCE(SUM(gross_profit), 0)` })
    .from(jobs)
    .where(and(gte(jobs.jobDate, monthStart), lte(jobs.jobDate, monthEnd)));

  const todayIncome = Number(todayCashflow[0]?.totalIn || 0);
  const todayExpense = Number(todayCashflow[0]?.totalOut || 0);
  const monthIncome = Number(monthCashflow[0]?.totalIn || 0);
  const monthExpense = Number(monthCashflow[0]?.totalOut || 0);

  // Get SCB balance
  const scb = await getAccountBalance("SCB");

  return {
    todayIncome,
    todayExpense,
    todayProfit: todayIncome - todayExpense,
    monthIncome,
    monthExpense,
    monthProfit: Number(monthProfit[0]?.total || 0),
    kbank225Balance: kbank225.balance,
    kbank051Balance: kbank051.balance,
    scbBalance: scb.balance,
    totalBalance: kbank225.balance + kbank051.balance + scb.balance,
    jobStatuses: jobStatuses.reduce((acc, curr) => {
      acc[curr.status || "unknown"] = Number(curr.count);
      return acc;
    }, {} as Record<string, number>),
    overdueJobs: Number(overdueJobs[0]?.count || 0),
    lowStockParts: Number(lowStockParts[0]?.count || 0),
    newCustomers: Number(newCustomers[0]?.count || 0),
    totalCustomers: Number(totalCustomers[0]?.count || 0),
  };
}

/** Get monthly cashflow summary for chart (last N months) */
export async function getMonthlyCashflowSummary(months: number = 6) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .select({
      month: sql<string>`DATE_FORMAT(transaction_date, '%Y-%m')`,
      totalIn: sql<number>`COALESCE(SUM(money_in), 0)`,
      totalOut: sql<number>`COALESCE(SUM(money_out), 0)`,
    })
    .from(cashflow)
    .where(gte(cashflow.transactionDate, sql`DATE_SUB(CURDATE(), INTERVAL ${months} MONTH)`))
    .groupBy(sql`DATE_FORMAT(transaction_date, '%Y-%m')`)
    .orderBy(sql`DATE_FORMAT(transaction_date, '%Y-%m')`);

  return result;
}

/** Get monthly job summary for chart */
export async function getMonthlyJobSummary(months: number = 6) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .select({
      month: sql<string>`DATE_FORMAT(job_date, '%Y-%m')`,
      count: sql<number>`COUNT(*)`,
      totalSell: sql<number>`COALESCE(SUM(total_sell), 0)`,
      totalCost: sql<number>`COALESCE(SUM(total_cost), 0)`,
      grossProfit: sql<number>`COALESCE(SUM(gross_profit), 0)`,
    })
    .from(jobs)
    .where(gte(jobs.jobDate, sql`DATE_SUB(CURDATE(), INTERVAL ${months} MONTH)`))
    .groupBy(sql`DATE_FORMAT(job_date, '%Y-%m')`)
    .orderBy(sql`DATE_FORMAT(job_date, '%Y-%m')`);

  return result;
}
