import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBrain,
  faCubes,
  faDatabase,
  faFire,
  faRobot,
  faServer,
} from '@fortawesome/free-solid-svg-icons';
import { ArrowRight, BookOpen, Clock, Star, Users } from 'lucide-react';

function resolveStackIcon(stack = '') {
  const lower = stack.toLowerCase();
  if (lower.includes('scikit') || lower.includes('python')) return faBrain;
  if (lower.includes('pytorch') || lower.includes('cuda')) return faFire;
  if (lower.includes('hugging') || lower.includes('lora')) return faCubes;
  if (lower.includes('langchain') || lower.includes('vector')) return faDatabase;
  if (lower.includes('agentic') || lower.includes('mcp')) return faRobot;
  return faServer;
}

export default function AiModuleCard({ module, index = 0 }) {
  const icon = resolveStackIcon(module.stack);
  const progress = Number(module.progress_percent || 0);

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.04 }}
      className="group flex flex-col rounded-2xl overflow-hidden bg-white border border-slate-200 hover:border-sky-400 transition-all duration-200 shadow-sm hover:shadow-xl hover:shadow-sky-900/10"
    >
      {/* Cover Visual (Dummy SVG or Custom Uploaded Asset) */}
      <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
        <img
          src={module.cover_url}
          alt={`${module.title} cover`}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          loading="lazy"
        />
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/95 backdrop-blur border border-sky-200 text-sky-800 shadow-sm">
            <FontAwesomeIcon icon={icon} className="w-3 h-3 text-emerald-600" />
            {module.stack}
          </span>
        </div>
        {module.is_dummy_cover && (
          <span className="absolute top-3 right-3 px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-white/90 text-amber-700 border border-amber-300 backdrop-blur shadow-sm">
            Dummy Visual
          </span>
        )}
      </div>

      {/* Udemy-style Metadata Body */}
      <div className="flex-1 p-5 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-mono font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/80">
              {module.level}
            </span>
            <span className="inline-flex items-center gap-1 text-amber-500 font-semibold">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {Number(module.rating || 4.9).toFixed(1)}
            </span>
          </div>

          <h3 className="text-base font-bold text-slate-900 leading-snug group-hover:text-sky-700 transition-colors line-clamp-2">
            {module.title}
          </h3>
          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
            {module.subtitle}
          </p>
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="truncate font-medium text-slate-700">{module.instructor}</span>
            <div className="flex items-center gap-3 shrink-0">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-sky-500" />
                {module.duration_hours}h
              </span>
              <span className="inline-flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5 text-emerald-500" />
                {module.lesson_count} PDFs
              </span>
              <span className="hidden sm:inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                {Number(module.enrolled_count || 0).toLocaleString()}
              </span>
            </div>
          </div>

          {/* Student Progress Bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-slate-500">
                {module.completed_lessons || 0}/{module.lesson_count || 0} lessons
              </span>
              <span className={progress === 100 ? 'text-emerald-600 font-semibold' : 'text-sky-600 font-semibold'}>
                {progress}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  progress === 100
                    ? 'bg-emerald-500'
                    : 'bg-gradient-to-r from-sky-500 to-emerald-500'
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <Link
            to={`/learn/${module.id}`}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-sky-600 to-emerald-600 hover:from-sky-500 hover:to-emerald-500 text-white shadow-sm transition-all"
          >
            <span>{progress > 0 ? 'Continue Classroom' : 'Launch Classroom'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
