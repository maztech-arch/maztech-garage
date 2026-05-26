import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Plus, Eye, Download, Send, Search } from "lucide-react";
import { toast } from "sonner";

const INCOME_CATEGORIES = [
  { value: "service", label: "ค่าบริการซ่อม" },
  { value: "parts", label: "ค่าอะไหล่" },
  { value: "inspection", label: "ค่าตรวจสภาพ" },
  { value: "other", label: "อื่นๆ" },
];

const ACCOUNTS = [
  { value: "KBank-225", label: "KBank-225 (รับเงิน)" },
  { value: "KBank-051", label: "KBank-051 (จ่ายเงิน)" },
  { value: "SCB", label: "SCB (สำรอง)" },
] as const;

export default function Invoices() {
  const [isOpen, setIsOpen] = useState(false);
  const [accountFilter, setAccountFilter] = useState<"KBank-225" | "KBank-051" | "SCB" | "">("");
  const [searchTerm, setSearchTerm] = useState("");
  const [formData, setFormData] = useState({
    transactionDate: new Date().toISOString().split("T")[0],
    account: "KBank-225" as "KBank-225" | "KBank-051" | "SCB",
    category: "service",
    description: "",
    amount: "",
    jobId: "",
    reNo: "",
    payee: "",
    remark: "",
  });

  const queryInput = {
    type: "IN" as const,
    ...(accountFilter ? { account: accountFilter } : {}),
  };

  const { data: invoices, isLoading, refetch } = trpc.cashflow.list.useQuery(queryInput);
  const { data: jobs } = trpc.jobs.list.useQuery();

  const createMutation = trpc.cashflow.create.useMutation({
    onSuccess: () => { toast.success("บันทึกรายรับสำเร็จ"); refetch(); setIsOpen(false); resetForm(); },
    onError: (error) => toast.error(`เกิดข้อผิดพลาด: ${error.message}`),
  });

  const resetForm = () => {
    setFormData({ transactionDate: new Date().toISOString().split("T")[0], account: "KBank-225" as "KBank-225" | "KBank-051" | "SCB", category: "service", description: "", amount: "", jobId: "", reNo: "", payee: "", remark: "" });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.description || !formData.amount) {
      toast.error("กรุณากรอกข้อมูลที่จำเป็น");
      return;
    }
    createMutation.mutate({
      transactionDate: new Date(formData.transactionDate),
      account: formData.account,
      type: "IN",
      category: formData.category,
      description: formData.description,
      moneyIn: formData.amount,
      jobId: formData.jobId ? Number(formData.jobId) : undefined,
      reNo: formData.reNo || undefined,
      payee: formData.payee || undefined,
      remark: formData.remark || undefined,
    });
  };

  type InvoiceRow = NonNullable<typeof invoices>[number];
  const filtered: InvoiceRow[] = invoices?.filter((inv: InvoiceRow) => {
    if (searchTerm && !inv.description?.toLowerCase().includes(searchTerm.toLowerCase()) &&
      !inv.reNo?.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  }) || [];

  const totalIncome = filtered.reduce((sum: number, inv: InvoiceRow) => sum + Number(inv.moneyIn || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[var(--fg-primary)]">รายรับ / ใบแจ้งหนี้</h1>
          <p className="text-[var(--fg-secondary)] mt-1">บันทึกรายรับและติดตามการชำระเงิน</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()} className="btn btn-primary flex items-center gap-2">
              <Plus size={20} />บันทึกรายรับ
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[var(--bg-card)]">
            <DialogHeader>
              <DialogTitle className="text-[var(--fg-primary)]">บันทึกรายรับใหม่</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">วันที่</label>
                  <input type="date" className="input" value={formData.transactionDate}
                    onChange={(e) => setFormData({ ...formData, transactionDate: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">บัญชีรับเงิน</label>
                  <select className="input" value={formData.account}
                    onChange={(e) => setFormData({ ...formData, account: e.target.value as "KBank-225" | "KBank-051" | "SCB" })}>
                    {ACCOUNTS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">ประเภท</label>
                  <select className="input" value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
                    {INCOME_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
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
                <input type="text" className="input" value={formData.description} placeholder="เช่น ค่าซ่อมรถทะเบียน กข-1234"
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">ใบสั่งซ่อม (ถ้ามี)</label>
                  <select className="input" value={formData.jobId}
                    onChange={(e) => setFormData({ ...formData, jobId: e.target.value })}>
                    <option value="">-- ไม่ระบุ --</option>
                    {jobs?.map((job: any) => <option key={job.id} value={job.id}>{job.jobNo} - {job.customerName}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">เลขที่ใบเสร็จ</label>
                  <input type="text" className="input" value={formData.reNo} placeholder="RE-XXXX"
                    onChange={(e) => setFormData({ ...formData, reNo: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">ชื่อผู้ชำระ</label>
                <input type="text" className="input" value={formData.payee} placeholder="ชื่อลูกค้า"
                  onChange={(e) => setFormData({ ...formData, payee: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">หมายเหตุ</label>
                <textarea className="input" value={formData.remark} rows={2}
                  onChange={(e) => setFormData({ ...formData, remark: e.target.value })} />
              </div>
              <div className="flex gap-3 justify-end">
                <Button type="button" onClick={() => setIsOpen(false)} className="btn btn-outline">ยกเลิก</Button>
                <Button type="submit" disabled={createMutation.isPending} className="btn btn-primary">
                  {createMutation.isPending ? <><Loader2 size={16} className="animate-spin" />กำลังบันทึก...</> : "บันทึก"}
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
            <p className="text-sm font-medium text-[var(--fg-secondary)] mb-1">รวมรายรับ</p>
            <p className="mz-kpi text-[var(--success)]">฿ {totalIncome.toLocaleString("th-TH", { maximumFractionDigits: 2 })}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--fg-secondary)] mb-1">จำนวนรายการ</p>
            <p className="mz-kpi">{filtered.length}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--fg-secondary)] mb-1">เฉลี่ยต่อรายการ</p>
            <p className="mz-kpi">฿ {(filtered.length > 0 ? totalIncome / filtered.length : 0).toLocaleString("th-TH", { maximumFractionDigits: 2 })}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4 flex-wrap">
        <div className="flex-1 min-w-48 relative">
          <Search className="absolute left-3 top-3 text-[var(--fg-muted)]" size={20} />
          <input type="text" className="input pl-10" placeholder="ค้นหารายละเอียด, เลขที่ใบเสร็จ..." value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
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
              <p className="text-[var(--fg-secondary)] mb-2">ไม่พบรายรับ</p>
              <p className="text-sm text-[var(--fg-muted)]">เริ่มต้นโดยการบันทึกรายรับใหม่</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--border)] bg-gray-50">
                  <th className="table-header">วันที่</th>
                  <th className="table-header">บัญชี</th>
                  <th className="table-header">เลขที่</th>
                  <th className="table-header">ประเภท</th>
                  <th className="table-header">รายละเอียด</th>
                  <th className="table-header">ผู้ชำระ</th>
                  <th className="table-header text-right">จำนวนเงิน</th>
                  <th className="table-header">การกระทำ</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((invoice: InvoiceRow) => (
                  <tr key={invoice.id} className="table-row">
                    <td className="table-cell text-sm">{new Date(invoice.transactionDate).toLocaleDateString("th-TH")}</td>
                    <td className="table-cell">
                      <span className="badge badge-info">{invoice.account}</span>
                    </td>
                    <td className="table-cell font-mono text-sm">{invoice.reNo || "-"}</td>
                    <td className="table-cell text-sm">
                      {INCOME_CATEGORIES.find((c) => c.value === invoice.category)?.label || invoice.category}
                    </td>
                    <td className="table-cell">{invoice.description}</td>
                    <td className="table-cell text-sm text-[var(--fg-secondary)]">{invoice.payee || "-"}</td>
                    <td className="table-cell font-mono text-right text-[var(--success)] font-semibold">
                      ฿ {Number(invoice.moneyIn || 0).toLocaleString("th-TH", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-2">
                        <button className="p-1 hover:text-[var(--accent)] transition-colors" title="ดูรายละเอียด">
                          <Eye size={16} />
                        </button>
                        <button className="p-1 hover:text-[var(--accent)] transition-colors" title="ดาวน์โหลด">
                          <Download size={16} />
                        </button>
                        <button className="p-1 hover:text-[var(--accent)] transition-colors" title="ส่งอีเมล">
                          <Send size={16} />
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
