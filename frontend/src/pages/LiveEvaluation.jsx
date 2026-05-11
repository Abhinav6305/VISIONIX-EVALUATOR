import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "../lib/api";
import { toast } from "sonner";
import { Mic, MicOff, Video as VideoIcon, VideoOff, PhoneOff, Sparkles, Loader2, AlertCircle, CheckCircle2, Info } from "lucide-react";

const CHUNK_MS = 8000; // 8 seconds per audio chunk

export default function LiveEvaluation() {
  const { id } = useParams();
  const nav = useNavigate();

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunkLoopRef = useRef(null);
  const sinceRef = useRef(null);

  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [transcribing, setTranscribing] = useState(false);
  const [ending, setEnding] = useState(false);

  const [transcript, setTranscript] = useState("");
  const [insights, setInsights] = useState([]);
  const [metrics, setMetrics] = useState({});
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState(null);

  // Init media
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
        startRecordingLoop(stream);
      } catch (e) {
        console.error(e);
        setError("Camera/microphone access denied. Please allow permissions and refresh.");
      }
    })();
    // initial fetch
    api.get(`/sessions/${id}/live`).then(r => {
      setTranscript(r.data.transcript || "");
      setInsights(r.data.insights || []);
      setMetrics(r.data.metrics || {});
      if (r.data.insights?.length) sinceRef.current = r.data.insights[r.data.insights.length - 1].created_at;
    }).catch(() => toast.error("Failed to load session"));

    const timer = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => {
      cancelled = true;
      clearInterval(timer);
      stopRecording();
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const sendChunk = useCallback(async (blob) => {
    if (!blob || blob.size < 2000) return;
    setTranscribing(true);
    try {
      const fd = new FormData();
      fd.append("audio", blob, "chunk.webm");
      const { data } = await api.post(`/sessions/${id}/audio`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      if (data.transcript_chunk) {
        setTranscript((t) => (t ? t + " " : "") + data.transcript_chunk);
      }
      if (data.metrics && Object.keys(data.metrics).length) {
        setMetrics(data.metrics);
      }
      if (data.insight) {
        setInsights((arr) => [...arr, data.insight]);
        sinceRef.current = data.insight.created_at;
      }
    } catch (e) {
      console.error(e);
    } finally {
      setTranscribing(false);
    }
  }, [id]);

  const startRecordingLoop = (stream) => {
    const startNew = () => {
      if (!stream.active) return;
      const mr = new MediaRecorder(stream, { mimeType: pickMime() });
      const parts = [];
      mr.ondataavailable = (e) => { if (e.data && e.data.size) parts.push(e.data); };
      mr.onstop = () => {
        const blob = new Blob(parts, { type: mr.mimeType });
        sendChunk(blob);
      };
      mr.start();
      recorderRef.current = mr;
      chunkLoopRef.current = setTimeout(() => {
        if (mr.state === "recording") mr.stop();
        startNew();
      }, CHUNK_MS);
    };
    startNew();
  };

  const stopRecording = () => {
    if (chunkLoopRef.current) clearTimeout(chunkLoopRef.current);
    if (recorderRef.current && recorderRef.current.state === "recording") {
      try { recorderRef.current.stop(); } catch {}
    }
  };

  const toggleMic = () => {
    const tracks = streamRef.current?.getAudioTracks() || [];
    tracks.forEach(t => t.enabled = !micOn);
    setMicOn(!micOn);
  };
  const toggleCam = () => {
    const tracks = streamRef.current?.getVideoTracks() || [];
    tracks.forEach(t => t.enabled = !camOn);
    setCamOn(!camOn);
  };

  const endSession = async () => {
    if (ending) return;
    setEnding(true);
    stopRecording();
    try {
      const { data } = await api.post(`/sessions/${id}/end`);
      toast.success("AI report generated");
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
      nav(`/reports/${data.report_id}`);
    } catch {
      toast.error("Failed to end session");
      setEnding(false);
    }
  };

  const fmt = (s) => `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;

  return (
    <div className="min-h-screen bg-[#050816] text-slate-200 relative overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-30"></div>
      <div className="absolute inset-0 bg-radial-glow"></div>

      {/* HUD top bar */}
      <header className="relative z-10 px-6 py-4 flex items-center justify-between border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-red-500 rec-blink"></div>
          <span className="font-mono text-xs uppercase tracking-[0.25em] text-red-400">LIVE</span>
          <span className="font-mono text-xs text-slate-500 ml-3">SESSION · {id.slice(0,8).toUpperCase()}</span>
        </div>
        <div className="font-mono text-lg font-bold text-white text-glow-cyan" data-testid="session-timer">{fmt(elapsed)}</div>
        <button onClick={endSession} disabled={ending}
          data-testid="end-session-btn"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 hover:bg-red-500 hover:text-white text-sm font-medium transition disabled:opacity-50">
          {ending ? <Loader2 className="w-4 h-4 animate-spin" /> : <PhoneOff className="w-4 h-4" />}
          End & Generate Report
        </button>
      </header>

      <div className="relative z-10 grid lg:grid-cols-[1fr_360px] gap-4 p-4 lg:p-6">
        {/* Main video + transcript */}
        <div className="space-y-4">
          <div className="relative rounded-2xl overflow-hidden border border-[#00F0FF]/30 neon-cyan aspect-video bg-black">
            <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover" data-testid="self-video" />
            {!camOn && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#050816]/90">
                <div className="text-center">
                  <VideoOff className="w-10 h-10 text-slate-500 mx-auto" />
                  <p className="text-slate-500 text-sm mt-2">Camera off</p>
                </div>
              </div>
            )}
            {error && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#050816]/95 p-6">
                <div className="text-center max-w-sm">
                  <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
                  <p className="text-slate-200">{error}</p>
                </div>
              </div>
            )}
            {/* HUD overlays */}
            <div className="absolute top-4 left-4 px-2.5 py-1 rounded glass-strong font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-400">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 inline-block mr-1.5 rec-blink"></span>
              AI ANALYZING {transcribing && "·"}
            </div>
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2">
              <ControlBtn onClick={toggleMic} active={micOn} on={Mic} off={MicOff} testid="toggle-mic-btn" />
              <ControlBtn onClick={toggleCam} active={camOn} on={VideoIcon} off={VideoOff} testid="toggle-cam-btn" />
            </div>
          </div>

          {/* Live transcript */}
          <div className="glass rounded-2xl p-5 min-h-[200px]">
            <div className="flex items-center justify-between mb-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-cyan-400">// LIVE TRANSCRIPT</div>
              {transcribing && <span className="font-mono text-[10px] text-violet-400 flex items-center gap-1.5"><Loader2 className="w-3 h-3 animate-spin" /> TRANSCRIBING</span>}
            </div>
            <div className="text-sm text-slate-300 leading-relaxed max-h-64 overflow-y-auto whitespace-pre-wrap" data-testid="live-transcript">
              {transcript || <span className="text-slate-600 italic">Listening... start speaking to begin AI evaluation.</span>}
            </div>
          </div>
        </div>

        {/* Right HUD column */}
        <aside className="space-y-4">
          <MetricsPanel metrics={metrics} />
          <InsightsFeed insights={insights} />
        </aside>
      </div>
    </div>
  );
}

const ControlBtn = ({ onClick, active, on: On, off: Off, testid }) => (
  <button onClick={onClick} data-testid={testid}
    className={`w-11 h-11 rounded-full flex items-center justify-center transition border ${active ? "bg-white/10 border-white/20 text-white" : "bg-red-500/20 border-red-500/40 text-red-400"}`}>
    {active ? <On className="w-4 h-4" /> : <Off className="w-4 h-4" />}
  </button>
);

const MetricBar = ({ label, value }) => {
  const v = Math.max(0, Math.min(100, Math.round(value || 0)));
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-slate-500">{label}</span>
        <span className="font-mono text-xs text-white">{v}<span className="text-slate-600">/100</span></span>
      </div>
      <div className="h-1 bg-white/5 rounded-full overflow-hidden">
        <motion.div animate={{ width: `${v}%` }} transition={{ duration: 0.6 }} className="h-full bg-gradient-to-r from-[#00F0FF] to-[#6600FF]"></motion.div>
      </div>
    </div>
  );
};

const MetricsPanel = ({ metrics }) => (
  <div className="glass rounded-2xl p-5">
    <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-cyan-400 mb-4">// LIVE METRICS</div>
    <div className="space-y-3.5" data-testid="live-metrics">
      <MetricBar label="CONFIDENCE" value={metrics.confidence} />
      <MetricBar label="ENGAGEMENT" value={metrics.engagement} />
      <MetricBar label="COMMUNICATION" value={metrics.communication} />
      <MetricBar label="CLARITY" value={metrics.clarity} />
      <MetricBar label="PACING" value={metrics.pacing} />
    </div>
    <div className="grid grid-cols-2 gap-3 mt-5 pt-4 border-t border-white/5">
      <Mini label="WPM" value={Math.round(metrics.wpm || 0)} />
      <Mini label="FILLERS" value={Math.round(metrics.filler_count || 0)} />
    </div>
  </div>
);

const Mini = ({ label, value }) => (
  <div>
    <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-slate-500">{label}</div>
    <div className="font-display text-xl text-white mt-0.5">{value}</div>
  </div>
);

const InsightsFeed = ({ insights }) => {
  const iconFor = (t) => t === "positive" ? CheckCircle2 : t === "warning" ? AlertCircle : Info;
  const colorFor = (t) => t === "positive" ? "text-emerald-400 border-emerald-400/30" : t === "warning" ? "text-amber-400 border-amber-400/30" : "text-cyan-400 border-cyan-400/30";
  return (
    <div className="glass rounded-2xl p-5 max-h-[420px] overflow-y-auto">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
        <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-cyan-400">// AI INSIGHTS</div>
      </div>
      <div className="space-y-2" data-testid="ai-insights-feed">
        <AnimatePresence>
          {insights.length === 0 ? (
            <div className="text-xs text-slate-600 italic py-2">AI is analyzing... insights will appear shortly.</div>
          ) : insights.slice().reverse().map((ins) => {
            const Icon = iconFor(ins.type);
            return (
              <motion.div key={ins.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                className={`p-2.5 rounded-lg bg-[#050816]/60 border ${colorFor(ins.type)} flex gap-2`}>
                <Icon className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <div className="text-xs text-slate-200 leading-relaxed">{ins.message}</div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
};

function pickMime() {
  const opts = ["audio/webm;codecs=opus","audio/webm","audio/mp4","audio/ogg"];
  for (const o of opts) if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(o)) return o;
  return "audio/webm";
}
