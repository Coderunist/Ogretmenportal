import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { TURKISH_QUOTES } from '../data/turkishQuotes';

const STORAGE_KEY = 'bt_portal_last_quote_idx';

function pickInitialQuoteIndex(): number {
  const count = TURKISH_QUOTES.length;
  let lastIdx = -1;
  try {
    const saved = window.sessionStorage.getItem(STORAGE_KEY);
    if (saved !== null) lastIdx = Number.parseInt(saved, 10);
  } catch {
    // Ignore sessionStorage restrictions
  }
  let nextIdx = Math.floor(Math.random() * count);
  if (count > 1 && nextIdx === lastIdx) {
    nextIdx = (nextIdx + 1) % count;
  }
  try {
    window.sessionStorage.setItem(STORAGE_KEY, String(nextIdx));
  } catch {
    // Ignore
  }
  return nextIdx;
}

export default function QuotesWidget() {
  const [index, setIndex] = useState<number>(() => pickInitialQuoteIndex());
  const quote = TURKISH_QUOTES[index];

  const handleNextQuote = () => {
    setIndex((prev) => {
      const candidates = TURKISH_QUOTES.length;
      if (candidates <= 1) return 0;
      let next = Math.floor(Math.random() * candidates);
      if (next === prev) next = (prev + 1) % candidates;
      try {
        window.sessionStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  return (
    <section
      aria-label="Türk Yazarlarından Alıntılar"
      className="bg-white border border-blue-200/80 rounded-xl p-5"
    >
      <div className="flex items-center justify-between gap-2 mb-3.5">
        <h2 className="text-sm font-semibold text-[#0F294A] font-sans tracking-tight">
          Edebiyat Köşesi
        </h2>
        <button
          type="button"
          onClick={handleNextQuote}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded px-1.5 py-1"
          title="Yeni alıntı göster"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Yeni Söz</span>
        </button>
      </div>

      <figure>
        <blockquote className="font-editorial italic text-[15px] leading-relaxed text-slate-800">
          “{quote.text}”
        </blockquote>
        <figcaption className="mt-4 pt-3 border-t border-blue-100">
          <div className="text-xs font-semibold text-[#0F294A]">{quote.author}</div>
          <div className="text-xs text-slate-500 mt-0.5">{quote.source}</div>
        </figcaption>
      </figure>
    </section>
  );
}
