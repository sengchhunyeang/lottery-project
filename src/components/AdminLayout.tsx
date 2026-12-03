import React, { useState } from 'react';
import {
  BarChart3,
  Boxes,
  ClipboardList,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Receipt,
  Settings,
  Users,
  UserCog,
  X,
} from 'lucide-react';
import { Link, useRouter } from '../lib/router';
import { useStore } from '../context/StoreContext';
import { getStockHealth, USER_ROLE_LABELS } from '../utils/commerce';

interface AdminLayoutProps {
  title: string;
  breadcrumb?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export function AdminLayout({ title, breadcrumb, action, children }: AdminLayoutProps) {
  const { pathname, navigate } = useRouter();
  const { adminSession, logoutAdmin, products, orders, settings, toasts, dismissToast } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const lowStockCount = products.filter((p) => getStockHealth(p) !== 'in_stock').length;
  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;

  const navItems = [
    { to: '/admin', label: 'ផ្ទាំងសង្ខេប', icon: LayoutDashboard, exact: true },
    { to: '/admin/products', label: 'ផលិតផល', icon: Package },
    { to: '/admin/categories', label: 'ប្រភេទផលិតផល', icon: FolderTree },
    { to: '/admin/inventory', label: 'គ្រប់គ្រងស្តុក', icon: Boxes, count: lowStockCount },
    { to: '/admin/orders', label: 'ការបញ្ជាទិញ', icon: ClipboardList, count: pendingOrdersCount },
    { to: '/admin/customers', label: 'អតិថិជន', icon: Users },
    { to: '/admin/reports', label: 'របាយការណ៍', icon: BarChart3 },
    { to: '/admin/expenses', label: 'ចំណាយ', icon: Receipt },
    { to: '/admin/users', label: 'បុគ្គលិក និងសិទ្ធិ', icon: UserCog },
    { to: '/admin/settings', label: 'ការកំណត់ហាង', icon: Settings },
  ];

  const isNavActive = (to: string, exact?: boolean) => {
    if (exact) return pathname === to;
    return pathname === to || pathname.startsWith(`${to}/`);
  };

  const handleLogout = () => {
    logoutAdmin();
    navigate('/admin/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E6E2D8]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#E6E2D8]">
        <Link to="/admin" className="font-bold text-base text-[#1C1917] whitespace-nowrap truncate">
          {settings.shopName}
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="បិទរបារចំហៀង"
          className="lg:hidden p-1.5 text-[#57534E] hover:text-[#1C1917]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="ម៉ឺនុយគ្រប់គ្រងអ្នកលក់" className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item.to, item.exact);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#F3F1EC] text-[#1C1917]'
                  : 'text-[#57534E] hover:bg-[#FAF9F6] hover:text-[#1C1917]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-[#B4401E]' : 'text-[#78716C]'}`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span className="text-xs font-mono tabular-nums text-[#B4401E] font-semibold">
                  {item.count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#E6E2D8] space-y-3">
        <div className="px-2">
          <p className="text-sm font-semibold text-[#1C1917] truncate">
            {adminSession?.name ?? 'អ្នកលក់'}
          </p>
          <p className="text-xs text-[#78716C] truncate">
            {adminSession ? USER_ROLE_LABELS[adminSession.role] : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#57534E] bg-[#FAF9F6] hover:bg-[#EFECE5] border border-[#E6E2D8] rounded-lg transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>ហាងសាធារណៈ</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="ចាកចេញពីប្រព័ន្ធ"
            className="inline-flex items-center justify-center p-2 text-[#57534E] hover:text-[#B91C1C] bg-[#FAF9F6] hover:bg-[#FEF2F2] border border-[#E6E2D8] rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917] flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full">{sidebarContent}</div>
          <button
            type="button"
            aria-label="បិទផ្ទៃខាងក្រោយ"
            onClick={() => setSidebarOpen(false)}
            className="flex-1 bg-black/30"
          />
        </div>
      )}

      {/* Main workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-[#E6E2D8] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="បើកម៉ឺនុយគ្រប់គ្រង"
              className="lg:hidden p-2 -ml-2 text-[#57534E] hover:text-[#1C1917] rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-[#78716C] truncate">
                អ្នកលក់ / {breadcrumb ?? title}
              </p>
              <h1 className="text-base sm:text-lg font-bold text-[#1C1917] truncate leading-tight">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">{action}</div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Toast notifications */}
      {toasts.length > 0 && (
        <div aria-live="polite" className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-sm shadow-sm ${
                t.tone === 'error'
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                  : t.tone === 'info'
                  ? 'bg-white border-[#E6E2D8] text-[#1C1917]'
                  : 'bg-[#1C1917] border-[#1C1917] text-white'
              }`}
            >
              <span>{t.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="បិទសារ"
                className="opacity-70 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
