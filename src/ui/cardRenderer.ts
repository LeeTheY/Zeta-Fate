import { SHORT_NOTICE } from '../shared/notices';
import type { CompatibilityResult, SajuProfile } from '../shared/types';
import { ELEMENT_META } from '../engine/manse';
import { ELEMENT_ART, drawIconArt } from './iconArt';
import { fitLine } from './pdfExporter';

const FONT_FAMILY = "'Pretendard Variable', 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif";
const cardFont = (weight: number, size: number) => `${weight} ${size}px ${FONT_FAMILY}`;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function tryLoadImage(url?: string): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 2200);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

export async function downloadTalismanCard(params: {
  userName: string;
  userSaju: SajuProfile;
  characterName: string;
  characterImageUrl?: string;
  characterSaju: SajuProfile;
  compatibility: CompatibilityResult;
}): Promise<void> {
  const { userName, userSaju, characterName, characterImageUrl, characterSaju, compatibility } = params;
  const W = 720;
  const H = 960;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }
  const avatar = await tryLoadImage(characterImageUrl);

  // 인앱 @theme 보랏빛 중립 다크 토큰과 통일 (#111116 / #15141c / #1b1a25)
  ctx.fillStyle = '#111116';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 20);
  ctx.stroke();

  // 상단 통일 브랜드 심볼 (인터락 인연 링 마크)
  ctx.save();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#EADAC0';
  ctx.beginPath();
  ctx.arc(80, 84, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#6728FF';
  ctx.beginPath();
  ctx.arc(95, 84, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#EADAC0';
  ctx.font = cardFont(600, 16);
  ctx.fillText('ZETA FATE · 제타 인연록 요약 카드', 118, 90);

  ctx.fillStyle = '#F7F6FB';
  ctx.font = cardFont(700, 34);
  const title = `${userName} × ${characterName}`;
  let titleSize = 34;
  while (titleSize > 18 && ctx.measureText(title).width > W - 136) ctx.font = cardFont(700, (titleSize -= 2));
  ctx.fillText(title, 68, 156, W - 136);

  const uMeta = ELEMENT_META[userSaju.dayMaster.stemElement];
  const cMeta = ELEMENT_META[characterSaju.dayMaster.stemElement];

  // 상단 메인 점수 카드
  drawRoundedRect(ctx, 68, 194, W - 136, 230, 16);
  ctx.fillStyle = '#1B1A25';
  ctx.fill();

  if (avatar) {
    ctx.save();
    drawRoundedRect(ctx, 96, 224, 156, 170, 12);
    ctx.clip();
    const scale = Math.max(156 / avatar.width, 170 / avatar.height);
    const dw = avatar.width * scale;
    const dh = avatar.height * scale;
    ctx.drawImage(avatar, 96 + (156 - dw) / 2, 224 + (170 - dh) / 2, dw, dh);
    ctx.restore();
  } else {
    drawRoundedRect(ctx, 96, 224, 156, 170, 12);
    ctx.fillStyle = '#15141C';
    ctx.fill();
    drawIconArt(ctx, ELEMENT_ART[characterSaju.dayMaster.stemElement], 146, 260, 56, cMeta.color);
    ctx.textAlign = 'center';
    ctx.fillStyle = cMeta.color;
    ctx.font = cardFont(700, 24);
    ctx.fillText(cMeta.hanja, 174, 356);
    ctx.textAlign = 'left';
  }

  const scoreText = `${compatibility.score}`;
  ctx.fillStyle = '#FFFBF2';
  ctx.font = cardFont(800, 76);
  ctx.fillText(scoreText, 284, 306);
  const scoreWidth = ctx.measureText(scoreText).width;
  ctx.fillStyle = '#9995B1';
  ctx.font = cardFont(600, 24);
  ctx.fillText('/ 100', 284 + scoreWidth + 10, 306);

  ctx.fillStyle = '#F7F6FB';
  ctx.font = cardFont(700, 24);
  ctx.fillText(compatibility.grade, 284, 352);

  ctx.fillStyle = '#B6B2CA';
  ctx.font = cardFont(500, 18);
  ctx.fillText(compatibility.plainRelationType.slice(0, 22), 284, 386);

  // 두 사람 기질 비교
  drawRoundedRect(ctx, 68, 448, 280, 114, 14);
  ctx.fillStyle = '#1B1A25';
  ctx.fill();
  ctx.fillStyle = '#9995B1';
  ctx.font = cardFont(500, 15);
  ctx.fillText(fitLine(ctx, userName, 200, 15), 92, 484);
  drawIconArt(ctx, ELEMENT_ART[userSaju.dayMaster.stemElement], 304, 466, 22, uMeta.color);
  ctx.fillStyle = uMeta.color;
  ctx.font = cardFont(700, 21);
  ctx.fillText(uMeta.plainName, 92, 518);
  ctx.fillStyle = '#B6B2CA';
  ctx.font = cardFont(500, 15);
  ctx.fillText(userSaju.dayMaster.label, 92, 544);

  drawRoundedRect(ctx, W - 348, 448, 280, 114, 14);
  ctx.fillStyle = '#1B1A25';
  ctx.fill();
  ctx.fillStyle = '#9995B1';
  ctx.font = cardFont(500, 15);
  ctx.fillText(fitLine(ctx, characterName, 200, 15), W - 324, 484);
  drawIconArt(ctx, ELEMENT_ART[characterSaju.dayMaster.stemElement], W - 112, 466, 22, cMeta.color);
  ctx.fillStyle = cMeta.color;
  ctx.font = cardFont(700, 21);
  ctx.fillText(cMeta.plainName, W - 324, 518);
  ctx.fillStyle = '#B6B2CA';
  ctx.font = cardFont(500, 15);
  ctx.fillText(characterSaju.dayMaster.label, W - 324, 544);

  // 4대 영역 점수 바 (@theme 의미색과 통일)
  drawRoundedRect(ctx, 68, 586, W - 136, 152, 14);
  ctx.fillStyle = '#1B1A25';
  ctx.fill();

  const axes = [
    { label: '설렘', val: compatibility.subScores.romance, color: '#FB7185' },
    { label: '대화 호흡', val: compatibility.subScores.communication, color: '#34D399' },
    { label: '긴장·텐션', val: compatibility.subScores.tension, color: '#C4B5FD' },
    { label: '지속력', val: compatibility.subScores.longevity, color: '#FBBF24' },
  ];
  axes.forEach((ax, i) => {
    const ry = 622 + i * 31;
    ctx.fillStyle = '#B6B2CA';
    ctx.font = cardFont(500, 16);
    ctx.fillText(ax.label, 94, ry);

    drawRoundedRect(ctx, 194, ry - 11, 360, 10, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    drawRoundedRect(ctx, 194, ry - 11, (360 * ax.val) / 100, 10, 5);
    ctx.fillStyle = ax.color;
    ctx.fill();

    ctx.textAlign = 'right';
    ctx.fillStyle = '#F7F6FB';
    ctx.font = cardFont(600, 16);
    ctx.fillText(`${ax.val}`, W - 94, ry);
    ctx.textAlign = 'left';
  });

  // 핵심 한 줄 총평
  drawRoundedRect(ctx, 68, 762, W - 136, 108, 14);
  ctx.fillStyle = '#1B1A25';
  ctx.fill();
  ctx.fillStyle = '#F7F6FB';
  ctx.font = cardFont(600, 19);
  const allLines = wrapText(ctx, compatibility.headline, W - 188);
  const lines = allLines.slice(0, 2);
  if (allLines.length > 2) lines[1] = `${lines[1].slice(0, -1)}…`;
  lines.forEach((l, i) => ctx.fillText(l, 94, 808 + i * 32));

  ctx.fillStyle = '#9995B1';
  ctx.font = cardFont(500, 14);
  ctx.fillText('zeta-ai.io · 제타 인연록 (Zeta Fate)', 68, H - 66);
  ctx.font = cardFont(400, 12);
  ctx.fillText(SHORT_NOTICE.card, 68, H - 46);

  const link = document.createElement('a');
  link.download = `zeta-fate-${characterName.replace(/[^\w가-힣]/g, '_')}-${compatibility.score}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
