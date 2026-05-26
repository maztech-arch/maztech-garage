import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Loader2, Download, TrendingUp, TrendingDown, DollarSign, Wrench } from "lucide-react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { toast } from "sonner";

const REPORT_TYPES = [
  { value: "revenue", label: "รายรับ" },
  { value: "expense", label: "รายจ่าย" },
  { value: "profit", label: "กำไร/ขาดทุน" },
  { value: "job", label: "งานซ่อม" },
];

const COLORS = ["#2563eb", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#111827", "#6b7280"];

function fmtCurrency(value: number) {
  return `฿ ${value.toLocaleString("th-TH", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function fmtMonth(ym: string) {
  const [, m] = ym.split("-");
  const months = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  return months[parseInt(m) - 1] || ym;
}

export default function Reports() {
  const [reportType, setReportType] = useState("revenue");

  // Fetch real data
  const { data: kpis, isLoading: kpisLoading } = trpc.dashboard.getKPIs.useQuery();
  const { data: monthlyCashflow, isLoading: cashflowLoading } = trpc.dashboard.getMonthlyCashflow.useQuery({ months: 12 });
  const { data: monthlyJobs, isLoading: jobsLoading } = trpc.dashboard.getMonthlyJobs.useQuery({ months: 12 });

  const isLoading = kpisLoading || cashflowLoading || jobsLoading;

  // Process cashflow data
  const cashflowChartData = useMemo(() => {
    if (!monthlyCashflow) return [];
    return monthlyCashflow.map((row: { month: string; totalIn: number; totalOut: number }) => ({
      month: fmtMonth(row.month),
      รายรับ: Number(row.totalIn),
      รายจ่าย: Number(row.totalOut),
      กำไร: Number(row.totalIn) - Number(row.totalOut),
    }));
  }, [monthlyCashflow]);

  // Process jobs data
  const jobsChartData = useMemo(() => {
    if (!monthlyJobs) return [];
    return monthlyJobs.map((row: { month: string; count: number; totalSell: number; totalCost: number; grossProfit: number }) => ({
      month: fmtMonth(row.month),
      งานซ่อม: Number(row.count),
      รายรับ: Number(row.totalSell),
      ต้นทุน: Number(row.totalCost),
      กำไร: Number(row.grossProfit),
    }));
  }, [monthlyJobs]);

  // Summary totals from cashflow
  const totalRevenue = useMemo(() => {
    if (!monthlyCashflow) return 0;
    return monthlyCashflow.reduce((sum: number, row: { totalIn: number }) => sum + Number(row.totalIn), 0);
  }, [monthlyCashflow]);

  const totalExpense = useMemo(() => {
    if (!monthlyCashflow) return 0;
    return monthlyCashflow.reduce((sum: number, row: { totalOut: number }) => sum + Number(row.totalOut), 0);
  }, [monthlyCashflow]);

  const totalProfit = totalRevenue - totalExpense;
  const gpPercent = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : "0";

  const totalJobs = useMemo(() => {
    if (!monthlyJobs) return 0;
    return monthlyJobs.reduce((sum: number, row: { count: number }) => sum + Number(row.count), 0);
  }, [monthlyJobs]);

  // Job status data from KPIs
  const jobStatusData = useMemo(() => {
    if (!kpis?.jobStatuses) return [];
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
    return Object.entries(kpis.jobStatuses)
      .filter(([, count]) => Number(count) > 0)
      .map(([status, count], i) => ({
        name: statusMap[status] || status,
        value: Number(count),
        fill: COLORS[i % COLORS.length],
      }));
  }, [kpis]);

  const handleExport = (format: "pdf" | "excel") => {
    toast.info(`กำลังเตรียมส่งออกรายงาน ${format.toUpperCase()}...`);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Loader2 className="animate-spin h-8 w-8 mx-auto mb-2 text-[var(--accent)]" />
          <p className="text-[var(--fg-secondary)]">กำลังโหลดข้อมูลรายงาน...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[var(--fg-primary)]">รายงาน & สถิติ</h1>
          <p className="text-[var(--fg-secondary)] mt-1">วิเคราะห์ผลประกอบการจากข้อมูลจริง</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => handleExport("excel")} className="flex items-center gap-2">
            <Download size={16} />
            Excel
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport("pdf")} className="flex items-center gap-2">
            <Download size={16} />
            PDF
          </Button>
        </div>
      </div>

      {/* Report Type Selector */}
      <div className="card p-4">
        <div className="flex flex-wrap gap-2">
          {REPORT_TYPES.map((type) => (
            <button
              key={type.value}
              onClick={() => setReportType(type.value)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                reportType === type.value
                  ? "bg-[var(--accent)] text-white"
                  : "bg-gray-100 text-[var(--fg-secondary)] hover:bg-gray-200"
              }`}
            >
              {type.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={16} className="text-green-600" />
            <p className="text-sm text-[var(--fg-secondary)]">รายรับรวม</p>
          </div>
          <p className="text-xl font-bold text-[var(--fg-primary)] font-mono">{fmtCurrency(totalRevenue)}</p>
          <p className="text-xs text-[var(--fg-muted)] mt-1">12 เดือนล่าสุด</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown size={16} className="text-red-500" />
            <p className="text-sm text-[var(--fg-secondary)]">รายจ่ายรวม</p>
          </div>
          <p className="text-xl font-bold text-[var(--fg-primary)] font-mono">{fmtCurrency(totalExpense)}</p>
          <p className="text-xs text-[var(--fg-muted)] mt-1">12 เดือนล่าสุด</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign size={16} className="text-blue-600" />
            <p className="text-sm text-[var(--fg-secondary)]">กำไรสุทธิ</p>
          </div>
          <p className={`text-xl font-bold font-mono ${totalProfit >= 0 ? "text-[var(--success)]" : "text-[var(--error)]"}`}>
            {fmtCurrency(totalProfit)}
          </p>
          <p className="text-xs text-[var(--fg-muted)] mt-1">GP {gpPercent}%</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-2">
            <Wrench size={16} className="text-purple-600" />
            <p className="text-sm text-[var(--fg-secondary)]">งานซ่อมทั้งหมด</p>
          </div>
          <p className="text-xl font-bold text-[var(--fg-primary)] font-mono">{totalJobs.toLocaleString()}</p>
          <p className="text-xs text-[var(--fg-muted)] mt-1">12 เดือนล่าสุด</p>
        </div>
      </div>

      {/* Charts by report type */}
      {(reportType === "revenue" || reportType === "expense") && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-[var(--fg-primary)] mb-4">
            {reportType === "revenue" ? "รายรับรายเดือน" : "รายจ่ายรายเดือน"} (12 เดือนล่าสุด)
          </h3>
          {cashflowChartData.length === 0 ? (
            <div className="flex items-center justify-center h-64 text-[var(--fg-muted)] text-sm">ยังไม่มีข้อมูล</div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={cashflowChartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" stroke="var(--fg-muted)" tick={{ fontSize: 12 }} />
                <YAxis stroke="var(--fg-muted)" tick={{ fontSize: 11 }} tickFormatter={(v) => `฿${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px" }}
                  formatter={(value: number) => [fmtCurrency(value), ""]}
                />
                <Legend />
                {reportType === "revenue" ? (
                  <Bar dataKey="รายรับ" fill="var(--accent)" radius={[6, 6, 0, 0]} />
                ) : (
                  <Bar dataKey="รายจ่าย" fill="#ef4444" radius={[6, 6, 0, 0]} />
                )}
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      )}

      {reportType === "profit" && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-[var(--fg-primary)] mb-4">กำไร/ขาดทุนรายเดือน (12 เดือนล่าสุด)</h3>
          {cashflowChartData.length === 0 ? (
            <div className="flex items-center justify-center h-64 text-[var(--fg-muted)] text-sm">ยังไม่มีข้อมูล</div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={cashflowChartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" stroke="var(--fg-muted)" tick={{ fontSize: 12 }} />
                <YAxis stroke="var(--fg-muted)" tick={{ fontSize: 11 }} tickFormatter={(v) => `฿${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px" }}
                  formatter={(value: number) => [fmtCurrency(value), ""]}
                />
                <Legend />
                <Line type="monotone" dataKey="รายรับ" stroke="var(--accent)" strokeWidth={2} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="รายจ่าย" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="กำไร" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      )}

      {reportType === "job" && (
        <div className="grid-cols-2-lg">
          <div className="card p-6">
            <h3 className="text-lg font-semibold text-[var(--fg-primary)] mb-4">รายรับจากงานซ่อมรายเดือน</h3>
            {jobsChartData.length === 0 ? (
              <div className="flex items-center justify-center h-64 text-[var(--fg-muted)] text-sm">ยังไม่มีข้อมูล</div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={jobsChartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" stroke="var(--fg-muted)" tick={{ fontSize: 12 }} />
                  <YAxis stroke="var(--fg-muted)" tick={{ fontSize: 11 }} tickFormatter={(v) => `฿${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px" }}
                    formatter={(value: number) => [fmtCurrency(value), ""]}
                  />
                  <Legend />
                  <Bar dataKey="รายรับ" fill="var(--accent)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="กำไร" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="card p-6">
            <h3 className="text-lg font-semibold text-[var(--fg-primary)] mb-4">สถานะงานซ่อมปัจจุบัน</h3>
            {jobStatusData.length === 0 ? (
              <div className="flex items-center justify-center h-64 text-[var(--fg-muted)] text-sm">ยังไม่มีงานซ่อม</div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={jobStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {jobStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number, name: string) => [value, name]} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      )}

      {/* Detailed Table */}
      {cashflowChartData.length > 0 && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-[var(--fg-primary)] mb-4">ตารางสรุปรายเดือน</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)]">
                  <th className="text-left py-3 px-4 font-semibold text-[var(--fg-secondary)]">เดือน</th>
                  <th className="text-right py-3 px-4 font-semibold text-[var(--fg-secondary)]">รายรับ</th>
                  <th className="text-right py-3 px-4 font-semibold text-[var(--fg-secondary)]">รายจ่าย</th>
                  <th className="text-right py-3 px-4 font-semibold text-[var(--fg-secondary)]">กำไรสุทธิ</th>
                  <th className="text-right py-3 px-4 font-semibold text-[var(--fg-secondary)]">GP%</th>
                </tr>
              </thead>
              <tbody>
                {cashflowChartData.map((row) => {
                  const gp = row.รายรับ > 0 ? ((row.กำไร / row.รายรับ) * 100).toFixed(1) : "0";
                  return (
                    <tr key={row.month} className="border-b border-[var(--border)] hover:bg-gray-50 transition-colors">
                      <td className="py-3 px-4 font-medium text-[var(--fg-primary)]">{row.month}</td>
                      <td className="py-3 px-4 text-right font-mono text-green-600">{fmtCurrency(row.รายรับ)}</td>
                      <td className="py-3 px-4 text-right font-mono text-red-500">{fmtCurrency(row.รายจ่าย)}</td>
                      <td className={`py-3 px-4 text-right font-mono font-semibold ${row.กำไร >= 0 ? "text-[var(--success)]" : "text-[var(--error)]"}`}>
                        {fmtCurrency(row.กำไร)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[var(--fg-secondary)]">{gp}%</td>
                    </tr>
                  );
                })}
                <tr className="bg-gray-50 font-bold">
                  <td className="py-3 px-4 text-[var(--fg-primary)]">รวมทั้งหมด</td>
                  <td className="py-3 px-4 text-right font-mono text-green-600">{fmtCurrency(totalRevenue)}</td>
                  <td className="py-3 px-4 text-right font-mono text-red-500">{fmtCurrency(totalExpense)}</td>
                  <td className={`py-3 px-4 text-right font-mono ${totalProfit >= 0 ? "text-[var(--success)]" : "text-[var(--error)]"}`}>
                    {fmtCurrency(totalProfit)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-[var(--fg-secondary)]">{gpPercent}%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
