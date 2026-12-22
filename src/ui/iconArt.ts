import type { ElementKey } from '../shared/types';
import type { ApproachKey } from '../engine/reactionSimulator';

/**
 * 미니멀 듀오톤 라인 아이콘 아트 (24×24 격자, lucide-react 선 굵기 1.75와 통일).
 * 같은 경로 데이터를 앱(SVG)과 PDF·PNG(Canvas Path2D)가 함께 쓴다.
 */
export type IconRole = 'base' | 'soft' | 'shine' | 'ink' | 'blush' | 'line';
export interface IconPart {
  d: string;
  role: IconRole;
  /** 있으면 채우지 않고 이 굵기로 선을 그린다 */
  stroke?: number;
}

interface Art {
  parts: IconPart[];
}

/** 오행 미니멀 듀오톤 라인 아이콘: 목(잎맥) · 화(불꽃) · 토(능선) · 금(다면체) · 수(물방울) */
export const ELEMENT_ART: Record<ElementKey, Art> = {
  wood: {
    parts: [
      { d: 'M12 20V11', role: 'base', stroke: 1.75 },
      { d: 'M12 13C12 8.2 15.4 5 20 5.4C19.8 10 16.6 13.2 12 13Z', role: 'soft' },
      { d: 'M12 13C12 8.2 15.4 5 20 5.4C19.8 10 16.6 13.2 12 13Z', role: 'base', stroke: 1.75 },
      { d: 'M12 15C12 11.4 9.2 8.8 5 9.2C5.2 12.8 8 15.2 12 15Z', role: 'soft' },
      { d: 'M12 15C12 11.4 9.2 8.8 5 9.2C5.2 12.8 8 15.2 12 15Z', role: 'base', stroke: 1.75 },
      { d: 'M8 20H16', role: 'base', stroke: 1.6 },
    ],
  },
  fire: {
    parts: [
      { d: 'M12 3.2C14.2 6.8 18 9.2 18 14A6 6 0 0 1 6 14C6 11.1 7.6 9.1 9.2 7.8C9.4 9.6 10.2 10.6 11.2 11C10.9 7.8 11.2 5.4 12 3.2Z', role: 'soft' },
      { d: 'M12 3.2C14.2 6.8 18 9.2 18 14A6 6 0 0 1 6 14C6 11.1 7.6 9.1 9.2 7.8C9.4 9.6 10.2 10.6 11.2 11C10.9 7.8 11.2 5.4 12 3.2Z', role: 'base', stroke: 1.75 },
      { d: 'M12 13.2C13.4 14.3 14.3 15.4 14.3 16.8A2.3 2.3 0 0 1 9.7 16.8C9.7 15.4 10.6 14.3 12 13.2Z', role: 'base', stroke: 1.5 },
    ],
  },
  earth: {
    parts: [
      { d: 'M3.5 19L9.8 8.8L14.2 15.4L16.8 11.6L20.5 19Z', role: 'soft' },
      { d: 'M3.5 19L9.8 8.8L14.2 15.4L16.8 11.6L20.5 19Z', role: 'base', stroke: 1.75 },
      { d: 'M2.5 19H21.5', role: 'base', stroke: 1.6 },
    ],
  },
  metal: {
    parts: [
      { d: 'M6.8 5H17.2L20.6 9.8L12 19.6L3.4 9.8Z', role: 'soft' },
      { d: 'M6.8 5H17.2L20.6 9.8L12 19.6L3.4 9.8Z', role: 'base', stroke: 1.75 },
      { d: 'M3.6 9.8H20.4', role: 'base', stroke: 1.4 },
      { d: 'M12 5L9.4 9.8L12 19.4L14.6 9.8Z', role: 'base', stroke: 1.3 },
    ],
  },
  water: {
    parts: [
      { d: 'M12 3.4C14.8 7 18.2 10.4 18.2 14.2A6.2 6.2 0 0 1 5.8 14.2C5.8 10.4 9.2 7 12 3.4Z', role: 'soft' },
      { d: 'M12 3.4C14.8 7 18.2 10.4 18.2 14.2A6.2 6.2 0 0 1 5.8 14.2C5.8 10.4 9.2 7 12 3.4Z', role: 'base', stroke: 1.75 },
      { d: 'M9 14.4A3 3 0 0 0 11.6 17.3', role: 'base', stroke: 1.5 },
    ],
  },
};

