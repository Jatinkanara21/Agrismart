import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bot,
  CloudSun,
  IndianRupee,
  Landmark,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  Microscope,
  ShieldCheck,
  Sprout,
  Tractor,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/crop-recommendation', label: 'Crop Advisor', icon: Sprout },
  { to: '/disease-detection', label: 'Disease Scan', icon: Microscope },
  { to: '/yield-prediction', label: 'Yield Forecast', icon: TrendingUp },
  { to: '/weather', label: 'Weather & Alerts', icon: CloudSun },
  { to: '/mandi-prices', label: 'Mandi Prices', icon: IndianRupee },
  { to: '/price-prediction', label: 'Price AI', icon: TrendingUp },
  { to: '/agribot', label: 'AgriBot AI', icon: Bot },
  { to: '/farms', label: 'My Farms', icon: Tractor },
  { to: '/schemes', label: 'Govt Schemes', icon: Landmark },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile & History', icon: User },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout, authMode } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 border-b border-emerald-100 px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
          <Leaf className="h-5 w-5" />
        </div>
        <div>
          <span className="text-lg font-extrabold tracking-tight text-emerald-950">AgriSmart</span>
          <p className="text-[11px] font-medium text-emerald-700">Precision Agriculture</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-900'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}

        {user?.role === 'admin' && (
          <NavLink
            to="/admin"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `mt-2 flex items-center gap-3 rounded-xl border border-emerald-200 px-3.5 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? 'bg-emerald-800 text-white'
                  : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
              }`
            }
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Admin Console</span>
          </NavLink>
        )}
      </nav>

      <div className="border-t border-emerald-100 p-4">
        {user && (
          <div className="mb-3 rounded-xl bg-emerald-50/70 p-3">
            <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                {user.role}
              </span>
              <span className="text-[10px] font-medium text-slate-500">
                {authMode === 'firebase' ? 'Firebase Auth' : 'Demo Auth'}
              </span>
            </div>
          </div>
        )}
        {user ? (
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        ) : (
          <NavLink
            to="/auth"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            <span>Sign In</span>
          </NavLink>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-emerald-100 bg-white lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 bg-white shadow-xl">
            <button
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-emerald-100 bg-white/90 px-4 py-3 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 lg:hidden">
              <Leaf className="h-5 w-5 text-emerald-600" />
              <span className="font-bold text-emerald-950">AgriSmart</span>
            </div>
            <span className="hidden text-xs font-medium text-slate-500 sm:inline">
              Smart Farming • ML Crop & Yield Analytics • Live Weather & Mandi Intelligence
            </span>
          </div>

          <div className="flex items-center gap-3">
            <NavLink
              to="/notifications"
              className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-2 text-emerald-700 hover:bg-emerald-100"
              title="Notifications"
            >
              <Bell className="h-4 w-4" />
            </NavLink>
            <NavLink
              to="/profile"
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-emerald-300"
            >
              <User className="h-3.5 w-3.5 text-emerald-600" />
              <span className="hidden sm:inline">{user?.name || 'Profile'}</span>
            </NavLink>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
};
