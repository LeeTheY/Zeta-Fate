import React, { useState } from 'react';
import type { ElementFlowType, ElementKey, SajuProfile } from '../../shared/types';
import { ELEMENT_META, ELEMENT_ORDER } from '../../engine/manse';

interface Props {
  selfName: string;
  partnerName: string;
  selfSaju: SajuProfile;
  partnerSaju: SajuProfile;
  flowType: ElementFlowType;
}

const NODE_COORDS: Record<ElementKey, { x: number; y: number }> = {
  wood: { x: 130, y: 28 },
  fire: { x: 222, y: 94 },
  earth: { x: 187, y: 196 },
  metal: { x: 73, y: 196 },
  water: { x: 38, y: 94 },
};

const GENERATE_EDGES: Array<[ElementKey, ElementKey]> = [
  ['wood', 'fire'],
  ['fire', 'earth'],
  ['earth', 'metal'],
  ['metal', 'water'],
  ['water', 'wood'],
];

const CONTROL_EDGES: Array<[ElementKey, ElementKey]> = [
  ['wood', 'earth'],
  ['earth', 'water'],
  ['water', 'fire'],
  ['fire', 'metal'],
  ['metal', 'wood'],
];

export const FiveElementsPentagon: React.FC<Props> = ({
  selfName,
  partnerName,
  selfSaju,
  partnerSaju,
  flowType,
}) => {
  const selfEl = selfSaju.dayMaster.stemElement;
  const partnerEl = partnerSaju.dayMaster.stemElement;
  const [focusedEl, setFocusedEl] = useState<ElementKey>(partnerEl);

  const isControl = flowType === 'a_controls_b' || flowType === 'b_controls_a';
  const fromEl =
    flowType === 'b_generates_a' || flowType === 'b_controls_a' ? partnerEl : selfEl;
  const toEl =
    flowType === 'b_generates_a' || flowType === 'b_controls_a' ? selfEl : partnerEl;

  const fromPt = NODE_COORDS[fromEl];
  const toPt = NODE_COORDS[toEl];
  const activeColor = isControl ? '#F87171' : '#A78BFA';

  const focusedMeta = ELEMENT_META[focusedEl];

  return (
    <div className="rounded-xl bg-[#151516] p-3.5">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-white">오행 기운 관계도</span>
        <span className="text-[11px] text-white/50">오행을 눌러 상세 보기</span>
      </div>

      <div className="flex justify-center">
        <svg viewBox="0 0 260 232" className="h-[205px] w-[240px]" role="img" aria-label="오행 상생 상극 관계도">
          <defs>
            <marker
              id="energy-arrow"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill={activeColor} />
            </marker>
          </defs>

          {/* 내부 상극 별 가이드선 */}
          {CONTROL_EDGES.map(([a, b]) => (
            <line
              key={`c-${a}-${b}`}
              x1={NODE_COORDS[a].x}
              y1={NODE_COORDS[a].y}
              x2={NODE_COORDS[b].x}
              y2={NODE_COORDS[b].y}
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          ))}

          {/* 외곽 상생 오각형 가이드선 */}
          {GENERATE_EDGES.map(([a, b]) => (
            <line
              key={`g-${a}-${b}`}
              x1={NODE_COORDS[a].x}
              y1={NODE_COORDS[a].y}
              x2={NODE_COORDS[b].x}
              y2={NODE_COORDS[b].y}
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="1.25"
            />
          ))}

          {/* 두 사람의 기운 연결 에너지 라인 */}
          {selfEl !== partnerEl && (
            <line
              x1={fromPt.x}
              y1={fromPt.y}
              x2={toPt.x}
              y2={toPt.y}
              stroke={activeColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              markerEnd="url(#energy-arrow)"
              className="animate-energy-flow"
            />
          )}

          {/* 5행 인터랙티브 노드 */}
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
                className="cursor-pointer"
              >
                {(isSelf || isPartner) && (
                  <circle
                    r="23"
                    fill="none"
                    stroke={isSelf && isPartner ? '#E5C158' : isSelf ? '#6728FF' : meta.color}
                    strokeWidth="2"
                    strokeOpacity="0.9"
                  />
                )}
                <circle
                  r="18"
                  fill={isFocused ? '#28282b' : '#212122'}
                  stroke={isFocused ? meta.color : 'rgba(255,255,255,0.16)'}
                  strokeWidth={isFocused ? '2' : '1.25'}
                />
                <text
                  y="-1"
                  textAnchor="middle"
                  fill={meta.color}
                  fontSize="12"
                  fontWeight="700"
                >
                  {meta.hanja}
                </text>
                <text
                  y="11"
                  textAnchor="middle"
                  fill="rgba(255,255,255,0.75)"
                  fontSize="9"
                  fontWeight="600"
                >
                  {meta.ko}
                </text>

                {/* 나 / 캐릭터 라벨 */}
                {(isSelf || isPartner) && (
                  <g transform="translate(0, 29)">
                    <rect
                      x="-26"
                      y="-8"
                      width="52"
                      height="15"
                      rx="7.5"
                      fill={isSelf && isPartner ? '#E5C158' : isSelf ? '#6728FF' : '#3E3E41'}
                    />
                    <text
                      y="2.5"
                      textAnchor="middle"
                      fill={isSelf && isPartner ? '#151516' : '#FFFFFF'}
                      fontSize="8.5"
                      fontWeight="700"
                    >
                      {isSelf && isPartner
                        ? '공명'
                        : isSelf
                        ? selfName.slice(0, 4)
                        : partnerName.slice(0, 4)}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* 클릭된 오행 상세 인라인 드로어 */}
      <div className="mt-2 rounded-lg bg-[#212122] px-3 py-2.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-bold" style={{ color: focusedMeta.color }}>
            {focusedMeta.ko}({focusedMeta.hanja}) · {focusedMeta.trait.split('·').slice(0, 2).join(' · ')}
          </span>
          <span className="tabular-nums text-[11px] text-white/55">
            {selfName} {selfSaju.elementCounts[focusedEl]} · {partnerName} {partnerSaju.elementCounts[focusedEl]}
          </span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-white/70">{focusedMeta.detailDesc}</p>
      </div>
    </div>
  );
};
