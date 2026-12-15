import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Cpu,
  Database,
  FileText,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const STACK_PREVIEWS = [
  'Python & Scikit-Learn',
  'PyTorch & CUDA',
  'Hugging Face & LoRA',
  'LangChain & Vector DBs',
  'Agentic AI & MCP',
  'Docker, vLLM & NVIDIA DGX',
];

export default function LoginPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [mode, setMode] = useState('login');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(identifier, password);
      } else {
        await register({ username, email, password, role });
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const quickDemoLogin = async (demoId, demoPass) => {
    setError('');
    setSubmitting(true);
    try {
      await login(demoId, demoPass);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
      {/* Ambient radial glow */}
      <div
        className="absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full bg-sky-500/10 blur-3xl pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-40 -right-40 w-[520px] h-[520px] rounded-full bg-indigo-500/10 blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-slate-800/90 bg-[#0b1120]/95 shadow-2xl shadow-black/70">
        {/* Left Brand & Architecture Gate Panel */}
        <div className="lg:col-span-6 p-8 sm:p-10 bg-gradient-to-br from-[#09152b] via-[#0b1328] to-[#0f172a] border-b lg:border-b-0 lg:border-r border-slate-800/80 flex flex-col justify-between gap-8">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-mono">
              <Lock className="w-3.5 h-3.5" />
              <span>STRICT AUTHENTICATION GATE</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
                <Cpu className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-white">
                  AI Academy <span className="text-sky-400">LMS</span>
                </h1>
                <p className="text-xs font-mono text-slate-400">
                  Full-Stack Engineering Curriculum &amp; Copilot
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              Sign in to unlock the 3D neural catalog, split-screen PDF.js 3.11.174 classroom,
              Instructor Upload Studio, SQLite progress tracking, and context-aware AI Copilot.
            </p>

            <div className="space-y-2">
              <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Pre-Seeded AI Engineering Stacks
              </p>
              <div className="flex flex-wrap gap-2">
                {STACK_PREVIEWS.map((stack) => (
                  <span
                    key={stack}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-900/90 border border-slate-700/80 text-slate-200"
                  >
                    {stack}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-800/80 text-xs">
            <div className="space-y-1">
              <Database className="w-4 h-4 text-sky-400" />
              <div className="font-semibold text-white">SQLite3 WAL</div>
              <div className="text-[11px] text-slate-400">Auto-seeded DB</div>
            </div>
            <div className="space-y-1">
              <FileText className="w-4 h-4 text-indigo-400" />
              <div className="font-semibold text-white">PDF.js 3.11</div>
              <div className="text-[11px] text-slate-400">Local worker</div>
            </div>
            <div className="space-y-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <div className="font-semibold text-white">IIS 8.5 Ready</div>
              <div className="text-[11px] text-slate-400">ARR + Rewrite</div>
            </div>
          </div>
        </div>

        {/* Right Auth Form Panel */}
        <motion.div
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center gap-6"
        >
          <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-950/60 border border-rose-500/40 px-4 py-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'login' ? (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Username or Email
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="AlexMercer or alex@aiacademy.dev"
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none"
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g., JordanAI"
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jordan@company.com"
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 px-3.5 py-2.5 text-sm text-white outline-none"
                  >
                    <option value="student">Student</option>
                    <option value="instructor">Instructor (Studio Creator)</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-semibold text-sm shadow-lg shadow-sky-500/20 disabled:opacity-50 transition-all"
            >
              {mode === 'login' ? (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>{submitting ? 'Signing In...' : 'Enter AI Academy'}</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>{submitting ? 'Creating Account...' : 'Register & Enter LMS'}</span>
                </>
              )}
            </button>
          </form>

          {/* One-Click Demo Logins */}
          <div className="pt-4 border-t border-slate-800/80 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-400">
              <Sparkles className="w-3.5 h-3.5 text-sky-400" />
              <span>Instant Seeded Accounts</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => quickDemoLogin('AlexMercer', 'Academy@2026')}
                className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors"
              >
                <div className="text-xs font-semibold text-white">Student: AlexMercer</div>
                <div className="text-[11px] font-mono text-slate-400">Academy@2026</div>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => quickDemoLogin('DrMayaLin', 'Studio@2026')}
                className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors"
              >
                <div className="text-xs font-semibold text-sky-300">Instructor: DrMayaLin</div>
                <div className="text-[11px] font-mono text-slate-400">Studio@2026</div>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
