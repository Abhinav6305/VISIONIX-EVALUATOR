import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Radio, FileText, BarChart3, Clock, TrendingUp, Sparkles, ArrowUpRight, Loader2 } from "lucide-react";

export default function Dashboard() {
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    api.get("/dashboard").then(r => setData(r.data)).finally(() => setLoading(false));
  }, []);

  const startEvaluation = async () => {
    setCreating(true);
    try {
      const { data: s } = await api.post("/sessions", {
        title: `Evaluation · ${new Date().toLocaleString()}`,
      });
      nav(`/evaluation/${s.id}`);
    } catch (e) {
      toast.error("Failed to start evaluation");
      setCreating(false);
    }
  };

  if (loading) return <DashSkeleton />;

  const stats = data?.stats || {};
  const recents = data?.recent_sessions || [];
  const reports = data?.recent_reports || [];
  const isEmpty = stats.total_sessions === 0;

  return (
    <div className="px-4 md:px-8 py-8 max-w-7xl mx-auto">
      <header className="flex items-end justify-between flex-wrap gap-4 mb-8">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-cyan-400 mb-2">// CONTROL CENTER</div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-white tracking-tight">Trainer Dashboard</h1>
          <p className="text-slate-400 text-sm mt-1">Real-time AI evaluation intelligence.</p>
        </div>
        <button onClick={startEvaluation} disabled={creating}
          data-testid="dashboard-start-evaluation-btn"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#00F0FF] text-[#050816] font-semibold text-sm hover:bg-white transition neon-cyan disabled:opacity-50">
          {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Radio className="w-4 h-4" />}
          Start AI Evaluation
        </button>
      </header>

      {isEmpty ? (
        <EmptyState onStart={startEvaluation} loading={creating} />
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <StatCard icon={Radio} label="TOTAL SESSIONS" value={stats.total_sessions} testid="stat-total-sessions" />
            <StatCard icon={TrendingUp} label="AVG SCORE" value={stats.average_score} suffix="/100" testid="stat-avg-score" />
            <StatCard icon={Clock} label="HOURS ANALYZED" value={stats.hours_analyzed} suffix="h" testid="stat-hours" />
            <StatCard icon={FileText} label="AI REPORTS" value={stats.reports_count} testid="stat-reports" />
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <section className="lg:col-span-2 glass rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-semibold text-white">Recent Sessions</h2>
                <button onClick={() => nav("/history")} data-testid="view-all-sessions-btn" className="text-xs text-cyan-400 hover:text-white font-mono uppercase tracking-wider">View All →</button>
              </div>
              <div className="space-y-2">
                {recents.length === 0 ? (
                  <div className="text-sm text-slate-500 py-6 text-center">No sessions yet.</div>
                ) : recents.map((s) => (
                  <motion.div key={s.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                    onClick={() => s.report_id ? nav(`/reports/${s.report_id}`) : nav(`/evaluation/${s.id}`)}
                    data-testid={`session-row-${s.id}`}
                    className="cursor-pointer p-4 rounded-xl bg-[#050816]/50 border border-white/5 hover:border-[#00F0FF]/40 transition-all group">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-white truncate">{s.title}</div>
                        <div className="font-mono text-[10px] text-slate-500 mt-0.5 uppercase tracking-wider">
                          {s.status === "completed" ? "COMPLETED" : "ACTIVE"} · {new Date(s.started_at).toLocaleString()}
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 transition" />
                    </div>
                  </motion.div>
                ))}
              </div>
            </section>

            <section className="glass rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-semibold text-white">Latest Reports</h2>
                <button onClick={() => nav("/reports")} data-testid="view-all-reports-btn" className="text-xs text-cyan-400 hover:text-white font-mono uppercase tracking-wider">All →</button>
              </div>
              <div className="space-y-3">
                {reports.length === 0 ? (
                  <div className="text-sm text-slate-500 py-6 text-center">No reports yet.</div>
                ) : reports.map((r) => (
                  <div key={r.id} onClick={() => nav(`/reports/${r.id}`)}
                    data-testid={`report-row-${r.id}`}
                    className="cursor-pointer p-3 rounded-lg bg-[#050816]/50 border border-white/5 hover:border-[#6600FF]/40 transition-all">
                    <div className="text-sm text-white truncate font-medium">{r.title}</div>
                    <div className="flex items-center justify-between mt-1.5">
                      <div className="font-mono text-[10px] text-slate-500 uppercase tracking-wider">{new Date(r.created_at).toLocaleDateString()}</div>
                      <div className="font-mono text-sm text-cyan-400">{Math.round(r.scores?.overall || 0)}<span className="text-slate-500 text-[10px]">/100</span></div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

const StatCard = ({ icon: Icon, label, value, suffix = "", testid }) => (
  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
    data-testid={testid}
    className="glass rounded-xl p-5 hover:border-[#00F0FF]/40 transition-all relative overflow-hidden">
    <Icon className="w-4 h-4 text-cyan-400 mb-3" />
    <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-slate-500">{label}</div>
    <div className="mt-2 flex items-baseline gap-1">
      <div className="font-display text-3xl font-bold text-white">{value ?? 0}</div>
      {suffix && <div className="font-mono text-xs text-slate-500">{suffix}</div>}
    </div>
  </motion.div>
);

const EmptyState = ({ onStart, loading }) => (
  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-strong rounded-3xl py-20 px-8 text-center max-w-3xl mx-auto">
    <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-[#00F0FF] to-[#6600FF] flex items-center justify-center neon-cyan orb-pulse">
      <Sparkles className="w-8 h-8 text-[#050816]" strokeWidth={2.5} />
    </div>
    <h2 className="font-display text-2xl md:text-3xl font-bold text-white mt-6">No evaluations completed yet.</h2>
    <p className="text-slate-400 mt-3 max-w-md mx-auto">Start your first AI evaluation. Visionix will listen, analyze and produce a full cinematic report.</p>
    <button onClick={onStart} disabled={loading}
      data-testid="empty-state-start-btn"
      className="mt-8 inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#00F0FF] text-[#050816] font-semibold transition hover:bg-white neon-cyan disabled:opacity-50">
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Radio className="w-4 h-4" />}
      Start your first AI evaluation
    </button>
  </motion.div>
);

const DashSkeleton = () => (
  <div className="px-4 md:px-8 py-8 max-w-7xl mx-auto">
    <div className="h-10 bg-white/5 rounded w-64 mb-4 animate-pulse"></div>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
      {[1,2,3,4].map(i => <div key={i} className="h-28 bg-white/5 rounded-xl animate-pulse" />)}
    </div>
    <div className="h-64 bg-white/5 rounded-2xl animate-pulse"></div>
  </div>
);
