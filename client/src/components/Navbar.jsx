import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BookOpen, Cpu, LogOut, Network, UploadCloud, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
      isActive
        ? 'bg-gradient-to-r from-sky-50 to-emerald-50 text-sky-700 border border-sky-300/80 shadow-sm'
        : 'text-slate-600 hover:text-slate-900 hover:bg-sky-50/70 border border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-white/90 border-b border-slate-200/90 shadow-sm shadow-sky-950/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <NavLink to="/" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-emerald-500 flex items-center justify-center shadow-md shadow-sky-500/20 group-hover:scale-105 transition-transform">
            <Cpu className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-bold tracking-tight text-slate-900 text-base block leading-none">
              AI Academy{' '}
              <span className="bg-gradient-to-r from-sky-600 to-emerald-600 bg-clip-text text-transparent">
                LMS
              </span>
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              Enterprise Engineering Platform
            </span>
          </div>
        </NavLink>

        <nav className="hidden md:flex items-center gap-2">
          <NavLink to="/" end className={navLinkClass}>
            <BookOpen className="w-4 h-4" />
            Catalog
          </NavLink>
          <NavLink to="/studio" className={navLinkClass}>
            <UploadCloud className="w-4 h-4" />
            Instructor Studio
          </NavLink>
          <NavLink to="/architecture" className={navLinkClass}>
            <Network className="w-4 h-4" />
            Inside Architecture
          </NavLink>
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-sky-50 to-emerald-50 border border-sky-200/80">
            <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span className="text-xs font-semibold text-slate-800">{user?.username}</span>
            <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
              {user?.role}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-rose-700 bg-slate-100 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 transition-colors"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <div className="md:hidden border-t border-slate-200 px-3 py-2 flex items-center justify-around bg-white/95">
        <NavLink to="/" end className={navLinkClass}>
          <BookOpen className="w-4 h-4" />
          Catalog
        </NavLink>
        <NavLink to="/studio" className={navLinkClass}>
          <UploadCloud className="w-4 h-4" />
          Studio
        </NavLink>
        <NavLink to="/architecture" className={navLinkClass}>
          <Network className="w-4 h-4" />
          HLD
        </NavLink>
      </div>
    </header>
  );
}
