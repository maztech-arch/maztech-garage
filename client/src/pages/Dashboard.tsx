import { useMemo } from "react";
import { trpc } from "@/lib/trpc";
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import {
  Loader2, TrendingUp, TrendingDown, Minus,
  DollarSign, CreditCard, Wrench, Users, Package, AlertTriangle,
} from "lucide-react";

function fmtCurrency(value: number) {
  return `฿ ${value.toLocaleString("th-TH", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function fmtMonth(ym: string) {
  const [y, m] = ym.split("-");
  const months = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  return months[parseInt(m) - 1] || ym;
}

interface KPICardProps {
  label: string;
  value: string;
  sublabel?: string;
  icon?: React.ReactNode;
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
  accent?: string;
}

function KPICard({ label, value, sublabel, icon, trend, trendValue, accent }: KPICardProps) {
  return (
    <div className="card p-6">
      <div className="flex items-start justify-between mb-3">
        <p className="text-sm font-medium text-[var(--fg-secondary)]">{label}</p>
        {icon && (
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${accent || "bg-gray-100"}`}>
            {icon}
          </div>
        )}
      </div>
      <p className="text-2xl font-bold text-[var(--fg-primary)] font-mono">{value}</p>
      {sublabel && <p className="text-xs text-[var(--fg-muted)] mt-1">{sublabel}</p>}
      {trend && trendValue && (
        <div className={`flex items-center gap-1 text-xs mt-2 font-medium ${
          trend === "up" ? "text-[var(--success)]" :
          trend === "down" ? "text-[var(--error)]" :
          "text-[var(--fg-secondary)]"
        }`}>
          {trend === "up" ? <TrendingUp size={12} /> : trend === "down" ? <TrendingDown size={12} /> : <Minus size={12} />}
          {trendValue}
        </div>
      )}
    </div>
  );
}

const COLORS = ["#111827", "#2563eb", "#6b7280", "#9ca3af", "#d1d5db", "#374151"];

