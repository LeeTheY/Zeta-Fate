import type { ElementKey } from '../shared/types';
import type { ApproachKey } from '../engine/reactionSimulator';

/**
 * 스티커형 아이콘 아트 (24×24 격자).
 * 같은 경로 데이터를 앱(SVG)과 PDF·PNG(Canvas Path2D)가 함께 쓴다 — 화면과 리포트의 아이콘이 똑같이 보인다.
 *
 * 역할별 색
 * - base  : 대상의 주색 (오행 색·태도 색)
 * - soft  : 주색 45% (그림자·뒷면)
 * - shine : 흰색 하이라이트 (통통한 광택)
 * - ink   : 진한 남보라 (예비)
 * - blush : 분홍 포인트 (찻잔 위 하트)
 * - line  : 밝은 선 (화살 등)
 */
export type IconRole = 'base' | 'soft' | 'shine' | 'ink' | 'blush' | 'line';
export interface IconPart {
  d: string;
  role: IconRole;
  /** 있으면 채우지 않고 이 굵기로 선을 그린다 */
  stroke?: number;
}

const dot = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

interface Art {
  parts: IconPart[];
}

/** 오행: 새싹 · 불꽃 · 언덕 · 보석 · 물방울 */
export const ELEMENT_ART: Record<ElementKey, Art> = {
  wood: {
    parts: [
      { d: 'M12 21.5V12.5', role: 'soft', stroke: 2.2 },
      { d: 'M12 14.5C12 10 8.6 7.4 3.8 7.8C3.8 12 7 14.6 12 14.5Z', role: 'soft' },
      { d: 'M12 13C12 7.8 15.6 4.4 20.4 4.8C20.4 9.8 16.8 13.1 12 13Z', role: 'base' },
      { d: dot(16.4, 7.6, 1.1), role: 'shine' },
      { d: 'M7 21.8C7 20.3 9.2 19.2 12 19.2S17 20.3 17 21.8Z', role: 'soft' },
    ],
  },
  fire: {
    parts: [
      {
        d: 'M12 2.3C13.2 5.6 18.6 8 18.6 14.2A6.6 6.6 0 0 1 5.4 14.2C5.4 11 7.1 9 8.6 7.8C8.9 9.6 9.8 10.6 10.9 11C10.5 7.6 10.9 5 12 2.3Z',
        role: 'base',
      },
      { d: 'M12 12.4C13.8 13.9 15.3 15.2 15.3 17.1A3.3 3.3 0 0 1 8.7 17.1C8.7 15.2 10.2 13.9 12 12.4Z', role: 'shine' },
    ],
  },
  earth: {
    parts: [
      { d: 'M1.8 20.5C3.4 14 6.6 10.4 10.2 10.4S16.8 14 18.2 20.5Z', role: 'soft' },
      { d: 'M7.4 20.5C8.8 15.8 11.6 13 15 13S21 15.8 22.3 20.5Z', role: 'base' },
      { d: dot(19, 5.4, 2.1), role: 'base' },
      { d: dot(12.6, 15.6, 0.9), role: 'shine' },
    ],
  },
  metal: {
    parts: [
      { d: 'M6.8 4.2H17.2L21.2 9.2L12 20.6L2.8 9.2Z', role: 'base' },
      { d: 'M6.8 4.2H12L8.8 9.2H2.8Z', role: 'shine' },
      { d: 'M2.8 9.2H21.2', role: 'soft', stroke: 1 },
      { d: 'M20.2 0.8L20.9 2.4L22.5 3.1L20.9 3.8L20.2 5.4L19.5 3.8L17.9 3.1L19.5 2.4Z', role: 'shine' },
    ],
  },
  water: {
    parts: [
      { d: 'M12 2.6C14.5 6.2 18.7 10 18.7 14.4A6.7 6.7 0 0 1 5.3 14.4C5.3 10 9.5 6.2 12 2.6Z', role: 'base' },
      { d: 'M8.3 14.2C8.3 12.6 9 11.2 10 10.1', role: 'shine', stroke: 1.6 },
    ],
  },
};

