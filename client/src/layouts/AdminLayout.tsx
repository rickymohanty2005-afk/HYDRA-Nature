import React, { Suspense, useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  AlertTriangle,
  MessageSquare,
  Briefcase,
  Tag,
  ArrowLeft,
  LogOut,
  Menu,
  X,
  Receipt,
  Boxes,
  Wallet,
  Sun,
  Moon,
  Contact,
  UserCheck,
} from 'lucide-react';

import { useAppDispatch, useAppSelector } from '../store';
import { logoutUser } from '../store/authSlice';
import { useTheme } from '../utils/theme';
import { RouteFallback } from '../components/common/RouteFallback';

export const AdminLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { user, isAuthenticated, loading, isInitialized } = useAppSelector((state) => state.auth);
  const { isDark, toggle: toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Protected route check (allows admin and sales_manager)
  const isStaff = user?.role === 'admin' || user?.role === 'sales_manager';
  const isSalesManager = user?.role === 'sales_manager';

  if (isInitialized && !loading && (!isAuthenticated || !isStaff)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] p-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-[#EDE8E1]">
          <div className="w-14 h-14 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-[#13382B]">Admin Access Required</h2>
          <p className="text-xs text-gray-600 mt-2">
            You must be signed in with an administrative account to access the Hydra Management Portal.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Link
              to="/auth"
              className="py-2.5 bg-[#85CED1] text-[#0C241B] rounded-xl text-xs font-semibold hover:bg-[#6FBEC2] transition-colors"
            >
              Sign In as Administrator
            </Link>
            <Link
              to="/"
              className="py-2.5 border border-gray-300 text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-50 transition-colors"
            >
              Back to Store
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    await dispatch(logoutUser());
    navigate('/auth');
  };

  const navItems = isSalesManager
    ? [
        {
          name: user?.assignedStoreNo
            ? `Store ${user.assignedStoreNo} Dashboard`
            : 'Sales Manager Dashboard',
          path: '/admin/sales-portal',
          icon: Receipt,
          exact: true,
        },
        {
          name: 'CRM & Leads',
          path: '/admin/sales-portal?tab=crm',
          icon: Contact,
          exact: true,
        },
      ]
    : [
        { name: 'Overview', path: '/admin', icon: LayoutDashboard, exact: true },
        { name: 'Online Products', path: '/admin/products', icon: Package },
        { name: 'Stock Management', path: '/admin/stock', icon: Boxes },
        { name: 'Orders', path: '/admin/orders', icon: ShoppingBag },
        { name: 'Customers', path: '/admin/customers', icon: Users },
        { name: 'CRM System', path: '/admin/crm', icon: Contact },
        { name: 'Employee Lifecycle', path: '/admin/employees', icon: UserCheck },
        { name: 'Product Reviews', path: '/admin/reviews', icon: MessageSquare },
        { name: 'Careers & Hiring', path: '/admin/careers', icon: Briefcase },
        { name: 'Coupons & Promos', path: '/admin/coupons', icon: Tag },
        { name: 'Finance & Accounting', path: '/admin/finance', icon: Wallet },
      ];

  const currentFullUrl = `${location.pathname}${location.search}`;
  const activeItem =
    navItems.find((n) =>
      n.path.includes('?')
        ? currentFullUrl === n.path
        : n.exact
        ? location.pathname === n.path && !location.search.includes('tab=crm')
        : location.pathname.startsWith(n.path)
    ) || navItems[0];
  const initial = (user?.name || 'A').trim().charAt(0).toUpperCase();

  return (
    <div className="admin-shell flex min-h-screen bg-[#F4F7F7] dark:bg-[#0a0a0c]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Admin Sidebar */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen w-64 flex-col justify-between border-r border-[#E3EAEA] bg-white transition-transform duration-300 dark:border-[#26262e] dark:bg-[#121215] lg:sticky ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="min-h-0 flex-1">
          <div className="flex items-center justify-between border-b border-[#E3EAEA] px-6 py-5 dark:border-[#26262e]">
            <div className="flex items-center gap-3">
              <img
                src="/images/home/Logo.png"
                alt="Hydra"
                className="h-7 w-auto object-contain [filter:brightness(0)] dark:[filter:brightness(0)_invert(1)]"
              />
              <span className="admin-label border-l border-[#E3EAEA] pl-3 text-[10px] text-[#6b6b6b] dark:border-[#26262e] dark:text-[#9a9aa6]">
                {isSalesManager ? 'Sales Manager' : 'Admin'}
              </span>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-1.5 text-[#6b6b6b] transition-colors hover:bg-[#F4F7F7] hover:text-[#0b0b0b] dark:text-[#9a9aa6] dark:hover:bg-[#1c1c22] dark:hover:text-[#f4f4f6] lg:hidden"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" strokeWidth={1.5} />
            </button>
          </div>

          <nav className="max-h-[calc(100vh-200px)] space-y-1 overflow-y-auto p-4">
            <p className="admin-label px-3 pb-2 pt-1 text-[10px] text-[#9aa5a5]">Menu</p>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.path.includes('?')
                ? currentFullUrl === item.path
                : item.exact
                ? location.pathname === item.path && !location.search.includes('tab=crm')
                : location.pathname.startsWith(item.path);

              return (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] transition-all ${
                    isActive
                      ? 'bg-[#0b0b0b] font-medium text-white shadow-sm dark:bg-[#26262e]'
                      : 'text-[#3d4a4a] hover:bg-black/5 hover:text-[#0b0b0b] dark:text-[#b4b4be] dark:hover:bg-white/10 dark:hover:text-[#f4f4f6]'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px] flex-shrink-0" strokeWidth={1.5} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-[#E3EAEA] p-4 dark:border-[#26262e]">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-[13px] text-[#3d4a4a] transition-colors hover:bg-black/5 hover:text-[#0b0b0b] dark:text-[#b4b4be] dark:hover:bg-white/10 dark:hover:text-[#f4f4f6]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            <span>Return to Store</span>
          </Link>

          <div className="flex items-center gap-3 rounded-xl bg-[#F4F7F7] p-2.5 dark:bg-[#1a1a20]">
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#0b0b0b] text-sm font-medium text-white dark:bg-[#2a2a34]">
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-[#0b0b0b]">{user?.name || 'Admin'}</p>
              <p className="truncate text-[11px] text-[#6b6b6b]">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="rounded-lg p-1.5 text-[#6b6b6b] transition-colors hover:bg-white hover:text-red-600 dark:hover:bg-[#121215]"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E3EAEA] bg-white/90 px-4 py-3.5 backdrop-blur-md dark:border-[#26262e] dark:bg-[#121215]/90 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-[#3d4a4a] hover:bg-[#F4F7F7] dark:text-[#b4b4be] dark:hover:bg-[#1c1c22] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" strokeWidth={1.5} />
            </button>
            <div>
              <p className="admin-label text-[10px] text-[#9aa5a5]">Hydra Control Center</p>
              <h1 className="font-serif text-[20px] font-normal leading-tight text-[#0b0b0b]">
                {activeItem.name}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E3EAEA] bg-[#F4F7F7] text-[#0b0b0b] transition-colors hover:border-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6] dark:hover:border-[#f4f4f6]"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0b0b0b] text-sm font-medium text-white dark:bg-[#2a2a34]">
              {initial}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden p-4 sm:p-8">
          <Suspense fallback={<RouteFallback label="Loading page" />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
};
