import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { motion } from "framer-motion";
import { Activity } from "lucide-react";

export default function TrainerDNA() {
  const [data, setData] = useState(null);
  useEffect(() => { api.get("/trainer-dna").then(r => setData(r.data)); }, []);
  if (!data) return <div className="p-8"><div className="h-12 bg-white/5 rounded animate-pulse"></div></div>;

  const dna = data.dna || {};
  const dims = ["confidence","engagement","communication","clarity","pacing","empathy","adaptability"];
  const cx = 200, cy = 200, R = 150;
  const pts = dims.map((d, i) => {
    const a = (Math.PI * 2 * i) / dims.length - Math.PI / 2;
    const r = ((dna[d] || 0) / 100) * R;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
  const poly = pts.map(p => p.join(",")).join(" ");

  return (
    <div className="px-4 md:px-8 py-8 max-w-6xl mx-auto">
      <header className="mb-8">
        <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-cyan-400 mb-2">// HOLOGRAPHIC FINGERPRINT</div>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-white">Trainer DNA</h1>
        <p className="text-sm text-slate-400 mt-1">A multi-dimensional view of your teaching intelligence, evolved across {data.count} session{data.count !== 1 ? "s" : ""}.</p>
      </header>

      {data.count === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <Activity className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400">Complete at least one AI evaluation to begin building your Trainer DNA.</p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[1fr_320px] gap-6">
          <div className="glass-strong rounded-2xl p-8 flex items-center justify-center">
            <motion.svg viewBox="0 0 400 400" className="w-full max-w-md"
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8 }}>
              {[0.25, 0.5, 0.75, 1].map((s) => (
                <circle key={s} cx={cx} cy={cy} r={R * s} fill="none" stroke="rgba(0,240,255,0.12)" />
              ))}
              {dims.map((d, i) => {
                const a = (Math.PI * 2 * i) / dims.length - Math.PI / 2;
                const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
                return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(102,0,255,0.2)" />;
              })}
              <polygon points={poly} fill="rgba(0,240,255,0.25)" stroke="#00F0FF" strokeWidth="2" />
              {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="4" fill="#00F0FF" />)}
              {dims.map((d, i) => {
                const a = (Math.PI * 2 * i) / dims.length - Math.PI / 2;
                const x = cx + (R + 25) * Math.cos(a), y = cy + (R + 25) * Math.sin(a);
                return (
                  <text key={i} x={x} y={y} fontSize="10" fill="#cbd5e1" textAnchor="middle" dominantBaseline="middle" fontFamily="JetBrains Mono">
                    {d.toUpperCase()}
                  </text>
                );
              })}
            </motion.svg>
          </div>

          <div className="space-y-2.5">
            {dims.map((d) => {
              const v = Math.round(dna[d] || 0);
              return (
                <div key={d} className="glass rounded-xl p-4" data-testid={`dna-${d}`}>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">{d}</span>
                    <span className="font-display text-lg font-bold text-white">{v}<span className="text-slate-600 text-xs font-mono">/100</span></span>
                  </div>
                  <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ duration: 0.9 }} className="h-full bg-gradient-to-r from-[#00F0FF] to-[#6600FF]"></motion.div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
