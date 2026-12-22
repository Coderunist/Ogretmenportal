import { BookOpen, ExternalLink, FileUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import type { LessonPlan } from '../types';

interface LessonPlansViewProps {
  plans: LessonPlan[];
  isAdmin: boolean;
  busy: boolean;
  onAddPlan: (payload: Omit<LessonPlan, 'id' | 'createdAt'>) => Promise<void>;
  onUpdatePlan: (id: string, payload: Omit<LessonPlan, 'id' | 'createdAt'>) => Promise<void>;
  onDeletePlan: (id: string) => Promise<void>;
}

const EMPTY_FORM: Omit<LessonPlan, 'id' | 'createdAt'> = {
  weekNumber: 4,
  dateRange: '',
  subject: 'Bilişim Teknolojileri ve Yazılım',
  topic: '',
  objectives: '',
  activities: '',
  notes: '',
  attachmentUrl: '',
};

export default function LessonPlansView({
  plans,
  isAdmin,
  busy,
  onAddPlan,
  onUpdatePlan,
  onDeletePlan,
}: LessonPlansViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<LessonPlan, 'id' | 'createdAt'>>(EMPTY_FORM);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const openCreateForm = () => {
    const nextWeek = plans.reduce((max, p) => Math.max(max, p.weekNumber), 0) + 1;
    setEditingId(null);
    setForm({ ...EMPTY_FORM, weekNumber: nextWeek });
    setShowForm(true);
  };

  const openEditForm = (plan: LessonPlan) => {
    setEditingId(plan.id);
    setForm({
      weekNumber: plan.weekNumber,
      dateRange: plan.dateRange,
      subject: plan.subject,
      topic: plan.topic,
      objectives: plan.objectives,
      activities: plan.activities,
      notes: plan.notes,
      attachmentUrl: plan.attachmentUrl,
    });
    setShowForm(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const firstLine = lines[0]?.replace(/^#+\s*/, '') || file.name.replace(/\.[^.]+$/, '');
      const rest = lines.slice(1).join('\n');
      setForm((prev) => ({
        ...prev,
        topic: prev.topic || firstLine.slice(0, 140),
        activities: prev.activities ? `${prev.activities}\n${rest}` : rest.slice(0, 2800),
      }));
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.topic.trim()) return;
    if (editingId) {
      await onUpdatePlan(editingId, form);
    } else {
      await onAddPlan(form);
    }
    setShowForm(false);
    setEditingId(null);
  };

  return (
    <div className="bg-white border border-blue-200/80 rounded-xl">
      <div className="p-5 sm:p-6 border-b border-blue-100 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold text-[#0F294A] tracking-tight">
            Haftalık Ders Planları
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Ortaokul haftalık kazanımları, ders içi etkinlik akışı ve öğretmen plan notları
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={showForm ? () => setShowForm(false) : openCreateForm}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showForm ? 'Formu Kapat' : 'Ders Planı Ekle'}</span>
          </button>
        )}
      </div>

      {/* Admin Create / Edit Form */}
      {isAdmin && showForm && (
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 bg-slate-50/70 border-b border-slate-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 font-sans">
              {editingId ? 'Ders Planını Düzenle' : 'Yeni Haftalık Ders Planı'}
            </h3>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.csv"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Metin Dosyasından Yükle (.txt / .md)</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Hafta No</label>
              <input
                type="number"
                min={1}
                max={52}
                required
                value={form.weekNumber}
                onChange={(e) => setForm({ ...form, weekNumber: Number(e.target.value) || 1 })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tarih Aralığı</label>
              <input
                type="text"
                value={form.dateRange}
                onChange={(e) => setForm({ ...form, dateRange: e.target.value })}
                placeholder="Örn: 28 Aralık – 1 Ocak 2027"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Ders Adı</label>
              <input
                type="text"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="Ders adı"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Konu Başlığı</label>
            <input
              type="text"
              required
              value={form.topic}
              onChange={(e) => setForm({ ...form, topic: e.target.value })}
              placeholder="Haftanın ana ders konusu"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Kazanımlar</label>
            <textarea
              rows={2}
              value={form.objectives}
              onChange={(e) => setForm({ ...form, objectives: e.target.value })}
              placeholder="Dersin hedef kazanımlarını yazın..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              İşleniş ve Etkinlikler
            </label>
            <textarea
              rows={4}
              value={form.activities}
              onChange={(e) => setForm({ ...form, activities: e.target.value })}
              placeholder="Ders akışı, etkinlik adımları ve süre planlaması..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Öğretmen Notu</label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Sınıf içi hatırlatmalar"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Ek Plan / Doküman Linki (Opsiyonel)
              </label>
              <input
                type="url"
                value={form.attachmentUrl}
                onChange={(e) => setForm({ ...form, attachmentUrl: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              {editingId ? 'Değişiklikleri Kaydet' : 'Ders Planını Yayınla'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Vazgeç
            </button>
          </div>
        </form>
      )}

      {/* Plans List */}
      <div className="divide-y divide-slate-200">
        {plans.length === 0 ? (
          <div className="p-10 text-center">
            <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" aria-hidden="true" />
            <p className="text-sm text-slate-500">Henüz haftalık ders planı eklenmedi.</p>
          </div>
        ) : (
          plans.map((plan) => (
            <article key={plan.id} className="p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-[#2563EB] tabular-nums">
                      {plan.weekNumber}. Hafta
                    </span>
                    {plan.dateRange && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{plan.dateRange}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{plan.subject}</span>
                  </div>
                  <h3 className="mt-1.5 text-lg font-semibold text-slate-900 font-editorial">
                    {plan.topic}
                  </h3>
                </div>

                {isAdmin && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditForm(plan)}
                      disabled={busy}
                      className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                      title="Düzenle"
                      aria-label="Ders planını düzenle"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePlan(plan.id)}
                      disabled={busy}
                      className="p-2 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      title="Sil"
                      aria-label="Ders planını sil"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                {plan.objectives && (
                  <div>
                    <div className="text-xs font-semibold text-slate-700 mb-1">Kazanımlar</div>
                    <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                      {plan.objectives}
                    </p>
                  </div>
                )}
                {plan.activities && (
                  <div>
                    <div className="text-xs font-semibold text-slate-700 mb-1">
                      İşleniş ve Etkinlikler
                    </div>
                    <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                      {plan.activities}
                    </p>
                  </div>
                )}
              </div>

              {(plan.notes || plan.attachmentUrl) && (
                <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  {plan.notes ? (
                    <p className="text-slate-500">
                      <span className="font-medium text-slate-700">Not:</span> {plan.notes}
                    </p>
                  ) : (
                    <span />
                  )}
                  {plan.attachmentUrl && (
                    <a
                      href={plan.attachmentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-[#1D4ED8] hover:text-[#1E3A8A] transition-colors whitespace-nowrap"
                    >
                      <span>Plan Kaynağını Aç</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </div>
  );
}