export default function Dashboard() {
  const { data: kpis, isLoading } = trpc.dashboard.getKPIs.useQuery();
  const { data: monthlyCashflow } = trpc.dashboard.getMonthlyCashflow.useQuery({ months: 6 });
  const { data: monthlyJobs } = trpc.dashboard.getMonthlyJobs.useQuery({ months: 6 });

  const cashFlowData = useMemo(() => {
    if (!monthlyCashflow || monthlyCashflow.length === 0) return [];
    return monthlyCashflow.map((row: { month: string; totalIn: number; totalOut: number }) => ({
      date: fmtMonth(row.month),
      income: Number(row.totalIn),
      expense: Number(row.totalOut),
      profit: Number(row.totalIn) - Number(row.totalOut),
    }));
  }, [monthlyCashflow]);

  const jobProfitData = useMemo(() => {
    if (!monthlyJobs || monthlyJobs.length === 0) return [];
    return monthlyJobs.map((row: { month: string; count: number; totalSell: number; grossProfit: number }) => ({
      date: fmtMonth(row.month),
      jobs: Number(row.count),
      revenue: Number(row.totalSell),
      profit: Number(row.grossProfit),
    }));
  }, [monthlyJobs]);

  const jobStatusData = useMemo(() => {
    if (!kpis) return [];
    const statusMap: Record<string, string> = {
      received: "รับรถเข้า",
      in_progress: "กำลังซ่อม",
      waiting_parts: "รออะไหล่",
      waiting_approval: "รอการอนุมัติ",
      inspection: "ตรวจเช็ก",
      completed: "เสร็จแล้ว",
      ready_delivery: "พร้อมส่งมอบ",
      delivered: "ส่งมอบแล้ว",
      cancelled: "ยกเลิก",
    };
    return Object.entries(kpis.jobStatuses || {})
      .filter(([, count]) => Number(count) > 0)
      .map(([status, count], i) => ({
        name: statusMap[status] || status,
        value: Number(count),
        fill: COLORS[i % COLORS.length],
      }));
  }, [kpis]);

  const gpPercent = kpis?.monthIncome
    ? (((kpis.monthIncome - kpis.monthExpense) / kpis.monthIncome) * 100).toFixed(1)
    : "0";

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Loader2 className="animate-spin h-8 w-8 mx-auto mb-2 text-[var(--accent)]" />
          <p className="text-[var(--fg-secondary)]">กำลังโหลดข้อมูล...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-3xl font-bold text-[var(--fg-primary)]">Dashboard</h1>
        <p className="text-[var(--fg-secondary)] mt-1">สรุปข้อมูลรายรับ รายจ่าย และงานซ่อมแบบเรียลไทม์</p>
      </div>

      {/* Account Balances */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard
          label="ยอดเงินรวมทั้งหมด"
          value={fmtCurrency(kpis?.totalBalance || 0)}
          sublabel="รวม 3 บัญชี"
          icon={<DollarSign size={18} className="text-blue-600" />}
          accent="bg-blue-50"
        />
        <KPICard
          label="KBank-225 (รับเงิน)"
          value={fmtCurrency(kpis?.kbank225Balance || 0)}
          sublabel="บัญชีรับชำระค่าซ่อม"
          icon={<CreditCard size={18} className="text-green-600" />}
          accent="bg-green-50"
        />
        <KPICard
          label="KBank-051 (จ่ายเงิน)"
          value={fmtCurrency(kpis?.kbank051Balance || 0)}
          sublabel="บัญชีจ่ายค่าอะไหล่/ค่าใช้จ่าย"
          icon={<CreditCard size={18} className="text-orange-600" />}
          accent="bg-orange-50"
        />
        <KPICard
          label="SCB (สำรอง)"
          value={fmtCurrency(kpis?.scbBalance || 0)}
          sublabel="บัญชีสำรองไทยพาณิชย์"
          icon={<CreditCard size={18} className="text-purple-600" />}
          accent="bg-purple-50"
        />
      </div>

      {/* Daily KPIs */}
      <div className="grid-cols-kpi">
        <KPICard
          label="รายรับวันนี้"
          value={fmtCurrency(kpis?.todayIncome || 0)}
          sublabel="ยอดรับเงินประจำวัน"
          icon={<TrendingUp size={18} className="text-green-600" />}
          accent="bg-green-50"
          trend="up"
          trendValue="วันนี้"
        />
        <KPICard
          label="รายจ่ายวันนี้"
          value={fmtCurrency(kpis?.todayExpense || 0)}
          sublabel="ยอดจ่ายเงินประจำวัน"
          icon={<TrendingDown size={18} className="text-red-600" />}
          accent="bg-red-50"
          trend="down"
          trendValue="วันนี้"
        />
        <KPICard
          label="รายรับเดือนนี้"
          value={fmtCurrency(kpis?.monthIncome || 0)}
          sublabel="ยอดรวมเดือนปัจจุบัน"
          icon={<DollarSign size={18} className="text-blue-600" />}
          accent="bg-blue-50"
        />
        <KPICard
          label="กำไรขั้นต้นเดือนนี้"
          value={fmtCurrency(kpis?.monthProfit || 0)}
          sublabel={`GP ${gpPercent}%`}
          icon={<TrendingUp size={18} className="text-purple-600" />}
          accent="bg-purple-50"
          trend={(kpis?.monthProfit || 0) >= 0 ? "up" : "down"}
          trendValue={`${gpPercent}%`}
        />
      </div>

      {/* Job Status + Alerts */}
      <div className="grid-cols-2-lg">
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-[var(--fg-primary)] mb-4 flex items-center gap-2">
            <Wrench size={18} className="text-[var(--accent)]" />
            สถานะงานซ่อม
          </h3>
          {jobStatusData.length === 0 ? (
            <p className="text-sm text-[var(--fg-muted)] text-center py-8">ยังไม่มีงานซ่อม</p>
          ) : (
            <div className="space-y-3">
              {jobStatusData.map((item) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.fill }} />
                    <span className="text-sm text-[var(--fg-secondary)]">{item.name}</span>
                  </div>
                  <span className="text-lg font-bold text-[var(--fg-primary)] font-mono">{item.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-6">
          <h3 className="text-lg font-semibold text-[var(--fg-primary)] mb-4 flex items-center gap-2">
            <AlertTriangle size={18} className="text-[var(--warning)]" />
            แจ้งเตือนสำคัญ
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-xl bg-red-50">
              <div className="flex items-center gap-2">
                <DollarSign size={16} className="text-red-500" />
                <span className="text-sm text-red-700">ลูกหนี้ค้างชำระ</span>
              </div>
              <span className="text-lg font-bold text-red-600 font-mono">{kpis?.overdueJobs || 0} ราย</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-yellow-50">
              <div className="flex items-center gap-2">
                <Package size={16} className="text-yellow-600" />
                <span className="text-sm text-yellow-700">อะไหล่ใกล้หมด</span>
              </div>
              <span className="text-lg font-bold text-yellow-600 font-mono">{kpis?.lowStockParts || 0} รายการ</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-green-50">
              <div className="flex items-center gap-2">
                <Users size={16} className="text-green-600" />
                <span className="text-sm text-green-700">ลูกค้าใหม่เดือนนี้</span>
              </div>
              <span className="text-lg font-bold text-green-600 font-mono">{kpis?.newCustomers || 0} ราย</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-blue-50">
              <div className="flex items-center gap-2">
                <Users size={16} className="text-blue-600" />
                <span className="text-sm text-blue-700">ลูกค้าทั้งหมด</span>
              </div>
              <span className="text-lg font-bold text-blue-600 font-mono">{kpis?.totalCustomers || 0} ราย</span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid-cols-2-lg">
        {/* Cash Flow Chart */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-[var(--fg-primary)] mb-4">Cash Flow - 6 เดือนล่าสุด</h3>
          {cashFlowData.length === 0 ? (
            <div className="flex items-center justify-center h-64 text-[var(--fg-muted)] text-sm">
              ยังไม่มีข้อมูล Cash Flow
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={cashFlowData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" stroke="var(--fg-muted)" tick={{ fontSize: 12 }} />
                <YAxis stroke="var(--fg-muted)" tick={{ fontSize: 11 }} tickFormatter={(v) => `฿${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px" }}
                  formatter={(value: number) => [fmtCurrency(value), ""]}
                />
                <Legend />
                <Bar dataKey="income" fill="var(--accent)" name="รายรับ" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expense" fill="#9ca3af" name="รายจ่าย" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Job Status Distribution */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-[var(--fg-primary)] mb-4">สัดส่วนสถานะงานซ่อม</h3>
          {jobStatusData.length === 0 ? (
            <div className="flex items-center justify-center h-64 text-[var(--fg-muted)] text-sm">
              ยังไม่มีงานซ่อม
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={jobStatusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={3}
                  dataKey="value"
                  label={({ name, value }) => `${name} (${value})`}
                  labelLine={false}
                >
                  {jobStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number, name: string) => [value, name]} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Monthly Job Revenue Chart */}
      {jobProfitData.length > 0 && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-[var(--fg-primary)] mb-4">รายรับและกำไรจากงานซ่อม - 6 เดือนล่าสุด</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={jobProfitData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" stroke="var(--fg-muted)" tick={{ fontSize: 12 }} />
              <YAxis stroke="var(--fg-muted)" tick={{ fontSize: 11 }} tickFormatter={(v) => `฿${(v / 1000).toFixed(0)}k`} />
              <Tooltip
                contentStyle={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px" }}
                formatter={(value: number) => [fmtCurrency(value), ""]}
              />
              <Legend />
              <Bar dataKey="revenue" fill="var(--accent)" name="รายรับจากงานซ่อม" radius={[6, 6, 0, 0]} />
              <Bar dataKey="profit" fill="#10b981" name="กำไรขั้นต้น" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Monthly Summary */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-[var(--fg-primary)] mb-4">สรุปเดือนนี้</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="border-l-4 border-[var(--accent)] pl-4">
            <p className="text-sm text-[var(--fg-secondary)]">รายรับทั้งหมด</p>
            <p className="text-2xl font-bold text-[var(--fg-primary)] font-mono">{fmtCurrency(kpis?.monthIncome || 0)}</p>
          </div>
          <div className="border-l-4 border-[var(--warning)] pl-4">
            <p className="text-sm text-[var(--fg-secondary)]">รายจ่ายทั้งหมด</p>
            <p className="text-2xl font-bold text-[var(--fg-primary)] font-mono">{fmtCurrency(kpis?.monthExpense || 0)}</p>
          </div>
          <div className="border-l-4 border-[var(--success)] pl-4">
            <p className="text-sm text-[var(--fg-secondary)]">กำไรสุทธิ</p>
            <p className={`text-2xl font-bold font-mono ${(kpis?.monthIncome || 0) - (kpis?.monthExpense || 0) >= 0 ? "text-[var(--success)]" : "text-[var(--error)]"}`}>
              {fmtCurrency((kpis?.monthIncome || 0) - (kpis?.monthExpense || 0))}
            </p>
          </div>
          <div className="border-l-4 border-[var(--fg-secondary)] pl-4">
            <p className="text-sm text-[var(--fg-secondary)]">อัตรากำไร (GP%)</p>
            <p className="text-2xl font-bold text-[var(--fg-primary)] font-mono">{gpPercent}%</p>
          </div>
        </div>
      </div>
    </div>
  );
}
