import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpenCheck,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import PdfLessonViewer from '../components/PdfLessonViewer';

export default function ClassroomPage() {
  const { moduleId } = useParams();
  const { authFetch, setCopilotContext } = useAuth();

  const [moduleData, setModuleData] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [activeLessonId, setActiveLessonId] = useState(null);
  const [activeTab, setActiveTab] = useState('pdf'); // 'pdf' | 'overview'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingProgress, setSavingProgress] = useState(false);

  const pageSaveTimerRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    async function loadModule() {
      setLoading(true);
      setError('');
      try {
        const res = await authFetch(`/api/modules/${moduleId}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load classroom');
        if (!cancelled) {
          setModuleData(data.module);
          setLessons(data.lessons || []);
          if (data.lessons?.length > 0) {
            const firstIncomplete = data.lessons.find((l) => !l.completed) || data.lessons[0];
            setActiveLessonId(firstIncomplete.id);
          }
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadModule();

    return () => {
      cancelled = true;
      if (pageSaveTimerRef.current) clearTimeout(pageSaveTimerRef.current);
    };
  }, [moduleId, authFetch]);

  const activeLesson = lessons.find((l) => l.id === activeLessonId) || lessons[0] || null;

  // Keep Copilot synced with active module & lesson
  useEffect(() => {
    if (!moduleData) return;
    setCopilotContext({
      moduleId: moduleData.id,
      moduleTitle: moduleData.title,
      stack: moduleData.stack,
      lessonId: activeLesson?.id || null,
      lessonTitle: activeLesson?.title || null,
      currentPage: activeLesson?.last_page || 1,
    });
  }, [moduleData, activeLesson?.id, activeLesson?.title, activeLesson?.last_page, setCopilotContext]);

  const saveProgress = useCallback(
    async ({ lessonId, completed, lastPage, totalPages }) => {
      if (!moduleData || !lessonId) return;
      try {
        const res = await authFetch('/api/progress', {
          method: 'POST',
          body: JSON.stringify({
            moduleId: moduleData.id,
            lessonId,
            completed,
            lastPage,
            totalPages,
          }),
        });
        const data = await res.json();
        if (res.ok && data.progress) {
          setLessons((prev) =>
            prev.map((l) =>
              l.id === lessonId
                ? {
                    ...l,
                    completed: data.progress.completed,
                    last_page: data.progress.lastPage,
                    total_pages: data.progress.totalPages,
                  }
                : l
            )
          );
          setModuleData((prev) =>
            prev
              ? {
                  ...prev,
                  completed_lessons: data.progress.completedLessons,
                  lesson_count: data.progress.totalLessons,
                  progress_percent: data.progress.progressPercent,
                }
              : prev
          );
        }
      } catch {
        // Silent background telemetry failure
      }
    },
    [authFetch, moduleData]
  );

  const handlePageReport = useCallback(
    (page, total) => {
      if (!activeLesson) return;
      setCopilotContext((prev) => ({ ...prev, currentPage: page }));

      if (pageSaveTimerRef.current) clearTimeout(pageSaveTimerRef.current);
      pageSaveTimerRef.current = setTimeout(() => {
        saveProgress({
          lessonId: activeLesson.id,
          lastPage: page,
          totalPages: total,
        });
      }, 450);
    },
    [activeLesson, saveProgress, setCopilotContext]
  );

  const toggleLessonComplete = async (lesson) => {
    setSavingProgress(true);
    await saveProgress({
      lessonId: lesson.id,
      completed: !lesson.completed,
      lastPage: lesson.last_page || 1,
      totalPages: lesson.total_pages || 1,
    });
    setSavingProgress(false);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex items-center justify-center">
        <div className="text-sm font-mono text-sky-300 animate-pulse">
          Loading PDF Classroom &amp; SQLite Curriculum...
        </div>
      </div>
    );
  }

  if (error || !moduleData) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-4">
        <div className="rounded-2xl bg-rose-950/40 border border-rose-500/40 p-6 text-rose-200 text-sm">
          {error || 'Module not found.'}
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-sky-400 hover:text-sky-300"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to AI Catalog
        </Link>
      </div>
    );
  }

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-4">
      {/* Classroom Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#0b1120] border border-slate-800 px-5 py-3.5">
        <div className="flex items-center gap-4 min-w-0">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs font-medium text-slate-200 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Catalog
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/30">
                {moduleData.stack}
              </span>
              <span className="text-xs text-slate-400">Instructor: {moduleData.instructor}</span>
            </div>
            <h1 className="text-base sm:text-lg font-bold text-white truncate mt-0.5">
              {moduleData.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {activeLesson && (
            <button
              type="button"
              disabled={savingProgress}
              onClick={() => toggleLessonComplete(activeLesson)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                activeLesson.completed
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40 hover:bg-emerald-500/25'
                  : 'bg-sky-500 text-slate-950 border-sky-400 hover:bg-sky-400'
              }`}
            >
              {activeLesson.completed ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Lesson Completed</span>
                </>
              ) : (
                <>
                  <BookOpenCheck className="w-4 h-4" />
                  <span>Mark Lesson Complete</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Udemy-Style Split-Screen Classroom */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[74vh]">
        {/* Left/Center Main Stage: PDF Viewer + Lesson Tabs */}
        <section className="lg:col-span-8 xl:col-span-9 flex flex-col gap-3 min-h-[640px]">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-slate-950 p-1 border border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('pdf')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  activeTab === 'pdf'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                PDF Classroom Reader
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  activeTab === 'overview'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Lesson Notes &amp; Key Concepts
              </button>
            </div>

            {activeLesson && (
              <span className="text-xs font-mono text-slate-400 hidden sm:inline">
                Lesson {activeLesson.lesson_order} of {lessons.length}
              </span>
            )}
          </div>

          {!activeLesson ? (
            <div className="flex-1 rounded-2xl bg-[#0b1120] border border-slate-800 p-10 flex flex-col items-center justify-center text-center gap-3">
              <FileText className="w-10 h-10 text-slate-600" />
              <p className="text-sm font-semibold text-white">No PDF lessons uploaded yet.</p>
              <Link
                to="/studio"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 text-slate-950 text-xs font-semibold"
              >
                <UploadCloud className="w-4 h-4" />
                Upload PDF Lesson in Studio
              </Link>
            </div>
          ) : activeTab === 'pdf' ? (
            <div className="flex-1 min-h-[600px]">
              <PdfLessonViewer
                key={activeLesson.id}
                pdfUrl={activeLesson.pdf_url}
                lessonTitle={activeLesson.title}
                initialPage={activeLesson.last_page || 1}
                onPageReport={handlePageReport}
              />
            </div>
          ) : (
            <div className="flex-1 rounded-2xl bg-[#0b1120] border border-slate-800 p-6 sm:p-8 space-y-6">
              <div className="space-y-2">
                <span className="text-xs font-mono text-sky-400 uppercase">
                  Lesson {activeLesson.lesson_order} Overview
                </span>
                <h2 className="text-xl font-bold text-white">{activeLesson.title}</h2>
                <p className="text-sm text-slate-300 leading-relaxed">{activeLesson.summary}</p>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-mono uppercase text-slate-400">
                  Key Concepts Indexed for AI Copilot
                </h3>
                <div className="flex flex-wrap gap-2">
                  {String(activeLesson.key_concepts || '')
                    .split(',')
                    .map((c) => c.trim())
                    .filter(Boolean)
                    .map((concept) => (
                      <span
                        key={concept}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs font-medium text-sky-300"
                      >
                        {concept}
                      </span>
                    ))}
                </div>
              </div>

              <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-4 space-y-1">
                <div className="text-xs font-semibold text-white">Module Abstract</div>
                <p className="text-xs text-slate-400 leading-relaxed">{moduleData.summary}</p>
              </div>
            </div>
          )}
        </section>

        {/* Right Curriculum Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 rounded-2xl bg-[#0b1120] border border-slate-800 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-800 space-y-3 bg-slate-950/70">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">Module Curriculum</h2>
              <span className="text-xs font-mono text-sky-400">
                {moduleData.progress_percent || 0}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-300"
                style={{ width: `${moduleData.progress_percent || 0}%` }}
              />
            </div>
            <p className="text-[11px] font-mono text-slate-400">
              {moduleData.completed_lessons || 0} of {lessons.length} lessons completed
            </p>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70">
            {lessons.map((lesson) => {
              const isSelected = activeLesson?.id === lesson.id;
              return (
                <div
                  key={lesson.id}
                  onClick={() => setActiveLessonId(lesson.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setActiveLessonId(lesson.id);
                  }}
                  className={`p-4 cursor-pointer transition-colors flex items-start gap-3 ${
                    isSelected
                      ? 'bg-sky-500/10 border-l-2 border-l-sky-400'
                      : 'hover:bg-slate-900/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleLessonComplete(lesson);
                    }}
                    className="mt-0.5 text-slate-400 hover:text-emerald-400 shrink-0"
                    title={lesson.completed ? 'Mark incomplete' : 'Mark complete'}
                  >
                    {lesson.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-600" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                      <span>Lesson {lesson.lesson_order}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {lesson.duration_minutes}m
                      </span>
                    </div>
                    <p
                      className={`text-xs font-semibold leading-snug ${
                        isSelected ? 'text-sky-300' : 'text-slate-200'
                      }`}
                    >
                      {lesson.title}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 truncate">
                      {lesson.pdf_filename} • p.{lesson.last_page || 1}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3 border-t border-slate-800 bg-slate-950/70">
            <Link
              to="/studio"
              className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs font-medium text-slate-300"
            >
              <UploadCloud className="w-3.5 h-3.5 text-sky-400" />
              Add PDF Lesson in Studio
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
