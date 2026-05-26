import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  date,
  boolean,
  json,
  uniqueIndex,
  index,
} from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Customers table - เก็บข้อมูลลูกค้า
 */
export const customers = mysqlTable(
  "customers",
  {
    id: int("id").autoincrement().primaryKey(),
    customerCode: varchar("customer_code", { length: 20 }).notNull().unique(),
    name: varchar("name", { length: 255 }).notNull(),
    phone: varchar("phone", { length: 20 }),
    lineId: varchar("line_id", { length: 100 }),
    customerType: mysqlEnum("customer_type", ["individual", "company"]).default("individual"),
    remark: text("remark"),
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    phoneIdx: index("idx_phone").on(table.phone),
  })
);

export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = typeof customers.$inferInsert;

/**
 * Vehicles table - เก็บข้อมูลรถ
 * FK: customer_id -> customers.id
 */
export const vehicles = mysqlTable(
  "vehicles",
  {
    id: int("id").autoincrement().primaryKey(),
    customerId: int("customer_id").notNull().references(() => customers.id),
    licensePlate: varchar("license_plate", { length: 20 }).notNull().unique(),
    brand: varchar("brand", { length: 100 }).notNull(),
    model: varchar("model", { length: 100 }).notNull(),
    year: int("year"),
    color: varchar("color", { length: 50 }),
    lastMileage: int("last_mileage"),
    remark: text("remark"),
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    customerIdIdx: index("idx_vehicle_customer_id").on(table.customerId),
  })
);

export type Vehicle = typeof vehicles.$inferSelect;
export type InsertVehicle = typeof vehicles.$inferInsert;

/**
 * Job Orders table - เก็บข้อมูลใบสั่งซ่อม
 * FK: customer_id -> customers.id, vehicle_id -> vehicles.id
 * NOTE: ลบ uniqueIndex ของ customerId ออก เพราะลูกค้า 1 คนมีหลาย Job ได้
 */
export const jobs = mysqlTable(
  "jobs",
  {
    id: int("id").autoincrement().primaryKey(),
    jobNo: varchar("job_no", { length: 20 }).notNull().unique(),
    jobDate: date("job_date").notNull(),
    customerId: int("customer_id").notNull().references(() => customers.id),
    vehicleId: int("vehicle_id").notNull().references(() => vehicles.id),
    customerName: varchar("customer_name", { length: 255 }).notNull(),
    phone: varchar("phone", { length: 20 }),
    licensePlate: varchar("license_plate", { length: 20 }).notNull(),
    carModel: varchar("car_model", { length: 100 }),
    mileage: int("mileage"),
    problem: text("problem"),
    receptionist: varchar("receptionist", { length: 100 }),
    status: mysqlEnum("status", [
      "received",
      "in_progress",
      "waiting_parts",
      "waiting_approval",
      "inspection",
      "completed",
      "ready_delivery",
      "delivered",
      "cancelled",
    ]).default("received"),
    dueDate: date("due_date"),
    paymentStatus: mysqlEnum("payment_status", [
      "unpaid",
      "partial",
      "paid",
      "overdue",
      "cancelled",
    ]).default("unpaid"),
    totalSell: decimal("total_sell", { precision: 12, scale: 2 }).default("0"),
    totalCost: decimal("total_cost", { precision: 12, scale: 2 }).default("0"),
    totalLabor: decimal("total_labor", { precision: 12, scale: 2 }).default("0"),
    totalParts: decimal("total_parts", { precision: 12, scale: 2 }).default("0"),
    discount: decimal("discount", { precision: 12, scale: 2 }).default("0"),
    netTotal: decimal("net_total", { precision: 12, scale: 2 }).default("0"),
    grossProfit: decimal("gross_profit", { precision: 12, scale: 2 }).default("0"),
    gpPercent: decimal("gp_percent", { precision: 5, scale: 2 }).default("0"),
    remark: text("remark"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    jobNoIdx: uniqueIndex("idx_job_no").on(table.jobNo),
    customerIdIdx: index("idx_job_customer_id").on(table.customerId),
    vehicleIdIdx: index("idx_job_vehicle_id").on(table.vehicleId),
    statusIdx: index("idx_job_status").on(table.status),
  })
);

export type Job = typeof jobs.$inferSelect;
export type InsertJob = typeof jobs.$inferInsert;

/**
 * Job Items table - เก็บรายการซ่อมแต่ละรายการ (ค่าแรง, อะไหล่, ส่วนลด)
 * FK: job_id -> jobs.id, part_id -> parts.id
 */
