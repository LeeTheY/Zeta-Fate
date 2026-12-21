import React, { useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import type { FateCard } from '../../shared/types';
import { ELEMENT_META } from '../../engine/manse';
import { ElementEmblem, TalismanEmblem } from './SajuIcons';

interface Props {
  cards: FateCard[];
  onCopyPrompt: (text: string) => Promise<void>;
}

export const FateCardDeck: React.FC<Props> = ({ cards, onCopyPrompt }) => {
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const pickedCard = cards.find((c) => c.id === pickedId) ?? null;

  const handleCopy = async () => {
    if (!pickedCard) return;
    await onCopyPrompt(pickedCard.hiddenPrompt);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="rounded-xl bg-[#212122] p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold text-white">오늘의 운명의 패 뽑기</h3>
          <p className="mt-0.5 text-[11px] text-white/55">
            {pickedCard
              ? '선택한 패의 히든 지시문이 열렸습니다.'
              : '끌리는 부적 패 하나를 골라 뒤집어 보세요.'}
          </p>
        </div>
        {pickedCard && (
          <button
            type="button"
            onClick={() => setPickedId(null)}
            className="flex items-center gap-1 rounded-md bg-[#151516] px-2 py-1 text-[11px] text-white/70 transition hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            다시 뽑기
          </button>
        )}
      </div>

      {/* 3장 3D 플립 덱 */}
      <div className="grid grid-cols-3 gap-2">
        {cards.map((card, idx) => {
          const isFlipped = pickedId === card.id;
          const isDimmed = pickedId !== null && !isFlipped;
          const meta = ELEMENT_META[card.element];

          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setPickedId(card.id)}
              className={`fate-card-scene h-[126px] text-left transition-opacity ${
                isDimmed ? 'opacity-45 hover:opacity-80' : 'opacity-100'
              }`}
              aria-pressed={isFlipped}
            >
              <div className={`fate-card-inner ${isFlipped ? 'is-flipped' : ''}`}>
                {/* 앞면 (미공개 부적 뒷면) */}
                <div className="fate-card-face flex flex-col items-center justify-center rounded-xl border border-[#e5c158]/35 bg-[#18171f] p-2 transition hover:border-[#6728ff]">
                  <TalismanEmblem className="h-8 w-8" />
                  <span className="mt-2 text-[10px] font-semibold tracking-wider text-[#e5c158]">
                    제 {idx + 1} 패
                  </span>
                  <span className="mt-0.5 text-[9px] text-white/45">눌러서 열기</span>
                </div>

                {/* 뒷면 (공개된 점괘) */}
                <div
                  className="fate-card-face fate-card-back flex flex-col items-center justify-center rounded-xl border bg-[#151516] p-2 text-center"
                  style={{ borderColor: meta.color }}
                >
                  <ElementEmblem element={card.element} className="h-6 w-6" />
                  <span className="mt-1.5 text-xs font-bold text-white">{card.title}</span>
                  <span className="mt-0.5 text-[10px] font-medium" style={{ color: meta.color }}>
                    {card.subtitle}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 공개된 히든 지시문 영역 */}
      {pickedCard && (
        <div className="mt-3 rounded-lg bg-[#151516] p-3">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#e5c158]">{pickedCard.omen}</span>
            <button
              type="button"
              onClick={handleCopy}
              className="flex shrink-0 items-center gap-1 rounded-md bg-[#6728ff] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#5220cc]"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3" />
                  복사됨
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  히든 복사
                </>
              )}
            </button>
          </div>
          <p className="text-xs leading-relaxed text-white/80">{pickedCard.hiddenPrompt}</p>
        </div>
      )}
    </div>
  );
};
