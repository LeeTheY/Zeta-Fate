import React, { useState } from 'react';
import type { ElementFlowType, ElementKey, SajuProfile } from '../../../shared/types';
import { ELEMENT_META, ELEMENT_ORDER } from '../../../engine/manse';
import { ElementEmblem } from '../../components/SajuIcons';
import { Segmented, SectionTitle } from '../../components/ui';

interface Props {
  selfName: string;
  partnerName: string;
  selfSaju: SajuProfile;
  partnerSaju: SajuProfile;
  flowType: ElementFlowType;
  plainMode: boolean;
}

const GENERATES: Record<ElementKey, ElementKey> = {
  wood: 'fire',
  fire: 'earth',
  earth: 'metal',
  metal: 'water',
  water: 'wood',
};

const CONTROLS: Record<ElementKey, ElementKey> = {
  wood: 'earth',
  earth: 'water',
  water: 'fire',
  fire: 'metal',
  metal: 'wood',
};

const NODE_COORDS: Record<ElementKey, { x: number; y: number }> = {
  wood: { x: 130, y: 30 },
  fire: { x: 220, y: 95 },
  earth: { x: 185, y: 194 },
  metal: { x: 75, y: 194 },
  water: { x: 40, y: 95 },
};

export const FiveElementsPentagon: React.FC<Props> = ({
  selfName,
  partnerName,
  selfSaju,
  partnerSaju,
  plainMode,
}) => {
  const selfEl = selfSaju.dayMaster.stemElement;
  const partnerEl = partnerSaju.dayMaster.stemElement;
  const [viewMode, setViewMode] = useState<'balance' | 'cycle'>('balance');
  const [focusedEl, setFocusedEl] = useState<ElementKey>(partnerEl);

  const focusedMeta = ELEMENT_META[focusedEl];
  const generatesTarget = GENERATES[focusedEl];
  const controlsTarget = CONTROLS[focusedEl];

  const maxCount = Math.max(
    3,
    ...ELEMENT_ORDER.map((e) => Math.max(selfSaju.elementCounts[e], partnerSaju.elementCounts[e]))
  );

  return (
    <div className="space-y-3">
      {/* 헤더 + 뷰 전환 */}
      <div className="flex items-center justify-between gap-2">
        <SectionTitle>기운 밸런스</SectionTitle>
        <Segmented
          label="기운 보기 방식"
          size="sm"
          value={viewMode}
          onChange={setViewMode}
          options={[
            { value: 'balance', label: '비교 바' },
            { value: 'cycle', label: '관계도' },
          ]}
        />
      </div>

      {viewMode === 'balance' ? (
        /* 대칭 밸런스 바 (나 vs 캐릭터) */
        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-1 text-micro text-fg-4">
            <span>{selfName}</span>
            <span>오행</span>
            <span>{partnerName}</span>
          </div>
          {ELEMENT_ORDER.map((el) => {
            const meta = ELEMENT_META[el];
            const uCnt = selfSaju.elementCounts[el];
            const pCnt = partnerSaju.elementCounts[el];
            const isSelected = el === focusedEl;
            const label = plainMode ? meta.plainName.split(' · ')[0] : `${meta.ko}(${meta.hanja})`;

            return (
              <button
                key={el}
                type="button"
                onClick={() => setFocusedEl(el)}
                aria-pressed={isSelected}
                className={`grid w-full grid-cols-[1fr_80px_1fr] items-center gap-2 rounded-lg px-2 py-2 transition-colors ${
                  isSelected
                    ? 'bg-surface-2 ring-1 ring-line-strong'
                    : 'bg-well/70 hover:bg-surface-2'
                }`}
              >
                {/* 왼쪽: 나 */}
                <div className="flex items-center justify-end gap-2">
                  <span className="tabular-nums text-xs text-fg-3">{uCnt}</span>
                  <div className="h-1.5 w-full max-w-[92px] overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="ml-auto h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(uCnt > 0 ? 18 : 0, (uCnt / maxCount) * 100)}%`,
                        backgroundColor: 'var(--color-fg-3)',
                      }}
                    />
                  </div>
                </div>

                {/* 중앙: 오행 라벨 */}
                <div className="flex items-center justify-center gap-1">
                  <ElementEmblem element={el} />
                  <span
                    className="text-xs font-semibold"
                    style={{ color: isSelected ? meta.color : 'var(--color-fg-2)' }}
                  >
                    {label}
                  </span>
                </div>

                {/* 오른쪽: 캐릭터 */}
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-full max-w-[92px] overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(pCnt > 0 ? 18 : 0, (pCnt / maxCount) * 100)}%`,
                        backgroundColor: meta.color,
                      }}
                    />
                  </div>
                  <span className="tabular-nums text-xs text-fg-3">{pCnt}</span>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        /* 미니멀 인터랙티브 순환 관계도 (네온 제거, 클릭한 기운의 상생/상극만 점등) */
        <div className="flex flex-col items-center rounded-lg bg-well py-3">
          <svg viewBox="0 0 260 228" className="h-[196px] w-[236px]" aria-label="오행 상호작용 관계도">
            <defs>
              <marker id="gen-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" style={{ fill: 'var(--color-success)' }} />
              </marker>
              <marker id="ctrl-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" style={{ fill: 'var(--color-danger)' }} />
              </marker>
            </defs>

            {/* 외곽 얇은 원형 가이드 */}
            <circle cx="130" cy="120" r="88" fill="none" style={{ stroke: 'var(--color-line)' }} strokeWidth="1" />

            {/* 선택한 오행 -> 돕는(상생) 화살표 (노드 반지름만큼 끝점을 줄여 화살촉이 가려지지 않게) */}
            {(() => {
              const shorten = (from: { x: number; y: number }, to: { x: number; y: number }, padEnd: number) => {
                const dx = to.x - from.x;
                const dy = to.y - from.y;
                const len = Math.hypot(dx, dy) || 1;
                return { x2: to.x - (dx / len) * padEnd, y2: to.y - (dy / len) * padEnd };
              };
              const genEnd = shorten(NODE_COORDS[focusedEl], NODE_COORDS[generatesTarget], 21);
              const ctrlEnd = shorten(NODE_COORDS[focusedEl], NODE_COORDS[controlsTarget], 21);
              return (
                <>
                  <line
                    x1={NODE_COORDS[focusedEl].x}
                    y1={NODE_COORDS[focusedEl].y}
                    x2={genEnd.x2}
                    y2={genEnd.y2}
                    style={{ stroke: 'var(--color-success)' }}
                    strokeWidth="1.75"
                    strokeOpacity="0.85"
                    markerEnd="url(#gen-arrow)"
                  />

                  {/* 선택한 오행 -> 긴장(상극) 점선 화살표 */}
                  <line
                    x1={NODE_COORDS[focusedEl].x}
                    y1={NODE_COORDS[focusedEl].y}
                    x2={ctrlEnd.x2}
                    y2={ctrlEnd.y2}
                    style={{ stroke: 'var(--color-danger)' }}
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                    strokeOpacity="0.75"
                    markerEnd="url(#ctrl-arrow)"
                  />
                </>
              );
            })()}

            {ELEMENT_ORDER.map((el) => {
              const { x, y } = NODE_COORDS[el];
              const meta = ELEMENT_META[el];
              const isSelf = el === selfEl;
              const isPartner = el === partnerEl;
              const isFocused = el === focusedEl;

              return (
                <g
                  key={el}
                  transform={`translate(${x}, ${y})`}
                  onClick={() => setFocusedEl(el)}
                  className="cursor-pointer outline-none [&:focus-visible>circle]:stroke-primary-soft"
                  role="button"
                  tabIndex={0}
                  aria-label={`${meta.ko}(${meta.hanja}) 기운 보기`}
                  aria-pressed={isFocused}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setFocusedEl(el);
                    }
                  }}
                >
                  <circle
                    r={isFocused ? '20' : '17'}
                    style={{ fill: isFocused ? 'var(--color-surface-2)' : 'var(--color-surface)' }}
                    stroke={isFocused ? meta.color : isSelf || isPartner ? 'rgb(255 255 255 / 0.35)' : 'rgb(255 255 255 / 0.1)'}
                    strokeWidth={isFocused ? '2' : '1.25'}
                  />
                  <text
                    y="4"
                    textAnchor="middle"
                    style={{ fill: isFocused ? meta.color : 'var(--color-fg-2)' }}
                    fontSize="11"
                    fontWeight="700"
                  >
                    {plainMode ? meta.plainName.split(' · ')[0] : meta.hanja}
                  </text>
                  {(isSelf || isPartner) && (
                    <text
                      y="30"
                      textAnchor="middle"
                      style={{ fill: 'var(--color-fg-3)' }}
                      fontSize="9"
                      fontWeight="600"
                    >
                      {isSelf && isPartner ? '둘 다' : isSelf ? selfName.slice(0, 4) : partnerName.slice(0, 4)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          <div className="flex items-center gap-4 text-micro text-fg-3">
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-success" />
              키워주는 기운 ({ELEMENT_META[generatesTarget].ko})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 border-t border-dashed border-danger" />
              긴장 주는 기운 ({ELEMENT_META[controlsTarget].ko})
            </span>
          </div>
        </div>
      )}

      {/* 선택된 오행 실전 설명 + 제타 대화 팁 */}
      <div className="rounded-xl bg-well px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-body font-bold" style={{ color: focusedMeta.color }}>
            {plainMode
              ? focusedMeta.plainName
              : `${focusedMeta.ko}(${focusedMeta.hanja}) · ${focusedMeta.plainName}`}
          </span>
          <span className="text-xs text-fg-4">
            {focusedEl === selfEl && focusedEl === partnerEl
              ? '공통 핵심'
              : focusedEl === selfEl
              ? `${selfName} 핵심`
              : focusedEl === partnerEl
              ? `${partnerName} 핵심`
              : '보조 기운'}
          </span>
        </div>
        <p className="mt-1.5 text-body text-fg-2">{focusedMeta.detailDesc}</p>
        <p className="mt-2 border-t border-line pt-2 text-body text-fg-3">
          <strong className="font-semibold text-fg">대화 팁 · </strong>
          {focusedMeta.chatTip}
        </p>
      </div>
    </div>
  );
};