export const jobItems = mysqlTable(
  "job_items",
  {
    id: int("id").autoincrement().primaryKey(),
    jobId: int("job_id").notNull().references(() => jobs.id),
    partId: int("part_id").references(() => parts.id),
    itemType: mysqlEnum("item_type", ["labor", "parts", "discount"]).notNull(),
    itemName: varchar("item_name", { length: 255 }).notNull(),
    qty: decimal("qty", { precision: 10, scale: 2 }).notNull(),
    unitCost: decimal("unit_cost", { precision: 12, scale: 2 }).default("0"),
    unitPrice: decimal("unit_price", { precision: 12, scale: 2 }).notNull(),
    totalCost: decimal("total_cost", { precision: 12, scale: 2 }).default("0"),
    totalPrice: decimal("total_price", { precision: 12, scale: 2 }).notNull(),
    grossProfit: decimal("gross_profit", { precision: 12, scale: 2 }).default("0"),
    gpPercent: decimal("gp_percent", { precision: 5, scale: 2 }).default("0"),
    remark: text("remark"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    jobIdIdx: index("idx_job_item_job_id").on(table.jobId),
    partIdIdx: index("idx_job_item_part_id").on(table.partId),
  })
);

export type JobItem = typeof jobItems.$inferSelect;
export type InsertJobItem = typeof jobItems.$inferInsert;

/**
 * Parts table - เก็บข้อมูลอะไหล่
 */
export const parts = mysqlTable(
  "parts",
  {
    id: int("id").autoincrement().primaryKey(),
    partCode: varchar("part_code", { length: 50 }).notNull().unique(),
    partName: varchar("part_name", { length: 255 }).notNull(),
    category: varchar("category", { length: 100 }),
    costPrice: decimal("cost_price", { precision: 12, scale: 2 }).notNull(),
    sellPrice: decimal("sell_price", { precision: 12, scale: 2 }).notNull(),
    stockQty: int("stock_qty").default(0),
    minStockQty: int("min_stock_qty").default(5),
    unit: varchar("unit", { length: 20 }).default("ชิ้น"),
    supplier: varchar("supplier", { length: 100 }),
    remark: text("remark"),
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    partCodeIdx: uniqueIndex("idx_part_code").on(table.partCode),
  })
);

export type Part = typeof parts.$inferSelect;
export type InsertPart = typeof parts.$inferInsert;

/**
 * Appointments table - เก็บข้อมูลนัดหมาย
 * FK: customer_id -> customers.id, vehicle_id -> vehicles.id
 */
export const appointments = mysqlTable(
  "appointments",
  {
    id: int("id").autoincrement().primaryKey(),
    customerId: int("customer_id").notNull().references(() => customers.id),
    vehicleId: int("vehicle_id").references(() => vehicles.id),
    appointmentDate: date("appointment_date").notNull(),
    appointmentTime: varchar("appointment_time", { length: 10 }),
    description: text("description"),
    status: mysqlEnum("status", [
      "scheduled",
      "confirmed",
      "rescheduled",
      "cancelled",
      "no_show",
      "arrived",
      "converted",
    ]).default("scheduled"),
    jobId: int("job_id"),
    remark: text("remark"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    customerIdIdx: index("idx_appt_customer_id").on(table.customerId),
    dateIdx: index("idx_appt_date").on(table.appointmentDate),
  })
);

export type Appointment = typeof appointments.$inferSelect;
export type InsertAppointment = typeof appointments.$inferInsert;

/**
 * Cashflow table - เก็บข้อมูลรายรับ-รายจ่าย (2 บัญชี: KBank-225, KBank-051)
 * FK: job_id -> jobs.id
 */
export const cashflow = mysqlTable(
  "cashflow",
  {
    id: int("id").autoincrement().primaryKey(),
    transactionDate: date("transaction_date").notNull(),
    account: mysqlEnum("account", ["KBank-225", "KBank-051", "SCB"]).notNull().default("KBank-225"),
    type: mysqlEnum("type", ["IN", "OUT"]).notNull(),
    category: varchar("category", { length: 100 }).notNull(),
    description: text("description"),
    moneyIn: decimal("money_in", { precision: 12, scale: 2 }).default("0"),
    moneyOut: decimal("money_out", { precision: 12, scale: 2 }).default("0"),
    jobId: int("job_id").references(() => jobs.id),
    reNo: varchar("re_no", { length: 50 }),
    payee: varchar("payee", { length: 255 }),
    remark: text("remark"),
    runningBalance: decimal("running_balance", { precision: 12, scale: 2 }).default("0"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    dateIdx: index("idx_cashflow_date").on(table.transactionDate),
    accountIdx: index("idx_cashflow_account").on(table.account),
    jobIdIdx: index("idx_cashflow_job_id").on(table.jobId),
  })
);

