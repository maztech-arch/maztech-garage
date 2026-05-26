import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Plus, Edit2, Trash2, Search } from "lucide-react";
import { toast } from "sonner";

export default function Vehicles() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    customerId: 0,
    licensePlate: "",
    brand: "",
    model: "",
    year: new Date().getFullYear(),
    color: "",
    lastMileage: 0,
    remark: "",
  });

  const { data: vehicles, isLoading, refetch } = trpc.vehicles.list.useQuery({
    search: searchTerm,
  });

  const { data: customers } = trpc.customers.list.useQuery();

  const createMutation = trpc.vehicles.create.useMutation({
    onSuccess: () => {
      toast.success("เพิ่มรถสำเร็จ");
      refetch();
      setIsOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast.error(`เกิดข้อผิดพลาด: ${error.message}`);
    },
  });

  const updateMutation = trpc.vehicles.update.useMutation({
    onSuccess: () => {
      toast.success("แก้ไขรถสำเร็จ");
      refetch();
      setIsOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast.error(`เกิดข้อผิดพลาด: ${error.message}`);
    },
  });

  const deleteMutation = trpc.vehicles.delete.useMutation({
    onSuccess: () => {
      toast.success("ลบรถสำเร็จ");
      refetch();
    },
    onError: (error) => {
      toast.error(`เกิดข้อผิดพลาด: ${error.message}`);
    },
  });

  const resetForm = () => {
    setFormData({
      customerId: 0,
      licensePlate: "",
      brand: "",
      model: "",
      year: new Date().getFullYear(),
      color: "",
      lastMileage: 0,
      remark: "",
    });
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.licensePlate.trim() || !formData.brand.trim() || !formData.customerId) {
      toast.error("กรุณากรอกข้อมูลที่จำเป็น");
      return;
    }

    if (editingId) {
      updateMutation.mutate({ id: editingId, ...formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (vehicle: typeof vehicles[number]) => {
    setFormData({
      customerId: vehicle.customerId,
      licensePlate: vehicle.licensePlate,
      brand: vehicle.brand,
      model: vehicle.model || "",
      year: vehicle.year || new Date().getFullYear(),
      color: vehicle.color || "",
      lastMileage: vehicle.lastMileage || 0,
      remark: vehicle.remark || "",
    });
    setEditingId(vehicle.id);
    setIsOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("ยืนยันการลบรถนี้?")) {
      deleteMutation.mutate({ id });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[var(--fg-primary)]">จัดการรถ</h1>
          <p className="text-[var(--fg-secondary)] mt-1">เพิ่ม แก้ไข และค้นหาข้อมูลรถ</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={() => resetForm()}
              className="btn btn-primary flex items-center gap-2"
            >
              <Plus size={20} />
              เพิ่มรถ
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[var(--bg-card)]">
            <DialogHeader>
              <DialogTitle className="text-[var(--fg-primary)]">
                {editingId ? "แก้ไขรถ" : "เพิ่มรถใหม่"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                  ลูกค้า *
                </label>
                <select
                  className="input"
                  value={formData.customerId}
                  onChange={(e) => setFormData({ ...formData, customerId: parseInt(e.target.value) })}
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
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    ยี่ห้อ *
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    placeholder="เช่น Toyota"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    รุ่น
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={formData.model}
                    onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                    placeholder="เช่น Vios"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    ปีรถ
                  </label>
                  <input
                    type="number"
                    className="input"
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    สี
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    placeholder="เช่น ขาว"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                  เลขไมล์ล่าสุด
                </label>
                <input
                  type="number"
                  className="input"
                  value={formData.lastMileage}
                  onChange={(e) => setFormData({ ...formData, lastMileage: parseInt(e.target.value) })}
                  placeholder="0"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                  หมายเหตุ
                </label>
                <textarea
                  className="input"
                  value={formData.remark}
                  onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
                  placeholder="เช่น รถสีขาว"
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
            placeholder="ค้นหาทะเบียนหรือยี่ห้อ..."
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
        ) : !vehicles || vehicles.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <p className="text-[var(--fg-secondary)] mb-2">ไม่พบข้อมูลรถ</p>
              <p className="text-sm text-[var(--fg-muted)]">เริ่มต้นโดยการเพิ่มรถใหม่</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--border)] bg-gray-50">
                  <th className="table-header">ทะเบียน</th>
                  <th className="table-header">ยี่ห้อ/รุ่น</th>
                  <th className="table-header">ปี</th>
                  <th className="table-header">สี</th>
                  <th className="table-header">เลขไมล์</th>
                  <th className="table-header">สถานะ</th>
                  <th className="table-header">การกระทำ</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map((vehicle: typeof vehicles[number]) => (
                  <tr key={vehicle.id} className="table-row">
                    <td className="table-cell font-mono font-medium">{vehicle.licensePlate}</td>
                    <td className="table-cell">{vehicle.brand} {vehicle.model}</td>
                    <td className="table-cell">{vehicle.year}</td>
                    <td className="table-cell">{vehicle.color || "-"}</td>
                    <td className="table-cell font-mono">{vehicle.lastMileage?.toLocaleString() || "-"}</td>
                    <td className="table-cell">
                      <span className={`badge-status ${vehicle.isActive ? "badge-success" : ""}`}>
                        {vehicle.isActive ? "ใช้งาน" : "ปิดใช้งาน"}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(vehicle)}
                          className="p-2 hover:bg-blue-50 rounded-lg transition-colors text-[var(--accent)]"
                          title="แก้ไข"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(vehicle.id)}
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
