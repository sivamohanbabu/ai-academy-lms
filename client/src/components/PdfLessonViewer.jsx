import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileWarning,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

// Mandatory local worker path for PDF.js v3.11.174 (IIS 8.5 / offline safe)
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';

export default function PdfLessonViewer({
  pdfUrl,
  lessonTitle,
  initialPage = 1,
  onPageReport,
}) {
  const canvasRef = useRef(null);
  const renderTaskRef = useRef(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [pageNumber, setPageNumber] = useState(initialPage || 1);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1.2);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let loadingTask = null;

    async function loadPdf() {
      if (!pdfUrl) return;
      setLoading(true);
      setError('');
      try {
        loadingTask = pdfjsLib.getDocument(pdfUrl);
        const doc = await loadingTask.promise;
        if (cancelled) {
          doc.destroy();
          return;
        }
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        const clampedInitial = Math.min(Math.max(1, initialPage || 1), doc.numPages);
        setPageNumber(clampedInitial);
        if (onPageReport) {
          onPageReport(clampedInitial, doc.numPages);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Unable to render PDF document.');
          setPdfDoc(null);
          setNumPages(0);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadPdf();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }
      if (loadingTask) {
        try {
          loadingTask.destroy();
        } catch {
          // ignore
        }
      }
    };
  }, [pdfUrl]);

  useEffect(() => {
    let cancelled = false;

    async function renderPage() {
      if (!pdfDoc || !canvasRef.current) return;
      const safePage = Math.min(Math.max(1, pageNumber), pdfDoc.numPages);

      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }

      try {
        const page = await pdfDoc.getPage(safePage);
        if (cancelled) return;

        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        const outputScale = window.devicePixelRatio || 1;

        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : null;

        const task = page.render({
          canvasContext: context,
          transform,
          viewport,
        });
        renderTaskRef.current = task;
        await task.promise;

        if (!cancelled && onPageReport) {
          onPageReport(safePage, pdfDoc.numPages);
        }
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException' && !cancelled) {
          setError('Error rendering PDF page.');
        }
      }
    }

    renderPage();

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNumber, scale]);

  const goPrev = () => setPageNumber((p) => Math.max(1, p - 1));
  const goNext = () => setPageNumber((p) => Math.min(numPages || 1, p + 1));

  return (
    <div className="flex flex-col h-full rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm">
      {/* Toolbar */}
      <div className="px-4 py-2.5 bg-gradient-to-r from-white via-sky-50/50 to-emerald-50/50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goPrev}
            disabled={pageNumber <= 1 || loading}
            className="p-1.5 rounded-lg bg-white hover:bg-sky-50 disabled:opacity-40 text-slate-700 border border-slate-200"
            title="Previous page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono text-slate-600 px-2">
            Page <strong className="text-slate-900">{pageNumber}</strong> / {numPages || '—'}
          </span>
          <button
            type="button"
            onClick={goNext}
            disabled={pageNumber >= numPages || loading}
            className="p-1.5 rounded-lg bg-white hover:bg-sky-50 disabled:opacity-40 text-slate-700 border border-slate-200"
            title="Next page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="hidden sm:block text-xs text-slate-600 truncate max-w-xs font-medium">
          {lessonTitle}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.6, Number((s - 0.15).toFixed(2))))}
            className="p-1.5 rounded-lg bg-white hover:bg-sky-50 text-slate-700 border border-slate-200"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono text-slate-700 w-12 text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.2, Number((s + 0.15).toFixed(2))))}
            className="p-1.5 rounded-lg bg-white hover:bg-sky-50 text-slate-700 border border-slate-200"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setScale(1.2)}
            className="p-1.5 rounded-lg bg-white hover:bg-sky-50 text-slate-600 border border-slate-200"
            title="Reset zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <a
            href={pdfUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-semibold ml-1"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">PDF</span>
          </a>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div className="flex-1 overflow-auto p-4 sm:p-6 flex justify-center items-start bg-gradient-to-b from-slate-50 via-sky-50/30 to-emerald-50/30">
        {loading && (
          <div className="my-16 flex flex-col items-center gap-3 text-slate-500">
            <div className="w-8 h-8 rounded-full border-2 border-sky-200 border-t-sky-600 animate-spin" />
            <span className="text-xs font-mono">Rendering PDF via PDF.js 3.11.174...</span>
          </div>
        )}

        {error && !loading && (
          <div className="my-16 max-w-md rounded-xl bg-rose-50 border border-rose-200 p-5 text-center space-y-2">
            <FileWarning className="w-8 h-8 text-rose-500 mx-auto" />
            <p className="text-sm font-semibold text-rose-900">PDF Load Error</p>
            <p className="text-xs text-rose-700">{error}</p>
          </div>
        )}

        {!error && (
          <div className={`${loading ? 'hidden' : 'block'} shadow-xl shadow-slate-900/10 rounded-lg overflow-hidden ring-1 ring-slate-200 bg-white`}>
            <canvas ref={canvasRef} className="block" />
          </div>
        )}
      </div>
    </div>
  );
}
