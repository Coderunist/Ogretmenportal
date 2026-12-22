import { Lock, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api } from './api/client';
import AdminModal from './components/AdminModal';
import ClockWidget from './components/ClockWidget';
import GamesSidebar from './components/GamesSidebar';
import LessonPlansView from './components/LessonPlansView';
import NotesView from './components/NotesView';
import QuotesWidget from './components/QuotesWidget';
import ResourcesView from './components/ResourcesView';
import StudentTrackingView from './components/StudentTrackingView';
import WavingTurkishFlag from './components/WavingTurkishFlag';
import type {
  ActiveSection,
  AttendanceStatus,
  AuthStatus,
  DayKey,
  HomeworkStatus,
  LessonPlan,
  NoteItem,
  PortalData,
  ResourceItem,
} from './types';

const NAV_ITEMS: Array<{ id: ActiveSection; label: string }> = [
  { id: 'tracking', label: 'Öğrenci Takip' },
  { id: 'plans', label: 'Ders Planları' },
  { id: 'resources', label: 'Kaynaklar' },
  { id: 'notes', label: 'Duyuru & Notlar' },
];

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('tracking');
  const [portalData, setPortalData] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Admin session held strictly in React memory (never persisted to localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>({
    needsSetup: false,
    isEnvConfigured: false,
    authenticated: false,
    username: null,
  });
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  const loadAll = useCallback(async (token: string | null) => {
    try {
      setErrorBanner(null);
      const [status, portal] = await Promise.all([
        api.getAuthStatus(token),
        api.getPortal(token),
      ]);
      setAuthStatus(status);
      setPortalData(portal);
      if (token && !status.authenticated) {
        setAdminToken(null);
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Portal verileri yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll(null);
  }, [loadAll]);

  const runAdminMutation = async (fn: (token: string) => Promise<PortalData>) => {
    if (!adminToken) {
      setAdminModalOpen(true);
      return;
    }
    setBusy(true);
    setErrorBanner(null);
    try {
      const updated = await fn(adminToken);
      setPortalData(updated);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'İşlem tamamlanamadı.');
    } finally {
      setBusy(false);
    }
  };

  const handleSetupAdmin = async (username: string, password: string) => {
    const res = await api.setupAdmin(username, password);
    setAdminToken(res.token);
    await loadAll(res.token);
  };

  const handleLogin = async (username: string, password: string) => {
    const res = await api.login(username, password);
    setAdminToken(res.token);
    await loadAll(res.token);
  };

  const handleLogout = () => {
    setAdminToken(null);
    loadAll(null);
  };

  const handleChangePassword = async (payload: {
    currentPassword: string;
    newUsername: string;
    newPassword: string;
  }) => {
    if (!adminToken) return;
    const res = await api.changePassword(adminToken, payload);
    setAdminToken(res.token);
    await loadAll(res.token);
  };

  const handleExportBackup = async () => {
    if (!adminToken) return;
    const blob = await api.exportBackup(adminToken);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'selcuk-kizil-ortaokul-portal-yedek.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = async (jsonData: unknown) => {
    if (!adminToken) return;
    const updated = await api.importBackup(adminToken, jsonData);
    setPortalData(updated);
  };

  const isAdmin = Boolean(adminToken && authStatus.authenticated);

  return (
    <div className="min-h-screen flex flex-col bg-[#EFF6FF] text-slate-900">
      {/* Strict 3-Zone Royal Blue Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#1E40AF] text-white border-b border-blue-800/80 shadow-xs">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveSection('tracking')}
            className="font-editorial text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Selcuk KIZIL
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav
            aria-label="Ana Menü"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'text-white border-sky-300'
                      : 'text-blue-100 border-transparent hover:text-white hover:border-blue-300/70'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action (Dedicated Admin Menu) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setAdminModalOpen(true)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isAdmin
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                  : 'bg-white hover:bg-blue-50 text-[#1E3A8A]'
              }`}
            >
              {isAdmin ? (
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{isAdmin ? 'Yönetici Paneli' : 'Yönetici Girişi'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Section Switcher */}
        <div className="md:hidden border-t border-blue-700/70 px-4 py-2 flex items-center gap-2 overflow-x-auto bg-[#1D4ED8]">
          {NAV_ITEMS.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'bg-white text-[#1E3A8A]' : 'text-blue-100 hover:bg-blue-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Top-Center Masthead with Waving Turkish Flag */}
      <section className="bg-gradient-to-b from-[#DBEAFE]/80 via-[#EFF6FF]/70 to-white border-b border-blue-200/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-7 flex flex-col items-center text-center">
          <WavingTurkishFlag width={128} height={84} />
          <h1 className="mt-3 text-2xl sm:text-3xl font-bold text-[#0F294A] tracking-tight text-balance">
            {portalData?.portalTitle || 'Selcuk KIZIL Ortaokul Portalı'}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#3B5984]">
            <span>{portalData?.academicTerm || '2026–2027 Eğitim Öğretim Yılı · Ortaokul'}</span>
            <span aria-hidden="true">·</span>
            <span>Haftalık Ödev ve Devamsızlık Takibi</span>
            <span aria-hidden="true">·</span>
            <span>Eğitsel Oyun ve Kaynak Merkezi</span>
          </div>
        </div>
      </section>

      {/* Error Notification Banner */}
      {errorBanner && (
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-4">
          <div className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-4">
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="text-xs font-medium text-red-700 hover:text-red-900 cursor-pointer"
            >
              Kapat
            </button>
          </div>
        </div>
      )}

      {/* Three-Column Portal Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {loading || !portalData ? (
          <div className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)_272px] gap-6">
            <div className="h-72 bg-white border border-blue-200/80 rounded-xl animate-pulse" />
            <div className="h-96 bg-white border border-blue-200/80 rounded-xl animate-pulse" />
            <div className="h-72 bg-white border border-blue-200/80 rounded-xl animate-pulse" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)_272px] gap-6 items-start">
            {/* Left Sidebar: Educational Games Area */}
            <div className="order-2 lg:order-1 min-w-0">
              <GamesSidebar
                games={portalData.games}
                isAdmin={isAdmin}
                busy={busy}
                onAddGame={(payload) =>
                  runAdminMutation((token) => api.addGame(token, payload))
                }
                onDeleteGame={(id) =>
                  runAdminMutation((token) => api.deleteGame(token, id))
                }
              />
            </div>

            {/* Center Main Stage */}
            <div className="order-1 lg:order-2 min-w-0">
              {activeSection === 'tracking' && (
                <StudentTrackingView
                  data={portalData}
                  isAdmin={isAdmin}
                  busy={busy}
                  onAddStudent={(payload) =>
                    runAdminMutation((token) => api.addStudent(token, payload))
                  }
                  onDeleteStudent={(id) =>
                    runAdminMutation((token) => api.deleteStudent(token, id))
                  }
                  onAddWeek={async (payload) => {
                    if (!adminToken) {
                      setAdminModalOpen(true);
                      return null;
                    }
                    setBusy(true);
                    setErrorBanner(null);
                    try {
                      const res = await api.addWeek(adminToken, payload);
                      setPortalData(res.data);
                      return res.weekId;
                    } catch (err) {
                      setErrorBanner(err instanceof Error ? err.message : 'Hafta eklenemedi.');
                      return null;
                    } finally {
                      setBusy(false);
                    }
                  }}
                  onDeleteWeek={(weekId) =>
                    runAdminMutation((token) => api.deleteWeek(token, weekId))
                  }
                  onUpdateRecord={(
                    weekId: string,
                    studentId: string,
                    payload: {
                      homework?: HomeworkStatus;
                      homeworkNote?: string;
                      attendance?: Partial<Record<DayKey, AttendanceStatus>>;
                    }
                  ) =>
                    runAdminMutation((token) =>
                      api.updateRecord(token, weekId, studentId, payload)
                    )
                  }
                />
              )}

              {activeSection === 'plans' && (
                <LessonPlansView
                  plans={portalData.lessonPlans}
                  isAdmin={isAdmin}
                  busy={busy}
                  onAddPlan={(payload: Omit<LessonPlan, 'id' | 'createdAt'>) =>
                    runAdminMutation((token) => api.addLessonPlan(token, payload))
                  }
                  onUpdatePlan={(id: string, payload: Omit<LessonPlan, 'id' | 'createdAt'>) =>
                    runAdminMutation((token) => api.updateLessonPlan(token, id, payload))
                  }
                  onDeletePlan={(id) =>
                    runAdminMutation((token) => api.deleteLessonPlan(token, id))
                  }
                />
              )}

              {activeSection === 'resources' && (
                <ResourcesView
                  resources={portalData.resources}
                  isAdmin={isAdmin}
                  busy={busy}
                  onAddResource={(payload: Omit<ResourceItem, 'id' | 'createdAt'>) =>
                    runAdminMutation((token) => api.addResource(token, payload))
                  }
                  onDeleteResource={(id) =>
                    runAdminMutation((token) => api.deleteResource(token, id))
                  }
                />
              )}

              {activeSection === 'notes' && (
                <NotesView
                  notes={portalData.notes}
                  isAdmin={isAdmin}
                  busy={busy}
                  onAddNote={(payload: Omit<NoteItem, 'id' | 'createdAt'>) =>
                    runAdminMutation((token) => api.addNote(token, payload))
                  }
                  onTogglePin={(id) =>
                    runAdminMutation((token) => api.togglePinNote(token, id))
                  }
                  onDeleteNote={(id) =>
                    runAdminMutation((token) => api.deleteNote(token, id))
                  }
                />
              )}
            </div>

            {/* Right Sidebar: Clock + Rotating Turkish Literary Quotes */}
            <div className="order-3 space-y-6 min-w-0">
              <ClockWidget />
              <QuotesWidget />
            </div>
          </div>
        )}
      </main>

      {/* Quiet Editorial Blue-Tinted Footer */}
      <footer className="border-t border-blue-200/80 bg-white mt-auto">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-medium text-[#1E3A8A]">Selcuk KIZIL Ortaokul Portalı</span>
          <span>
            Ortaokul öğrenci görünümü salt okunurdur · Tüm değişiklikler eğitmen girişi ile yapılır
          </span>
        </div>
      </footer>

      {/* Dedicated Admin Login / Control Panel Modal */}
      <AdminModal
        open={adminModalOpen}
        authStatus={authStatus}
        onClose={() => setAdminModalOpen(false)}
        onSetupAdmin={handleSetupAdmin}
        onLogin={handleLogin}
        onLogout={handleLogout}
        onChangePassword={handleChangePassword}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
      />
    </div>
  );
}
