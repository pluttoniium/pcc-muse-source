import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { MODULES } from '@pcc/shared';
import { DashboardPage } from '../modules/dashboard/DashboardPage';
import { PortalPage } from '../modules/portal/PortalPage';
import { ChatPage } from '../modules/chat/ChatPage';
import { GiftsPage } from '../modules/gifts/GiftsPage';
import { SearchPage } from '../modules/search/SearchPage';
import { AiToolsPage } from '../modules/ai-tools/AiToolsPage';
import { FileManagerPage } from '../modules/file-manager/FileManagerPage';
import { ArchivePage } from '../modules/archive/ArchivePage';
import { SettingsPage } from '../modules/settings/SettingsPage';
import { UserManagementPage } from '../modules/user-management/UserManagementPage';
import { SystemStatusPage } from '../modules/system-status/SystemStatusPage';
import { LoginPage } from '../modules/auth/LoginPage';
import { RegisterPage } from '../modules/auth/RegisterPage';
import { useAuth } from './AuthContext';
import { fetchGifts } from '../lib/api';

function Protected({ children }: { children: ReactNode }) {
  const { user, loading, error, retry } = useAuth();
  if (loading) return <section className="panel"><p>در حال بررسی ورود…</p></section>;
  if (!user && error) return <section className="panel"><p className="error-text">{error}</p><button type="button" onClick={retry}>تلاش دوباره</button></section>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export function App() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stars, setStars] = useState<number | null>(null);
  useEffect(() => {
    if (!user) { setStars(null); return; }
    let live = true;
    fetchGifts().then((g) => { if (live) setStars(g.balance); }).catch(() => undefined);
    return () => { live = false; };
  }, [user]);

  async function signOut() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <strong>Personal Command Center</strong>
          <span>مرکز فرماندهی شخصی</span>
        </div>
        {user ? (
          <>
            <nav aria-label="ناوبری اصلی">
              {MODULES.filter((module) => module.id !== 'user-management' || user.role === 'admin').map((module) => (
                <NavLink
                  key={module.id}
                  to={module.path}
                  end={module.path === '/'}
                  className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                >
                  <span>{module.titleFa}</span>
                  <small dir="ltr">{module.title}</small>
                </NavLink>
              ))}
            </nav>
            <div className="sidebar-user">
              <strong>{user.displayName}</strong>
              <span dir="ltr">@{user.username} · {user.role}</span>
              {stars !== null ? <span className="star-balance"><span className="star-ico">⭐</span>{stars.toLocaleString('fa-IR')}</span> : null}
              <button type="button" onClick={signOut}>خروج</button>
            </div>
          </>
        ) : null}
        <p className="sidebar-note">Phase 7 · یکپارچه‌سازی سیستم</p>
      </aside>

      <main className="content">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<Protected><PortalPage /></Protected>} />
          <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
          <Route path="/chat" element={<Protected><ChatPage /></Protected>} />
          <Route path="/gifts" element={<Protected><GiftsPage /></Protected>} />
          <Route path="/search" element={<Protected><SearchPage /></Protected>} />
          <Route path="/ai-tools" element={<Protected><AiToolsPage /></Protected>} />
          <Route path="/files" element={<Protected><FileManagerPage /></Protected>} />
          <Route path="/archive" element={<Protected><ArchivePage /></Protected>} />
          <Route path="/settings" element={<Protected><SettingsPage /></Protected>} />
          <Route path="/users" element={<Protected><UserManagementPage /></Protected>} />
          <Route path="/system-status" element={<Protected><SystemStatusPage /></Protected>} />
          <Route path="*" element={<Protected><section className="panel"><h1>صفحه پیدا نشد</h1><p>این مسیر در PCC وجود ندارد.</p></section></Protected>} />
        </Routes>
      </main>
    </div>
  );
}
