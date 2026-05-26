import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Plus, Edit2, Eye, Search } from "lucide-react";
import { toast } from "sonner";

const JOB_STATUSES = [
  { value: "received", label: "รับรถเข้า" },
  { value: "in_progress", label: "กำลังซ่อม" },
  { value: "waiting_parts", label: "รออะไหล่" },
  { value: "waiting_approval", label: "รอการอนุมัติ" },
  { value: "inspection", label: "ตรวจเช็ก" },
  { value: "completed", label: "เสร็จแล้ว" },
  { value: "ready_delivery", label: "พร้อมส่งมอบ" },
  { value: "delivered", label: "ส่งมอบแล้ว" },
  { value: "cancelled", label: "ยกเลิก" },
];

const PAYMENT_STATUSES = [
  { value: "unpaid", label: "ยังไม่ชำระ" },
  { value: "partial", label: "ชำระบางส่วน" },
  { value: "paid", label: "ชำระแล้ว" },
  { value: "overdue", label: "ค้างชำระ" },
];

export default function Jobs() {
  const [, navigate] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    customerId: 0,
    vehicleId: 0,
    customerName: "",
    phone: "",
    licensePlate: "",
    carModel: "",
    mileage: 0,
    problem: "",
    receptionist: "",
    dueDate: new Date().toISOString().split("T")[0],
    remark: "",
  });

  const { data: jobs, isLoading, refetch } = trpc.jobs.list.useQuery({
    search: searchTerm,
  });

  const { data: customers } = trpc.customers.list.useQuery();
  const { data: vehicles } = trpc.vehicles.list.useQuery();

  const createMutation = trpc.jobs.create.useMutation({
    onSuccess: () => {
      toast.success("เพิ่มใบสั่งซ่อมสำเร็จ");
      refetch();
      setIsOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast.error(`เกิดข้อผิดพลาด: ${error.message}`);
    },
  });

  const resetForm = () => {
    setFormData({
      customerId: 0,
      vehicleId: 0,
      customerName: "",
      phone: "",
      licensePlate: "",
      carModel: "",
      mileage: 0,
      problem: "",
      receptionist: "",
      dueDate: new Date().toISOString().split("T")[0],
      remark: "",
    });
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customerId || formData.customerId <= 0) {
      toast.error("กรุณาเลือกลูกค้าจากรายการ");
      return;
    }
    if (!formData.vehicleId || formData.vehicleId <= 0) {
      toast.error("กรุณาเลือกรถจากรายการ");
      return;
    }
    if (!formData.licensePlate.trim()) {
      toast.error("กรุณากรอกทะเบียนรถ");
      return;
    }

    createMutation.mutate({
      jobDate: new Date(),
      customerId: formData.customerId,
      vehicleId: formData.vehicleId,
      customerName: formData.customerName,
      phone: formData.phone,
      licensePlate: formData.licensePlate,
      carModel: formData.carModel,
      mileage: formData.mileage || undefined,
      problem: formData.problem,
      receptionist: formData.receptionist,
      dueDate: formData.dueDate ? new Date(formData.dueDate) : undefined,
      remark: formData.remark,
    });
  };

  const handleSelectCustomer = (customerId: number) => {
    const customer = customers?.find((c: typeof customers[number]) => c.id === customerId);
    if (customer) {
      setFormData({
        ...formData,
        customerId,
        customerName: customer.name,
        phone: customer.phone || "",
      });
    }
  };

  const handleSelectVehicle = (vehicleId: number) => {
    const vehicle = vehicles?.find((v: typeof vehicles[number]) => v.id === vehicleId);
    if (vehicle) {
      setFormData({
        ...formData,
        vehicleId,
        licensePlate: vehicle.licensePlate,
        carModel: `${vehicle.brand} ${vehicle.model}`,
        mileage: vehicle.lastMileage || 0,
      });
    }
  };

  const getStatusLabel = (status: string) => {
    return JOB_STATUSES.find((s) => s.value === status)?.label || status;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
      case "delivered":
        return "badge-success";
      case "cancelled":
        return "badge-error";
      case "waiting_parts":
      case "waiting_approval":
        return "badge-warning";
      default:
        return "";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[var(--fg-primary)]">ใบสั่งซ่อม</h1>
          <p className="text-[var(--fg-secondary)] mt-1">จัดการใบสั่งซ่อมและติดตามสถานะ</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={() => resetForm()}
              className="btn btn-primary flex items-center gap-2"
            >
              <Plus size={20} />
              เพิ่มใบสั่งซ่อม
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[var(--bg-card)] max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-[var(--fg-primary)]">เพิ่มใบสั่งซ่อมใหม่</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 max-h-96 overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    ลูกค้า
                  </label>
                  <select
                    className="input"
                    onChange={(e) => handleSelectCustomer(parseInt(e.target.value))}
                  >
                    <option value={0}>-- เลือกลูกค้า --</option>
                    {customers?.map((customer: typeof customers[number]) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    รถ
                  </label>
                  <select
                    className="input"
                    onChange={(e) => handleSelectVehicle(parseInt(e.target.value))}
                  >
                    <option value={0}>-- เลือกรถ --</option>
                    {vehicles?.map((vehicle: typeof vehicles[number]) => (
                      <option key={vehicle.id} value={vehicle.id}>
                        {vehicle.licensePlate} ({vehicle.brand} {vehicle.model})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                  ชื่อลูกค้า *
                </label>
                <input
                  type="text"
                  className="input"
                  value={formData.customerName}
                  onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                  placeholder="เช่น นายสมชาย"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    เบอร์โทรศัพท์
                  </label>
                  <input
                    type="tel"
                    className="input"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    ทะเบียนรถ *
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={formData.licensePlate}
                    onChange={(e) => setFormData({ ...formData, licensePlate: e.target.value })}
                    placeholder="เช่น กท 1234"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    รุ่นรถ
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={formData.carModel}
                    onChange={(e) => setFormData({ ...formData, carModel: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    เลขไมล์
                  </label>
                  <input
                    type="number"
                    className="input"
                    value={formData.mileage}
                    onChange={(e) => setFormData({ ...formData, mileage: parseInt(e.target.value) })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                  ปัญหา/อาการ
                </label>
                <textarea
                  className="input"
                  value={formData.problem}
                  onChange={(e) => setFormData({ ...formData, problem: e.target.value })}
                  placeholder="เช่น เปลี่ยนน้ำมัน ตรวจเช็กเบรก"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    ผู้รับรถ
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={formData.receptionist}
                    onChange={(e) => setFormData({ ...formData, receptionist: e.target.value })}
                    placeholder="เช่น นายสมศักดิ์"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    วันครบกำหนด
                  </label>
                  <input
                    type="date"
                    className="input"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                  หมายเหตุ
                </label>
                <textarea
                  className="input"
                  value={formData.remark}
                  onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
                  rows={2}
                />
              </div>

              <div className="flex gap-3 justify-end">
                <Button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="btn btn-outline"
                >
                  ยกเลิก
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="btn btn-primary"
                >
                  {createMutation.isPending ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      กำลังบันทึก...
                    </>
                  ) : (
                    "บันทึก"
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 text-[var(--fg-muted)]" size={20} />
          <input
            type="text"
            className="input pl-10"
            placeholder="ค้นหาเลขที่ใบสั่งซ่อมหรือชื่อลูกค้า..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <Loader2 className="animate-spin h-8 w-8 mx-auto mb-2 text-[var(--accent)]" />
              <p className="text-[var(--fg-secondary)]">กำลังโหลด...</p>
            </div>
          </div>
        ) : !jobs || jobs.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <p className="text-[var(--fg-secondary)] mb-2">ไม่พบใบสั่งซ่อม</p>
              <p className="text-sm text-[var(--fg-muted)]">เริ่มต้นโดยการเพิ่มใบสั่งซ่อมใหม่</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--border)] bg-gray-50">
                  <th className="table-header">เลขที่ใบสั่งซ่อม</th>
                  <th className="table-header">ลูกค้า</th>
                  <th className="table-header">ทะเบียน</th>
                  <th className="table-header">วันที่</th>
                  <th className="table-header">สถานะ</th>
                  <th className="table-header">ชำระเงิน</th>
                  <th className="table-header">การกระทำ</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job: typeof jobs[number]) => (
                  <tr key={job.id} className="table-row">
                    <td className="table-cell font-mono font-medium text-[var(--accent)]">{job.jobNo}</td>
                    <td className="table-cell">{job.customerName}</td>
                    <td className="table-cell font-mono">{job.licensePlate}</td>
                    <td className="table-cell text-sm">{new Date(job.jobDate).toLocaleDateString("th-TH")}</td>
                    <td className="table-cell">
                      <span className={`badge-status ${getStatusColor(job.status || "")}`}>
                        {getStatusLabel(job.status || "")}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className={`badge-status ${job.paymentStatus === "paid" ? "badge-success" : job.paymentStatus === "overdue" ? "badge-error" : ""}`}>
                        {PAYMENT_STATUSES.find((s) => s.value === job.paymentStatus)?.label || "-"}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-2">
                        <button
                          className="p-2 hover:bg-blue-50 rounded-lg transition-colors text-[var(--accent)]"
                          title="ดูรายละเอียด"
                          onClick={() => navigate(`/jobs/${job.id}`)}
                        >
                          <Eye size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