export type Cashflow = typeof cashflow.$inferSelect;
export type InsertCashflow = typeof cashflow.$inferInsert;

/**
 * Audit Logs table - บันทึกการเปลี่ยนแปลงข้อมูลอัตโนมัติ
 */
export const auditLogs = mysqlTable(
  "audit_logs",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id"),
    module: varchar("module", { length: 50 }).notNull(),
    action: mysqlEnum("action", ["create", "update", "delete", "status_change"]).notNull(),
    recordId: int("record_id").notNull(),
    oldValue: json("old_value"),
    newValue: json("new_value"),
    ipAddress: varchar("ip_address", { length: 45 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    moduleIdx: index("idx_audit_module").on(table.module),
    actionIdx: index("idx_audit_action").on(table.action),
    createdAtIdx: index("idx_audit_created_at").on(table.createdAt),
  })
);

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = typeof auditLogs.$inferInsert;

/**
 * Settings table - เก็บข้อมูลตั้งค่าระบบ (มีแค่ 1 row, id=1 เสมอ)
 */
export const settings = mysqlTable("settings", {
  id: int("id").autoincrement().primaryKey(),
  shopName: varchar("shop_name", { length: 255 }).default("Maztech Garage"),
  shopAddress: text("shop_address"),
  shopPhone: varchar("shop_phone", { length: 20 }),
  shopEmail: varchar("shop_email", { length: 255 }),
  reservePercent: decimal("reserve_percent", { precision: 5, scale: 2 }).default("30"),
  partnerOh: decimal("partner_oh", { precision: 5, scale: 2 }).default("25"),
  partnerGuy: decimal("partner_guy", { precision: 5, scale: 2 }).default("25"),
  partnerOil: decimal("partner_oil", { precision: 5, scale: 2 }).default("25"),
  partnerPong: decimal("partner_pong", { precision: 5, scale: 2 }).default("25"),
  fixedRent: decimal("fixed_rent", { precision: 12, scale: 2 }).default("35000"),
  fixedMechanicSalary: decimal("fixed_mechanic_salary", { precision: 12, scale: 2 }).default("45000"),
  fixedUtilities: decimal("fixed_utilities", { precision: 12, scale: 2 }).default("3000"),
  defaultReceiveAccount: varchar("default_receive_account", { length: 50 }).default("KBank-225"),
  defaultPaymentAccount: varchar("default_payment_account", { length: 50 }).default("KBank-051"),
  lastJobNumber: int("last_job_number").default(0),
  lastCustomerNumber: int("last_customer_number").default(0),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Setting = typeof settings.$inferSelect;
export type InsertSetting = typeof settings.$inferInsert;

/**
 * Relations
 */
export const customersRelations = relations(customers, ({ many }) => ({
  vehicles: many(vehicles),
  jobs: many(jobs),
  appointments: many(appointments),
}));

export const vehiclesRelations = relations(vehicles, ({ one, many }) => ({
  customer: one(customers, {
    fields: [vehicles.customerId],
    references: [customers.id],
  }),
  jobs: many(jobs),
  appointments: many(appointments),
}));

export const jobsRelations = relations(jobs, ({ one, many }) => ({
  customer: one(customers, {
    fields: [jobs.customerId],
    references: [customers.id],
  }),
  vehicle: one(vehicles, {
    fields: [jobs.vehicleId],
    references: [vehicles.id],
  }),
  jobItems: many(jobItems),
  cashflows: many(cashflow),
  appointments: many(appointments),
}));

export const jobItemsRelations = relations(jobItems, ({ one }) => ({
  job: one(jobs, {
    fields: [jobItems.jobId],
    references: [jobs.id],
  }),
  part: one(parts, {
    fields: [jobItems.partId],
    references: [parts.id],
  }),
}));

export const partsRelations = relations(parts, ({ many }) => ({
  jobItems: many(jobItems),
}));

export const appointmentsRelations = relations(appointments, ({ one }) => ({
  customer: one(customers, {
    fields: [appointments.customerId],
    references: [customers.id],
  }),
  vehicle: one(vehicles, {
    fields: [appointments.vehicleId],
    references: [vehicles.id],
  }),
  job: one(jobs, {
    fields: [appointments.jobId],
    references: [jobs.id],
  }),
}));

export const cashflowRelations = relations(cashflow, ({ one }) => ({
  job: one(jobs, {
    fields: [cashflow.jobId],
    references: [jobs.id],
  }),
}));
