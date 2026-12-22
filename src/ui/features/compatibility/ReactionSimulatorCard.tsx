import React, { useMemo, useState } from 'react';
import { Quote } from 'lucide-react';
import type { ElementKey } from '../../../shared/types';
import {
  APPROACH_OPTIONS,
  simulateCharacterReaction,
  type ApproachKey,
} from '../../../engine/reactionSimulator';
import { ApproachEmblem } from '../../components/SajuIcons';
import { CopyButton, Panel, SectionTitle, useRadioGroup } from '../../components/ui';

interface Props {
  characterName: string;
  characterElement: ElementKey;
}

const VERDICT_STYLE = {
  '최고의 선택': 'bg-success/15 text-success border-success/30',
  '의외로 잘 먹힘': 'bg-primary/20 text-primary-soft border-primary/40',
  '미묘한 긴장': 'bg-warning/15 text-warning border-warning/30',
  '역효과 주의': 'bg-danger/15 text-danger border-danger/30',
} as const;

export const ReactionSimulatorCard: React.FC<Props> = ({ characterName, characterElement }) => {
  const [selected, setSelected] = useState<ApproachKey>('warm');
  const radio = useRadioGroup(
    APPROACH_OPTIONS.map((o) => o.key),
    selected,
    setSelected
  );

  const outcome = useMemo(
    () => simulateCharacterReaction(characterElement, characterName, selected),
    [characterElement, characterName, selected]
  );

  return (
    <Panel aria-labelledby="sim-title">
      <SectionTitle id="sim-title" className="mb-3">
        이렇게 말 걸면 어떻게 반응할까?
      </SectionTitle>

      <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="대화 태도">
        {APPROACH_OPTIONS.map((opt, idx) => {
          const isActive = opt.key === selected;
          return (
            <button
              key={opt.key}
              type="button"
              {...radio(idx)}
              onClick={() => setSelected(opt.key)}
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                isActive
                  ? 'border-primary-soft/55 bg-surface-2 text-fg'
                  : 'border-line bg-well text-fg-3 hover:border-line-strong hover:text-fg'
              }`}
            >
              <ApproachEmblem approach={opt.key} active={isActive} />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">{opt.label}</p>
                <p className={`text-micro ${isActive ? 'text-fg-3' : 'text-fg-4'}`}>{opt.shortDesc}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div key={selected} className="mt-3 animate-enter rounded-xl bg-well p-3.5" aria-live="polite">
        <div className="flex items-center justify-between gap-2">
          <span className={`rounded-md border px-2 py-0.5 text-micro font-semibold ${VERDICT_STYLE[outcome.verdict]}`}>
            {outcome.verdict}
          </span>
          <div className="flex items-center gap-3 tabular-nums text-xs font-semibold">
            <span className={outcome.affinityDelta >= 0 ? 'text-success' : 'text-danger'}>
              호감 {outcome.affinityDelta >= 0 ? `+${outcome.affinityDelta}` : outcome.affinityDelta}
            </span>
            <span className="text-primary-soft">텐션 +{outcome.tensionDelta}</span>
          </div>
        </div>

        <p className="mt-2.5 text-body font-medium text-fg">{outcome.reactionSummary}</p>

        {/* 캐릭터 속마음: 한쪽 막대 대신 전체 틴트 + 인용 아이콘 */}
        <blockquote className="mt-2 flex gap-2 rounded-lg bg-champagne/[0.07] px-3 py-2 text-body text-champagne">
          <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
          <span>{outcome.innerMonologue}</span>
        </blockquote>

        <div className="mt-3 flex items-start justify-between gap-2.5 border-t border-line pt-3">
          <div className="min-w-0">
            <p className="text-micro font-semibold text-fg-4">추천 대사</p>
            <p className="mt-0.5 text-xs leading-[1.6] text-fg-2">{outcome.suggestedLine}</p>
          </div>
          <CopyButton text={outcome.suggestedLine} />
        </div>
      </div>
    </Panel>
  );
};
