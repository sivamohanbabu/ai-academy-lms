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
    <div className="min-h-screen bg-gradient-to-br from-white via-sky-50/70 to-emerald-50/70 text-slate-900 flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
      {/* Ambient blue & green soft radial glows */}
      <div
        className="absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full bg-sky-300/25 blur-3xl pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-40 -right-40 w-[520px] h-[520px] rounded-full bg-emerald-300/25 blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-sky-200/80 bg-white shadow-2xl shadow-sky-900/10">
        {/* Left Brand & Architecture Gate Panel */}
        <div className="lg:col-span-6 p-8 sm:p-10 bg-gradient-to-br from-sky-50 via-white to-emerald-50 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col justify-between gap-8">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white border border-sky-200 text-sky-700 text-xs font-mono font-semibold shadow-sm">
              <Lock className="w-3.5 h-3.5 text-emerald-600" />
              <span>STRICT AUTHENTICATION GATE</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-sky-500/20">
                <Cpu className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                  AI Academy{' '}
                  <span className="bg-gradient-to-r from-sky-600 to-emerald-600 bg-clip-text text-transparent">
                    LMS
                  </span>
                </h1>
                <p className="text-xs font-mono text-slate-500">
                  Full-Stack Engineering Curriculum &amp; Copilot
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              Sign in to unlock the 3D neural catalog, split-screen PDF.js 3.11.174 classroom,
              Instructor Upload Studio, SQLite progress tracking, and context-aware AI Copilot.
            </p>

            <div className="space-y-2">
              <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                Pre-Seeded AI Engineering Stacks
              </p>
              <div className="flex flex-wrap gap-2">
                {STACK_PREVIEWS.map((stack, i) => (
                  <span
                    key={stack}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${
                      i % 2 === 0
                        ? 'bg-sky-50 border-sky-200 text-sky-800'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    }`}
                  >
                    {stack}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-200 text-xs">
            <div className="space-y-1">
              <Database className="w-4 h-4 text-sky-600" />
              <div className="font-semibold text-slate-900">SQLite3 WAL</div>
              <div className="text-[11px] text-slate-500">Auto-seeded DB</div>
            </div>
            <div className="space-y-1">
              <FileText className="w-4 h-4 text-emerald-600" />
              <div className="font-semibold text-slate-900">PDF.js 3.11</div>
              <div className="text-[11px] text-slate-500">Local worker</div>
            </div>
            <div className="space-y-1">
              <ShieldCheck className="w-4 h-4 text-sky-600" />
              <div className="font-semibold text-slate-900">IIS 8.5 Ready</div>
              <div className="text-[11px] text-slate-500">ARR + Rewrite</div>
            </div>
          </div>
        </div>

        {/* Right Auth Form Panel */}
        <motion.div
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center gap-6 bg-white"
        >
          <div className="flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                mode === 'login'
                  ? 'bg-gradient-to-r from-sky-600 to-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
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
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                mode === 'register'
                  ? 'bg-gradient-to-r from-sky-600 to-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'login' ? (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Username or Email
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="AlexMercer or alex@aiacademy.dev"
                  className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-500 focus:bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none"
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g., JordanAI"
                    className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-500 focus:bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jordan@company.com"
                    className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-500 focus:bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-500 px-3.5 py-2.5 text-sm text-slate-900 outline-none"
                  >
                    <option value="student">Student</option>
                    <option value="instructor">Instructor (Studio Creator)</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-500 focus:bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-sky-600 to-emerald-600 hover:from-sky-500 hover:to-emerald-500 text-white font-semibold text-sm shadow-md shadow-sky-600/20 disabled:opacity-50 transition-all"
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
          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-500">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>Instant Seeded Accounts</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => quickDemoLogin('AlexMercer', 'Academy@2026')}
                className="px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-left transition-colors"
              >
                <div className="text-xs font-semibold text-sky-900">Student: AlexMercer</div>
                <div className="text-[11px] font-mono text-sky-700">Academy@2026</div>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => quickDemoLogin('DrMayaLin', 'Studio@2026')}
                className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-left transition-colors"
              >
                <div className="text-xs font-semibold text-emerald-900">Instructor: DrMayaLin</div>
                <div className="text-[11px] font-mono text-emerald-700">Studio@2026</div>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
