import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Plus, Edit2, Trash2, Search } from "lucide-react";
import { toast } from "sonner";

export default function Customers() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    lineId: "",
    customerType: "individual" as const,
    remark: "",
  });

  const { data: customers, isLoading, refetch } = trpc.customers.list.useQuery({
    search: searchTerm,
  });

  const createMutation = trpc.customers.create.useMutation({
    onSuccess: () => {
      toast.success("เพิ่มลูกค้าสำเร็จ");
      refetch();
      setIsOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast.error(`เกิดข้อผิดพลาด: ${error.message}`);
    },
  });

  const updateMutation = trpc.customers.update.useMutation({
    onSuccess: () => {
      toast.success("แก้ไขลูกค้าสำเร็จ");
      refetch();
      setIsOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast.error(`เกิดข้อผิดพลาด: ${error.message}`);
    },
  });

  const deleteMutation = trpc.customers.delete.useMutation({
    onSuccess: () => {
      toast.success("ลบลูกค้าสำเร็จ");
      refetch();
    },
    onError: (error) => {
      toast.error(`เกิดข้อผิดพลาด: ${error.message}`);
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      phone: "",
      lineId: "",
      customerType: "individual",
      remark: "",
    });
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("กรุณากรอกชื่อลูกค้า");
      return;
    }

    if (editingId) {
      updateMutation.mutate({ id: editingId, ...formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (customer: typeof customers[number]) => {
    setFormData({
      name: customer.name || "",
      phone: customer.phone || "",
      lineId: customer.lineId || "",
      customerType: customer.customerType || "individual",
      remark: customer.remark || "",
    });
    setEditingId(customer.id);
    setIsOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("ยืนยันการลบลูกค้านี้?")) {
      deleteMutation.mutate({ id });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[var(--fg-primary)]">จัดการลูกค้า</h1>
          <p className="text-[var(--fg-secondary)] mt-1">เพิ่ม แก้ไข และค้นหาข้อมูลลูกค้า</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={() => resetForm()}
              className="btn btn-primary flex items-center gap-2"
            >
              <Plus size={20} />
              เพิ่มลูกค้า
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[var(--bg-card)]">
            <DialogHeader>
              <DialogTitle className="text-[var(--fg-primary)]">
                {editingId ? "แก้ไขลูกค้า" : "เพิ่มลูกค้าใหม่"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                  ชื่อลูกค้า *
                </label>
                <input
                  type="text"
                  className="input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="เช่น นายสมชาย"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                  เบอร์โทรศัพท์
                </label>
                <input
                  type="tel"
                  className="input"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="เช่น 081-234-5678"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                  Line ID
                </label>
                <input
                  type="text"
                  className="input"
                  value={formData.lineId}
                  onChange={(e) => setFormData({ ...formData, lineId: e.target.value })}
                  placeholder="เช่น somchai123"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                  ประเภทลูกค้า
                </label>
                <select
                  className="input"
                  value={formData.customerType}
                  onChange={(e) => setFormData({ ...formData, customerType: e.target.value as any })}
                >
                  <option value="individual">บุคคลธรรมชาติ</option>
                  <option value="company">บริษัท</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                  หมายเหตุ
                </label>
                <textarea
                  className="input"
                  value={formData.remark}
                  onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
                  placeholder="เช่น ลูกค้าประจำ"
                  rows={3}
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
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="btn btn-primary"
                >
                  {createMutation.isPending || updateMutation.isPending ? (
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
            placeholder="ค้นหาชื่อหรือเบอร์โทรศัพท์..."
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
        ) : !customers || customers.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <p className="text-[var(--fg-secondary)] mb-2">ไม่พบข้อมูลลูกค้า</p>
              <p className="text-sm text-[var(--fg-muted)]">เริ่มต้นโดยการเพิ่มลูกค้าใหม่</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--border)] bg-gray-50">
                  <th className="table-header">รหัสลูกค้า</th>
                  <th className="table-header">ชื่อ</th>
                  <th className="table-header">เบอร์โทรศัพท์</th>
                  <th className="table-header">Line ID</th>
                  <th className="table-header">ประเภท</th>
                  <th className="table-header">สถานะ</th>
                  <th className="table-header">การกระทำ</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer: typeof customers[number]) => (
                  <tr key={customer.id} className="table-row">
                    <td className="table-cell font-mono text-xs">{customer.customerCode}</td>
                    <td className="table-cell font-medium">{customer.name}</td>
                    <td className="table-cell">{customer.phone || "-"}</td>
                    <td className="table-cell">{customer.lineId || "-"}</td>
                    <td className="table-cell">
                      <span className="badge-status">
                        {customer.customerType === "individual" ? "บุคคลธรรมชาติ" : "บริษัท"}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className={`badge-status ${customer.isActive ? "badge-success" : ""}`}>
                        {customer.isActive ? "ใช้งาน" : "ปิดใช้งาน"}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(customer)}
                          className="p-2 hover:bg-blue-50 rounded-lg transition-colors text-[var(--accent)]"
                          title="แก้ไข"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(customer.id)}
                          className="p-2 hover:bg-red-50 rounded-lg transition-colors text-[var(--error)]"
                          title="ลบ"
                        >
                          <Trash2 size={18} />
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