/** 대화 태도 미니멀 듀오톤 라인 아이콘: 다정(온기 컵) · 직진(하트 화살) · 밀당(양방향 텐션) · 속마음(대화 심연) */
export const APPROACH_ART: Record<ApproachKey, Art> = {
  warm: {
    parts: [
      { d: 'M4.5 9.5H15.5V14A4.5 4.5 0 0 1 11 18.5H9A4.5 4.5 0 0 1 4.5 14Z', role: 'soft' },
      { d: 'M4.5 9.5H15.5V14A4.5 4.5 0 0 1 11 18.5H9A4.5 4.5 0 0 1 4.5 14Z', role: 'base', stroke: 1.75 },
      { d: 'M15.5 11H17.2A2.2 2.2 0 0 1 17.2 15.4H15.5', role: 'base', stroke: 1.75 },
      { d: 'M7.5 6.5C7.5 5.4 8.2 4.8 8.2 4M11.5 6.5C11.5 5.4 12.2 4.8 12.2 4', role: 'base', stroke: 1.5 },
      { d: 'M3.5 21H16.5', role: 'base', stroke: 1.5 },
    ],
  },
  direct: {
    parts: [
      { d: 'M12 19.6S5 15.2 5 10.2A3.8 3.8 0 0 1 12 8A3.8 3.8 0 0 1 19 10.2C19 15.2 12 19.6 12 19.6Z', role: 'soft' },
      { d: 'M12 19.6S5 15.2 5 10.2A3.8 3.8 0 0 1 12 8A3.8 3.8 0 0 1 19 10.2C19 15.2 12 19.6 12 19.6Z', role: 'base', stroke: 1.75 },
      { d: 'M14.5 9.5L20 4M20 4H16.2M20 4V7.8', role: 'base', stroke: 1.65 },
    ],
  },
  pushpull: {
    parts: [
      { d: 'M6 4.5H9.6V11.2A2.4 2.4 0 0 0 14.4 11.2V4.5H18V11.2A6 6 0 0 1 6 11.2Z', role: 'soft' },
      { d: 'M6 4.5H9.6V11.2A2.4 2.4 0 0 0 14.4 11.2V4.5H18V11.2A6 6 0 0 1 6 11.2Z', role: 'base', stroke: 1.75 },
      { d: 'M6 8H9.6M14.4 8H18', role: 'base', stroke: 1.5 },
      { d: 'M9 20.5L12 18.8L15 20.5', role: 'base', stroke: 1.4 },
    ],
  },
  deep: {
    parts: [
      { d: 'M4.2 6.2A2.4 2.4 0 0 1 6.6 3.8H17.4A2.4 2.4 0 0 1 19.8 6.2V13.6A2.4 2.4 0 0 1 17.4 16H11L6.6 19.8V16A2.4 2.4 0 0 1 4.2 13.6Z', role: 'soft' },
      { d: 'M4.2 6.2A2.4 2.4 0 0 1 6.6 3.8H17.4A2.4 2.4 0 0 1 19.8 6.2V13.6A2.4 2.4 0 0 1 17.4 16H11L6.6 19.8V16A2.4 2.4 0 0 1 4.2 13.6Z', role: 'base', stroke: 1.75 },
      { d: 'M12 12.6S9.4 11 9.4 9.1A1.4 1.4 0 0 1 12 8.4A1.4 1.4 0 0 1 14.6 9.1C14.6 11 12 12.6 12 12.6Z', role: 'base', stroke: 1.5 },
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
      return { color, alpha: 0.95 };
    case 'soft':
      return { color, alpha: 0.16 };
    case 'shine':
      return { color: '#FFFFFF', alpha: 0.5 };
    case 'ink':
      return { color: INK, alpha: 0.9 };
    case 'blush':
      return { color: '#FB7185', alpha: 0.5 };
    case 'line':
      return { color: '#ECE9F6', alpha: 0.9 };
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
