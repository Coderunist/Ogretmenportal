import { ExternalLink, Gamepad2, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { GameItem } from '../types';

interface GamesSidebarProps {
  games: GameItem[];
  isAdmin: boolean;
  busy: boolean;
  onAddGame: (payload: {
    title: string;
    url: string;
    category?: string;
    description?: string;
  }) => Promise<void>;
  onDeleteGame: (id: string) => Promise<void>;
}

export default function GamesSidebar({
  games,
  isAdmin,
  busy,
  onAddGame,
  onDeleteGame,
}: GamesSidebarProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('Eğitsel Oyun');
  const [description, setDescription] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;
    await onAddGame({
      title: title.trim(),
      url: url.trim(),
      category: category.trim() || 'Eğitsel Oyun',
      description: description.trim(),
    });
    setTitle('');
    setUrl('');
    setCategory('Eğitsel Oyun');
    setDescription('');
    setShowAdd(false);
  };

  return (
    <aside
      aria-label="Oyun Alanı"
      className="bg-white border border-blue-200/80 rounded-xl overflow-hidden"
    >
      <div className="p-5 border-b border-blue-100 bg-[#F8FBFF]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Gamepad2 className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#0F294A] font-sans tracking-tight truncate">
              Oyun Alanı
            </h2>
          </div>
          <span className="text-xs font-mono text-[#2563EB] tabular-nums shrink-0">
            {games.length} oyun
          </span>
        </div>
        <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
          Ortaokul dersleri için seçilmiş eğitsel oyun ve etkileşimli etkinlik bağlantıları.
        </p>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showAdd ? 'Formu Kapat' : 'Yeni Oyun Ekle'}</span>
          </button>
        )}
      </div>

      {/* Admin Add Game Form */}
      {isAdmin && showAdd && (
        <form onSubmit={handleSubmit} className="p-4 bg-[#EFF6FF]/70 border-b border-blue-100 space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Oyun Adı</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: Kelime Bulmaca"
              className="w-full px-3 py-1.5 text-xs bg-white border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Oyun Linki</label>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-1.5 text-xs bg-white border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Kategori</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Kodlama, Zeka, Matematik..."
              className="w-full px-3 py-1.5 text-xs bg-white border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kısa Açıklama (Opsiyonel)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Oyun hakkında kısa bilgi"
              className="w-full px-3 py-1.5 text-xs bg-white border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="submit"
              disabled={busy}
              className="flex-1 px-3 py-1.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              Oyunu Ekle
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              İptal
            </button>
          </div>
        </form>
      )}

      {/* Games List */}
      <div className="divide-y divide-blue-100/80">
        {games.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            Henüz oyun eklenmedi. Yönetici girişi yaparak ilk oyunu ekleyebilirsiniz.
          </div>
        ) : (
          games.map((game) => (
            <div key={game.id} className="p-4 hover:bg-[#F8FBFF] transition-colors">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[#2563EB]">{game.category}</div>
                  <h3 className="mt-0.5 text-sm font-semibold text-[#0F294A] leading-snug">
                    {game.title}
                  </h3>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onDeleteGame(game.id)}
                    disabled={busy}
                    className="p-1 text-slate-300 hover:text-red-600 rounded transition-colors cursor-pointer shrink-0"
                    title="Oyunu kaldır"
                    aria-label={`${game.title} oyununu kaldır`}
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {game.description && (
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{game.description}</p>
              )}

              <div className="mt-2.5">
                <a
                  href={game.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#1E3A8A] transition-colors whitespace-nowrap"
                >
                  <span>Oyunu Aç</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
