import React from 'react';
import type { ElementKey } from '../../shared/types';
import type { ApproachKey } from '../../engine/reactionSimulator';
import { ELEMENT_META } from '../../engine/manse';
import { APPROACH_ART, APPROACH_COLOR, ELEMENT_ART, roleFill, type IconPart } from '../iconArt';

interface IconProps {
  className?: string;
}

/**
 * 제타 인연록 공식 브랜드 심볼 (첨부한 심리스 인터락 인연 링: 샴페인 골드 × 제타 퍼플)
 */
export const ZetaSajuLogo: React.FC<IconProps> = ({ className = 'h-8 w-8' }) => {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 128 128" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-bg`} x1="12" y1="6" x2="116" y2="122" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#252236" />
          <stop offset="52%" stopColor="#171620" />
          <stop offset="100%" stopColor="#111017" />
        </linearGradient>
        <linearGradient id={`${uid}-rim`} x1="14" y1="8" x2="114" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.24" />
          <stop offset="55%" stopColor="#9B7BFF" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id={`${uid}-purple`} x1="54" y1="34" x2="106" y2="94" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C8B2FF" />
          <stop offset="48%" stopColor="#7C4DFF" />
          <stop offset="100%" stopColor="#531FD1" />
        </linearGradient>
        <linearGradient id={`${uid}-champagne`} x1="22" y1="34" x2="74" y2="94" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBF2" />
          <stop offset="55%" stopColor="#EADAC0" />
          <stop offset="100%" stopColor="#BFA37C" />
        </linearGradient>
        <clipPath id={`${uid}-top`}>
          <rect x="0" y="0" width="128" height="64" />
        </clipPath>
      </defs>
      <rect x="2" y="2" width="124" height="124" rx="30" fill={`url(#${uid}-bg)`} />
      <rect x="3" y="3" width="122" height="122" rx="29" stroke={`url(#${uid}-rim)`} strokeWidth="2" />
      <circle cx="49" cy="64" r="24" stroke={`url(#${uid}-champagne)`} strokeWidth="10.5" />
      <circle cx="79" cy="64" r="24" stroke={`url(#${uid}-purple)`} strokeWidth="10.5" />
      <g clipPath={`url(#${uid}-top)`}>
        <circle cx="49" cy="64" r="24" stroke={`url(#${uid}-champagne)`} strokeWidth="10.5" />
      </g>
      <path
        d="M64 56.5C64.9 60.8 66.2 62.6 69.5 64C66.2 65.4 64.9 67.2 64 71.5C63.1 67.2 61.8 65.4 58.5 64C61.8 62.6 63.1 60.8 64 56.5Z"
        fill="#FFFBF2"
      />
    </svg>
  );
};

/** 아이콘 아트(iconArt.ts)를 SVG로 그린다 — PDF·PNG 리포트도 같은 데이터를 Canvas로 그린다 */
const ArtSvg: React.FC<{ parts: IconPart[]; color: string; className?: string }> = ({ parts, color, className }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    {parts.map((p, i) => {
      const { color: c, alpha } = roleFill(p.role, color);
      return p.stroke ? (
        <path key={i} d={p.d} fill="none" stroke={c} strokeOpacity={alpha} strokeWidth={p.stroke} strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path key={i} d={p.d} fill={c} fillOpacity={alpha} />
      );
    })}
  </svg>
);

/**
 * 오행 스티커: 새싹(목) · 불꽃(화) · 언덕(토) · 보석(금) · 물방울(수).
 * 한자를 몰라도 바로 읽히는 그림이다 (표정은 넣지 않는다).
 * 옆에 항상 글자 라벨이 붙으므로 화면 낭독기에는 숨긴다.
 */
export const ElementEmblem: React.FC<{
  element: ElementKey;
  size?: 'sm' | 'md';
  className?: string;
}> = ({ element, size = 'sm', className = '' }) => {
  const art = ELEMENT_ART[element];
  const color = ELEMENT_META[element].color;
  if (size === 'md') {
    return (
      <span
        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${className}`}
        style={{ backgroundColor: `color-mix(in srgb, ${color} 14%, transparent)` }}
        aria-hidden="true"
      >
        <ArtSvg parts={art.parts} color={color} className="h-7 w-7" />
      </span>
    );
  }
  return <ArtSvg parts={art.parts} color={color} className={`h-[18px] w-[18px] shrink-0 ${className}`} />;
};

/** 대화 태도 스티커: 하트 찻잔 · 하트에 꽂힌 화살 · 자석(밀당) · 하트 말풍선(속마음) */
export const ApproachEmblem: React.FC<{ approach: ApproachKey; active?: boolean }> = ({ approach, active = false }) => (
  <span
    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-[background-color,filter,opacity] ${
      active ? '' : 'opacity-70 saturate-[.6]'
    }`}
    style={{ backgroundColor: `color-mix(in srgb, ${APPROACH_COLOR[approach]} ${active ? 18 : 9}%, transparent)` }}
    aria-hidden="true"
  >
    <ArtSvg parts={APPROACH_ART[approach].parts} color={APPROACH_COLOR[approach]} className="h-[22px] w-[22px]" />
  </span>
);

/**
 * 시크릿 카드 뒷면 부적. 안쪽 테두리 모서리에 매듭 문양, 위에 인연 링, 아래에 갖은자 숫자(壹·貳·參).
 * 색은 모두 테마 토큰(CSS 변수)에서 가져온다.
 */
export const TalismanEmblem: React.FC<IconProps & { numeral?: string }> = ({
  className = 'h-8 w-8',
  numeral,
}) => (
  <svg viewBox="0 0 40 48" fill="none" className={className} aria-hidden="true">
    <rect x="5" y="3" width="30" height="42" rx="5" style={{ fill: 'var(--color-surface-2)', stroke: 'color-mix(in srgb, var(--color-primary-soft) 45%, transparent)' }} strokeWidth="1.2" />
    <rect x="8.5" y="6.5" width="23" height="35" rx="2.5" style={{ stroke: 'color-mix(in srgb, var(--color-champagne) 30%, transparent)' }} strokeWidth="0.7" />
    {/* 모서리 매듭 */}
    <g style={{ stroke: 'var(--color-champagne)' }} strokeWidth="0.9" strokeLinecap="round" opacity="0.6">
      <path d="M8.5 10V6.5H12M31.5 10V6.5H28M8.5 38V41.5H12M31.5 38V41.5H28" />
    </g>
    <circle cx="17" cy="17.5" r="5.4" style={{ stroke: 'var(--color-champagne)' }} strokeWidth="1.9" />
    <circle cx="23" cy="17.5" r="5.4" style={{ stroke: 'var(--color-primary-soft)' }} strokeWidth="1.9" />
    <path d="M20 14.9L21.2 17.5L20 20.1L18.8 17.5L20 14.9Z" style={{ fill: 'var(--color-champagne-soft)' }} />
    <path d="M14 26.5H26" style={{ stroke: 'color-mix(in srgb, var(--color-champagne) 35%, transparent)' }} strokeWidth="0.7" />
    {numeral && (
      <text
        x="20"
        y="37"
        textAnchor="middle"
        style={{ fill: 'var(--color-champagne)' }}
        fontSize="9"
        fontWeight="700"
        fontFamily="'Noto Serif KR', serif"
      >
        {numeral}
      </text>
    )}
  </svg>
);
