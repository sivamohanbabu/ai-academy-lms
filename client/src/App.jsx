import React from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import AiCopilotChatbot from './components/AiCopilotChatbot';
import LoginPage from './pages/LoginPage';
import CatalogPage from './pages/CatalogPage';
import ClassroomPage from './pages/ClassroomPage';
import StudioPage from './pages/StudioPage';
import ArchitecturePage from './pages/ArchitecturePage';

function AuthenticatedLayout() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-sky-50/45 to-emerald-50/45 text-slate-900 flex flex-col">
      <Navbar />
      <div className="flex-1">
        <Outlet />
      </div>
      {/* Mounted exclusively inside authenticated shell */}
      <AiCopilotChatbot />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route
            element={
              <ProtectedRoute>
                <AuthenticatedLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<CatalogPage />} />
            <Route path="/learn/:moduleId" element={<ClassroomPage />} />
            <Route path="/studio" element={<StudioPage />} />
            <Route path="/architecture" element={<ArchitecturePage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
