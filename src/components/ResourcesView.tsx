import { ExternalLink, FolderOpen, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ResourceItem } from '../types';

interface ResourcesViewProps {
  resources: ResourceItem[];
  isAdmin: boolean;
  busy: boolean;
  onAddResource: (payload: Omit<ResourceItem, 'id' | 'createdAt'>) => Promise<void>;
  onDeleteResource: (id: string) => Promise<void>;
}

const CATEGORIES: ResourceItem['category'][] = [
  'Ders Notu',
  'Çalışma Kağıdı',
  'Video',
  'Sunum',
  'Okuma',
  'Diğer',
];

function formatDateTR(iso: string): string {
  try {
    return new Intl.DateTimeFormat('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export default function ResourcesView({
  resources,
  isAdmin,
  busy,
  onAddResource,
  onDeleteResource,
}: ResourcesViewProps) {
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState<'Tümü' | ResourceItem['category']>('Tümü');
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ResourceItem['category']>('Ders Notu');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    return resources.filter((item) => {
      if (selectedCat !== 'Tümü' && item.category !== selectedCat) return false;
      if (!q) return true;
      return (
        item.title.toLocaleLowerCase('tr-TR').includes(q) ||
        item.description.toLocaleLowerCase('tr-TR').includes(q)
      );
    });
  }, [resources, search, selectedCat]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onAddResource({
      title: title.trim(),
      category,
      description: description.trim(),
      url: url.trim(),
    });
    setTitle('');
    setCategory('Ders Notu');
    setDescription('');
    setUrl('');
    setShowForm(false);
  };

  return (
    <div className="bg-white border border-blue-200/80 rounded-xl">
      <div className="p-5 sm:p-6 border-b border-blue-100 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold text-[#0F294A] tracking-tight">
            Eğitim Kaynakları
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Ortaokul ders notları, çalışma kağıtları, sunumlar ve önerilen okuma bağlantıları
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showForm ? 'Formu Kapat' : 'Kaynak Ekle'}</span>
          </button>
        )}
      </div>

      {/* Admin Add Resource Form */}
      {isAdmin && showForm && (
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 bg-slate-50/70 border-b border-slate-200 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Kaynak Başlığı</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: 4. Hafta Çalışma Kağıdı"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tür</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ResourceItem['category'])}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Açıklama</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Kaynak içeriği ve kullanım yönergesi..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Bağlantı Adresi (Opsiyonel)
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              Kaynağı Yayınla
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Vazgeç
            </button>
          </div>
        </form>
      )}

      {/* Search & Category Filter */}
      <div className="px-5 sm:px-6 py-3.5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Kaynaklarda ara..."
            className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {(['Tümü', ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCat === cat
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-600 hover:bg-blue-50 hover:text-[#1E3A8A]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Resource List */}
      <div className="divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <FolderOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" aria-hidden="true" />
            <p className="text-sm text-slate-500">Bu kriterlere uygun kaynak bulunamadı.</p>
          </div>
        ) : (
          filtered.map((item) => (
            <article
              key={item.id}
              className="p-5 sm:px-6 hover:bg-slate-50/60 transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                  <span className="font-medium text-[#2563EB]">{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDateTR(item.createdAt)}</span>
                </div>
                <h3 className="mt-1 text-base font-semibold text-[#0F294A]">{item.title}</h3>
                {item.description && (
                  <p className="mt-1 text-sm text-slate-600 leading-relaxed">{item.description}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 sm:pt-1">
                {item.url && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1D4ED8] bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>Kaynağa Git</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onDeleteResource(item.id)}
                    disabled={busy}
                    className="p-2 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    title="Kaynağı sil"
                    aria-label={`${item.title} kaynağını sil`}
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
