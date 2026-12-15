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
        ? 'bg-sky-500/15 text-sky-300 border border-sky-400/30 shadow-sm shadow-sky-500/10'
        : 'text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-[#060913]/85 border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <NavLink to="/" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20 group-hover:scale-105 transition-transform">
            <Cpu className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-bold tracking-tight text-white text-base block leading-none">
              AI Academy <span className="text-sky-400">LMS</span>
            </span>
            <span className="text-[11px] font-mono text-slate-400">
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
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/90 border border-slate-700/80">
            <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-xs font-medium text-slate-200">{user?.username}</span>
            <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-400/20">
              {user?.role}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-rose-300 bg-slate-900/80 hover:bg-rose-500/10 border border-slate-800 hover:border-rose-500/30 transition-colors"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <div className="md:hidden border-t border-slate-800/80 px-3 py-2 flex items-center justify-around bg-[#080d1a]">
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
