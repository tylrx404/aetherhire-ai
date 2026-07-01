import { type ReactNode, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  UploadCloud,
  ListOrdered,
  BarChart3,
  Settings,
  UserCircle,
  ShieldCheck,
  LogOut,
  Search,
  Bell,
  Menu,
  X,
  Sparkles,
} from "lucide-react";
import { cn } from "../../utils/cn";
import { useAuth } from "../../lib/auth";
import { Avatar } from "../ui";
import { AuroraBackground } from "../visual";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/dashboard/upload", label: "Upload JD & Resumes", icon: UploadCloud },
  { to: "/dashboard/ranking", label: "Candidate Ranking", icon: ListOrdered },
  { to: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/dashboard/settings", label: "Settings", icon: Settings },
  { to: "/dashboard/profile", label: "Profile", icon: UserCircle },
];

export function DashboardShell({ children, title, subtitle }: { children: ReactNode; title: string; subtitle?: string }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const items = user?.role === "admin" ? [...NAV_ITEMS, { to: "/admin", label: "Admin Panel", icon: ShieldCheck }] : NAV_ITEMS;

  return (
    <div className="relative min-h-screen bg-[#05050a]">
      <AuroraBackground variant="subtle" />
      <div className="relative z-10 flex min-h-screen">
        {/* Sidebar - desktop */}
        <aside className="glass sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/10 lg:flex">
          <div className="flex h-16 items-center gap-2 px-6">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-sky-500">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span className="text-base font-bold text-white">AetherHire<span className="text-violet-400">AI</span></span>
          </div>
          <nav className="flex-1 space-y-1 px-3 py-4">
            {items.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                    active ? "bg-gradient-to-r from-violet-600/30 to-sky-600/20 text-white shadow-inner border border-violet-400/20" : "text-white/50 hover:bg-white/5 hover:text-white"
                  )}
                >
                  <item.icon className="h-4.5 w-4.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-white/10 p-4">
            <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
              <Avatar seed={user?.avatarSeed ?? "user"} name={user?.name ?? "User"} className="h-9 w-9 text-xs shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">{user?.name}</p>
                <p className="truncate text-xs text-white/40">{user?.title}</p>
              </div>
              <button onClick={handleLogout} className="text-white/40 hover:text-red-400" title="Log out">
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile sidebar */}
        {mobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
            <aside className="glass-strong absolute left-0 top-0 h-full w-72 p-4">
              <div className="mb-6 flex items-center justify-between">
                <span className="text-base font-bold text-white">AetherHire AI</span>
                <button onClick={() => setMobileOpen(false)}><X className="h-5 w-5 text-white" /></button>
              </div>
              <nav className="space-y-1">
                {items.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
                      location.pathname === item.to ? "bg-white/10 text-white" : "text-white/50"
                    )}
                  >
                    <item.icon className="h-4.5 w-4.5" />
                    {item.label}
                  </Link>
                ))}
                <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-400">
                  <LogOut className="h-4.5 w-4.5" /> Log out
                </button>
              </nav>
            </aside>
          </div>
        )}

        {/* Main content */}
        <div className="flex min-h-screen flex-1 flex-col">
          <header className="glass sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/10 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button className="text-white lg:hidden" onClick={() => setMobileOpen(true)}>
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-sm font-semibold text-white sm:text-base">{title}</h1>
                {subtitle && <p className="hidden text-xs text-white/40 sm:block">{subtitle}</p>}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-white/40 md:flex">
                <Search className="h-4 w-4" />
                <input placeholder="Search candidates, jobs..." className="w-48 bg-transparent text-sm text-white outline-none placeholder:text-white/30" />
              </div>
              <button className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 text-white/60 hover:text-white">
                <Bell className="h-4 w-4" />
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-violet-400" />
              </button>
              <Avatar seed={user?.avatarSeed ?? "user"} name={user?.name ?? "U"} className="h-9 w-9 text-xs" />
            </div>
          </header>
          <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
