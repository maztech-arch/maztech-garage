import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Plus, Edit2, Trash2, Search, CalendarClock, CheckCircle, XCircle } from "lucide-react";
import { toast } from "sonner";

const STATUS_OPTIONS = [
  { value: "scheduled", label: "นัดหมายแล้ว", color: "badge-info" },
  { value: "confirmed", label: "ยืนยันแล้ว", color: "badge-success" },
  { value: "arrived", label: "มาถึงแล้ว", color: "badge-warning" },
  { value: "in_progress", label: "กำลังดำเนินการ", color: "badge-warning" },
  { value: "completed", label: "เสร็จสิ้น", color: "badge-success" },
  { value: "cancelled", label: "ยกเลิก", color: "badge-error" },
  { value: "no_show", label: "ไม่มา", color: "badge-error" },
];

export default function Appointments() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    customerId: "",
    vehicleId: "",
    appointmentDate: new Date().toISOString().slice(0, 16),
    serviceType: "",
    description: "",
    estimatedDuration: "60",
    status: "scheduled",
    remark: "",
  });

  const { data: appointments, isLoading, refetch } = trpc.appointments.list.useQuery({
    ...(statusFilter ? { status: statusFilter as any } : {}),
  });
  const { data: customers } = trpc.customers.list.useQuery();
  const { data: vehicles } = trpc.vehicles.list.useQuery({
    ...(formData.customerId ? { customerId: Number(formData.customerId) } : {}),
  });

  const createMutation = trpc.appointments.create.useMutation({
    onSuccess: () => { toast.success("เพิ่มนัดหมายสำเร็จ"); refetch(); setIsOpen(false); resetForm(); },
    onError: (error) => toast.error(`เกิดข้อผิดพลาด: ${error.message}`),
  });

  const updateMutation = trpc.appointments.update.useMutation({
    onSuccess: () => { toast.success("แก้ไขนัดหมายสำเร็จ"); refetch(); setIsOpen(false); resetForm(); },
    onError: (error) => toast.error(`เกิดข้อผิดพลาด: ${error.message}`),
  });

  const deleteMutation = trpc.appointments.delete.useMutation({
    onSuccess: () => { toast.success("ลบนัดหมายสำเร็จ"); refetch(); },
    onError: (error) => toast.error(`เกิดข้อผิดพลาด: ${error.message}`),
  });

  const convertToJobMutation = trpc.appointments.convertToJob.useMutation({
    onSuccess: (data) => {
      toast.success(`สร้างใบสั่งซ่อม ${data.jobNo} สำเร็จ`);
      refetch();
    },
    onError: (error) => toast.error(`เกิดข้อผิดพลาด: ${error.message}`),
  });

  const resetForm = () => {
    setFormData({
      customerId: "", vehicleId: "", appointmentDate: new Date().toISOString().slice(0, 16),
      serviceType: "", description: "", estimatedDuration: "60", status: "scheduled", remark: "",
    });
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customerId || !formData.vehicleId || !formData.appointmentDate) {
      toast.error("กรุณากรอกข้อมูลที่จำเป็น");
      return;
    }
    const payload = {
      customerId: Number(formData.customerId),
      vehicleId: Number(formData.vehicleId),
      appointmentDate: new Date(formData.appointmentDate),
      serviceType: formData.serviceType || undefined,
      description: formData.description || undefined,
      estimatedDuration: formData.estimatedDuration ? Number(formData.estimatedDuration) : undefined,
      status: formData.status as any,
      remark: formData.remark || undefined,
    };
    if (editingId) {
      updateMutation.mutate({ id: editingId, ...payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  type AppointmentRow = NonNullable<typeof appointments>[number] & {
    serviceType?: string | null;
    estimatedDuration?: number | null;
    customerName?: string | null;
    licensePlate?: string | null;
  };

  const handleEdit = (appt: AppointmentRow) => {
    setFormData({
      customerId: String(appt.customerId),
      vehicleId: String(appt.vehicleId),
      appointmentDate: new Date(appt.appointmentDate).toISOString().slice(0, 16),
      serviceType: appt.serviceType || "",
      description: appt.description || "",
      estimatedDuration: String(appt.estimatedDuration || 60),
      status: appt.status,
      remark: appt.remark || "",
    });
    setEditingId(appt.id);
    setIsOpen(true);
  };

  const getStatusInfo = (status: string) => STATUS_OPTIONS.find((s) => s.value === status) || { label: status, color: "" };

  const filtered = appointments?.filter((a: AppointmentRow) => {
    if (searchTerm && !a.description?.toLowerCase().includes(searchTerm.toLowerCase()) &&
      !a.serviceType?.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  }) || [];

  const todayCount = appointments?.filter((a: AppointmentRow) => {
    const d = new Date(a.appointmentDate);
    const today = new Date();
    return d.toDateString() === today.toDateString();
  }).length || 0;

  const scheduledCount = appointments?.filter((a: AppointmentRow) => a.status === "scheduled" || a.status === "confirmed").length || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[var(--fg-primary)]">นัดหมาย</h1>
          <p className="text-[var(--fg-secondary)] mt-1">จัดการนัดหมายลูกค้าและแปลงเป็นใบสั่งซ่อม</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()} className="btn btn-primary flex items-center gap-2">
              <Plus size={20} />เพิ่มนัดหมาย
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[var(--bg-card)] max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-[var(--fg-primary)]">
                {editingId ? "แก้ไขนัดหมาย" : "เพิ่มนัดหมายใหม่"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">ลูกค้า *</label>
                  <select className="input" value={formData.customerId}
                    onChange={(e) => setFormData({ ...formData, customerId: e.target.value, vehicleId: "" })}>
                    <option value="">-- เลือกลูกค้า --</option>
                    {customers?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">รถ *</label>
                  <select className="input" value={formData.vehicleId}
                    onChange={(e) => setFormData({ ...formData, vehicleId: e.target.value })}>
                    <option value="">-- เลือกรถ --</option>
                    {vehicles?.map((v: any) => <option key={v.id} value={v.id}>{v.licensePlate} - {v.brand} {v.model}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">วันที่และเวลา *</label>
                  <input type="datetime-local" className="input" value={formData.appointmentDate}
                    onChange={(e) => setFormData({ ...formData, appointmentDate: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">เวลาโดยประมาณ (นาที)</label>
                  <input type="number" className="input" value={formData.estimatedDuration} min="15" step="15"
                    onChange={(e) => setFormData({ ...formData, estimatedDuration: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">ประเภทบริการ</label>
                <input type="text" className="input" value={formData.serviceType} placeholder="เช่น เปลี่ยนน้ำมันเครื่อง"
                  onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">รายละเอียด</label>
                <textarea className="input" value={formData.description} rows={2}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              </div>
              {editingId && (
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">สถานะ</label>
                  <select className="input" value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
                    {STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">หมายเหตุ</label>
                <textarea className="input" value={formData.remark} rows={2}
                  onChange={(e) => setFormData({ ...formData, remark: e.target.value })} />
              </div>
              <div className="flex gap-3 justify-end">
                <Button type="button" onClick={() => setIsOpen(false)} className="btn btn-outline">ยกเลิก</Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="btn btn-primary">
                  {createMutation.isPending || updateMutation.isPending ? <><Loader2 size={16} className="animate-spin" />กำลังบันทึก...</> : "บันทึก"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
              <CalendarClock size={20} className="text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-[var(--fg-secondary)]">นัดหมายวันนี้</p>
              <p className="text-2xl font-bold text-[var(--fg-primary)]">{todayCount}</p>
            </div>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
              <CheckCircle size={20} className="text-green-600" />
            </div>
            <div>
              <p className="text-sm text-[var(--fg-secondary)]">รอดำเนินการ</p>
              <p className="text-2xl font-bold text-[var(--fg-primary)]">{scheduledCount}</p>
            </div>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center">
              <XCircle size={20} className="text-gray-600" />
            </div>
            <div>
              <p className="text-sm text-[var(--fg-secondary)]">ทั้งหมด</p>
              <p className="text-2xl font-bold text-[var(--fg-primary)]">{appointments?.length || 0}</p>
            </div>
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
        <select className="input w-48" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">-- ทุกสถานะ --</option>
          {STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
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
              <CalendarClock size={48} className="mx-auto mb-3 text-[var(--fg-muted)]" />
              <p className="text-[var(--fg-secondary)] mb-2">ไม่พบนัดหมาย</p>
              <p className="text-sm text-[var(--fg-muted)]">เริ่มต้นโดยการเพิ่มนัดหมายใหม่</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--border)] bg-gray-50">
                  <th className="table-header">วันที่/เวลา</th>
                  <th className="table-header">ลูกค้า</th>
                  <th className="table-header">รถ</th>
                  <th className="table-header">บริการ</th>
                  <th className="table-header">เวลา (นาที)</th>
                  <th className="table-header">สถานะ</th>
                  <th className="table-header">การกระทำ</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((appt: AppointmentRow) => {
                  const statusInfo = getStatusInfo(appt.status);
                  return (
                    <tr key={appt.id} className="table-row">
                      <td className="table-cell">
                        <div className="text-sm font-medium">{new Date(appt.appointmentDate).toLocaleDateString("th-TH")}</div>
                        <div className="text-xs text-[var(--fg-secondary)]">{new Date(appt.appointmentDate).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })} น.</div>
                      </td>
                      <td className="table-cell">{(appt as any).customerName || `ID: ${appt.customerId}`}</td>
                      <td className="table-cell text-sm">{(appt as any).licensePlate || `ID: ${appt.vehicleId}`}</td>
                      <td className="table-cell text-sm">{appt.serviceType || appt.description || "-"}</td>
                      <td className="table-cell text-center">{appt.estimatedDuration || "-"}</td>
                      <td className="table-cell">
                        <span className={`badge ${statusInfo.color}`}>{statusInfo.label}</span>
                      </td>
                      <td className="table-cell">
                        <div className="flex gap-2 flex-wrap">
                          {(appt.status === "arrived" || appt.status === "confirmed") && (
                            <button
                              onClick={() => convertToJobMutation.mutate({ id: appt.id })}
                              disabled={convertToJobMutation.isPending}
                              className="text-xs px-2 py-1 bg-[var(--accent)] text-white rounded-lg hover:opacity-90 transition-opacity"
                              title="แปลงเป็นใบสั่งซ่อม"
                            >
                              {convertToJobMutation.isPending ? <Loader2 size={12} className="animate-spin" /> : "สร้างใบสั่งซ่อม"}
                            </button>
                          )}
                          <button onClick={() => handleEdit(appt)} className="p-1 hover:text-[var(--accent)] transition-colors" title="แก้ไข">
                            <Edit2 size={16} />
                          </button>
                          <button onClick={() => { if (confirm("ยืนยันการลบนัดหมายนี้?")) deleteMutation.mutate({ id: appt.id }); }}
                            className="p-1 hover:text-[var(--error)] transition-colors" title="ลบ">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
