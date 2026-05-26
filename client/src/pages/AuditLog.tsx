import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Loader2, Search, ScrollText, Filter } from "lucide-react";

const MODULE_OPTIONS = [
  { value: "customer", label: "ลูกค้า" },
  { value: "vehicle", label: "รถ" },
  { value: "job", label: "ใบสั่งซ่อม" },
  { value: "part", label: "อะไหล่" },
  { value: "cashflow", label: "รายรับ-รายจ่าย" },
  { value: "appointment", label: "นัดหมาย" },
  { value: "settings", label: "ตั้งค่า" },
];

const ACTION_OPTIONS = [
  { value: "create", label: "สร้าง", color: "badge-success" },
  { value: "update", label: "แก้ไข", color: "badge-warning" },
  { value: "delete", label: "ลบ", color: "badge-error" },
  { value: "status_change", label: "เปลี่ยนสถานะ", color: "badge-info" },
  { value: "stock_adjust", label: "ปรับสต็อก", color: "badge-info" },
];

export default function AuditLog() {
  const [searchTerm, setSearchTerm] = useState("");
  const [moduleFilter, setModuleFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 50;

  const { data: logs, isLoading } = trpc.auditLogs.list.useQuery({
    ...(moduleFilter ? { module: moduleFilter } : {}),
    ...(actionFilter ? { action: actionFilter } : {}),
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });

  type LogRow = NonNullable<typeof logs>[number];

  const getActionInfo = (action: string) =>
    ACTION_OPTIONS.find((a) => a.value === action) || { label: action, color: "" };

  const getModuleLabel = (module: string) =>
    MODULE_OPTIONS.find((m) => m.value === module)?.label || module;

  const filtered = logs?.filter((log: LogRow) => {
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      if (!log.description?.toLowerCase().includes(q) &&
        !log.module?.toLowerCase().includes(q) &&
        !log.action?.toLowerCase().includes(q)) return false;
    }
    return true;
  }) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[var(--fg-primary)]">บันทึกกิจกรรม</h1>
          <p className="text-[var(--fg-secondary)] mt-1">ติดตามการเปลี่ยนแปลงข้อมูลทั้งหมดในระบบ</p>
        </div>
      </div>

      {/* Summary */}
      <div className="card p-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
            <ScrollText size={20} className="text-blue-600" />
          </div>
          <div>
            <p className="text-sm text-[var(--fg-secondary)]">รายการทั้งหมด</p>
            <p className="text-2xl font-bold text-[var(--fg-primary)]">{logs?.length || 0}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4 flex-wrap">
        <div className="flex-1 min-w-48 relative">
          <Search className="absolute left-3 top-3 text-[var(--fg-muted)]" size={20} />
          <input type="text" className="input pl-10" placeholder="ค้นหา..." value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
        <select className="input w-40" value={moduleFilter} onChange={(e) => { setModuleFilter(e.target.value); setPage(1); }}>
          <option value="">-- ทุกโมดูล --</option>
          {MODULE_OPTIONS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
        <select className="input w-40" value={actionFilter} onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}>
          <option value="">-- ทุกการกระทำ --</option>
          {ACTION_OPTIONS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="animate-spin h-8 w-8 text-[var(--accent)]" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <Filter size={48} className="mx-auto mb-3 text-[var(--fg-muted)]" />
              <p className="text-[var(--fg-secondary)] mb-2">ไม่พบบันทึกกิจกรรม</p>
              <p className="text-sm text-[var(--fg-muted)]">กิจกรรมจะถูกบันทึกอัตโนมัติเมื่อมีการเปลี่ยนแปลงข้อมูล</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--border)] bg-gray-50">
                  <th className="table-header">วันที่/เวลา</th>
                  <th className="table-header">โมดูล</th>
                  <th className="table-header">การกระทำ</th>
                  <th className="table-header">รายละเอียด</th>
                  <th className="table-header">ผู้ดำเนินการ</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((log: LogRow) => {
                  const actionInfo = getActionInfo(log.action);
                  return (
                    <tr key={log.id} className="table-row">
                      <td className="table-cell text-sm font-mono">
                        {new Date(log.createdAt).toLocaleDateString("th-TH")}{" "}
                        {new Date(log.createdAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                      </td>
                      <td className="table-cell">
                        <span className="badge">{getModuleLabel(log.module)}</span>
                      </td>
                      <td className="table-cell">
                        <span className={`badge ${actionInfo.color}`}>{actionInfo.label}</span>
                      </td>
                      <td className="table-cell text-sm text-[var(--fg-secondary)] max-w-md truncate">
                        {log.description || "-"}
                      </td>
                      <td className="table-cell text-sm">{(log as any).userName || `User #${log.userId}`}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {logs && logs.length >= PAGE_SIZE && (
        <div className="flex items-center justify-center gap-3">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
            className="btn btn-outline px-4 py-2 text-sm disabled:opacity-50">
            ก่อนหน้า
          </button>
          <span className="text-sm text-[var(--fg-secondary)]">หน้า {page}</span>
          <button onClick={() => setPage((p) => p + 1)} disabled={logs.length < PAGE_SIZE}
            className="btn btn-outline px-4 py-2 text-sm disabled:opacity-50">
            ถัดไป
          </button>
        </div>
      )}
    </div>
  );
}
