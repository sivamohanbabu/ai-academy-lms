import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  FileUp,
  FolderPlus,
  ImagePlus,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const STACK_OPTIONS = [
  'Python & Scikit-Learn',
  'PyTorch & CUDA',
  'Hugging Face & LoRA',
  'LangChain & Vector DBs',
  'Agentic AI & MCP',
  'Docker, vLLM & NVIDIA DGX',
];

export default function StudioPage() {
  const { authFetch, setCopilotContext } = useAuth();
  const [modules, setModules] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Form 1: Create Module
  const [modTitle, setModTitle] = useState('');
  const [modSubtitle, setModSubtitle] = useState('');
  const [modStack, setModStack] = useState(STACK_OPTIONS[0]);
  const [modLevel, setModLevel] = useState('Intermediate');
  const [modDuration, setModDuration] = useState('6.5');
  const [modSummary, setModSummary] = useState('');
  const [modCoverFile, setModCoverFile] = useState(null);
  const [modPdfFile, setModPdfFile] = useState(null);
  const [creatingMod, setCreatingMod] = useState(false);

  // Form 2: Upload PDF Lesson
  const [targetModuleId, setTargetModuleId] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonDuration, setLessonDuration] = useState('25');
  const [lessonConcepts, setLessonConcepts] = useState('');
  const [lessonSummary, setLessonSummary] = useState('');
  const [lessonPdfFile, setLessonPdfFile] = useState(null);
  const [uploadingLesson, setUploadingLesson] = useState(false);

  // Form 3: Replace Dummy Cover
  const [coverModuleId, setCoverModuleId] = useState('');
  const [replaceCoverFile, setReplaceCoverFile] = useState(null);
  const [updatingCover, setUpdatingCover] = useState(false);

  useEffect(() => {
    setCopilotContext({
      moduleId: null,
      moduleTitle: 'Instructor Upload Studio',
      stack: null,
      lessonId: null,
      lessonTitle: null,
      currentPage: 1,
    });
  }, [setCopilotContext]);

  const loadModules = async () => {
    const res = await authFetch('/api/modules');
    const data = await res.json();
    if (res.ok && data.modules) {
      setModules(data.modules);
      if (!targetModuleId && data.modules.length > 0) {
        setTargetModuleId(String(data.modules[0].id));
        setCoverModuleId(String(data.modules[0].id));
      }
    }
  };

  useEffect(() => {
    loadModules();
  }, []);

  const handleCreateModule = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');
    setCreatingMod(true);
    try {
      const fd = new FormData();
      fd.append('title', modTitle);
      fd.append('subtitle', modSubtitle);
      fd.append('stack', modStack);
      fd.append('level', modLevel);
      fd.append('duration_hours', modDuration);
      fd.append('summary', modSummary);
      if (modCoverFile) fd.append('cover', modCoverFile);
      if (modPdfFile) fd.append('pdf', modPdfFile);

      const res = await authFetch('/api/modules', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create module');

      setStatusMsg(
        `Created module "${data.module.title}" (${data.module.is_dummy_cover ? 'auto-generated dummy cover' : 'custom cover uploaded'}).`
      );
      setModTitle('');
      setModSubtitle('');
      setModSummary('');
      setModCoverFile(null);
      setModPdfFile(null);
      await loadModules();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setCreatingMod(false);
    }
  };

  const handleUploadLesson = async (e) => {
    e.preventDefault();
    if (!targetModuleId || !lessonPdfFile) {
      setErrorMsg('Please select a target module and a .pdf file.');
      return;
    }
    setStatusMsg('');
    setErrorMsg('');
    setUploadingLesson(true);
    try {
      const fd = new FormData();
      fd.append('title', lessonTitle);
      fd.append('duration_minutes', lessonDuration);
      fd.append('key_concepts', lessonConcepts);
      fd.append('summary', lessonSummary);
      fd.append('pdf', lessonPdfFile);

      const res = await authFetch(`/api/modules/${targetModuleId}/lessons`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to upload lesson PDF');

      setStatusMsg(
        `Uploaded "${data.lesson.title}" to server/uploads/ and indexed in SQLite.`
      );
      setLessonTitle('');
      setLessonConcepts('');
      setLessonSummary('');
      setLessonPdfFile(null);
      await loadModules();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setUploadingLesson(false);
    }
  };

  const handleReplaceCover = async (e) => {
    e.preventDefault();
    if (!coverModuleId || !replaceCoverFile) {
      setErrorMsg('Select a module and an image file.');
      return;
    }
    setStatusMsg('');
    setErrorMsg('');
    setUpdatingCover(true);
    try {
      const fd = new FormData();
      fd.append('cover', replaceCoverFile);
      const res = await authFetch(`/api/modules/${coverModuleId}/cover`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update cover');
      setStatusMsg(`Replaced dummy cover for "${data.module.title}" with custom asset.`);
      setReplaceCoverFile(null);
      await loadModules();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setUpdatingCover(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-sky-50 to-emerald-50 border border-sky-200 text-sky-700 text-xs font-mono font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>INSTRUCTOR UPLOAD STUDIO • MULTER + SQLITE3</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Create AI Modules &amp; Upload PDF Curriculum
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Uploaded PDFs are persisted in{' '}
            <code className="text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded">server/uploads/</code>{' '}
            and indexed immediately into{' '}
            <code className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
              ai_academy.sqlite
            </code>
            .
          </p>
        </div>

        <Link
          to="/"
          className="px-4 py-2 rounded-xl bg-white hover:bg-sky-50 border border-slate-200 text-xs font-semibold text-slate-700 shadow-sm"
        >
          View Live Catalog
        </Link>
      </div>

      {statusMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Create New AI Module */}
        <section className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-sm">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <FolderPlus className="w-5 h-5 text-sky-600" />
            <h2 className="text-base font-bold text-slate-900">1. Create New AI Tech-Stack Module</h2>
          </div>

          <form onSubmit={handleCreateModule} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Module Title *</label>
              <input
                type="text"
                required
                value={modTitle}
                onChange={(e) => setModTitle(e.target.value)}
                placeholder="e.g., Speculative Decoding & TensorRT-LLM"
                className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-500 focus:bg-white px-3.5 py-2 text-sm text-slate-900 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">AI Tech Stack *</label>
                <select
                  value={modStack}
                  onChange={(e) => setModStack(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-500 px-3 py-2 text-sm text-slate-900 outline-none"
                >
                  {STACK_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Difficulty &amp; Hours</label>
                <div className="flex gap-2">
                  <select
                    value={modLevel}
                    onChange={(e) => setModLevel(e.target.value)}
                    className="flex-1 rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-2 text-xs text-slate-900 outline-none"
                  >
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Advanced</option>
                  </select>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    value={modDuration}
                    onChange={(e) => setModDuration(e.target.value)}
                    className="w-20 rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-2 text-xs text-slate-900 outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Subtitle</label>
              <input
                type="text"
                value={modSubtitle}
                onChange={(e) => setModSubtitle(e.target.value)}
                placeholder="Short Udemy-style tagline..."
                className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-500 focus:bg-white px-3.5 py-2 text-sm text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Curriculum Summary</label>
              <textarea
                rows={2}
                value={modSummary}
                onChange={(e) => setModSummary(e.target.value)}
                placeholder="Architectural objectives for students and AI Copilot context..."
                className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-500 focus:bg-white px-3.5 py-2 text-sm text-slate-900 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-sky-50/60 border border-sky-200/80 space-y-1">
                <span className="font-medium text-slate-700 block">
                  Custom Cover (optional — else Dummy SVG)
                </span>
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.svg"
                  onChange={(e) => setModCoverFile(e.target.files?.[0] || null)}
                  className="text-slate-600 w-full"
                />
              </div>
              <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/80 space-y-1">
                <span className="font-medium text-slate-700 block">
                  Initial Lesson PDF (optional)
                </span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => setModPdfFile(e.target.files?.[0] || null)}
                  className="text-slate-600 w-full"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={creatingMod}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-sky-600 to-emerald-600 hover:from-sky-500 hover:to-emerald-500 text-white font-semibold text-sm disabled:opacity-50 shadow-sm"
            >
              <UploadCloud className="w-4 h-4" />
              {creatingMod ? 'Creating Module...' : 'Create AI Module'}
            </button>
          </form>
        </section>

        {/* Column 2: Upload Lesson PDF + Replace Dummy Cover */}
        <div className="space-y-6">
          <section className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-sm">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <FileUp className="w-5 h-5 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">2. Upload PDF Lesson to Module</h2>
            </div>

            <form onSubmit={handleUploadLesson} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Target Module *</label>
                <select
                  value={targetModuleId}
                  onChange={(e) => setTargetModuleId(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-500 px-3 py-2 text-sm text-slate-900 outline-none"
                >
                  {modules.map((m) => (
                    <option key={m.id} value={m.id}>
                      [{m.stack}] {m.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Lesson Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={lessonTitle}
                    onChange={(e) => setLessonTitle(e.target.value)}
                    placeholder="e.g., Quantization Benchmarks PDF"
                    className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-500 focus:bg-white px-3.5 py-2 text-sm text-slate-900 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Minutes</label>
                  <input
                    type="number"
                    min="5"
                    value={lessonDuration}
                    onChange={(e) => setLessonDuration(e.target.value)}
                    className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Key Concepts (comma-separated for Copilot)
                </label>
                <input
                  type="text"
                  value={lessonConcepts}
                  onChange={(e) => setLessonConcepts(e.target.value)}
                  placeholder="FP8 Quantization, KV Cache, Tensor Parallelism"
                  className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-500 focus:bg-white px-3.5 py-2 text-sm text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Lesson Summary</label>
                <input
                  type="text"
                  value={lessonSummary}
                  onChange={(e) => setLessonSummary(e.target.value)}
                  placeholder="Brief engineering summary of the PDF..."
                  className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:border-sky-500 focus:bg-white px-3.5 py-2 text-sm text-slate-900 outline-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-emerald-50/50 border border-dashed border-emerald-300 text-xs">
                <label className="block font-medium text-slate-700 mb-1">PDF File (.pdf) *</label>
                <input
                  type="file"
                  required
                  accept=".pdf,application/pdf"
                  onChange={(e) => setLessonPdfFile(e.target.files?.[0] || null)}
                  className="text-slate-700 w-full"
                />
              </div>

              <button
                type="submit"
                disabled={uploadingLesson}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm disabled:opacity-50 shadow-sm"
              >
                <FileUp className="w-4 h-4" />
                {uploadingLesson ? 'Uploading PDF...' : 'Upload & Index PDF Lesson'}
              </button>
            </form>
          </section>

          <section className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-sm">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <ImagePlus className="w-5 h-5 text-sky-600" />
              <h2 className="text-base font-bold text-slate-900">3. Replace Dummy Module Cover</h2>
            </div>

            <form onSubmit={handleReplaceCover} className="space-y-3">
              <select
                value={coverModuleId}
                onChange={(e) => setCoverModuleId(e.target.value)}
                className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none"
              >
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title} ({m.is_dummy_cover ? 'Dummy Cover' : 'Custom Asset'})
                  </option>
                ))}
              </select>
              <input
                type="file"
                required
                accept=".png,.jpg,.jpeg,.webp,.svg"
                onChange={(e) => setReplaceCoverFile(e.target.files?.[0] || null)}
                className="text-xs text-slate-700 w-full"
              />
              <button
                type="submit"
                disabled={updatingCover}
                className="w-full py-2 px-4 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-semibold"
              >
                {updatingCover ? 'Updating Cover...' : 'Upload Custom Cover Asset'}
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
