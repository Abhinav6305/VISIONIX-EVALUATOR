import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { useAuth } from "./store/auth";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import LiveEvaluation from "./pages/LiveEvaluation";
import Reports from "./pages/Reports";
import ReportDetail from "./pages/ReportDetail";
import TrainerDNA from "./pages/TrainerDNA";
import SessionHistory from "./pages/SessionHistory";
import Settings from "./pages/Settings";
import AppShell from "./components/AppShell";

const Protected = ({ children }) => {
  const token = useAuth((s) => s.token);
  if (!token) return <Navigate to="/auth" replace />;
  return <AppShell>{children}</AppShell>;
};

export default function App() {
  return (
    <div className="min-h-screen bg-[#050816] text-slate-200">
      <Toaster theme="dark" position="top-right" richColors />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
          <Route path="/evaluation/:id" element={<Protected><LiveEvaluation /></Protected>} />
          <Route path="/reports" element={<Protected><Reports /></Protected>} />
          <Route path="/reports/:id" element={<Protected><ReportDetail /></Protected>} />
          <Route path="/trainer-dna" element={<Protected><TrainerDNA /></Protected>} />
          <Route path="/history" element={<Protected><SessionHistory /></Protected>} />
          <Route path="/settings" element={<Protected><Settings /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}
