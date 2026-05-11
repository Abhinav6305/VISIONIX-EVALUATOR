import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../store/auth";
import { api } from "../lib/api";
import { toast } from "sonner";
import { Sparkles, Loader2 } from "lucide-react";

export default function Auth() {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const setAuth = useAuth((s) => s.setAuth);
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const path = mode === "login" ? "/auth/login" : "/auth/signup";
      const body = mode === "login" ? { email, password } : { name, email, password };
      const { data } = await api.post(path, body);
      setAuth(data.token, data.user);
      toast.success(mode === "login" ? "Welcome back" : "Account created");
      nav("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050816] flex items-center justify-center px-4 py-12 relative overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-40"></div>
      <div className="absolute inset-0 bg-radial-glow"></div>
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-[#6600FF]/10 blur-3xl"></div>

      <div className="relative z-10 w-full max-w-md">
        <Link to="/" className="flex items-center gap-2.5 justify-center mb-8" data-testid="auth-brand-link">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#00F0FF] to-[#6600FF] flex items-center justify-center neon-cyan">
            <Sparkles className="w-5 h-5 text-[#050816]" strokeWidth={2.5} />
          </div>
          <div>
            <div className="font-display font-bold text-white text-xl">VISIONIX</div>
            <div className="font-mono text-[9px] uppercase tracking-[0.3em] text-cyan-400">EVALUATOR</div>
          </div>
        </Link>

        <div className="glass-strong rounded-2xl p-8">
          <div className="flex gap-2 p-1 bg-[#050816]/60 rounded-lg mb-6">
            {["login","signup"].map(m => (
              <button key={m} onClick={() => setMode(m)}
                data-testid={`auth-tab-${m}`}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition ${mode===m?"bg-[#00F0FF] text-[#050816]":"text-slate-400 hover:text-white"}`}>
                {m === "login" ? "Sign In" : "Create Account"}
              </button>
            ))}
          </div>

          <h2 className="font-display text-2xl font-bold text-white mb-1">{mode === "login" ? "Welcome back" : "Begin your evaluation"}</h2>
          <p className="text-sm text-slate-400 mb-6">{mode === "login" ? "Sign in to your Visionix workspace." : "Create your trainer intelligence account."}</p>

          <form onSubmit={submit} className="space-y-4">
            {mode === "signup" && (
              <div>
                <label className="font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-400">Full Name</label>
                <input value={name} onChange={(e)=>setName(e.target.value)} required
                  data-testid="signup-name-input"
                  className="mt-1.5 w-full px-3 py-2.5 bg-[#050816]/60 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-[#00F0FF]/60 transition"
                  placeholder="Alex Chen" />
              </div>
            )}
            <div>
              <label className="font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-400">Email</label>
              <input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} required
                data-testid="auth-email-input"
                className="mt-1.5 w-full px-3 py-2.5 bg-[#050816]/60 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-[#00F0FF]/60 transition"
                placeholder="you@company.com" />
            </div>
            <div>
              <label className="font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-400">Password</label>
              <input type="password" value={password} onChange={(e)=>setPassword(e.target.value)} required minLength={6}
                data-testid="auth-password-input"
                className="mt-1.5 w-full px-3 py-2.5 bg-[#050816]/60 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-[#00F0FF]/60 transition"
                placeholder="••••••••" />
            </div>
            <button type="submit" disabled={loading}
              data-testid="auth-submit-btn"
              className="w-full py-2.5 rounded-lg bg-[#00F0FF] text-[#050816] font-semibold text-sm hover:bg-white transition disabled:opacity-50 flex items-center justify-center gap-2 neon-cyan">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
