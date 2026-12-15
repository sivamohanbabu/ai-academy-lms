import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers, PlusCircle, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NeuralHeroThree from '../components/NeuralHeroThree';
import AiModuleCard from '../components/AiModuleCard';

export default function CatalogPage() {
  const { user, authFetch, setCopilotContext } = useAuth();
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedStack, setSelectedStack] = useState('All Stacks');

  useEffect(() => {
    setCopilotContext({
      moduleId: null,
      moduleTitle: null,
      stack: null,
      lessonId: null,
      lessonTitle: null,
      currentPage: 1,
    });
  }, [setCopilotContext]);

  useEffect(() => {
    let cancelled = false;
    async function fetchCatalog() {
      setLoading(true);
      try {
        const res = await authFetch('/api/modules');
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load modules');
        if (!cancelled) {
          setModules(data.modules || []);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchCatalog();
    return () => {
      cancelled = true;
    };
  }, [authFetch]);

  const stacks = useMemo(() => {
    const unique = Array.from(new Set(modules.map((m) => m.stack)));
    return ['All Stacks', ...unique];
  }, [modules]);

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return modules.filter((m) => {
      const stackMatch = selectedStack === 'All Stacks' || m.stack === selectedStack;
      const textMatch =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.subtitle.toLowerCase().includes(q) ||
        m.stack.toLowerCase().includes(q) ||
        m.instructor.toLowerCase().includes(q);
      return stackMatch && textMatch;
    });
  }, [modules, search, selectedStack]);

  const stats = useMemo(() => {
    const moduleCount = modules.length;
    const lessonCount = modules.reduce((acc, m) => acc + Number(m.lesson_count || 0), 0);
    const totalCompleted = modules.reduce((acc, m) => acc + Number(m.completed_lessons || 0), 0);
    const avgProgress = lessonCount > 0 ? Math.round((totalCompleted / lessonCount) * 100) : 0;
    return { moduleCount, lessonCount, avgProgress };
  }, [modules]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Three.js r181 Neural Hero Banner */}
      <NeuralHeroThree username={user?.username || 'Engineer'} stats={stats} />

      {/* Filter & Search Toolbar */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase text-slate-500 mr-1">
            <Layers className="w-3.5 h-3.5 text-sky-600" />
            Tech Stacks:
          </span>
          {stacks.map((stack) => (
            <button
              key={stack}
              type="button"
              onClick={() => setSelectedStack(stack)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
                selectedStack === stack
                  ? 'bg-gradient-to-r from-sky-600 to-emerald-600 text-white border-transparent font-semibold shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300 hover:bg-sky-50/60'
              }`}
            >
              {stack}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search modules or stacks..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 focus:border-sky-500 text-sm text-slate-900 placeholder-slate-400 outline-none shadow-sm"
            />
          </div>
          <Link
            to="/studio"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New Module</span>
          </Link>
        </div>
      </section>

      {/* Catalog Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-96 rounded-2xl bg-white border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-6 text-sm text-rose-700">
          {error}
        </div>
      ) : filteredModules.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-2 shadow-sm">
          <p className="text-base font-semibold text-slate-900">No AI modules match your filter.</p>
          <p className="text-xs text-slate-500">
            Clear your search query or create a new module inside the Instructor Studio.
          </p>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredModules.map((mod, idx) => (
            <AiModuleCard key={mod.id} module={mod} index={idx} />
          ))}
        </section>
      )}
    </main>
  );
}
