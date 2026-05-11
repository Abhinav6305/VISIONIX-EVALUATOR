import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { Sparkles, Radio, Brain, BarChart3, Cpu, ShieldCheck, ArrowRight, Play, Waves } from "lucide-react";
import { useAuth } from "../store/auth";

const HeroOrb = () => (
  <div className="relative w-72 h-72 md:w-96 md:h-96 mx-auto">
    <div className="absolute inset-0 rounded-full bg-gradient-to-br from-[#00F0FF] via-[#2D5BFF] to-[#6600FF] opacity-90 orb-pulse blur-[2px]"></div>
    <div className="absolute inset-4 rounded-full bg-[#050816] flex items-center justify-center">
      <div className="absolute inset-2 rounded-full border border-[#00F0FF]/30"></div>
      <div className="absolute inset-6 rounded-full border border-[#6600FF]/30 spin-slow"></div>
      <div className="absolute inset-10 rounded-full border border-dashed border-[#00F0FF]/40 spin-slow" style={{animationDirection:"reverse"}}></div>
      <div className="relative w-1/2 h-1/2 rounded-full bg-gradient-to-br from-[#00F0FF] to-[#6600FF] flex items-center justify-center neon-cyan">
        <Brain className="w-12 h-12 text-[#050816]" strokeWidth={2} />
      </div>
    </div>
    {/* floating bits */}
    <div className="absolute -top-2 left-10 px-2 py-1 rounded-md glass-strong text-[10px] font-mono text-cyan-400 float-y">CONFIDENCE 94</div>
    <div className="absolute top-1/2 -right-6 px-2 py-1 rounded-md glass-strong text-[10px] font-mono text-violet-400 float-y" style={{animationDelay:"1.2s"}}>ENGAGEMENT 87</div>
    <div className="absolute -bottom-2 left-20 px-2 py-1 rounded-md glass-strong text-[10px] font-mono text-cyan-400 float-y" style={{animationDelay:"2.4s"}}>CLARITY 91</div>
  </div>
);

const Waveform = () => (
  <div className="flex items-end justify-center gap-1 h-12 px-3">
    {Array.from({ length: 32 }).map((_, i) => (
      <div key={i} className="w-1 bg-gradient-to-t from-[#00F0FF] to-[#6600FF] rounded-full wave-bar" style={{ animationDelay: `${i * 0.06}s` }} />
    ))}
  </div>
);

