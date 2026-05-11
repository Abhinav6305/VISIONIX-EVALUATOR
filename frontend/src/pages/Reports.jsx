import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { FileText, ArrowUpRight } from "lucide-react";

export default function Reports() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const nav = useNavigate();
  useEffect(() => { api.get("/reports").then(r => setItems(r.data)).finally(() => setLoading(false)); }, []);

  return (
    <div className="px-4 md:px-8 py-8 max-w-7xl mx-auto">
      <header className="mb-8">
        <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-cyan-400 mb-2">// ARCHIVE</div>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-white">AI Evaluation Reports</h1>
      </header>

      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-white/5 rounded-xl animate-pulse" />)}</div>
      ) : items.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <FileText className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400">No reports yet. Complete an evaluation to generate your first report.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((r) => (
            <div key={r.id} onClick={() => nav(`/reports/${r.id}`)}
              data-testid={`report-card-${r.id}`}
              className="glass rounded-2xl p-5 cursor-pointer hover:border-[#00F0FF]/40 transition-all group">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-white truncate">{r.title}</div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500 mt-1">{new Date(r.created_at).toLocaleString()}</div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 transition shrink-0" />
              </div>
              <p className="text-xs text-slate-400 line-clamp-2 mb-4">{r.summary || "Evaluation report ready."}</p>
              <div className="flex items-end justify-between">
                <div>
                  <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-slate-500">OVERALL</div>
                  <div className="font-display text-3xl font-bold text-cyan-400 text-glow-cyan">{Math.round(r.scores?.overall || 0)}<span className="text-slate-600 text-sm font-mono">/100</span></div>
                </div>
                <div className="font-mono text-[10px] text-violet-400">{r.duration_minutes || 0} MIN</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
