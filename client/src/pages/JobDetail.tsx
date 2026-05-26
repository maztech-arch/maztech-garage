import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Loader2, ArrowLeft, Plus, Trash2, Edit2, ChevronRight,
  Package, Wrench, Tag, Receipt, CheckCircle
} from "lucide-react";
import { toast } from "sonner";

const JOB_STATUSES = [
  { value: "received", label: "เธฃเธฑเธเธฃเธ–เน€เธเนเธฒ", color: "bg-gray-100 text-gray-700" },
  { value: "in_progress", label: "เธเธณเธฅเธฑเธเธเนเธญเธก", color: "bg-blue-100 text-blue-700" },
  { value: "waiting_parts", label: "เธฃเธญเธญเธฐเนเธซเธฅเน", color: "bg-yellow-100 text-yellow-700" },
  { value: "waiting_approval", label: "เธฃเธญเธเธฒเธฃเธญเธเธธเธกเธฑเธ•เธด", color: "bg-orange-100 text-orange-700" },
  { value: "inspection", label: "เธ•เธฃเธงเธเน€เธเนเธ", color: "bg-purple-100 text-purple-700" },
  { value: "completed", label: "เน€เธชเธฃเนเธเนเธฅเนเธง", color: "bg-green-100 text-green-700" },
  { value: "ready_delivery", label: "เธเธฃเนเธญเธกเธชเนเธเธกเธญเธ", color: "bg-teal-100 text-teal-700" },
  { value: "delivered", label: "เธชเนเธเธกเธญเธเนเธฅเนเธง", color: "bg-emerald-100 text-emerald-700" },
  { value: "cancelled", label: "เธขเธเน€เธฅเธดเธ", color: "bg-red-100 text-red-700" },
];

const ITEM_TYPES = [
  { value: "labor", label: "เธเนเธฒเนเธฃเธ", icon: Wrench },
  { value: "parts", label: "เธญเธฐเนเธซเธฅเน", icon: Package },
  { value: "discount", label: "เธชเนเธงเธเธฅเธ”", icon: Tag },
];

