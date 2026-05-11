import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../store/auth";
import { LayoutDashboard, Radio, FileText, Activity, History, Settings as SettingsIcon, LogOut, Sparkles } from "lucide-react";

const items = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard", testid: "nav-dashboard" },
  { to: "/reports", icon: FileText, label: "AI Reports", testid: "nav-reports" },
  { to: "/trainer-dna", icon: Activity, label: "Trainer DNA", testid: "nav-dna" },
  { to: "/history", icon: History, label: "Session History", testid: "nav-history" },
  { to: "/settings", icon: SettingsIcon, label: "Settings", testid: "nav-settings" },
];

export default function AppShell({ children }) {
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const nav = useNavigate();
  const loc = useLocation();
  const isLive = loc.pathname.startsWith("/evaluation/");

  if (isLive) return <>{children}</>;

  return (
    <div className="min-h-screen flex bg-[#050816]">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 hidden md:flex flex-col border-r border-white/5 bg-[#050816]/90 backdrop-blur-xl">
        <div className="px-6 py-6 border-b border-white/5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#00F0FF] to-[#6600FF] flex items-center justify-center neon-cyan">
              <Sparkles className="w-4.5 h-4.5 text-[#050816]" strokeWidth={2.5} />
            </div>
            <div>
              <div className="font-display font-bold text-white text-base tracking-tight">VISIONIX</div>
              <div className="font-mono text-[9px] uppercase tracking-[0.3em] text-cyan-400">EVALUATOR</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-6 space-y-1">
          {items.map((it) => (
            <NavLink key={it.to} to={it.to} data-testid={it.testid}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                  isActive
                    ? "bg-[#00F0FF]/10 text-[#00F0FF] border border-[#00F0FF]/30 neon-cyan"
                    : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                }`
              }
            >
              <it.icon className="w-4 h-4" />
              {it.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-white/5">
          <div className="px-3 py-2 mb-2">
            <div className="text-xs font-mono uppercase tracking-wider text-slate-500">Trainer</div>
            <div className="text-sm text-white truncate" data-testid="sidebar-user-name">{user?.name}</div>
            <div className="text-xs text-slate-500 truncate">{user?.email}</div>
          </div>
          <button
            onClick={() => { logout(); nav("/"); }}
            data-testid="logout-button"
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
          >
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 bg-[#050816]/95 backdrop-blur-xl border-b border-white/5 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-gradient-to-br from-[#00F0FF] to-[#6600FF]"></div>
          <span className="font-display font-bold text-white text-sm">VISIONIX</span>
        </div>
        <button onClick={() => { logout(); nav("/"); }} className="text-slate-400 text-sm" data-testid="logout-button-mobile">
          <LogOut className="w-4 h-4" />
        </button>
      </div>

      <main className="flex-1 min-w-0 md:pt-0 pt-14">
        <div className="bg-grid">
          <div className="bg-radial-glow min-h-screen">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

export function StartEvaluationButton({ onClick, label = "Start AI Evaluation", testid = "start-evaluation-button" }) {
  return (
    <button onClick={onClick} data-testid={testid}
      className="group relative inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#00F0FF] text-[#050816] font-medium text-sm overflow-hidden transition-all hover:bg-white neon-cyan">
      <Radio className="w-4 h-4" />
      {label}
    </button>
  );
}
