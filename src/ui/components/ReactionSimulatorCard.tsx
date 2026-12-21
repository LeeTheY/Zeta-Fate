import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { ElementKey } from '../../shared/types';
import {
  APPROACH_OPTIONS,
  simulateCharacterReaction,
  type ApproachKey,
} from '../../engine/reactionSimulator';
import { ApproachEmblem } from './SajuIcons';

interface Props {
  characterName: string;
  characterElement: ElementKey;
}

const VERDICT_STYLE = {
  '최고의 선택': 'bg-[#34D399]/15 text-[#34D399] border-[#34D399]/30',
  '의외로 잘 먹힘': 'bg-[#7C4DFF]/20 text-[#C4B5FD] border-[#7C4DFF]/40',
  '미묘한 긴장': 'bg-[#FBBF24]/15 text-[#FBBF24] border-[#FBBF24]/30',
  '역효과 주의': 'bg-[#FB7185]/15 text-[#FB7185] border-[#FB7185]/30',
} as const;

export const ReactionSimulatorCard: React.FC<Props> = ({
  characterName,
  characterElement,
}) => {
  const [selected, setSelected] = useState<ApproachKey>('warm');
  const [copied, setCopied] = useState(false);

  const outcome = useMemo(
    () => simulateCharacterReaction(characterElement, characterName, selected),
    [characterElement, characterName, selected]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(outcome.suggestedLine);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = outcome.suggestedLine;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#191822] p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[13px] font-bold text-white">이렇게 말 걸면 어떻게 반응할까?</h3>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {APPROACH_OPTIONS.map((opt) => {
          const isActive = opt.key === selected;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => {
                setSelected(opt.key);
                setCopied(false);
              }}
              className={`flex items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition ${
                isActive
                  ? 'border-[#9B7BFF]/55 bg-[#232230] text-white'
                  : 'border-white/[0.05] bg-[#111116] text-[#A19FB5] hover:border-white/20 hover:text-white'
              }`}
            >
              <ApproachEmblem approach={opt.key} active={isActive} />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">{opt.label}</p>
                <p className="text-[10.5px] text-[#848099]">{opt.shortDesc}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-3 rounded-xl border border-white/[0.05] bg-[#111116] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${VERDICT_STYLE[outcome.verdict]}`}
          >
            {outcome.verdict}
          </span>
          <div className="flex items-center gap-3 tabular-nums text-xs font-semibold">
            <span className={outcome.affinityDelta >= 0 ? 'text-[#34D399]' : 'text-[#FB7185]'}>
              호감 {outcome.affinityDelta >= 0 ? `+${outcome.affinityDelta}` : outcome.affinityDelta}
            </span>
            <span className="text-[#C4B5FD]">텐션 +{outcome.tensionDelta}</span>
          </div>
        </div>

        <p className="mt-2.5 text-[13px] font-medium leading-[1.6] text-white">
          {outcome.reactionSummary}
        </p>

        <blockquote className="mt-2 rounded-lg border-l-2 border-[#EADAC0]/60 bg-[#191822] px-3 py-2 text-[12.5px] leading-[1.6] text-[#EADAC0]">
          {outcome.innerMonologue}
        </blockquote>

        <div className="mt-3 flex items-start justify-between gap-2.5 border-t border-white/[0.07] pt-3">
          <p className="text-xs leading-[1.6] text-[#C4C1D4]">{outcome.suggestedLine}</p>
          <button
            type="button"
            onClick={handleCopy}
            className="flex shrink-0 items-center gap-1 rounded-md bg-[#6728FF] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#5820DD]"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? '복사됨' : '복사'}
          </button>
        </div>
      </div>
    </section>
  );
};
