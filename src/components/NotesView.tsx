import { MessageSquareText, Pin, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { NoteItem } from '../types';

interface NotesViewProps {
  notes: NoteItem[];
  isAdmin: boolean;
  busy: boolean;
  onAddNote: (payload: Omit<NoteItem, 'id' | 'createdAt'>) => Promise<void>;
  onTogglePin: (id: string) => Promise<void>;
  onDeleteNote: (id: string) => Promise<void>;
}

const NOTE_CATEGORIES: NoteItem['category'][] = ['Duyuru', 'Mesaj', 'Sınıf Notu'];

function formatDateTR(iso: string): string {
  try {
    return new Intl.DateTimeFormat('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export default function NotesView({
  notes,
  isAdmin,
  busy,
  onAddNote,
  onTogglePin,
  onDeleteNote,
}: NotesViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<NoteItem['category']>('Duyuru');
  const [pinned, setPinned] = useState(false);

  const sortedNotes = useMemo(() => {
    return [...notes].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [notes]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    await onAddNote({
      title: title.trim(),
      content: content.trim(),
      category,
      pinned,
    });
    setTitle('');
    setContent('');
    setCategory('Duyuru');
    setPinned(false);
    setShowForm(false);
  };

  return (
    <div className="bg-white border border-blue-200/80 rounded-xl">
      <div className="p-5 sm:p-6 border-b border-blue-100 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold text-[#0F294A] tracking-tight">
            Duyurular ve Sınıf Notları
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Öğretmen mesajları, haftalık hatırlatmalar ve ortaokul sınıf bilgilendirme notları
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showForm ? 'Formu Kapat' : 'Not / Mesaj Ekle'}</span>
          </button>
        )}
      </div>

      {/* Admin Compose Form */}
      {isAdmin && showForm && (
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 bg-slate-50/70 border-b border-slate-200 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Başlık</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Duyuru veya mesaj başlığı"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as NoteItem['category'])}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                {NOTE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Mesaj / Not İçeriği</label>
            <textarea
              rows={4}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Öğrencilere iletmek istediğiniz mesajı veya sınıf notunu yazın..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="rounded border-slate-300 text-[#1E3A5F] focus:ring-[#2563EB]"
              />
              <span>Üstte sabitle (Önemli duyuru)</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                Yayınla
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Notes Feed */}
      <div className="divide-y divide-slate-100">
        {sortedNotes.length === 0 ? (
          <div className="p-10 text-center">
            <MessageSquareText className="w-8 h-8 text-slate-300 mx-auto mb-2" aria-hidden="true" />
            <p className="text-sm text-slate-500">Henüz duyuru veya not paylaşılmadı.</p>
          </div>
        ) : (
          sortedNotes.map((note) => (
            <article
              key={note.id}
              className={`p-5 sm:p-6 ${note.pinned ? 'bg-[#F5F9FF]' : ''}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                    {note.pinned && (
                      <>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#2563EB]">
                          <Pin className="w-3 h-3" aria-hidden="true" />
                          Sabitlendi
                        </span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span className="font-medium text-[#1E3A8A]">{note.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDateTR(note.createdAt)}</span>
                  </div>
                  <h3 className="mt-1.5 text-lg font-semibold text-[#0F294A] font-editorial">
                    {note.title}
                  </h3>
                </div>

                {isAdmin && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onTogglePin(note.id)}
                      disabled={busy}
                      className={`p-2 rounded-lg transition-colors cursor-pointer ${
                        note.pinned
                          ? 'text-[#2563EB] bg-blue-100 hover:bg-blue-200/70'
                          : 'text-slate-400 hover:text-[#1E3A8A] hover:bg-blue-50'
                      }`}
                      title={note.pinned ? 'Sabitlemeyi kaldır' : 'Üstte sabitle'}
                      aria-label={note.pinned ? 'Sabitlemeyi kaldır' : 'Üstte sabitle'}
                    >
                      <Pin className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(note.id)}
                      disabled={busy}
                      className="p-2 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      title="Sil"
                      aria-label="Notu sil"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>

              <p className="mt-2.5 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {note.content}
              </p>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
