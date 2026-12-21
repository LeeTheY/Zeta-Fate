import React from 'react';
import type { ElementKey } from '../../shared/types';
import { ELEMENT_META } from '../../engine/manse';

interface IconProps {
  className?: string;
}

/**
 * 제타 사주관 공식 기하학 벡터 로고 (천체 아스트롤라베 + 초승달 + 별 코어)
 */
export const ZetaSajuLogo: React.FC<IconProps> = ({ className = 'h-7 w-7' }) => (
  <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <rect width="40" height="40" rx="10" fill="#1C1929" />
    <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="9.25" stroke="#6728FF" strokeOpacity="0.65" strokeWidth="1.5" />
    <circle cx="20" cy="20" r="13.5" stroke="#E5C158" strokeOpacity="0.85" strokeWidth="1.25" />
    <circle cx="20" cy="20" r="9.5" stroke="#8B5CF6" strokeOpacity="0.55" strokeWidth="1" strokeDasharray="2.5 2.5" />
    {/* 초승달 아크 */}
    <path
      d="M23.8 12.2C19.2 12.5 15.6 16.3 15.6 20.9C15.6 25.2 18.8 28.7 23 29.4C17.9 30.2 13.1 26.3 13.1 21C13.1 15.7 17.6 11.4 23.8 12.2Z"
      fill="#E5C158"
    />
    {/* 4방위 빛 코어 */}
    <path
      d="M23.5 14.5L24.8 18.7L29 20L24.8 21.3L23.5 25.5L22.2 21.3L18 20L22.2 18.7L23.5 14.5Z"
      fill="#A78BFA"
    />
    <circle cx="20" cy="6.5" r="1.25" fill="#E5C158" />
    <circle cx="20" cy="33.5" r="1.25" fill="#E5C158" />
  </svg>
);

/**
 * 5행 전용 커스텀 기하학 문양 (일관된 1.75px 스트로크)
 */
export const ElementEmblem: React.FC<{ element: ElementKey; className?: string }> = ({
  element,
  className = 'h-4 w-4',
}) => {
  const color = ELEMENT_META[element].color;

  switch (element) {
    case 'wood':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 20V8" stroke={color} strokeWidth="1.75" strokeLinecap="round" />
          <path
            d="M12 13C12 8.5 15.5 5 20 5C20 9.5 16.5 13 12 13Z"
            stroke={color}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M12 15C12 11.5 9 8.5 5 8.5C5 12 8 15 12 15Z"
            stroke={color}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'fire':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3.5C14.8 7.2 18 10.1 18 14.2C18 17.7 15.3 20.5 12 20.5C8.7 20.5 6 17.7 6 14.2C6 10.1 9.2 7.2 12 3.5Z"
            stroke={color}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M12 11.5C13.3 13 14.3 14.3 14.3 15.8C14.3 17.1 13.3 18 12 18C10.7 18 9.7 17.1 9.7 15.8C9.7 14.3 10.7 13 12 11.5Z"
            fill={color}
            fillOpacity="0.35"
          />
        </svg>
      );
    case 'earth':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M3.5 18.5L10 7.5L14.2 14.5L16.5 11L20.5 18.5H3.5Z"
            stroke={color}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'metal':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <polygon
            points="12,3 19.5,12 12,21 4.5,12"
            stroke={color}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2.2" fill={color} />
        </svg>
      );
    case 'water':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3.5L17.2 11.5C18.3 13.3 18.5 15.6 17.4 17.5C16.3 19.3 14.3 20.5 12 20.5C9.7 20.5 7.7 19.3 6.6 17.5C5.5 15.6 5.7 13.3 6.8 11.5L12 3.5Z"
            stroke={color}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M9.5 15.5C10.1 16.7 11.1 17.3 12.4 17.3"
            stroke={color}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};

export const TalismanEmblem: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <rect x="6" y="3" width="20" height="26" rx="3" stroke="#E5C158" strokeWidth="1.5" />
    <rect x="9" y="6" width="14" height="20" rx="1.5" stroke="#E5C158" strokeOpacity="0.4" strokeWidth="1" />
    <circle cx="16" cy="14" r="4" stroke="#A78BFA" strokeWidth="1.5" />
    <path d="M16 10V18M12 14H20" stroke="#E5C158" strokeWidth="1.25" strokeLinecap="round" />
    <path d="M12.5 22H19.5" stroke="#E5C158" strokeOpacity="0.7" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const YinYangEmblem: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.75" />
    <path
      d="M12 2.75A9.25 9.25 0 0 1 12 21.25A4.625 4.625 0 0 1 12 12A4.625 4.625 0 0 0 12 2.75Z"
      fill="currentColor"
      fillOpacity="0.3"
    />
    <circle cx="12" cy="7.4" r="1.4" fill="currentColor" />
    <circle cx="12" cy="16.6" r="1.4" stroke="currentColor" strokeWidth="1.4" />
  </svg>
);
