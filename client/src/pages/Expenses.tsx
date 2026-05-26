import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Plus, Edit2, Trash2, Search } from "lucide-react";
import { toast } from "sonner";

const EXPENSE_CATEGORIES = [
  { value: "rent", label: "ค่าเช่า" },
  { value: "salary", label: "เงินเดือน" },
  { value: "utilities", label: "ค่าสาธารณูปโภค" },
  { value: "maintenance", label: "ค่าบำรุงรักษา" },
  { value: "supplies", label: "ค่าวัสดุ" },
  { value: "marketing", label: "ค่าโฆษณา" },
  { value: "insurance", label: "ค่าประกันภัย" },
  { value: "fuel", label: "ค่าน้ำมันเชื้อเพลิง" },
  { value: "transportation", label: "ค่าขนส่ง" },
  { value: "other", label: "อื่นๆ" },
];

const ACCOUNTS = [
  { value: "KBank-225", label: "KBank-225 (รับเงิน)" },
  { value: "KBank-051", label: "KBank-051 (จ่ายเงิน)" },
  { value: "SCB", label: "SCB (สำรอง)" },
] as const;

export default function Expenses() {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [accountFilter, setAccountFilter] = useState<"KBank-225" | "KBank-051" | "SCB" | "">("");
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    transactionDate: new Date().toISOString().split("T")[0],
    account: "KBank-051" as "KBank-225" | "KBank-051" | "SCB",
    category: "",
    description: "",
    amount: "",
    payee: "",
    remark: "",
  });

  const queryInput = {
    type: "OUT" as const,
    ...(accountFilter ? { account: accountFilter } : {}),
    ...(categoryFilter ? { category: categoryFilter } : {}),
  };

  const { data: expenses, isLoading, refetch } = trpc.cashflow.list.useQuery(queryInput);

  const createMutation = trpc.cashflow.create.useMutation({
    onSuccess: () => { toast.success("เพิ่มรายจ่ายสำเร็จ"); refetch(); setIsOpen(false); resetForm(); },
    onError: (error) => toast.error(`เกิดข้อผิดพลาด: ${error.message}`),
  });

  const updateMutation = trpc.cashflow.update.useMutation({
    onSuccess: () => { toast.success("แก้ไขรายจ่ายสำเร็จ"); refetch(); setIsOpen(false); resetForm(); },
    onError: (error) => toast.error(`เกิดข้อผิดพลาด: ${error.message}`),
  });

  const deleteMutation = trpc.cashflow.delete.useMutation({
    onSuccess: () => { toast.success("ลบรายจ่ายสำเร็จ"); refetch(); },
    onError: (error) => toast.error(`เกิดข้อผิดพลาด: ${error.message}`),
  });

  const resetForm = () => {
    setFormData({ transactionDate: new Date().toISOString().split("T")[0], account: "KBank-051" as "KBank-225" | "KBank-051" | "SCB", category: "", description: "", amount: "", payee: "", remark: "" });
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.category || !formData.description || !formData.amount) {
      toast.error("กรุณากรอกข้อมูลที่จำเป็น");
      return;
    }
    const payload = {
      transactionDate: new Date(formData.transactionDate),
      account: formData.account,
      type: "OUT" as const,
      category: formData.category,
      description: formData.description,
      moneyOut: formData.amount,
      payee: formData.payee || undefined,
      remark: formData.remark || undefined,
    };
    if (editingId) {
      updateMutation.mutate({ id: editingId, ...payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleEdit = (expense: NonNullable<typeof expenses>[number]) => {
    setFormData({
      transactionDate: new Date(expense.transactionDate).toISOString().split("T")[0],
      account: expense.account,
      category: expense.category || "",
      description: expense.description || "",
      amount: String(expense.moneyOut || "0"),
      payee: expense.payee || "",
      remark: expense.remark || "",
    });
    setEditingId(expense.id);
    setIsOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("ยืนยันการลบรายจ่ายนี้?")) deleteMutation.mutate({ id });
  };

  const getCategoryLabel = (category: string) =>
    EXPENSE_CATEGORIES.find((c) => c.value === category)?.label || category;

  type ExpenseRow = NonNullable<typeof expenses>[number];
  const filtered: ExpenseRow[] = expenses?.filter((exp: ExpenseRow) => {
    if (searchTerm && !exp.description?.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  }) || [];

  const totalExpenses = filtered.reduce((sum: number, exp: ExpenseRow) => sum + Number(exp.moneyOut || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[var(--fg-primary)]">รายจ่าย</h1>
          <p className="text-[var(--fg-secondary)] mt-1">บันทึกและติดตามรายจ่ายของอู่</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()} className="btn btn-primary flex items-center gap-2">
              <Plus size={20} />เพิ่มรายจ่าย
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[var(--bg-card)]">
            <DialogHeader>
              <DialogTitle className="text-[var(--fg-primary)]">
                {editingId ? "แก้ไขรายจ่าย" : "เพิ่มรายจ่ายใหม่"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">วันที่</label>
                  <input type="date" className="input" value={formData.transactionDate}
                    onChange={(e) => setFormData({ ...formData, transactionDate: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">บัญชี</label>
                  <select className="input" value={formData.account}
                    onChange={(e) => setFormData({ ...formData, account: e.target.value as "KBank-225" | "KBank-051" | "SCB" })}>
                    {ACCOUNTS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">หมวดหมู่ *</label>
                  <select className="input" value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
                    <option value="">-- เลือกหมวดหมู่ --</option>
                    {EXPENSE_CATEGORIES.map((cat) => <option key={cat.value} value={cat.value}>{cat.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">จำนวนเงิน (฿) *</label>
                  <input type="number" className="input" value={formData.amount} step="0.01" placeholder="0.00"
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">รายละเอียด *</label>
                <input type="text" className="input" value={formData.description} placeholder="เช่น ค่าเช่าร้านเดือนพฤษภาคม"
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">ผู้รับเงิน</label>
                <input type="text" className="input" value={formData.payee} placeholder="ชื่อผู้รับเงิน"
                  onChange={(e) => setFormData({ ...formData, payee: e.target.value })} />
              </div>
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

      {/* Summary */}
      <div className="card p-6">
        <div className="grid grid-cols-3 gap-6">
          <div>
            <p className="text-sm font-medium text-[var(--fg-secondary)] mb-1">รวมรายจ่าย</p>
            <p className="mz-kpi text-[var(--error)]">฿ {totalExpenses.toLocaleString("th-TH", { maximumFractionDigits: 2 })}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--fg-secondary)] mb-1">จำนวนรายการ</p>
            <p className="mz-kpi">{filtered.length}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--fg-secondary)] mb-1">เฉลี่ยต่อรายการ</p>
            <p className="mz-kpi">฿ {(filtered.length > 0 ? totalExpenses / filtered.length : 0).toLocaleString("th-TH", { maximumFractionDigits: 2 })}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4 flex-wrap">
        <div className="flex-1 min-w-48 relative">
          <Search className="absolute left-3 top-3 text-[var(--fg-muted)]" size={20} />
          <input type="text" className="input pl-10" placeholder="ค้นหารายละเอียด..." value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
        <select className="input w-48" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">-- ทุกหมวดหมู่ --</option>
          {EXPENSE_CATEGORIES.map((cat) => <option key={cat.value} value={cat.value}>{cat.label}</option>)}
        </select>
        <select className="input w-48" value={accountFilter} onChange={(e) => setAccountFilter(e.target.value as any)}>
          <option value="">-- ทุกบัญชี --</option>
          {ACCOUNTS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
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
              <p className="text-[var(--fg-secondary)] mb-2">ไม่พบรายจ่าย</p>
              <p className="text-sm text-[var(--fg-muted)]">เริ่มต้นโดยการเพิ่มรายจ่ายใหม่</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--border)] bg-gray-50">
                  <th className="table-header">วันที่</th>
                  <th className="table-header">บัญชี</th>
                  <th className="table-header">หมวดหมู่</th>
                  <th className="table-header">รายละเอียด</th>
                  <th className="table-header">ผู้รับเงิน</th>
                  <th className="table-header text-right">จำนวนเงิน</th>
                  <th className="table-header">การกระทำ</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((expense: ExpenseRow) => (
                  <tr key={expense.id} className="table-row">
                    <td className="table-cell text-sm">{new Date(expense.transactionDate).toLocaleDateString("th-TH")}</td>
                    <td className="table-cell">
                      <span className="badge">{expense.account}</span>
                    </td>
                    <td className="table-cell">{getCategoryLabel(expense.category || "")}</td>
                    <td className="table-cell">{expense.description}</td>
                    <td className="table-cell text-sm text-[var(--fg-secondary)]">{expense.payee || "-"}</td>
                    <td className="table-cell font-mono text-right text-[var(--error)] font-semibold">
                      ฿ {Number(expense.moneyOut || 0).toLocaleString("th-TH", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-2">
                        <button onClick={() => handleEdit(expense)} className="p-1 hover:text-[var(--accent)] transition-colors" title="แก้ไข">
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => handleDelete(expense.id)} className="p-1 hover:text-[var(--error)] transition-colors" title="ลบ">
                          <Trash2 size={16} />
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
