import React, { useEffect, useState } from 'react';
import type { FateCard } from '../../../shared/types';
import { ELEMENT_META } from '../../../engine/manse';
import { ElementEmblem, TalismanEmblem } from '../../components/SajuIcons';
import { CopyButton, Panel, SectionTitle } from '../../components/ui';

interface Props {
  storageKey: string;
  cards: FateCard[];
  /** 열린 카드의 이벤트를 복사했을 때(퀘스트 자동 달성 연동) */
  onCardCopied?: () => void;
}

/** 카드 앞면 갖은자 숫자 */
const NUMERALS = ['壹', '貳', '參', '肆', '伍'];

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

/** 지난 날짜의 열람 기록은 다시 쓸 일이 없으므로 지운다 (키: zeta_fate_opened_YYYY.MM.DD_캐릭터) */
export function pruneOldFateKeys(storageKey: string): void {
  const today = storageKey.match(/^zeta_fate_opened_(\d{4}\.\d{2}\.\d{2})_/)?.[1];
  if (!today) return;
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      const day = k?.match(/^zeta_fate_opened_(\d{4}\.\d{2}\.\d{2})_/)?.[1];
      if (k && day && day !== today) localStorage.removeItem(k);
    }
  } catch {
    // 저장소에 접근할 수 없으면 정리를 건너뛴다
  }
}

const EFFECT_BADGE = ['호감 +UP', '긴장 +UP', '비밀 해금'];

export const FateCardDeck: React.FC<Props> = ({ storageKey, cards, onCardCopied }) => {
  const [openedIds, setOpenedIds] = useState<string[]>(() => loadOpenedIds(storageKey));
  const [activeId, setActiveId] = useState<string | null>(() => {
    const prev = loadOpenedIds(storageKey);
    return prev[prev.length - 1] ?? null;
  });
  /** 이번에 처음 뒤집은 카드: 빛 번짐 효과를 한 번만 준다 */
  const [justRevealed, setJustRevealed] = useState<string | null>(null);

  useEffect(() => {
    pruneOldFateKeys(storageKey);
    const saved = loadOpenedIds(storageKey);
    setOpenedIds(saved);
    setActiveId(saved[saved.length - 1] ?? null);
  }, [storageKey]);

  const persistOpened = (next: string[]) => {
    setOpenedIds(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // 저장 실패 시에도 현재 세션 표시는 유지
    }
  };

  const handleCardClick = (id: string) => {
    if (!openedIds.includes(id)) {
      persistOpened([...openedIds, id]);
      setJustRevealed(id);
    }
    setActiveId(id);
  };

  const activeIdx = cards.findIndex((c) => c.id === activeId);
  const activeCard = activeIdx >= 0 ? cards[activeIdx] : null;

  return (
    <Panel aria-labelledby="fate-title">
      <div className="mb-3">
        <SectionTitle id="fate-title">시크릿 이벤트 카드</SectionTitle>
        <p className="mt-0.5 text-xs text-fg-3">
          {openedIds.length > 0
            ? `${openedIds.length}/${cards.length} 열림 · 카드를 눌러 내용을 보고 복사하면 퀘스트가 자동 달성돼요`
            : '매일 일진에 맞춰 3장이 정해져요 · 뒤집어 오늘의 돌발 이벤트를 열어보세요'}
        </p>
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
              className="fate-card-scene group h-[132px] rounded-xl text-left transition-transform duration-200 hover:-translate-y-1 active:scale-[0.98]"
              aria-pressed={isActive}
              aria-label={isOpened ? `${idx + 1}번 카드: ${card.title}` : `${idx + 1}번 카드 뒤집기`}
            >
              <div className={`fate-card-inner ${isOpened ? 'is-flipped' : ''}`}>
                <div className="fate-card-face flex flex-col items-center justify-center rounded-xl border border-line-strong bg-well p-2 transition-colors group-hover:border-primary-soft/60 group-hover:bg-surface-2/60">
                  <TalismanEmblem className="h-[68px] w-[58px] transition-transform duration-300 group-hover:scale-105" numeral={NUMERALS[idx]} />
                  <span className="mt-1.5 text-micro font-medium text-fg-3">뒤집어 열기</span>
                </div>

                <div
                  className={`fate-card-face fate-card-back flex flex-col items-center justify-center rounded-xl border p-2 text-center transition-colors ${
                    isActive ? 'bg-surface-2 shadow-[0_0_24px_-10px_var(--reveal-color)]' : 'bg-well'
                  } ${justRevealed === card.id ? 'animate-reveal' : ''}`}
                  style={
                    {
                      borderColor: isActive ? meta.color : 'var(--color-line-strong)',
                      '--reveal-color': `${meta.color}99`,
                      animationDelay: justRevealed === card.id ? '0.32s' : undefined,
                    } as React.CSSProperties
                  }
                >
                  <span
                    className="mb-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold"
                    style={{ color: meta.color, backgroundColor: `${meta.color}18` }}
                  >
                    {EFFECT_BADGE[idx % EFFECT_BADGE.length]}
                  </span>
                  <ElementEmblem element={card.element} size="sm" />
                  <span className="mt-1.5 text-xs font-bold text-fg">{card.title}</span>
                  <span className="mt-0.5 text-micro" style={{ color: meta.color }}>
                    {card.subtitle}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {activeCard && (
        <div key={activeCard.id} className="mt-3 animate-enter rounded-xl border border-line bg-well p-3.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-micro font-semibold text-primary-soft">
                {EFFECT_BADGE[activeIdx % EFFECT_BADGE.length]} · {activeCard.title}
              </span>
              <p className="text-body font-semibold text-fg">{activeCard.omen}</p>
            </div>
            <CopyButton text={activeCard.hiddenPrompt} onCopied={onCardCopied} />
          </div>
          <p className="text-body text-fg-2">{activeCard.hiddenPrompt}</p>
        </div>
      )}
    </Panel>
  );
};
