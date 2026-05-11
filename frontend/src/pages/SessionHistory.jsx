import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { Radio, Clock, History as HistoryIcon } from "lucide-react";

export default function SessionHistory() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const nav = useNavigate();
  useEffect(() => { api.get("/sessions").then(r => setItems(r.data)).finally(() => setLoading(false)); }, []);

  return (
    <div className="px-4 md:px-8 py-8 max-w-5xl mx-auto">
      <header className="mb-8">
        <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-cyan-400 mb-2">// TIMELINE</div>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-white">Session History</h1>
      </header>

      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-white/5 rounded-xl animate-pulse" />)}</div>
      ) : items.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <HistoryIcon className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400">No sessions yet.</p>
        </div>
      ) : (
        <div className="relative border-l border-white/10 ml-3 pl-6 space-y-4">
          {items.map((s) => (
            <div key={s.id} className="relative">
              <div className="absolute -left-[33px] top-3 w-3 h-3 rounded-full bg-[#00F0FF] neon-cyan"></div>
              <div onClick={() => s.report_id ? nav(`/reports/${s.report_id}`) : nav(`/evaluation/${s.id}`)}
                data-testid={`history-row-${s.id}`}
                className="cursor-pointer glass rounded-xl p-4 hover:border-[#00F0FF]/40 transition">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white">{s.title}</div>
                    <div className="font-mono text-[10px] text-slate-500 uppercase tracking-wider mt-1 flex items-center gap-3">
                      <span><Radio className="w-3 h-3 inline mr-1" />{s.status === "completed" ? "COMPLETED" : "ACTIVE"}</span>
                      <span><Clock className="w-3 h-3 inline mr-1" />{s.duration_minutes || 0} MIN</span>
                      <span>{new Date(s.started_at).toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="font-mono text-xs text-cyan-400">{s.report_id ? "VIEW REPORT" : "RESUME"}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
