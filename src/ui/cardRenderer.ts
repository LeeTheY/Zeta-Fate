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

function drawDiamondMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.7, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r * 0.7, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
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

  // 제타 다크 차콜 배경 + 상단 제타 퍼플 글로우
  ctx.fillStyle = '#151516';
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W / 2, 180, 20, W / 2, 180, 420);
  glow.addColorStop(0, 'rgba(103, 40, 255, 0.3)');
  glow.addColorStop(1, 'rgba(21, 21, 22, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 외곽 이중 프레임
  ctx.strokeStyle = 'rgba(103, 40, 255, 0.75)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 26, 26, W - 52, H - 52, 22);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(229, 193, 88, 0.45)';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, 40, 40, W - 80, H - 80, 16);
  ctx.stroke();

  // 상단 장식 다이아몬드 & 타이틀
  drawDiamondMark(ctx, W / 2 - 140, 82, 6, '#E5C158');
  drawDiamondMark(ctx, W / 2 + 140, 82, 6, '#E5C158');

  ctx.textAlign = 'center';
  ctx.fillStyle = '#A78BFA';
  ctx.font = '600 17px sans-serif';
  ctx.fillText('Z E T A   F A T E   C A R D', W / 2, 88);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 32px sans-serif';
  ctx.fillText('제타 인연록 · 인연 궁합 부적', W / 2, 134);

  const uMeta = ELEMENT_META[userSaju.dayMaster.stemElement];
  const cMeta = ELEMENT_META[characterSaju.dayMaster.stemElement];

  // 유저 & 캐릭터 박스
  drawRoundedRect(ctx, 68, 170, 256, 146, 12);
  ctx.fillStyle = '#212122';
  ctx.fill();
  ctx.strokeStyle = uMeta.color;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '500 15px sans-serif';
  ctx.fillText('기준 (A)', 196, 206);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 25px sans-serif';
  ctx.fillText(userName.slice(0, 10), 196, 248);
  ctx.fillStyle = uMeta.color;
  ctx.font = '600 18px sans-serif';
  ctx.fillText(`${userSaju.dayMaster.label} · ${uMeta.ko}(${uMeta.hanja})`, 196, 288);

  ctx.fillStyle = '#E5C158';
  ctx.font = '700 30px sans-serif';
  ctx.fillText('×', W / 2, 252);

  drawRoundedRect(ctx, W - 324, 170, 256, 146, 12);
  ctx.fillStyle = '#212122';
  ctx.fill();
  ctx.strokeStyle = cMeta.color;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '500 15px sans-serif';
  ctx.fillText('인연 (B)', W - 196, 206);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 25px sans-serif';
  ctx.fillText(characterName.slice(0, 10), W - 196, 248);
  ctx.fillStyle = cMeta.color;
  ctx.font = '600 18px sans-serif';
  ctx.fillText(`${characterSaju.dayMaster.label} · ${cMeta.ko}(${cMeta.hanja})`, W - 196, 288);

  // 중앙 점수 원형 인장
  const cy = 456;
  ctx.save();
  ctx.beginPath();
  ctx.arc(W / 2, cy, 100, 0, Math.PI * 2);
  ctx.clip();
  if (avatar) {
    const scale = Math.max(200 / avatar.width, 200 / avatar.height);
    const dw = avatar.width * scale;
    const dh = avatar.height * scale;
    ctx.drawImage(avatar, W / 2 - dw / 2, cy - dh / 2, dw, dh);
    ctx.fillStyle = 'rgba(21, 21, 22, 0.72)';
    ctx.fillRect(W / 2 - 105, cy - 105, 210, 210);
  } else {
    ctx.fillStyle = '#212122';
    ctx.fillRect(W / 2 - 105, cy - 105, 210, 210);
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(W / 2, cy, 100, 0, Math.PI * 2);
  ctx.strokeStyle = '#E5C158';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#E5C158';
  ctx.font = '700 68px sans-serif';
  ctx.fillText(`${compatibility.score}`, W / 2, cy + 16);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 20px sans-serif';
  ctx.fillText(compatibility.grade, W / 2, cy + 54);

  // 십신 & 관계 총평
  ctx.fillStyle = '#C4B5FD';
  ctx.font = '600 20px sans-serif';
  ctx.fillText(
    `${compatibility.tenGodToPartner.name}(${compatibility.tenGodToPartner.hanja}) · ${compatibility.tenGodToPartner.roleTitle}`,
    W / 2,
    608
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 23px sans-serif';
  const headlineLines = wrapText(ctx, compatibility.headline, W - 140);
  headlineLines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, 654 + idx * 34);
  });

  // 4대 영역 점수 미니 바
  const axes = [
    { label: '설렘', val: compatibility.subScores.romance, color: '#F87171' },
    { label: '대화', val: compatibility.subScores.communication, color: '#34D399' },
    { label: '텐션', val: compatibility.subScores.tension, color: '#A78BFA' },
    { label: '지속력', val: compatibility.subScores.longevity, color: '#E5C158' },
  ];
  const barStartX = 82;
  const barW = 124;
  axes.forEach((ax, i) => {
    const x = barStartX + i * 144;
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '500 15px sans-serif';
    ctx.fillText(`${ax.label} ${ax.val}`, x + barW / 2, 738);
    drawRoundedRect(ctx, x, 748, barW, 8, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    drawRoundedRect(ctx, x, 748, (barW * ax.val) / 100, 8, 4);
    ctx.fillStyle = ax.color;
    ctx.fill();
  });

  // 케미 포인트 박스
  drawRoundedRect(ctx, 68, 782, W - 136, 94, 12);
  ctx.fillStyle = '#212122';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '500 17px sans-serif';
  const chemLines = wrapText(ctx, compatibility.chemistryPoints[0] ?? '', W - 180).slice(0, 2);
  chemLines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, 822 + idx * 28);
  });

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '500 15px sans-serif';
  ctx.fillText('zeta-ai.io · 제타 인연록 (Zeta Fate)', W / 2, H - 54);

  const link = document.createElement('a');
  link.download = `zeta-fate-${characterName.replace(/[^\w가-힣]/g, '_')}-${compatibility.score}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
