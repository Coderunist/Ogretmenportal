import { Download, KeyRound, Lock, LogOut, ShieldCheck, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { AuthStatus } from '../types';

interface AdminModalProps {
  open: boolean;
  authStatus: AuthStatus;
  onClose: () => void;
  onSetupAdmin: (username: string, password: string) => Promise<void>;
  onLogin: (username: string, password: string) => Promise<void>;
  onLogout: () => void;
  onChangePassword: (payload: {
    currentPassword: string;
    newUsername: string;
    newPassword: string;
  }) => Promise<void>;
  onExportBackup: () => Promise<void>;
  onImportBackup: (jsonData: unknown) => Promise<void>;
}

export default function AdminModal({
  open,
  authStatus,
  onClose,
  onSetupAdmin,
  onLogin,
  onLogout,
  onChangePassword,
  onExportBackup,
  onImportBackup,
}: AdminModalProps) {
  const [username, setUsername] = useState('selcuk');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Change password state
  const [showChangePwd, setShowChangePwd] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newUsername, setNewUsername] = useState(authStatus.username || 'selcuk');
  const [newPassword, setNewPassword] = useState('');

  const importInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      if (authStatus.needsSetup) {
        await onSetupAdmin(username, password);
      } else {
        await onLogin(username, password);
      }
      setPassword('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Giriş yapılamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      await onChangePassword({ currentPassword, newUsername, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setShowChangePwd(false);
      setNotice('Yönetici bilgileri güncellendi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Güncelleme başarısız oldu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await onImportBackup(parsed);
      setNotice('Yedek verileri başarıyla geri yüklendi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yedek dosyası okunamadı.');
    } finally {
      setSubmitting(false);
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {authStatus.authenticated ? (
              <ShieldCheck className="w-5 h-5 text-emerald-700" aria-hidden="true" />
            ) : (
              <Lock className="w-5 h-5 text-[#2563EB]" aria-hidden="true" />
            )}
            <h2
              id="admin-modal-title"
              className="text-base font-semibold text-slate-900 font-sans"
            >
              {authStatus.authenticated
                ? 'Yönetici Paneli'
                : authStatus.needsSetup
                  ? 'İlk Kurulum — Yönetici Hesabı'
                  : 'Yönetici Girişi'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 px-3.5 py-2.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}
          {notice && (
            <div className="mb-4 px-3.5 py-2.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg">
              {notice}
            </div>
          )}

          {!authStatus.authenticated ? (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                {authStatus.needsSetup
                  ? 'Portal henüz ilk kez açılıyor. Öğrenci takibi, oyun ekleme, ders planları ve kaynakları yönetmek için eğitmen kullanıcı adınızı ve şifrenizi şimdi belirleyin.'
                  : 'Öğrenci kayıtları, oyun alanı, ders planları, duyurular ve kaynaklarda ekleme veya silme yapmak için eğitmen hesabınızla giriş yapın.'}
              </p>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kullanıcı Adı
                </label>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="selcuk"
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Şifre</label>
                <input
                  type="password"
                  required
                  autoComplete={authStatus.needsSetup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={authStatus.needsSetup ? 'Şifrenizi belirleyin' : 'Şifrenizi girin'}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                {submitting
                  ? 'İşleniyor...'
                  : authStatus.needsSetup
                    ? 'Yönetici Hesabını Oluştur ve Giriş Yap'
                    : 'Giriş Yap'}
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              <div className="text-sm text-slate-600">
                Aktif yönetici:{' '}
                <span className="font-semibold text-slate-900">{authStatus.username}</span>
                <p className="mt-1 text-xs text-slate-500">
                  Tüm sayfalarda ekleme, düzenleme ve silme yetkiniz açık. Öğrenciler yalnızca
                  eklediğiniz içerikleri salt okunur olarak görür.
                </p>
              </div>

              {/* Backup / Restore Controls */}
              <div className="pt-4 border-t border-slate-200 space-y-2.5">
                <div className="text-xs font-semibold text-slate-800">Veri Yedekleme</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={onExportBackup}
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>JSON Yedek Al</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Yedek Yükle</span>
                  </button>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                </div>
              </div>

              {/* Password Change (only if not managed by Secrets env vars) */}
              {!authStatus.isEnvConfigured && (
                <div className="pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setShowChangePwd((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#1E3A8A] cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{showChangePwd ? 'Şifre formunu gizle' : 'Kullanıcı adı / şifre değiştir'}</span>
                  </button>

                  {showChangePwd && (
                    <form onSubmit={handlePasswordUpdate} className="mt-3 space-y-2.5">
                      <input
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Mevcut şifre"
                        className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      />
                      <input
                        type="text"
                        required
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        placeholder="Yeni kullanıcı adı"
                        className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      />
                      <input
                        type="password"
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Yeni şifre"
                        className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      />
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
                      >
                        Bilgileri Güncelle
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* Logout */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Yönetici Çıkışı Yap</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
