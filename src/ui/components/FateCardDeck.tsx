import React, { useEffect, useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import type { FateCard } from '../../shared/types';
import { ELEMENT_META } from '../../engine/manse';
import { ElementEmblem, TalismanEmblem } from './SajuIcons';

interface Props {
  storageKey: string;
  cards: FateCard[];
  onCopyPrompt: (text: string) => Promise<void>;
}

function loadOpenedIds(storageKey: string): string[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const FateCardDeck: React.FC<Props> = ({ storageKey, cards, onCopyPrompt }) => {
  const [openedIds, setOpenedIds] = useState<string[]>(() => loadOpenedIds(storageKey));
  const [activeId, setActiveId] = useState<string | null>(() => {
    const prev = loadOpenedIds(storageKey);
    return prev[prev.length - 1] ?? null;
  });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const saved = loadOpenedIds(storageKey);
    setOpenedIds(saved);
    setActiveId(saved[saved.length - 1] ?? null);
  }, [storageKey]);

  const persistOpened = (next: string[]) => {
    setOpenedIds(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleCardClick = (id: string) => {
    if (!openedIds.includes(id)) {
      persistOpened([...openedIds, id]);
    }
    setActiveId(id);
    setCopied(false);
  };

  const handleResetAll = () => {
    persistOpened([]);
    setActiveId(null);
    setCopied(false);
  };

  const activeCard = cards.find((c) => c.id === activeId) ?? null;

  const handleCopy = async () => {
    if (!activeCard) return;
    await onCopyPrompt(activeCard.hiddenPrompt);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#1A1A1E] p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-[13px] font-bold text-white">시크릿 이벤트 카드</h3>
          <p className="mt-0.5 text-xs text-[#A1A1AA]">
            {openedIds.length > 0
              ? `${openedIds.length}/3 열림 · 열린 카드를 눌러 장면 전환`
              : '카드를 눌러 오늘의 돌발 이벤트를 열어보세요'}
          </p>
        </div>
        {openedIds.length > 0 && (
          <button
            type="button"
            onClick={handleResetAll}
            className="flex items-center gap-1 rounded-md bg-[#232328] px-2 py-1 text-[11px] text-[#D4D4D8] transition hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            다시 덮기
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {cards.map((card, idx) => {
          const isOpened = openedIds.includes(card.id);
          const isActive = activeId === card.id;
          const meta = ELEMENT_META[card.element];

          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleCardClick(card.id)}
              className="fate-card-scene group h-[116px] text-left transition-transform duration-200 hover:-translate-y-0.5"
              aria-pressed={isOpened}
            >
              <div className={`fate-card-inner ${isOpened ? 'is-flipped' : ''}`}>
                <div className="fate-card-face flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#121214] p-2 transition group-hover:border-[#6728FF]/70">
                  <TalismanEmblem className="h-7 w-7" />
                  <span className="mt-2 tabular-nums text-[11px] font-bold tracking-wider text-white">
                    SCENE 0{idx + 1}
                  </span>
                </div>

                <div
                  className={`fate-card-face fate-card-back flex flex-col items-center justify-center rounded-xl border p-2 text-center transition ${
                    isActive
                      ? 'bg-[#232230]'
                      : 'bg-[#111116] opacity-85 hover:opacity-100'
                  }`}
                  style={{
                    borderColor: isActive ? meta.color : 'rgba(255,255,255,0.12)',
                  }}
                >
                  <ElementEmblem element={card.element} size="md" />
                  <span className="mt-2 text-xs font-bold text-white">{card.title}</span>
                  <span className="mt-0.5 text-[10px]" style={{ color: meta.color }}>
                    {card.subtitle}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {activeCard && (
        <div className="mt-3 rounded-xl bg-[#121214] p-3.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-white">{activeCard.omen}</span>
            <button
              type="button"
              onClick={handleCopy}
              className="flex shrink-0 items-center gap-1 rounded-md bg-[#6728FF] px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-[#5820DD]"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? '복사됨' : '복사'}
            </button>
          </div>
          <p className="text-[13px] leading-[1.65] text-[#D4D4D8]">{activeCard.hiddenPrompt}</p>
        </div>
      )}
    </section>
  );
};