export default function Landing() {
  const nav = useNavigate();
  const token = useAuth((s) => s.token);
  const go = () => nav(token ? "/dashboard" : "/auth");

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Background layers */}
      <div className="absolute inset-0 bg-grid opacity-50"></div>
      <div className="absolute inset-0 bg-radial-glow"></div>
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full bg-[#6600FF]/10 blur-3xl"></div>

      {/* Nav */}
      <header className="relative z-30 px-6 md:px-12 py-5 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5" data-testid="brand-link">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#00F0FF] to-[#6600FF] flex items-center justify-center neon-cyan">
            <Sparkles className="w-4 h-4 text-[#050816]" strokeWidth={2.5} />
          </div>
          <div>
            <div className="font-display font-bold text-white text-lg tracking-tight">VISIONIX</div>
            <div className="font-mono text-[9px] uppercase tracking-[0.3em] text-cyan-400">EVALUATOR</div>
          </div>
        </Link>
        <nav className="hidden md:flex items-center gap-8 text-sm text-slate-400">
          <a href="#capabilities" className="hover:text-white transition">Capabilities</a>
          <a href="#analytics" className="hover:text-white transition">Analytics</a>
          <a href="#dna" className="hover:text-white transition">Trainer DNA</a>
        </nav>
        <div className="flex items-center gap-3">
          <Link to="/auth" className="text-sm text-slate-300 hover:text-white" data-testid="signin-link">Sign in</Link>
          <button onClick={go} data-testid="start-evaluation-btn" className="px-4 py-2 rounded-lg bg-[#00F0FF] text-[#050816] text-sm font-medium hover:bg-white transition neon-cyan">
            Start Evaluation
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 px-6 md:px-12 pt-12 pb-24 grid md:grid-cols-2 gap-12 items-center max-w-7xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass text-xs font-mono uppercase tracking-wider text-cyan-400 mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 rec-blink"></span> AI Live Evaluation Engine
          </div>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tighter text-white leading-[1.05]">
            Transforming <span className="bg-gradient-to-r from-[#00F0FF] to-[#6600FF] text-transparent bg-clip-text">Trainer Intelligence</span> with Artificial Intelligence.
          </h1>
          <p className="mt-6 text-base md:text-lg text-slate-400 max-w-xl leading-relaxed">
            A cinematic AI evaluator that listens, analyzes and scores teaching performance in real time. Live transcripts. Live metrics. AI-generated evaluation reports.
          </p>
          <div className="mt-8 flex items-center gap-3 flex-wrap">
            <button onClick={go} data-testid="hero-start-btn"
              className="group inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#00F0FF] text-[#050816] font-semibold transition-all hover:bg-white neon-cyan">
              <Radio className="w-4 h-4" /> Start Evaluation <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
            </button>
            <a href="#capabilities" data-testid="watch-demo-btn"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-white/15 text-slate-200 hover:border-[#00F0FF]/50 hover:text-white transition-all">
              <Play className="w-4 h-4" /> Watch Demo
            </a>
          </div>

          <div className="mt-10 grid grid-cols-3 gap-3 max-w-md">
            {[
              { v: "94", l: "AI ACCURACY" },
              { v: "<2s", l: "LIVE LATENCY" },
              { v: "100%", l: "PRIVATE" },
            ].map((s) => (
              <div key={s.l} className="glass rounded-lg p-3">
                <div className="font-display text-2xl text-white">{s.v}</div>
                <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-cyan-400 mt-1">{s.l}</div>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9 }}>
          <HeroOrb />
          <div className="mt-6 glass-strong rounded-xl p-4 max-w-md mx-auto">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-400">LIVE WAVEFORM</span>
              <span className="text-[10px] text-slate-500 font-mono">SAMPLING 44.1kHz</span>
            </div>
            <Waveform />
          </div>
        </motion.div>
      </section>

      {/* Capabilities */}
      <section id="capabilities" className="relative z-10 px-6 md:px-12 py-20 max-w-7xl mx-auto">
        <div className="mb-12">
          <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-cyan-400 mb-3">// AI CAPABILITIES</div>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-white max-w-2xl">An operating system for trainer intelligence.</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {[
            { icon: Cpu, title: "Live AI Analysis", text: "Whisper transcription + GPT reasoning evaluates pacing, clarity & confidence in real time." },
            { icon: BarChart3, title: "Trainer DNA", text: "Multi-dimensional radar of empathy, engagement, adaptability — built from every session." },
            { icon: ShieldCheck, title: "AI Reports", text: "Cinematic PDF reports with strengths, weaknesses and personalized recommendations." },
            { icon: Waves, title: "Always Listening", text: "Continuous microphone streams chunk into the AI for sub-2-second feedback loops." },
            { icon: Brain, title: "Insight Engine", text: "Dynamic observations: 'Confidence rising', 'Pace accelerating', 'Excellent structure'." },
            { icon: Radio, title: "Live Evaluation Room", text: "Webcam + mic studio inspired by Google Meet, instrumented like an Iron Man HUD." },
          ].map((c, i) => (
            <motion.div key={c.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}
              className="group glass rounded-xl p-6 hover:border-[#00F0FF]/40 transition-all">
              <div className="w-10 h-10 rounded-lg bg-[#00F0FF]/10 border border-[#00F0FF]/30 flex items-center justify-center mb-4">
                <c.icon className="w-5 h-5 text-[#00F0FF]" />
              </div>
              <h3 className="font-display text-lg font-semibold text-white mb-2">{c.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{c.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Analytics preview */}
      <section id="analytics" className="relative z-10 px-6 md:px-12 py-20 max-w-7xl mx-auto">
        <div className="glass-strong rounded-2xl p-6 md:p-10">
          <div className="flex items-start justify-between flex-wrap gap-4 mb-8">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-cyan-400 mb-2">// LIVE ANALYTICS</div>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-white">Every word, every pause, instantly scored.</h2>
            </div>
            <div className="font-mono text-xs text-slate-500">SESSION ID · LIVE-DEMO-0001</div>
          </div>
          <div className="grid md:grid-cols-4 gap-4">
            {[
              { l: "CONFIDENCE", v: 92, c: "#00F0FF" },
              { l: "ENGAGEMENT", v: 87, c: "#6600FF" },
              { l: "COMMUNICATION", v: 89, c: "#00F0FF" },
              { l: "PACING", v: 78, c: "#6600FF" },
            ].map((m) => (
              <div key={m.l} className="bg-[#050816]/60 border border-white/5 rounded-lg p-4">
                <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-slate-500">{m.l}</div>
                <div className="mt-2 flex items-end gap-2">
                  <div className="font-display text-3xl text-white">{m.v}</div>
                  <div className="font-mono text-xs text-slate-500 pb-1">/100</div>
                </div>
                <div className="mt-3 h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <div style={{ width: `${m.v}%`, background: m.c }} className="h-full"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DNA */}
      <section id="dna" className="relative z-10 px-6 md:px-12 py-20 max-w-7xl mx-auto grid md:grid-cols-2 gap-10 items-center">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-cyan-400 mb-3">// TRAINER DNA</div>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-white">Your teaching, decoded.</h2>
          <p className="text-slate-400 mt-4 leading-relaxed max-w-lg">
            Seven dimensions of trainer intelligence — confidence, empathy, engagement, communication, clarity, pacing & adaptability — visualized as a living holographic fingerprint.
          </p>
          <ul className="mt-6 space-y-2 text-sm text-slate-300">
            {["Continuously updated after every session","Compare against previous evaluations","AI-generated personalized growth plans"].map(x => (
              <li key={x} className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#00F0FF]"></span>{x}</li>
            ))}
          </ul>
        </div>
        <div className="glass rounded-2xl p-8 flex items-center justify-center min-h-[340px]">
          <DNAVisual />
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 px-6 md:px-12 py-20 max-w-5xl mx-auto text-center">
        <h2 className="font-display text-3xl md:text-5xl font-bold text-white tracking-tighter">
          Step into the <span className="bg-gradient-to-r from-[#00F0FF] to-[#6600FF] text-transparent bg-clip-text">Evaluation Room</span>.
        </h2>
        <p className="text-slate-400 mt-4 max-w-xl mx-auto">Begin your first AI evaluation in under 60 seconds.</p>
        <button onClick={go} data-testid="cta-start-btn"
          className="mt-8 inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-[#00F0FF] text-[#050816] font-semibold transition-all hover:bg-white neon-cyan">
          <Radio className="w-4 h-4" /> Launch Visionix
        </button>
      </section>

      <footer className="relative z-10 px-6 md:px-12 py-10 border-t border-white/5 text-center">
        <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-slate-500">
          © Visionix Evaluator · AI Trainer Intelligence Platform
        </div>
      </footer>
    </div>
  );
}

function DNAVisual() {
  // simple SVG radar
  const dims = [
    { l: "Confidence", v: 92 }, { l: "Empathy", v: 78 }, { l: "Engagement", v: 86 },
    { l: "Communication", v: 91 }, { l: "Clarity", v: 84 }, { l: "Pacing", v: 75 }, { l: "Adaptability", v: 80 }
  ];
  const cx = 150, cy = 150, R = 110;
  const pts = dims.map((d, i) => {
    const a = (Math.PI * 2 * i) / dims.length - Math.PI / 2;
    const r = (d.v / 100) * R;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
  const poly = pts.map(p => p.join(",")).join(" ");
  return (
    <svg viewBox="0 0 300 300" className="w-full max-w-xs">
      {[0.25, 0.5, 0.75, 1].map((s) => (
        <circle key={s} cx={cx} cy={cy} r={R * s} fill="none" stroke="rgba(0,240,255,0.12)" />
      ))}
      {dims.map((d, i) => {
        const a = (Math.PI * 2 * i) / dims.length - Math.PI / 2;
        const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(102,0,255,0.18)" />;
      })}
      <polygon points={poly} fill="rgba(0,240,255,0.18)" stroke="#00F0FF" strokeWidth="1.5" />
      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="3" fill="#00F0FF" />)}
      {dims.map((d, i) => {
        const a = (Math.PI * 2 * i) / dims.length - Math.PI / 2;
        const x = cx + (R + 18) * Math.cos(a), y = cy + (R + 18) * Math.sin(a);
        return <text key={i} x={x} y={y} fontSize="9" fill="#94a3b8" textAnchor="middle" dominantBaseline="middle" fontFamily="JetBrains Mono">{d.l.toUpperCase()}</text>;
      })}
    </svg>
  );
}
