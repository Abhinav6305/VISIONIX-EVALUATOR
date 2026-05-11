import { useState, useEffect } from "react";
import { useAuth } from "../store/auth";
import { api } from "../lib/api";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export default function Settings() {
  const user = useAuth((s) => s.user);
  const setAuth = useAuth((s) => s.setAuth);
  const token = useAuth((s) => s.token);
  const [name, setName] = useState(user?.name || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => { setName(user?.name || ""); }, [user]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.patch("/settings", { name });
      setAuth(token, data);
      toast.success("Profile updated");
    } catch {
      toast.error("Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-4 md:px-8 py-8 max-w-2xl mx-auto">
      <header className="mb-8">
        <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-cyan-400 mb-2">// PREFERENCES</div>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-white">Settings</h1>
      </header>

      <form onSubmit={save} className="glass-strong rounded-2xl p-6 space-y-5">
        <div>
          <label className="font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-400">Display Name</label>
          <input value={name} onChange={(e)=>setName(e.target.value)} required
            data-testid="settings-name-input"
            className="mt-1.5 w-full px-3 py-2.5 bg-[#050816]/60 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-[#00F0FF]/60 transition" />
        </div>
        <div>
          <label className="font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-400">Email</label>
          <input value={user?.email || ""} disabled
            className="mt-1.5 w-full px-3 py-2.5 bg-[#050816]/40 border border-white/5 rounded-lg text-slate-400 text-sm" />
        </div>
        <button type="submit" disabled={saving}
          data-testid="settings-save-btn"
          className="px-5 py-2.5 rounded-lg bg-[#00F0FF] text-[#050816] font-semibold text-sm hover:bg-white transition flex items-center gap-2 neon-cyan disabled:opacity-50">
          {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save changes
        </button>
      </form>
    </div>
  );
}
