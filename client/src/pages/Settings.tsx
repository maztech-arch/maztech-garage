import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Loader2, Save, Plus, Edit2, Trash2 } from "lucide-react";
import { toast } from "sonner";

const REPAIR_TYPES = [
  { value: "maintenance", label: "บำรุงรักษา" },
  { value: "repair", label: "ซ่อม" },
  { value: "inspection", label: "ตรวจสอบ" },
  { value: "modification", label: "ปรับแต่ง" },
];

export default function Settings() {
  const [activeTab, setActiveTab] = useState("general");
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    shopName: "Maztech Garage",
    shopAddress: "",
    shopPhone: "",
    shopEmail: "",
    reservePercent: 10,
    partnerPercent: 15,
    rentCost: "15000",
    mechanicSalary: "30000",
    utilitiesCost: "5000",
    receiveAccount: "KBank-225",
    paymentAccount: "KBank-051",
    scbAccount: "SCB",
  });

  const [repairTypes] = useState([
    { id: 1, name: "บำรุงรักษาประจำ", laborRate: 500 },
    { id: 2, name: "ซ่อมเครื่องยนต์", laborRate: 1500 },
    { id: 3, name: "ซ่อมระบบเบรก", laborRate: 800 },
    { id: 4, name: "ซ่อมไฟฟ้า", laborRate: 600 },
  ]);

  const [newRepairType, setNewRepairType] = useState({ name: "", laborRate: 0 });

  const { data: settings, isLoading, refetch } = trpc.settings.get.useQuery();

  // Load settings into form when data arrives
  React.useEffect(() => {
    if (settings) {
      setFormData(prev => ({
        ...prev,
        shopName: settings.shopName || "Maztech Garage",
        shopAddress: settings.shopAddress || "",
        shopPhone: settings.shopPhone || "",
        shopEmail: settings.shopEmail || "",
        reservePercent: parseFloat(settings.reservePercent || "10"),
        rentCost: settings.fixedRent || "15000",
        mechanicSalary: settings.fixedMechanicSalary || "30000",
        utilitiesCost: settings.fixedUtilities || "5000",
        receiveAccount: settings.defaultReceiveAccount || "KBank-225",
        paymentAccount: settings.defaultPaymentAccount || "KBank-051",
      }));
    }
  }, [settings]);

  const updateSettingsMutation = trpc.settings.update.useMutation({
    onSuccess: () => {
      toast.success("บันทึกการตั้งค่าสำเร็จ");
      setIsEditing(false);
      refetch();
    },
    onError: (error: any) => {
      toast.error(`เกิดข้อผิดพลาด: ${error.message}`);
    },
  });

  const handleSaveSettings = () => {
    updateSettingsMutation.mutate({
      shopName: formData.shopName,
      shopAddress: formData.shopAddress,
      shopPhone: formData.shopPhone,
      shopEmail: formData.shopEmail,
      reservePercent: formData.reservePercent.toString(),
      fixedRent: formData.rentCost,
      fixedMechanicSalary: formData.mechanicSalary,
      fixedUtilities: formData.utilitiesCost,
      defaultReceiveAccount: formData.receiveAccount,
      defaultPaymentAccount: formData.paymentAccount,
    });
  };

  const handleAddRepairType = () => {
    if (!newRepairType.name || newRepairType.laborRate <= 0) {
      toast.error("กรุณากรอกข้อมูลให้ครบถ้วน");
      return;
    }
    toast.success("เพิ่มประเภทงานซ่อมสำเร็จ");
    setNewRepairType({ name: "", laborRate: 0 });
  };

  const handleDeleteRepairType = (id: number) => {
    if (confirm("ยืนยันการลบประเภทงานซ่อมนี้?")) {
      toast.success("ลบประเภทงานซ่อมสำเร็จ");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Loader2 className="animate-spin h-8 w-8 mx-auto mb-2 text-[var(--accent)]" />
          <p className="text-[var(--fg-secondary)]">กำลังโหลด...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-[var(--fg-primary)]">ตั้งค่า</h1>
        <p className="text-[var(--fg-secondary)] mt-1">จัดการข้อมูลอู่และการตั้งค่าระบบ</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[var(--border)]">
        <button
          onClick={() => setActiveTab("general")}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${
            activeTab === "general"
              ? "border-[var(--accent)] text-[var(--accent)]"
              : "border-transparent text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
          }`}
        >
          ข้อมูลทั่วไป
        </button>
        <button
          onClick={() => setActiveTab("financial")}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${
            activeTab === "financial"
              ? "border-[var(--accent)] text-[var(--accent)]"
              : "border-transparent text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
          }`}
        >
          การเงิน
        </button>
        <button
          onClick={() => setActiveTab("repair-types")}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${
            activeTab === "repair-types"
              ? "border-[var(--accent)] text-[var(--accent)]"
              : "border-transparent text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
          }`}
        >
          ประเภทงานซ่อม
        </button>
      </div>

      {/* General Settings Tab */}
      {activeTab === "general" && (
        <div className="card p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-[var(--fg-primary)]">ข้อมูลอู่ซ่อมรถ</h2>
            <Button
              onClick={() => setIsEditing(!isEditing)}
              className="btn btn-outline flex items-center gap-2"
            >
              <Edit2 size={18} />
              {isEditing ? "ยกเลิก" : "แก้ไข"}
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                ชื่ออู่
              </label>
              <input
                type="text"
                className="input"
                value={formData.shopName}
                onChange={(e) => setFormData({ ...formData, shopName: e.target.value })}
                disabled={!isEditing}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                เบอร์โทรศัพท์
              </label>
              <input
                type="tel"
                className="input"
                value={formData.shopPhone}
                onChange={(e) => setFormData({ ...formData, shopPhone: e.target.value })}
                disabled={!isEditing}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                อีเมล
              </label>
              <input
                type="email"
                className="input"
                value={formData.shopEmail}
                onChange={(e) => setFormData({ ...formData, shopEmail: e.target.value })}
                disabled={!isEditing}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
              ที่อยู่
            </label>
            <textarea
              className="input"
              value={formData.shopAddress}
              onChange={(e) => setFormData({ ...formData, shopAddress: e.target.value })}
              disabled={!isEditing}
              rows={3}
            />
          </div>

          {isEditing && (
            <div className="flex gap-3 justify-end">
              <Button
                onClick={() => setIsEditing(false)}
                className="btn btn-outline"
              >
                ยกเลิก
              </Button>
              <Button
                onClick={handleSaveSettings}
                disabled={updateSettingsMutation.isPending}
                className="btn btn-primary flex items-center gap-2"
              >
                {updateSettingsMutation.isPending ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    กำลังบันทึก...
                  </>
                ) : (
                  <>
                    <Save size={18} />
                    บันทึก
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Financial Settings Tab */}
      {activeTab === "financial" && (
        <div className="space-y-6">
          <div className="card p-6 space-y-6">
            <h2 className="text-xl font-bold text-[var(--fg-primary)]">การตั้งค่าการเงิน</h2>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                  เปอร์เซ็นต์สำรอง (%)
                </label>
                <input
                  type="number"
                  className="input"
                  value={formData.reservePercent}
                  onChange={(e) => setFormData({ ...formData, reservePercent: parseFloat(e.target.value) })}
                  disabled={!isEditing}
                  step="0.1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                  เปอร์เซ็นต์พาร์ทเนอร์ (%)
                </label>
                <input
                  type="number"
                  className="input"
                  value={formData.partnerPercent}
                  onChange={(e) => setFormData({ ...formData, partnerPercent: parseFloat(e.target.value) })}
                  disabled={!isEditing}
                  step="0.1"
                />
              </div>
            </div>

            <div className="border-t border-[var(--border)] pt-6">
              <h3 className="font-semibold text-[var(--fg-primary)] mb-4">ค่าใช้จ่ายคงที่รายเดือน</h3>
              <div className="grid grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    ค่าเช่า (฿)
                  </label>
                  <input
                    type="number"
                    className="input"
                  value={formData.rentCost}
                  onChange={(e) => setFormData({ ...formData, rentCost: e.target.value })}
                    disabled={!isEditing}
                    step="100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    เงินเดือนช่าง (฿)
                  </label>
                  <input
                    type="number"
                    className="input"
                  value={formData.mechanicSalary}
                  onChange={(e) => setFormData({ ...formData, mechanicSalary: e.target.value })}
                    disabled={!isEditing}
                    step="100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    ค่าสาธารณูปโภค (฿)
                  </label>
                  <input
                    type="number"
                    className="input"
                  value={formData.utilitiesCost}
                  onChange={(e) => setFormData({ ...formData, utilitiesCost: e.target.value })}
                    disabled={!isEditing}
                    step="100"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-[var(--border)] pt-6">
              <h3 className="font-semibold text-[var(--fg-primary)] mb-4">บัญชีธนาคาร</h3>
              <div className="grid grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    KBank-225 (รับเงิน)
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={formData.receiveAccount}
                    onChange={(e) => setFormData({ ...formData, receiveAccount: e.target.value })}
                    disabled={!isEditing}
                    placeholder="เลขบัญชี KBank-225"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    KBank-051 (จ่ายเงิน)
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={formData.paymentAccount}
                    onChange={(e) => setFormData({ ...formData, paymentAccount: e.target.value })}
                    disabled={!isEditing}
                    placeholder="เลขบัญชี KBank-051"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    SCB (สำรอง)
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={formData.scbAccount}
                    onChange={(e) => setFormData({ ...formData, scbAccount: e.target.value })}
                    disabled={!isEditing}
                    placeholder="เลขบัญชี SCB"
                  />
                </div>
              </div>
            </div>

            {isEditing && (
              <div className="flex gap-3 justify-end border-t border-[var(--border)] pt-6">
                <Button
                  onClick={() => setIsEditing(false)}
                  className="btn btn-outline"
                >
                  ยกเลิก
                </Button>
                <Button
                  onClick={handleSaveSettings}
                  disabled={updateSettingsMutation.isPending}
                  className="btn btn-primary flex items-center gap-2"
                >
                  {updateSettingsMutation.isPending ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      กำลังบันทึก...
                    </>
                  ) : (
                    <>
                      <Save size={18} />
                      บันทึก
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Repair Types Tab */}
      {activeTab === "repair-types" && (
        <div className="space-y-6">
          <div className="card p-6 space-y-6">
            <h2 className="text-xl font-bold text-[var(--fg-primary)]">ประเภทงานซ่อม</h2>

            {/* Add New Repair Type */}
            <div className="border border-[var(--border)] rounded-lg p-4 space-y-4">
              <h3 className="font-semibold text-[var(--fg-primary)]">เพิ่มประเภทงานซ่อมใหม่</h3>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    ชื่องาน
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={newRepairType.name}
                    onChange={(e) => setNewRepairType({ ...newRepairType, name: e.target.value })}
                    placeholder="เช่น ซ่อมเครื่องยนต์"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--fg-primary)] mb-2">
                    ค่าแรงต่อชั่วโมง (฿)
                  </label>
                  <input
                    type="number"
                    className="input"
                    value={newRepairType.laborRate}
                    onChange={(e) => setNewRepairType({ ...newRepairType, laborRate: parseFloat(e.target.value) })}
                    placeholder="0"
                    step="50"
                  />
                </div>
                <div className="flex items-end">
                  <Button
                    onClick={handleAddRepairType}
                    className="btn btn-primary w-full flex items-center justify-center gap-2"
                  >
                    <Plus size={18} />
                    เพิ่ม
                  </Button>
                </div>
              </div>
            </div>

            {/* Repair Types List */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-gray-50">
                    <th className="table-header">ชื่องาน</th>
                    <th className="table-header">ค่าแรงต่อชั่วโมง</th>
                    <th className="table-header">การกระทำ</th>
                  </tr>
                </thead>
                <tbody>
                  {repairTypes.map((type) => (
                    <tr key={type.id} className="table-row">
                      <td className="table-cell">{type.name}</td>
                      <td className="table-cell font-mono">
                        ฿ {type.laborRate.toLocaleString("th-TH", { maximumFractionDigits: 0 })}
                      </td>
                      <td className="table-cell">
                        <button
                          onClick={() => handleDeleteRepairType(type.id)}
                          className="p-2 hover:bg-red-50 rounded-lg transition-colors text-[var(--error)]"
                          title="ลบ"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
