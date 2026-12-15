import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#060913] text-slate-200 gap-4">
        <div className="w-12 h-12 rounded-full border-2 border-sky-400/30 border-t-sky-400 animate-spin" />
        <p className="text-sm font-mono tracking-wide text-slate-400">
          Verifying AI Academy session...
        </p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
