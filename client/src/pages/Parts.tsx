import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Plus, Edit2, Trash2, Search, TrendingDown } from "lucide-react";
import { toast } from "sonner";

const PART_CATEGORIES = [
  { value: "engine", label: "เครื่องยนต์" },
  { value: "transmission", label: "เกียร์" },
  { value: "suspension", label: "ระบบแขวน" },
  { value: "brake", label: "เบรก" },
  { value: "electrical", label: "ไฟฟ้า" },
  { value: "cooling", label: "ระบายความร้อน" },
  { value: "fuel", label: "ระบบเชื้อเพลิง" },
  { value: "exhaust", label: "ท่อไอเสีย" },
  { value: "steering", label: "พวงมาลัย" },
  { value: "body", label: "ตัวถัง" },
  { value: "other", label: "อื่นๆ" },
];

export default function Parts() {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    partName: "",
    partCode: "",
    category: "",
    unit: "ชิ้น",
    costPrice: 0,
    sellPrice: 0,
    stockQty: 0,
    minStockQty: 0,
    supplier: "",
    remark: "",
  });

  const { data: parts, isLoading, refetch } = trpc.parts.list.useQuery({
    search: searchTerm,
    category: categoryFilter,
  });

  const createMutation = trpc.parts.create.useMutation({
    onSuccess: () => {
      toast.success("เพิ่มอะไหล่สำเร็จ");
      refetch();
      setIsOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast.error(`เกิดข้อผิดพลาด: ${error.message}`);
    },
  });

  const updateMutation = trpc.parts.update.useMutation({
    onSuccess: () => {
      toast.success("แก้ไขอะไหล่สำเร็จ");
      refetch();
      setIsOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast.error(`เกิดข้อผิดพลาด: ${error.message}`);
    },
  });

  const deleteMutation = trpc.parts.delete.useMutation({
    onSuccess: () => {
      toast.success("ลบอะไหล่สำเร็จ");
      refetch();
    },
    onError: (error) => {
      toast.error(`เกิดข้อผิดพลาด: ${error.message}`);
    },
  });

  const resetForm = () => {
    setFormData({
      partName: "",
      partCode: "",
      category: "",
      unit: "ชิ้น",
      costPrice: 0,
      sellPrice: 0,
      stockQty: 0,
      minStockQty: 0,
      supplier: "",
      remark: "",
    });
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.partName.trim() || !formData.category) {
      toast.error("กรุณากรอกข้อมูลที่จำเป็น");
      return;
    }

    if (editingId) {
      updateMutation.mutate({
        id: editingId,
        partName: formData.partName,
        costPrice: formData.costPrice.toString(),
        sellPrice: formData.sellPrice.toString(),
        category: formData.category,
        minStockQty: formData.minStockQty,
        supplier: formData.supplier,
        remark: formData.remark,
      });
    } else {
      createMutation.mutate({
        partCode: formData.partCode || "",
        partName: formData.partName,
        costPrice: formData.costPrice.toString(),
        sellPrice: formData.sellPrice.toString(),
        category: formData.category,
        stockQty: formData.stockQty,
        minStockQty: formData.minStockQty,
        unit: formData.unit,
        supplier: formData.supplier,
        remark: formData.remark,
      });
    }
  };

  const handleEdit = (part: typeof parts[number]) => {
    setFormData({
      partName: part.partName,
      partCode: part.partCode || "",
      category: part.category || "",
      unit: part.unit || "ชิ้น",
      costPrice: Number(part.costPrice) || 0,
      sellPrice: Number(part.sellPrice) || 0,
      stockQty: part.stockQty || 0,
      minStockQty: part.minStockQty || 0,
      supplier: part.supplier || "",
      remark: part.remark || "",
    });
    setEditingId(part.id);
    setIsOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("ยืนยันการลบอะไหล่นี้?")) {
      deleteMutation.mutate({ id });
    }
  };

  const getCategoryLabel = (category: string) => {
    return PART_CATEGORIES.find((c) => c.value === category)?.label || category;
  };

  const isLowStock = (part: typeof parts[number]) => {
    return (part.stockQty ?? 0) <= (part.minStockQty ?? 0);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[var(--fg-primary)]">จัดการอะไหล่</h1>
          <p className="text-[var(--fg-secondary)] mt-1">เพิ่ม แก้ไข และติดตามสต็อกอะไหล่</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={() => resetForm()}
              className="btn btn-primary flex items-center gap-2"
            >
              <Plus size={20} />
              เพิ่มอะไหล่
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[var(--bg-card)] max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-[var(--fg-primary)]">
                {editingId ? "แก้ไขอะไหล่" : "เพิ่มอะไหล่ใหม่"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 max-h-96 overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    ชื่ออะไหล่ *
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={formData.partName}
                    onChange={(e) => setFormData({ ...formData, partName: e.target.value })}
                    placeholder="เช่น แบตเตอรี่"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    รหัสอะไหล่
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={formData.partCode}
                    onChange={(e) => setFormData({ ...formData, partCode: e.target.value })}
                    placeholder="เช่น BAT-001"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    หมวดหมู่ *
                  </label>
                  <select
                    className="input"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  >
                    <option value="">-- เลือกหมวดหมู่ --</option>
                    {PART_CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    หน่วย
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    ราคาต้นทุน (฿)
                  </label>
                  <input
                    type="number"
                    className="input"
                    value={formData.costPrice}
                    onChange={(e) => setFormData({ ...formData, costPrice: parseFloat(e.target.value) })}
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    ราคาขาย (฿)
                  </label>
                  <input
                    type="number"
                    className="input"
                    value={formData.sellPrice}
                    onChange={(e) => setFormData({ ...formData, sellPrice: parseFloat(e.target.value) })}
                    step="0.01"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    จำนวนคงคลัง
                  </label>
                  <input
                    type="number"
                    className="input"
                    value={formData.stockQty}
                    onChange={(e) => setFormData({ ...formData, stockQty: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    จำนวนต่ำสุด
                  </label>
                  <input
                    type="number"
                    className="input"
                    value={formData.minStockQty}
                    onChange={(e) => setFormData({ ...formData, minStockQty: parseInt(e.target.value) })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                  ผู้จัดจำหน่าย
                </label>
                <input
                  type="text"
                  className="input"
                  value={formData.supplier}
                  onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                  placeholder="เช่น บริษัท ABC"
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

      {/* Filters */}
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 text-[var(--fg-muted)]" size={20} />
          <input
            type="text"
            className="input pl-10"
            placeholder="ค้นหาชื่อหรือรหัสอะไหล่..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <select
          className="input w-48"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="">-- ทั้งหมด --</option>
          {PART_CATEGORIES.map((cat) => (
            <option key={cat.value} value={cat.value}>
              {cat.label}
            </option>
          ))}
        </select>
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
        ) : !parts || parts.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <p className="text-[var(--fg-secondary)] mb-2">ไม่พบข้อมูลอะไหล่</p>
              <p className="text-sm text-[var(--fg-muted)]">เริ่มต้นโดยการเพิ่มอะไหล่ใหม่</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--border)] bg-gray-50">
                  <th className="table-header">รหัสอะไหล่</th>
                  <th className="table-header">ชื่อ</th>
                  <th className="table-header">หมวดหมู่</th>
                  <th className="table-header">ราคาต้นทุน</th>
                  <th className="table-header">ราคาขาย</th>
                  <th className="table-header">คงคลัง</th>
                  <th className="table-header">สถานะ</th>
                  <th className="table-header">การกระทำ</th>
                </tr>
              </thead>
              <tbody>
                {parts.map((part: typeof parts[number]) => (
                  <tr key={part.id} className="table-row">
                    <td className="table-cell font-mono text-xs">{part.partCode || "-"}</td>
                    <td className="table-cell font-medium">{part.partName}</td>
                    <td className="table-cell">{getCategoryLabel(part.category || "")}</td>
                    <td className="table-cell font-mono">
                      ฿ {part.costPrice?.toLocaleString("th-TH", { maximumFractionDigits: 2 })}
                    </td>
                    <td className="table-cell font-mono">
                      ฿ {part.sellPrice?.toLocaleString("th-TH", { maximumFractionDigits: 2 })}
                    </td>
                    <td className="table-cell font-mono">
                      <span className={isLowStock(part) ? "text-[var(--warning)]" : ""}>
                        {part.stockQty} {part.unit}
                      </span>
                    </td>
                    <td className="table-cell">
                      {isLowStock(part) ? (
                        <span className="badge-warning flex items-center gap-1">
                          <TrendingDown size={14} />
                          สต็อกต่ำ
                        </span>
                      ) : (
                        <span className="badge-success">พอ</span>
                      )}
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(part)}
                          className="p-2 hover:bg-blue-50 rounded-lg transition-colors text-[var(--accent)]"
                          title="แก้ไข"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(part.id)}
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