function fmtCurrency(val: string | number | null | undefined) {
  if (!val) return "เธฟ 0.00";
  const n = typeof val === "string" ? parseFloat(val) : val;
  return `เธฟ ${n.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function JobDetail() {
  const [, params] = useRoute("/jobs/:id");
  const [, navigate] = useLocation();
  const jobId = params?.id ? parseInt(params.id) : null;

  const [isItemOpen, setIsItemOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [itemForm, setItemForm] = useState({
    itemType: "labor",
    partId: "",
    itemName: "",
    qty: "1",
    unitCost: "0",
    unitPrice: "0",
    remark: "",
  });

  const { data: job, isLoading, refetch } = trpc.jobs.get.useQuery(
    { id: jobId! },
    { enabled: !!jobId }
  );
  const { data: jobItems, refetch: refetchItems } = trpc.jobItems.list.useQuery(
    { jobId: jobId! },
    { enabled: !!jobId }
  );
  const { data: parts } = trpc.parts.list.useQuery();

  const updateStatusMutation = trpc.jobs.update.useMutation({
    onSuccess: () => { toast.success("เธญเธฑเธเน€เธ”เธ•เธชเธ–เธฒเธเธฐเธชเธณเน€เธฃเนเธ"); refetch(); },
    onError: (e) => toast.error(`เน€เธเธดเธ”เธเนเธญเธเธดเธ”เธเธฅเธฒเธ”: ${e.message}`),
  });

  const createItemMutation = trpc.jobItems.create.useMutation({
    onSuccess: () => { toast.success("เน€เธเธดเนเธกเธฃเธฒเธขเธเธฒเธฃเธชเธณเน€เธฃเนเธ"); refetch(); refetchItems(); setIsItemOpen(false); resetItemForm(); },
    onError: (e) => toast.error(`เน€เธเธดเธ”เธเนเธญเธเธดเธ”เธเธฅเธฒเธ”: ${e.message}`),
  });

  const updateItemMutation = trpc.jobItems.update.useMutation({
    onSuccess: () => { toast.success("เนเธเนเนเธเธฃเธฒเธขเธเธฒเธฃเธชเธณเน€เธฃเนเธ"); refetch(); refetchItems(); setIsItemOpen(false); resetItemForm(); },
    onError: (e) => toast.error(`เน€เธเธดเธ”เธเนเธญเธเธดเธ”เธเธฅเธฒเธ”: ${e.message}`),
  });

  const deleteItemMutation = trpc.jobItems.delete.useMutation({
    onSuccess: () => { toast.success("เธฅเธเธฃเธฒเธขเธเธฒเธฃเธชเธณเน€เธฃเนเธ"); refetch(); refetchItems(); },
    onError: (e) => toast.error(`เน€เธเธดเธ”เธเนเธญเธเธดเธ”เธเธฅเธฒเธ”: ${e.message}`),
  });

  const resetItemForm = () => {
    setItemForm({ itemType: "labor", partId: "", itemName: "", qty: "1", unitCost: "0", unitPrice: "0", remark: "" });
    setEditingItemId(null);
  };

  const handleSelectPart = (partId: string) => {
    const part = parts?.find((p: any) => String(p.id) === partId);
    if (part) {
      setItemForm({
        ...itemForm,
        partId,
        itemName: part.partName,
        unitCost: String(part.costPrice || "0"),
        unitPrice: String(part.sellPrice || "0"),
      });
    } else {
      setItemForm({ ...itemForm, partId });
    }
  };

  const handleItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemForm.itemName.trim()) { toast.error("เธเธฃเธธเธ“เธฒเธเธฃเธญเธเธเธทเนเธญเธฃเธฒเธขเธเธฒเธฃ"); return; }
    const qtyNum = parseFloat(itemForm.qty || "0");
    const upNum = parseFloat(itemForm.unitPrice || "0");
    const ucNum = parseFloat(itemForm.unitCost || "0");
    const totalPrice = (qtyNum * upNum).toFixed(2);
    const totalCost = (qtyNum * ucNum).toFixed(2);
    const grossProfit = (qtyNum * (upNum - ucNum)).toFixed(2);
    const gpPercent = upNum > 0 ? ((upNum - ucNum) / upNum * 100).toFixed(2) : "0";
    const itemType = itemForm.itemType as "labor" | "parts" | "discount";
    const payload = {
      jobId: jobId!,
      itemType,
      partId: itemForm.partId ? Number(itemForm.partId) : undefined,
      itemName: itemForm.itemName,
      qty: itemForm.qty,
      unitCost: itemForm.unitCost,
      unitPrice: itemForm.unitPrice,
      totalPrice,
      totalCost,
      grossProfit,
      gpPercent,
      remark: itemForm.remark || undefined,
    };
    if (editingItemId) {
      updateItemMutation.mutate({ id: editingItemId, ...payload });
    } else {
      createItemMutation.mutate(payload);
    }
  };

  type JobItem = NonNullable<typeof jobItems>[number];

  const handleEditItem = (item: JobItem) => {
    setItemForm({
      itemType: item.itemType,
      partId: item.partId ? String(item.partId) : "",
      itemName: item.itemName,
      qty: String(item.qty),
      unitCost: String(item.unitCost),
      unitPrice: String(item.unitPrice),
      remark: item.remark || "",
    });
    setEditingItemId(item.id);
    setIsItemOpen(true);
  };

  const handleDeleteItem = (id: number) => {
    if (confirm("เธขเธทเธเธขเธฑเธเธเธฒเธฃเธฅเธเธฃเธฒเธขเธเธฒเธฃเธเธตเน? เธซเธฒเธเน€เธเนเธเธญเธฐเนเธซเธฅเน เธชเธ•เนเธญเธเธเธฐเธ–เธนเธเธเธทเธ")) {
      deleteItemMutation.mutate({ id });
    }
  };

  const getStatusInfo = (status: string) =>
    JOB_STATUSES.find((s) => s.value === status) || { label: status, color: "" };

  const nextStatus = (current: string) => {
    const order = ["received", "in_progress", "waiting_parts", "waiting_approval", "inspection", "completed", "ready_delivery", "delivered"];
    const idx = order.indexOf(current);
    return idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null;
  };

  if (!jobId) return <div className="text-center py-20 text-[var(--fg-secondary)]">เนเธกเนเธเธเธเนเธญเธกเธนเธฅเนเธเธชเธฑเนเธเธเนเธญเธก</div>;
  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="animate-spin h-8 w-8 text-[var(--accent)]" />
    </div>
  );
  if (!job) return <div className="text-center py-20 text-[var(--fg-secondary)]">เนเธกเนเธเธเนเธเธชเธฑเนเธเธเนเธญเธก</div>;

  const statusInfo = getStatusInfo(job.status || "received");
  const next = nextStatus(job.status || "received");
  const nextInfo = next ? getStatusInfo(next) : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate("/jobs")} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold font-mono text-[var(--accent)]">{job.jobNo}</h1>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusInfo.color}`}>{statusInfo.label}</span>
          </div>
          <p className="text-[var(--fg-secondary)] text-sm mt-0.5">
            {new Date(job.jobDate).toLocaleDateString("th-TH", { year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>
        {nextInfo && (
          <Button
            onClick={() => updateStatusMutation.mutate({ id: job.id, status: next as any })}
            disabled={updateStatusMutation.isPending}
            className="btn btn-primary flex items-center gap-2"
          >
            {updateStatusMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <ChevronRight size={16} />}
            เธ”เธณเน€เธเธดเธเธเธฒเธฃเธ•เนเธญ: {nextInfo.label}
          </Button>
        )}
        {job.status === "completed" || job.status === "delivered" ? (
          <span className="flex items-center gap-1 text-green-600 text-sm font-medium">
            <CheckCircle size={16} /> เน€เธชเธฃเนเธเธชเธดเนเธ
          </span>
        ) : null}
      </div>

      {/* Status Progress */}
      <div className="card p-4">
        <div className="flex items-center gap-1 overflow-x-auto">
          {JOB_STATUSES.filter(s => s.value !== "cancelled").map((s, i) => {
            const statuses = ["received","in_progress","waiting_parts","waiting_approval","inspection","completed","ready_delivery","delivered"];
            const currentIdx = statuses.indexOf(job.status || "received");
            const thisIdx = statuses.indexOf(s.value);
            const isDone = thisIdx <= currentIdx;
            const isCurrent = s.value === job.status;
            return (
              <div key={s.value} className="flex items-center gap-1 flex-shrink-0">
                <div className={`px-2 py-1 rounded-lg text-xs font-medium transition-colors ${
                  isCurrent ? "bg-[var(--accent)] text-white" : isDone ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-400"
                }`}>{s.label}</div>
                {i < JOB_STATUSES.filter(s => s.value !== "cancelled").length - 1 && (
                  <ChevronRight size={14} className={isDone ? "text-green-400" : "text-gray-300"} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Job Info */}
        <div className="lg:col-span-1 space-y-4">
          <div className="card p-5">
            <h3 className="font-semibold text-[var(--fg-primary)] mb-4">เธเนเธญเธกเธนเธฅเธฅเธนเธเธเนเธฒ</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--fg-secondary)]">เธเธทเนเธญ</span>
                <span className="font-medium">{job.customerName}</span>
              </div>
              {job.phone && (
                <div className="flex justify-between">
                  <span className="text-[var(--fg-secondary)]">เนเธ—เธฃเธจเธฑเธเธ—เน</span>
                  <span className="font-medium">{job.phone}</span>
                </div>
              )}
            </div>
          </div>
          <div className="card p-5">
            <h3 className="font-semibold text-[var(--fg-primary)] mb-4">เธเนเธญเธกเธนเธฅเธฃเธ–</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--fg-secondary)]">เธ—เธฐเน€เธเธตเธขเธ</span>
                <span className="font-mono font-bold text-[var(--fg-primary)]">{job.licensePlate}</span>
              </div>
              {job.carModel && (
                <div className="flex justify-between">
                  <span className="text-[var(--fg-secondary)]">เธฃเธธเนเธ</span>
                  <span className="font-medium">{job.carModel}</span>
                </div>
              )}
              {job.mileage && (
                <div className="flex justify-between">
                  <span className="text-[var(--fg-secondary)]">เน€เธฅเธเนเธกเธฅเน</span>
                  <span className="font-medium">{job.mileage.toLocaleString()} เธเธก.</span>
                </div>
              )}
            </div>
          </div>
          {job.problem && (
            <div className="card p-5">
              <h3 className="font-semibold text-[var(--fg-primary)] mb-3">เธเธฑเธเธซเธฒ/เธญเธฒเธเธฒเธฃ</h3>
              <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">{job.problem}</p>
            </div>
          )}
          {/* Totals */}
          <div className="card p-5">
            <h3 className="font-semibold text-[var(--fg-primary)] mb-4">เธชเธฃเธธเธเธขเธญเธ”</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--fg-secondary)]">เธเนเธฒเนเธฃเธ</span>
                <span>{fmtCurrency(job.totalLabor)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-secondary)]">เธเนเธฒเธญเธฐเนเธซเธฅเน</span>
                <span>{fmtCurrency(job.totalParts)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-secondary)]">เธชเนเธงเธเธฅเธ”</span>
                <span className="text-red-500">-{fmtCurrency(job.discount)}</span>
              </div>
              <div className="border-t border-[var(--border)] pt-2 flex justify-between font-bold">
                <span>เธขเธญเธ”เธฃเธงเธก</span>
                <span className="text-[var(--accent)] text-base">{fmtCurrency(job.netTotal)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[var(--fg-secondary)]">เธ•เนเธเธ—เธธเธ</span>
                <span>{fmtCurrency(job.totalCost)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[var(--fg-secondary)]">เธเธณเนเธฃเธเธฑเนเธเธ•เนเธ</span>
                <span className="text-green-600 font-medium">{fmtCurrency(job.grossProfit)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[var(--fg-secondary)]">GP%</span>
                <span className="text-green-600 font-medium">{job.gpPercent ? `${parseFloat(job.gpPercent).toFixed(1)}%` : "0%"}</span>
              </div>
            </div>
          </div>
          {/* Payment Status */}
          <div className="card p-5">
            <h3 className="font-semibold text-[var(--fg-primary)] mb-3">เธชเธ–เธฒเธเธฐเธเธฒเธฃเธเธณเธฃเธฐเน€เธเธดเธ</h3>
            <div className="flex gap-2 flex-wrap">
              {["unpaid","partial","paid","overdue"].map((ps) => (
                <button key={ps} onClick={() => updateStatusMutation.mutate({ id: job.id, paymentStatus: ps as any })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                    job.paymentStatus === ps ? "bg-[var(--accent)] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}>
                  {ps === "unpaid" ? "เธขเธฑเธเนเธกเนเธเธณเธฃเธฐ" : ps === "partial" ? "เธเธณเธฃเธฐเธเธฒเธเธชเนเธงเธ" : ps === "paid" ? "เธเธณเธฃเธฐเนเธฅเนเธง" : "เธเนเธฒเธเธเธณเธฃเธฐ"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Job Items */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card overflow-hidden">
            <div className="p-5 border-b border-[var(--border)] flex items-center justify-between">
              <h3 className="font-semibold text-[var(--fg-primary)]">เธฃเธฒเธขเธเธฒเธฃเธเนเธญเธก / เธญเธฐเนเธซเธฅเน</h3>
              <Button onClick={() => { resetItemForm(); setIsItemOpen(true); }} className="btn btn-primary flex items-center gap-2 text-sm">
                <Plus size={16} /> เน€เธเธดเนเธกเธฃเธฒเธขเธเธฒเธฃ
              </Button>
            </div>
            {!jobItems || jobItems.length === 0 ? (
              <div className="flex items-center justify-center h-40">
                <div className="text-center">
                  <Wrench size={36} className="mx-auto mb-2 text-[var(--fg-muted)]" />
                  <p className="text-sm text-[var(--fg-secondary)]">เธขเธฑเธเนเธกเนเธกเธตเธฃเธฒเธขเธเธฒเธฃ เธเธ”เน€เธเธดเนเธกเธฃเธฒเธขเธเธฒเธฃเธ”เนเธฒเธเธเธ</p>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-gray-50">
                      <th className="table-header">เธเธฃเธฐเน€เธ เธ—</th>
                      <th className="table-header">เธฃเธฒเธขเธเธฒเธฃ</th>
                      <th className="table-header text-right">เธเธณเธเธงเธ</th>
                      <th className="table-header text-right">เธฃเธฒเธเธฒ/เธซเธเนเธงเธข</th>
                      <th className="table-header text-right">เธฃเธงเธก</th>
                      <th className="table-header text-right">เธ•เนเธเธ—เธธเธ</th>
                      <th className="table-header text-right">เธเธณเนเธฃ</th>
                      <th className="table-header"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {jobItems.map((item: JobItem) => {
                      const typeInfo = ITEM_TYPES.find((t) => t.value === item.itemType);
                      const Icon = typeInfo?.icon || Receipt;
                      return (
                        <tr key={item.id} className="table-row">
                          <td className="table-cell">
                            <div className="flex items-center gap-2">
                              <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                                item.itemType === "labor" ? "bg-blue-100" :
                                item.itemType === "parts" ? "bg-green-100" :
                                item.itemType === "discount" ? "bg-red-100" : "bg-gray-100"
                              }`}>
                                <Icon size={14} className={
                                  item.itemType === "labor" ? "text-blue-600" :
                                  item.itemType === "parts" ? "text-green-600" :
                                  item.itemType === "discount" ? "text-red-600" : "text-gray-600"
                                } />
                              </div>
                              <span className="text-xs text-[var(--fg-secondary)]">{typeInfo?.label}</span>
                            </div>
                          </td>
                          <td className="table-cell">
                            <div className="font-medium text-sm">{item.itemName}</div>
                            {item.remark && <div className="text-xs text-[var(--fg-muted)]">{item.remark}</div>}
                          </td>
                          <td className="table-cell text-right text-sm">{parseFloat(String(item.qty)).toLocaleString()}</td>
                          <td className="table-cell text-right text-sm">{fmtCurrency(item.unitPrice)}</td>
                          <td className="table-cell text-right text-sm font-medium">{fmtCurrency(item.totalPrice)}</td>
                          <td className="table-cell text-right text-xs text-[var(--fg-secondary)]">{fmtCurrency(item.totalCost)}</td>
                          <td className="table-cell text-right text-xs text-green-600">{fmtCurrency(item.grossProfit)}</td>
                          <td className="table-cell">
                            <div className="flex gap-1">
                              <button onClick={() => handleEditItem(item)} className="p-1 hover:text-[var(--accent)] transition-colors" title="เนเธเนเนเธ">
                                <Edit2 size={14} />
                              </button>
                              <button onClick={() => handleDeleteItem(item.id)} className="p-1 hover:text-[var(--error)] transition-colors" title="เธฅเธ">
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-[var(--border)] bg-gray-50">
                      <td colSpan={4} className="px-4 py-3 text-sm font-semibold text-right text-[var(--fg-primary)]">เธขเธญเธ”เธฃเธงเธก</td>
                      <td className="px-4 py-3 text-right font-bold text-[var(--accent)]">{fmtCurrency(job.netTotal)}</td>
                      <td className="px-4 py-3 text-right text-xs text-[var(--fg-secondary)]">{fmtCurrency(job.totalCost)}</td>
                      <td className="px-4 py-3 text-right text-xs text-green-600 font-medium">{fmtCurrency(job.grossProfit)}</td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add/Edit Item Dialog */}
      <Dialog open={isItemOpen} onOpenChange={setIsItemOpen}>
        <DialogContent className="bg-[var(--bg-card)] max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-[var(--fg-primary)]">
              {editingItemId ? "เนเธเนเนเธเธฃเธฒเธขเธเธฒเธฃ" : "เน€เธเธดเนเธกเธฃเธฒเธขเธเธฒเธฃเธเนเธญเธก/เธญเธฐเนเธซเธฅเน"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleItemSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">เธเธฃเธฐเน€เธ เธ—เธฃเธฒเธขเธเธฒเธฃ</label>
              <div className="grid grid-cols-4 gap-2">
                {ITEM_TYPES.map((t) => {
                  const Icon = t.icon;
                  return (
                    <button key={t.value} type="button"
                      onClick={() => setItemForm({ ...itemForm, itemType: t.value, partId: "" })}
                      className={`flex flex-col items-center gap-1 p-3 rounded-xl border-2 transition-colors ${
                        itemForm.itemType === t.value
                          ? "border-[var(--accent)] bg-blue-50 text-[var(--accent)]"
                          : "border-[var(--border)] hover:border-gray-300"
                      }`}>
                      <Icon size={18} />
                      <span className="text-xs">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {itemForm.itemType === "parts" && (
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">เน€เธฅเธทเธญเธเธญเธฐเนเธซเธฅเนเธเธฒเธเธเธฅเธฑเธ</label>
                <select className="input" value={itemForm.partId} onChange={(e) => handleSelectPart(e.target.value)}>
                  <option value="">-- เน€เธฅเธทเธญเธเธญเธฐเนเธซเธฅเน (เธซเธฃเธทเธญเธเธฃเธญเธเน€เธญเธ) --</option>
                  {parts?.map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {p.partName} (เธเธเน€เธซเธฅเธทเธญ: {p.stockQty ?? 0} {p.unit || "เธเธดเนเธ"})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                เธเธทเนเธญเธฃเธฒเธขเธเธฒเธฃ *
              </label>
              <input type="text" className="input" value={itemForm.itemName}
                onChange={(e) => setItemForm({ ...itemForm, itemName: e.target.value })}
                placeholder={itemForm.itemType === "labor" ? "เน€เธเนเธ เธเนเธฒเนเธฃเธเน€เธเธฅเธตเนเธขเธเธเนเธณเธกเธฑเธ" : itemForm.itemType === "parts" ? "เน€เธเนเธ เธเนเธณเธกเธฑเธเน€เธเธฃเธทเนเธญเธ 5W-30" : "เธฃเธฒเธขเธฅเธฐเน€เธญเธตเธขเธ”"} />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">เธเธณเธเธงเธ</label>
                <input type="number" className="input" value={itemForm.qty} min="0.01" step="0.01"
                  onChange={(e) => setItemForm({ ...itemForm, qty: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">เธ•เนเธเธ—เธธเธ/เธซเธเนเธงเธข</label>
                <input type="number" className="input" value={itemForm.unitCost} min="0" step="0.01"
                  onChange={(e) => setItemForm({ ...itemForm, unitCost: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">เธฃเธฒเธเธฒเธเธฒเธข/เธซเธเนเธงเธข</label>
                <input type="number" className="input" value={itemForm.unitPrice} min="0" step="0.01"
                  onChange={(e) => setItemForm({ ...itemForm, unitPrice: e.target.value })} />
              </div>
            </div>

            {/* Preview */}
            <div className="bg-gray-50 rounded-xl p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--fg-secondary)]">เธขเธญเธ”เธฃเธงเธก</span>
                <span className="font-bold text-[var(--accent)]">
                  {fmtCurrency((parseFloat(itemForm.qty || "0") * parseFloat(itemForm.unitPrice || "0")).toString())}
                </span>
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-[var(--fg-secondary)]">เธเธณเนเธฃ</span>
                <span className="text-green-600">
                  {fmtCurrency(((parseFloat(itemForm.unitPrice || "0") - parseFloat(itemForm.unitCost || "0")) * parseFloat(itemForm.qty || "0")).toString())}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">เธซเธกเธฒเธขเน€เธซเธ•เธธ</label>
              <input type="text" className="input" value={itemForm.remark}
                onChange={(e) => setItemForm({ ...itemForm, remark: e.target.value })} />
            </div>

            <div className="flex gap-3 justify-end">
              <Button type="button" onClick={() => setIsItemOpen(false)} className="btn btn-outline">เธขเธเน€เธฅเธดเธ</Button>
              <Button type="submit" disabled={createItemMutation.isPending || updateItemMutation.isPending} className="btn btn-primary">
                {createItemMutation.isPending || updateItemMutation.isPending
                  ? <><Loader2 size={16} className="animate-spin" />เธเธณเธฅเธฑเธเธเธฑเธเธ—เธถเธ...</>
                  : editingItemId ? "เธเธฑเธเธ—เธถเธเธเธฒเธฃเนเธเนเนเธ" : "เน€เธเธดเนเธกเธฃเธฒเธขเธเธฒเธฃ"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
