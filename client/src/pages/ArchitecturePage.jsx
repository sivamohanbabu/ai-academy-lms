import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Cpu,
  Database,
  FileCode2,
  HardDrive,
  Lock,
  Network,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const LAYERS = [
  {
    id: 'edge',
    title: '1. Edge & Windows Server IIS 8.5 Reverse Proxy',
    badge: 'client/public/web.config',
    icon: Server,
    color: 'sky',
    details: [
      'Serves static Vite production bundle (dist/) over HTTPS/80.',
      'Registers MIME mappings for .mjs (application/javascript) and .wasm (application/wasm).',
      'URL Rewrite + ARR proxies /api/*, /uploads/*, and /covers/* to 127.0.0.1:5000.',
      'SPA fallback rewrites unknown client routes to /index.html while preserving API error JSON.',
    ],
  },
  {
    id: 'spa',
    title: '2. React 18 + Router v6 Protected Presentation Layer',
    badge: 'client/src/',
    icon: Cpu,
    color: 'indigo',
    details: [
      'ProtectedRoute enforces strict JWT session verification before rendering /, /learn/:moduleId, /studio, or /architecture.',
      'NeuralHeroThree (three@0.181.0) renders WebGL synaptic graph with strict GPU geometry/material/renderer disposal on unmount.',
      'PdfLessonViewer (pdfjs-dist@3.11.174) uses local /pdf.worker.min.js for air-gapped & IIS-safe canvas rendering.',
      'AiCopilotChatbot mounts exclusively post-auth with personalized username greeting and active lesson state.',
    ],
  },
  {
    id: 'api',
    title: '3. Node.js + Express API & Multer Ingestion Gateway',
    badge: 'server/server.js',
    icon: Lock,
    color: 'emerald',
    details: [
      'JWT Bearer token verification (requireAuth) protects all catalog, classroom, upload, progress, and chat endpoints.',
      'Multer streams uploaded .pdf curriculum files and custom cover images to server/uploads/ with MIME/extension guards.',
      'POST /api/chat combines req.user.username with SQLite module + lesson + page metadata for grounded Copilot responses.',
    ],
  },
  {
    id: 'storage',
    title: '4. SQLite3 WAL Persistence & Filesystem Assets',
    badge: 'server/db.js -> ai_academy.sqlite',
    icon: Database,
    color: 'amber',
    details: [
      'PRAGMA journal_mode = WAL enables concurrent reads alongside progress writes.',
      'PRAGMA foreign_keys = ON enforces cascading integrity across users, modules, lessons, and student_progress.',
      'Auto-seed transaction creates 6 AI tech-stack modules, 6 dummy SVG covers (/covers), and 18 multi-page PDFs (/uploads).',
    ],
  },
];

