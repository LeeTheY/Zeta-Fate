import { SHORT_NOTICE } from '../shared/notices';
import type { CompatibilityResult, SajuProfile } from '../shared/types';
import { ELEMENT_META } from '../engine/manse';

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

  const avatar = await tryLoadImage(characterImageUrl);

  // 깨끗한 매트 차콜 배경 (인앱 UI와 100% 동일 톤)
  ctx.fillStyle = '#121214';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 20);
  ctx.stroke();

  // 상단 통일 브랜드 심볼 (복원된 인터락 인연 링 마크)
  ctx.save();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#EADAC0';
  ctx.beginPath();
  ctx.arc(80, 84, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#7C4DFF';
  ctx.beginPath();
  ctx.arc(95, 84, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#EADAC0';
  ctx.font = '600 16px Pretendard, sans-serif';
  ctx.fillText('ZETA FATE · 제타 인연록 요약 카드', 118, 90);

  ctx.fillStyle = '#F5F5F7';
  ctx.font = '700 34px Pretendard, sans-serif';
  ctx.fillText(`${userName.slice(0, 10)} × ${characterName.slice(0, 10)}`, 68, 156);

  const uMeta = ELEMENT_META[userSaju.dayMaster.stemElement];
  const cMeta = ELEMENT_META[characterSaju.dayMaster.stemElement];

  // 상단 메인 점수 카드
  drawRoundedRect(ctx, 68, 194, W - 136, 230, 16);
  ctx.fillStyle = '#1E1E20';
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
    ctx.fillStyle = '#151516';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = cMeta.color;
    ctx.font = '700 48px Pretendard, sans-serif';
    ctx.fillText(cMeta.hanja, 174, 326);
    ctx.textAlign = 'left';
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 76px Pretendard, sans-serif';
  ctx.fillText(`${compatibility.score}`, 284, 306);
  ctx.fillStyle = '#71717A';
  ctx.font = '600 24px Pretendard, sans-serif';
  ctx.fillText('/ 100', 396, 306);

  ctx.fillStyle = '#E4E4E7';
  ctx.font = '700 24px Pretendard, sans-serif';
  ctx.fillText(compatibility.grade, 284, 352);

  ctx.fillStyle = '#A1A1AA';
  ctx.font = '500 18px Pretendard, sans-serif';
  ctx.fillText(compatibility.plainRelationType, 284, 386);

  // 두 사람 기질 비교
  drawRoundedRect(ctx, 68, 448, 280, 114, 14);
  ctx.fillStyle = '#1E1E20';
  ctx.fill();
  ctx.fillStyle = '#71717A';
  ctx.font = '500 15px Pretendard, sans-serif';
  ctx.fillText(userName.slice(0, 12), 92, 484);
  ctx.fillStyle = uMeta.color;
  ctx.font = '700 21px Pretendard, sans-serif';
  ctx.fillText(uMeta.plainName, 92, 518);
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '500 15px Pretendard, sans-serif';
  ctx.fillText(userSaju.dayMaster.label, 92, 544);

  drawRoundedRect(ctx, W - 348, 448, 280, 114, 14);
  ctx.fillStyle = '#1E1E20';
  ctx.fill();
  ctx.fillStyle = '#71717A';
  ctx.font = '500 15px Pretendard, sans-serif';
  ctx.fillText(characterName.slice(0, 12), W - 324, 484);
  ctx.fillStyle = cMeta.color;
  ctx.font = '700 21px Pretendard, sans-serif';
  ctx.fillText(cMeta.plainName, W - 324, 518);
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '500 15px Pretendard, sans-serif';
  ctx.fillText(characterSaju.dayMaster.label, W - 324, 544);

  // 4대 영역 점수 바
  drawRoundedRect(ctx, 68, 586, W - 136, 152, 14);
  ctx.fillStyle = '#1E1E20';
  ctx.fill();

  const axes = [
    { label: '설렘', val: compatibility.subScores.romance, color: '#D97775' },
    { label: '대화 호흡', val: compatibility.subScores.communication, color: '#5FB38E' },
    { label: '긴장·텐션', val: compatibility.subScores.tension, color: '#7C4DFF' },
    { label: '지속력', val: compatibility.subScores.longevity, color: '#C9A461' },
  ];
  axes.forEach((ax, i) => {
    const ry = 622 + i * 31;
    ctx.fillStyle = '#A1A1AA';
    ctx.font = '500 16px Pretendard, sans-serif';
    ctx.fillText(ax.label, 94, ry);

    drawRoundedRect(ctx, 194, ry - 11, 360, 10, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    drawRoundedRect(ctx, 194, ry - 11, (360 * ax.val) / 100, 10, 5);
    ctx.fillStyle = ax.color;
    ctx.fill();

    ctx.textAlign = 'right';
    ctx.fillStyle = '#F5F5F7';
    ctx.font = '600 16px Pretendard, sans-serif';
    ctx.fillText(`${ax.val}`, W - 94, ry);
    ctx.textAlign = 'left';
  });

  // 핵심 한 줄 총평
  drawRoundedRect(ctx, 68, 762, W - 136, 108, 14);
  ctx.fillStyle = '#1E1E20';
  ctx.fill();
  ctx.fillStyle = '#F5F5F7';
  ctx.font = '600 19px Pretendard, sans-serif';
  const lines = wrapText(ctx, compatibility.headline, W - 188).slice(0, 2);
  lines.forEach((l, i) => ctx.fillText(l, 94, 808 + i * 32));

  ctx.fillStyle = '#71717A';
  ctx.font = '500 14px Pretendard, sans-serif';
  ctx.fillText('zeta-ai.io · 제타 인연록 (Zeta Fate)', 68, H - 66);
  ctx.font = '400 12px Pretendard, sans-serif';
  ctx.fillText(SHORT_NOTICE.card, 68, H - 46);

  const link = document.createElement('a');
  link.download = `zeta-fate-${characterName.replace(/[^\w가-힣]/g, '_')}-${compatibility.score}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
