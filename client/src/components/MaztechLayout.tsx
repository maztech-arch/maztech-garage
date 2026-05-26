import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { useState } from "react";
import {
  LayoutDashboard, Users, Car, ClipboardList, Package,
  FileText, Receipt, TrendingUp, BarChart2, Settings,
  LogOut, Menu, X, CalendarClock, ScrollText
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";

interface MaztechLayoutProps {
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { label: "Dashboard", labelTh: "แดชบอร์ด", href: "/", icon: LayoutDashboard },
  { label: "ลูกค้า", labelTh: "ลูกค้า", href: "/customers", icon: Users },
  { label: "รถ", labelTh: "รถ", href: "/vehicles", icon: Car },
  { label: "ใบสั่งซ่อม", labelTh: "ใบสั่งซ่อม", href: "/jobs", icon: ClipboardList },
  { label: "นัดหมาย", labelTh: "นัดหมาย", href: "/appointments", icon: CalendarClock },
  { label: "อะไหล่", labelTh: "อะไหล่", href: "/parts", icon: Package },
  { label: "รายรับ", labelTh: "รายรับ", href: "/invoices", icon: Receipt },
  { label: "รายจ่าย", labelTh: "รายจ่าย", href: "/expenses", icon: FileText },
  { label: "รายงาน", labelTh: "รายงาน", href: "/reports", icon: BarChart2 },
  { label: "บันทึกกิจกรรม", labelTh: "บันทึกกิจกรรม", href: "/audit-log", icon: ScrollText },
  { label: "ตั้งค่า", labelTh: "ตั้งค่า", href: "/settings", icon: Settings },
];

export default function MaztechLayout({ children }: MaztechLayoutProps) {
  const { user, loading, logout } = useAuth();
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[var(--bg)]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[var(--accent)] mx-auto mb-4"></div>
          <p className="text-[var(--fg-secondary)]">กำลังโหลด...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[var(--bg)]">
        <div className="card p-10 text-center max-w-sm w-full mx-4">
          <div className="w-16 h-16 bg-[var(--accent)] rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Car size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold mb-2 text-[var(--fg-primary)]">Maztech Garage</h1>
          <p className="text-[var(--fg-secondary)] mb-8">ระบบบริหารจัดการอู่ซ่อมรถ</p>
          <a href={getLoginUrl()}>
            <Button className="btn btn-primary w-full">เข้าสู่ระบบ</Button>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[var(--bg)]">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "w-64" : "w-16"
        } bg-[var(--bg-card)] border-r border-[var(--border)] transition-all duration-300 flex flex-col overflow-hidden flex-shrink-0`}
      >
        {/* Logo Area */}
        <div className="p-4 border-b border-[var(--border)] flex items-center justify-between min-h-[64px]">
          {sidebarOpen && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-[var(--accent)] rounded-lg flex items-center justify-center">
                <Car size={16} className="text-white" />
              </div>
              <span className="text-lg font-bold text-[var(--fg-primary)]">Maztech</span>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
          >
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <a
                key={item.href}
                href={item.href}
                title={!sidebarOpen ? item.label : ""}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 ${
                  isActive
                    ? "bg-[var(--accent)] text-white font-medium shadow-sm"
                    : "text-[var(--fg-secondary)] hover:bg-gray-100 hover:text-[var(--fg-primary)]"
                }`}
              >
                <Icon size={18} className="flex-shrink-0" />
                {sidebarOpen && <span className="text-sm">{item.label}</span>}
              </a>
            );
          })}
        </nav>

        {/* User Section */}
        <div className="border-t border-[var(--border)] p-3 space-y-1">
          {sidebarOpen && (
            <div className="px-3 py-2 bg-gray-50 rounded-xl mb-1">
              <p className="text-xs text-[var(--fg-muted)]">ผู้ใช้งาน</p>
              <p className="text-sm font-semibold text-[var(--fg-primary)] truncate">{user.name}</p>
              <p className="text-xs text-[var(--fg-muted)] truncate">{user.email}</p>
            </div>
          )}
          <button
            onClick={() => logout()}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-red-600 hover:bg-red-50 rounded-xl transition-colors text-sm font-medium"
            title={!sidebarOpen ? "ออกจากระบบ" : ""}
          >
            <LogOut size={18} className="flex-shrink-0" />
            {sidebarOpen && "ออกจากระบบ"}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="bg-[var(--bg-card)] border-b border-[var(--border)] px-6 py-3 flex items-center justify-between min-h-[64px]">
          <div>
            {(() => {
              const current = NAV_ITEMS.find((n) => n.href === location || (n.href !== "/" && location.startsWith(n.href)));
              return (
                <>
                  <h2 className="text-lg font-semibold text-[var(--fg-primary)]">{current?.label || "Maztech Garage"}</h2>
                  <p className="text-xs text-[var(--fg-secondary)]">Maztech Garage Management System</p>
                </>
              );
            })()}
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-[var(--fg-primary)]">{user.name}</p>
              <p className="text-xs text-[var(--fg-secondary)]">{user.role === "admin" ? "ผู้ดูแลระบบ" : "ผู้ใช้งาน"}</p>
            </div>
            <div className="w-9 h-9 bg-[var(--accent)] rounded-full flex items-center justify-center text-white text-sm font-bold">
              {user.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-auto">
          <div className="p-6">{children}</div>
        </div>
      </main>
    </div>
  );
}