export default function ArchitecturePage() {
  const { authFetch, setCopilotContext } = useAuth();
  const [health, setHealth] = useState(null);

  useEffect(() => {
    setCopilotContext({
      moduleId: null,
      moduleTitle: 'Inside Architecture (HLD)',
      stack: 'IIS 8.5 + Express + SQLite3 WAL',
      lessonId: null,
      lessonTitle: null,
      currentPage: 1,
    });
  }, [setCopilotContext]);

  useEffect(() => {
    let cancelled = false;
    async function fetchHealth() {
      try {
        const res = await authFetch('/api/health');
        const data = await res.json();
        if (!cancelled && res.ok) setHealth(data);
      } catch {
        // ignore
      }
    }
    fetchHealth();
    return () => {
      cancelled = true;
    };
  }, [authFetch]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-mono mb-2">
            <Network className="w-3.5 h-3.5" />
            <span>INSIDE ARCHITECTURE • HIGH-LEVEL DESIGN (HLD)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            AI Academy LMS — System Topology &amp; Request Flows
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Live component boundaries, strict JWT gating, SQLite3 WAL schema, and Windows Server IIS 8.5 reverse proxy architecture.
          </p>
        </div>

        {health && (
          <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/30 px-4 py-2.5 text-xs font-mono text-emerald-300 flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              {health.engine} • {health.modulesCount} modules • {health.lessonsCount} PDFs • up {health.uptimeSeconds}s
            </span>
          </div>
        )}
      </div>

      {/* Visual End-to-End Request Flow Pipeline */}
      <section className="rounded-2xl bg-[#0b1120] border border-slate-800 p-6 space-y-5">
        <h2 className="text-sm font-mono uppercase tracking-wider text-slate-400">
          End-to-End Request &amp; Persistence Topology
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
          <div className="rounded-xl bg-slate-950 border border-sky-500/40 p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-sky-400">BROWSER CLIENT</span>
              <Cpu className="w-4 h-4 text-sky-400" />
            </div>
            <div className="text-sm font-bold text-white">React 18 + Router v6</div>
            <p className="text-xs text-slate-400">
              Three.js r181 • PDF.js 3.11.174 • Bearer JWT • Copilot Popup
            </p>
          </div>

          <div className="rounded-xl bg-slate-950 border border-indigo-500/40 p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-indigo-400">IIS 8.5 EDGE</span>
              <Server className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-sm font-bold text-white">URL Rewrite + ARR</div>
            <p className="text-xs text-slate-400">
              SPA Fallback • .mjs/.wasm MIME • Proxies /api &amp; /uploads -&gt; :5000
            </p>
          </div>

          <div className="rounded-xl bg-slate-950 border border-emerald-500/40 p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-emerald-400">EXPRESS CORE</span>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-sm font-bold text-white">Node.js API + Multer</div>
            <p className="text-xs text-slate-400">
              requireAuth JWT Gate • /api/modules • /api/progress • /api/chat
            </p>
          </div>

          <div className="rounded-xl bg-slate-950 border border-amber-500/40 p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-amber-400">DATA &amp; ASSETS</span>
              <HardDrive className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-sm font-bold text-white">SQLite3 WAL + Disk</div>
            <p className="text-xs text-slate-400">
              ai_academy.sqlite • server/uploads/*.pdf • server/covers/*.svg
            </p>
          </div>
        </div>
      </section>

      {/* 4 Architectural Layer Breakdown Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {LAYERS.map((layer) => {
          const Icon = layer.icon;
          return (
            <div
              key={layer.id}
              className="rounded-2xl bg-[#0b1120] border border-slate-800 p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-sky-400">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">{layer.title}</h3>
                    <span className="text-xs font-mono text-sky-400">{layer.badge}</span>
                  </div>
                </div>
              </div>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
                {layer.details.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <ArrowRight className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-1" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>

      {/* Relational SQLite3 Schema & IIS 8.5 Permissions Reference */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#0b1120] border border-slate-800 p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Database className="w-4 h-4 text-amber-400" />
            <span>SQLite3 Relational Schema (ai_academy.sqlite)</span>
          </div>
          <pre className="text-xs font-mono bg-slate-950 border border-slate-800 rounded-xl p-4 overflow-x-auto text-slate-300 leading-relaxed">
{`users (id, username, email, password_hash, role, created_at)
  └──< modules (id, slug, title, stack, cover_url, is_dummy_cover, created_by)
         └──< lessons (id, module_id, title, lesson_order, pdf_url, key_concepts)
                └──< student_progress (id, user_id, module_id, lesson_id, completed, last_page)`}
          </pre>
        </div>

        <div className="rounded-2xl bg-[#0b1120] border border-slate-800 p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <FileCode2 className="w-4 h-4 text-sky-400" />
            <span>Windows Server IIS 8.5 &amp; Node Service Checklist</span>
          </div>
          <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
            <p>
              1. Install <strong>IIS URL Rewrite 2.1</strong> &amp; <strong>ARR 3.0</strong>; enable
              Server Proxy in Application Request Routing Cache settings.
            </p>
            <p>
              2. Deploy <code className="text-sky-300">client/dist/*</code> (including{' '}
              <code className="text-sky-300">web.config</code> &amp;{' '}
              <code className="text-sky-300">pdf.worker.min.js</code>) to IIS site root.
            </p>
            <p>
              3. Run <code className="text-sky-300">server/server.js</code> on port 5000 via{' '}
              <strong>NSSM</strong> or <strong>PM2</strong> Windows Service, granting{' '}
              <code className="text-emerald-300">Modify</code> NTFS permissions on{' '}
              <code className="text-sky-300">server/</code>,{' '}
              <code className="text-sky-300">server/uploads/</code>, and{' '}
              <code className="text-sky-300">server/covers/</code>.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