/** 대화 태도: 하트 찻잔 · 하트에 꽂힌 화살 · 자석 · 하트 말풍선 */
export const APPROACH_ART: Record<ApproachKey, Art> = {
  warm: {
    parts: [
      { d: 'M10.2 8.4C8.6 7.4 7.6 6.4 7.6 5.3A1.3 1.3 0 0 1 10.2 4.9A1.3 1.3 0 0 1 12.8 5.3C12.8 6.4 11.8 7.4 10.2 8.4Z', role: 'blush' },
      { d: 'M16.4 11.4H17.8A2.6 2.6 0 0 1 17.8 16.6H15.6', role: 'soft', stroke: 1.8 },
      { d: 'M3.8 10.2H16.6V14.4A5.2 5.2 0 0 1 11.4 19.6H9A5.2 5.2 0 0 1 3.8 14.4Z', role: 'base' },
      { d: 'M5.6 12.2V14', role: 'shine', stroke: 1.4 },
      { d: 'M2.6 21.2H18', role: 'soft', stroke: 1.6 },
    ],
  },
  direct: {
    parts: [
      { d: 'M12 20.4S4.2 15.6 4.2 10A4.3 4.3 0 0 1 12 7.6A4.3 4.3 0 0 1 19.8 10C19.8 15.6 12 20.4 12 20.4Z', role: 'base' },
      { d: dot(8.2, 10.4, 1.1), role: 'shine' },
      { d: 'M2.6 20.8L21 4.4', role: 'line', stroke: 1.6 },
      { d: 'M21.4 4L16.8 4.8M21.4 4L20.6 8.6', role: 'line', stroke: 1.6 },
      { d: 'M2.6 20.8L3.4 17.6M2.6 20.8L5.8 20', role: 'line', stroke: 1.4 },
    ],
  },
  pushpull: {
    parts: [
      { d: 'M4.4 3.6H9.2V11.2A2.8 2.8 0 0 0 14.8 11.2V3.6H19.6V11.2A7.6 7.6 0 0 1 4.4 11.2Z', role: 'base' },
      { d: 'M4.4 3.6H9.2V7H4.4ZM14.8 3.6H19.6V7H14.8Z', role: 'shine' },
      { d: 'M8 20.4L6.6 22M12 20.6V22.6M16 20.4L17.4 22', role: 'soft', stroke: 1.3 },
    ],
  },
  deep: {
    parts: [
      {
        d: 'M3.6 5.6A2.6 2.6 0 0 1 6.2 3H17.8A2.6 2.6 0 0 1 20.4 5.6V13.8A2.6 2.6 0 0 1 17.8 16.4H11.2L6.4 20.6V16.4A2.8 2.8 0 0 1 3.6 13.8Z',
        role: 'base',
      },
      { d: 'M12 13.4S8.6 11.4 8.6 8.9A1.8 1.8 0 0 1 12 8A1.8 1.8 0 0 1 15.4 8.9C15.4 11.4 12 13.4 12 13.4Z', role: 'shine' },
    ],
  },
};

export const APPROACH_COLOR: Record<ApproachKey, string> = {
  warm: '#FBBF24',
  direct: '#FB7185',
  pushpull: '#A78BFA',
  deep: '#38BDF8',
};

const INK = '#1F1C2C';

export function roleFill(role: IconRole, color: string): { color: string; alpha: number } {
  switch (role) {
    case 'base':
      return { color, alpha: 1 };
    case 'soft':
      return { color, alpha: 0.45 };
    case 'shine':
      return { color: '#FFFFFF', alpha: 0.62 };
    case 'ink':
      return { color: INK, alpha: 0.9 };
    case 'blush':
      return { color: '#FB7185', alpha: 0.55 };
    case 'line':
      return { color: '#ECE9F6', alpha: 1 };
  }
}

/** Canvas용: (x, y)에 size 크기로 아이콘을 그린다 (PDF·PNG 리포트) */
export function drawIconArt(
  ctx: CanvasRenderingContext2D,
  art: Art,
  x: number,
  y: number,
  size: number,
  color: string,
  options: { lineColor?: string } = {}
) {
  const parts = art.parts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  for (const part of parts) {
    const { color: c, alpha } = roleFill(part.role, color);
    const path = new Path2D(part.d);
    ctx.globalAlpha = alpha;
    const paint = part.role === 'line' && options.lineColor ? options.lineColor : c;
    if (part.stroke) {
      ctx.strokeStyle = paint;
      ctx.lineWidth = part.stroke;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke(path);
    } else {
      ctx.fillStyle = paint;
      ctx.fill(path);
    }
  }
  ctx.restore();
}
