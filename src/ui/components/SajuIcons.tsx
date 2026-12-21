import React from 'react';
import type { ElementKey } from '../../shared/types';
import type { ApproachKey } from '../../engine/reactionSimulator';
import { ELEMENT_META } from '../../engine/manse';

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

/**
 * 5행 전용 듀오톤 글래스 배지 아이콘 (선명한 색감과 입체감)
 */
export const ElementEmblem: React.FC<{
  element: ElementKey;
  size?: 'sm' | 'md';
  className?: string;
}> = ({ element, size = 'sm', className = '' }) => {
  const meta = ELEMENT_META[element];
  const color = meta.color;
  const boxCls = size === 'md' ? 'h-7 w-7 rounded-lg' : 'h-5 w-5 rounded-md';
  const svgCls = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  const renderGlyph = () => {
    switch (element) {
      case 'wood':
        return (
          <svg viewBox="0 0 24 24" fill="none" className={svgCls} aria-hidden="true">
            <path
              d="M19 4.5C12.5 4.5 7 9.2 7 16.5C13.8 16.5 19 11.5 19 4.5Z"
              fill={color}
              fillOpacity="0.28"
              stroke={color}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="M5.5 18.5L13.5 10.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        );
      case 'fire':
        return (
          <svg viewBox="0 0 24 24" fill="none" className={svgCls} aria-hidden="true">
            <path
              d="M12 3.2C15 7.1 18 10.1 18 14.2C18 17.7 15.3 20.5 12 20.5C8.7 20.5 6 17.7 6 14.2C6 10.1 9 7.1 12 3.2Z"
              fill={color}
              fillOpacity="0.26"
              stroke={color}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="15" r="2.3" fill={color} />
          </svg>
        );
      case 'earth':
        return (
          <svg viewBox="0 0 24 24" fill="none" className={svgCls} aria-hidden="true">
            <path
              d="M3.5 18L9.8 7.5L14.2 14.5L16.8 10.8L20.5 18H3.5Z"
              fill={color}
              fillOpacity="0.26"
              stroke={color}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
        );
      case 'metal':
        return (
          <svg viewBox="0 0 24 24" fill="none" className={svgCls} aria-hidden="true">
            <polygon
              points="12,3.2 19.2,12 12,20.8 4.8,12"
              fill={color}
              fillOpacity="0.26"
              stroke={color}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="M12 7.5V16.5M8.5 12H15.5" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        );
      case 'water':
        return (
          <svg viewBox="0 0 24 24" fill="none" className={svgCls} aria-hidden="true">
            <path
              d="M12 3.5L17 11.2C18.1 13 18.3 15.3 17.2 17.2C16.1 19.1 14.2 20.3 12 20.3C9.8 20.3 7.9 19.1 6.8 17.2C5.7 15.3 5.9 13 7 11.2L12 3.5Z"
              fill={color}
              fillOpacity="0.26"
              stroke={color}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="M9.5 15.2C10.2 16.4 11.2 17 12.6 17" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        );
    }
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center border ${boxCls} ${className}`}
      style={{
        backgroundColor: `${color}1F`,
        borderColor: `${color}45`,
      }}
      aria-hidden="true"
    >
      {renderGlyph()}
    </span>
  );
};

/**
 * 대화 시뮬레이터 4종 태도 전용 듀오톤 아이콘
 */
export const ApproachEmblem: React.FC<{ approach: ApproachKey; active?: boolean }> = ({
  approach,
  active = false,
}) => {
  const color =
    approach === 'warm'
      ? '#34D399'
      : approach === 'direct'
      ? '#FB7185'
      : approach === 'pushpull'
      ? '#A78BFA'
      : '#38BDF8';

  return (
    <span
      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition"
      style={{
        backgroundColor: active ? `${color}28` : `${color}14`,
        borderColor: active ? `${color}66` : `${color}30`,
      }}
      aria-hidden="true"
    >
      {approach === 'warm' && (
        <svg viewBox="0 0 20 20" fill="none" className="h-3.5 w-3.5">
          <path
            d="M10 16.2C10 16.2 4 12.4 4 7.8C4 5.9 5.5 4.5 7.3 4.5C8.5 4.5 9.5 5.1 10 6.1C10.5 5.1 11.5 4.5 12.7 4.5C14.5 4.5 16 5.9 16 7.8C16 12.4 10 16.2 10 16.2Z"
            fill={color}
            fillOpacity="0.35"
            stroke={color}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {approach === 'direct' && (
        <svg viewBox="0 0 20 20" fill="none" className="h-3.5 w-3.5">
          <path
            d="M11 3L5 11H10L9 17L15 9H10L11 3Z"
            fill={color}
            fillOpacity="0.35"
            stroke={color}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {approach === 'pushpull' && (
        <svg viewBox="0 0 20 20" fill="none" className="h-3.5 w-3.5">
          <circle cx="7.5" cy="10" r="4" stroke={color} strokeWidth="1.6" fill={color} fillOpacity="0.25" />
          <circle cx="12.5" cy="10" r="4" stroke={color} strokeWidth="1.6" />
        </svg>
      )}
      {approach === 'deep' && (
        <svg viewBox="0 0 20 20" fill="none" className="h-3.5 w-3.5">
          <path
            d="M13.5 4.2C9.8 4.6 7 7.7 7 11.5C7 14.2 8.5 16.5 10.8 17.6C6.9 17.5 3.8 14.3 3.8 10.3C3.8 6.4 7 3.2 11 3.2C11.9 3.2 12.7 3.5 13.5 4.2Z"
            fill={color}
            fillOpacity="0.35"
            stroke={color}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </span>
  );
};

/**
 * 인연 링 모티프 시크릿 카드 엠블럼
 */
export const TalismanEmblem: React.FC<IconProps> = ({ className = 'h-8 w-8' }) => (
  <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <rect x="6" y="4" width="28" height="32" rx="6" fill="#221E33" stroke="#9B7BFF" strokeOpacity="0.4" strokeWidth="1.4" />
    <circle cx="17" cy="20" r="6" stroke="#EADAC0" strokeWidth="2.2" />
    <circle cx="23" cy="20" r="6" stroke="#9B7BFF" strokeWidth="2.2" />
    <path
      d="M20 17.2L21.3 20L20 22.8L18.7 20L20 17.2Z"
      fill="#FFFBF2"
    />
  </svg>
);
