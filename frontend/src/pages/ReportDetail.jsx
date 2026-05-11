import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, API } from "../lib/api";
import { useAuth } from "../store/auth";
import { Download, ArrowLeft, CheckCircle2, AlertCircle, Sparkles, Quote } from "lucide-react";

export default function ReportDetail() {
  const { id } = useParams();
  const [r, setR] = useState(null);
  const [loading, setLoading] = useState(true);
  const nav = useNavigate();
  const token = useAuth((s) => s.token);

  useEffect(() => { api.get(`/reports/${id}`).then(res => setR(res.data)).finally(() => setLoading(false)); }, [id]);

  if (loading) return <div className="p-8"><div className="h-12 bg-white/5 rounded animate-pulse"></div></div>;
  if (!r) return <div className="p-8 text-slate-400">Report not found.</div>;

  const s = r.scores || {};
  const dims = [
    ["Confidence", s.confidence], ["Engagement", s.engagement], ["Communication", s.communication],
    ["Clarity", s.clarity], ["Pacing", s.pacing], ["Empathy", s.empathy], ["Adaptability", s.adaptability],
  ];
  const pdfUrl = `${API}/reports/${id}/pdf?token=${encodeURIComponent(token)}`;

  return (
    <div className="px-4 md:px-8 py-8 max-w-5xl mx-auto">
      <button onClick={() => nav(-1)} data-testid="report-back-btn" className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 mb-6"><ArrowLeft className="w-3.5 h-3.5" />Back</button>

      <div className="glass-strong rounded-2xl p-6 md:p-10 mb-6">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-cyan-400 mb-2">// AI EVALUATION REPORT</div>
            <h1 className="font-display text-2xl md:text-3xl font-bold text-white">{r.title}</h1>
            <div className="text-sm text-slate-400 mt-2">Trainer: <span className="text-white">{r.trainer_name}</span> · {new Date(r.created_at).toLocaleString()}</div>
          </div>
          <a href={pdfUrl} target="_blank" rel="noreferrer" download
            data-testid="download-pdf-btn"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#00F0FF] text-[#050816] font-semibold text-sm hover:bg-white transition neon-cyan">
            <Download className="w-4 h-4" /> Download PDF
          </a>
        </div>

        <div className="grid md:grid-cols-[200px_1fr] gap-8 mt-8">
          <div className="text-center md:text-left">
            <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-slate-500">OVERALL SCORE</div>
            <div className="font-display text-6xl md:text-7xl font-bold text-cyan-400 text-glow-cyan mt-1" data-testid="report-overall-score">{Math.round(s.overall || 0)}</div>
            <div className="font-mono text-xs text-slate-500">/100</div>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-3">Executive Summary</h3>
            <p className="text-slate-300 text-sm leading-relaxed">{r.summary || "—"}</p>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-6">
        <Section title="Performance Scores">
          <div className="space-y-3">
            {dims.map(([label, val]) => (
              <div key={label}>
                <div className="flex items-baseline justify-between mb-1">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">{label}</span>
                  <span className="font-mono text-sm text-white">{Math.round(val || 0)}<span className="text-slate-600 text-[10px]">/100</span></span>
                </div>
                <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <div style={{ width: `${Math.round(val || 0)}%` }} className="h-full bg-gradient-to-r from-[#00F0FF] to-[#6600FF]"></div>
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Session Highlights" icon={Quote}>
          {r.highlights?.length ? (
            <ul className="space-y-2.5">
              {r.highlights.map((h, i) => (
                <li key={i} className="text-sm text-slate-300 leading-relaxed border-l-2 border-cyan-400/40 pl-3">{h}</li>
              ))}
            </ul>
          ) : <Empty />}
        </Section>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-6">
        <Section title="Strengths" icon={CheckCircle2} color="emerald">
          <BulletList items={r.strengths} color="emerald" />
        </Section>
        <Section title="Improvements" icon={AlertCircle} color="amber">
          <BulletList items={r.weaknesses} color="amber" />
        </Section>
        <Section title="Recommendations" icon={Sparkles} color="cyan">
          <BulletList items={r.recommendations} color="cyan" />
        </Section>
      </div>

      <Section title="Transcript Preview">
        <div className="text-sm text-slate-400 leading-relaxed whitespace-pre-wrap max-h-80 overflow-y-auto">{r.transcript_preview || "—"}</div>
      </Section>
    </div>
  );
}

const Section = ({ title, children, icon: Icon, color = "cyan" }) => (
  <div className="glass rounded-2xl p-5">
    <div className="flex items-center gap-2 mb-4">
      {Icon && <Icon className={`w-4 h-4 text-${color}-400`} />}
      <h3 className="font-display text-sm font-semibold text-white uppercase tracking-wider">{title}</h3>
    </div>
    {children}
  </div>
);

const BulletList = ({ items, color }) => (
  items?.length ? (
    <ul className="space-y-2">
      {items.map((it, i) => (
        <li key={i} className="text-sm text-slate-300 flex gap-2">
          <span className={`w-1 h-1 rounded-full bg-${color}-400 mt-2 shrink-0`}></span>
          <span>{it}</span>
        </li>
      ))}
    </ul>
  ) : <Empty />
);

const Empty = () => <div className="text-xs text-slate-600 italic py-2">No data available.</div>;
