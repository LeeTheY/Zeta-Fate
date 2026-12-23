/**
 * @file 로컬 한글 A4 PDF 1.4 리포트 생성기
 * - 외부 라이브러리·폰트 서버 없이 Canvas에 리포트(2~3쪽)를 그려 JPEG XObject PDF로 직렬화
 * - 다운로드 진입점: exportSajuReportPdf
 */
import type { CompatibilityQA, CompatibilityResult, DailyFortuneResult, ElementKey, SajuProfile } from '../shared/types';
import type { ApproachKey } from '../engine/reactionSimulator';
import { ELEMENT_META, ELEMENT_ORDER } from '../engine/manse';
import { chemistryTone } from '../shared/chemistry';
import { josa } from '../shared/korean';
import { REPORT_NOTICE } from '../shared/notices';
import { APPROACH_ART, APPROACH_COLOR, ELEMENT_ART, drawIconArt } from './iconArt';

// #region PDF 1.4 바이너리 직렬화 & 텍스트 줄바꿈 유틸
export interface PdfJpegPage {
  bytes: Uint8Array;
  width: number;
  height: number;
}

function concatChunks(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((acc, c) => acc + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

function encodeAscii(str: string): Uint8Array {
  const buf = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    buf[i] = str.charCodeAt(i) & 0xff;
  }
  return buf;
}

/**
 * 외부 라이브러리 없이 JPEG 이미지 페이지 배열을 표준 PDF 1.4 바이너리로 패키징 (A4 595.28 x 841.89 pt)
 */
export function buildPdfFromJpegPages(pages: PdfJpegPage[]): Uint8Array {
  const pageW = 595.28;
  const pageH = 841.89;
  const objects: Uint8Array[] = [];

  // 1: Catalog, 2: Pages
  const pageObjNums: number[] = [];
  const totalPages = Math.max(1, pages.length);

  // 각 페이지당 3개 객체: Page(N), Image XObject(N+1), Content Stream(N+2)
  for (let i = 0; i < totalPages; i++) {
    pageObjNums.push(3 + i * 3);
  }

  objects.push(encodeAscii(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`));
  objects.push(
    encodeAscii(
      `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${totalPages} >>\nendobj\n`
    )
  );

  pages.forEach((p, idx) => {
    const pageNum = 3 + idx * 3;
    const imgNum = pageNum + 1;
    const contentNum = pageNum + 2;
    const imgName = `/Im${idx + 1}`;

    objects.push(
      encodeAscii(
        `${pageNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << ${imgName} ${imgNum} 0 R >> >> /Contents ${contentNum} 0 R >>\nendobj\n`
      )
    );

    const imgHeader = encodeAscii(
      `${imgNum} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>\nstream\n`
    );
    const imgFooter = encodeAscii(`\nendstream\nendobj\n`);
    objects.push(concatChunks([imgHeader, p.bytes, imgFooter]));

    const streamStr = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n${imgName} Do\nQ\n`;
    const streamBytes = encodeAscii(streamStr);
    objects.push(
      encodeAscii(
        `${contentNum} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n${streamStr}endstream\nendobj\n`
      )
    );
  });

  const header = encodeAscii(`%PDF-1.4\n%\xFF\xFF\xFF\xFF\n`);
  const chunks: Uint8Array[] = [header];
  const offsets: number[] = [0];
  let cursor = header.length;

  for (const obj of objects) {
    offsets.push(cursor);
    chunks.push(obj);
    cursor += obj.length;
  }

  const xrefOffset = cursor;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  chunks.push(encodeAscii(xref + trailer));

  return concatChunks(chunks);
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
  const bin = atob(base64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    arr[i] = bin.charCodeAt(i);
  }
  return arr;
}

/** 한 줄에 다 들어가지 않으면 끝을 …로 줄인다 */
export function fitLine(ctx: CanvasRenderingContext2D, value: string, maxWidth: number, size: number, weight = 500): string {
  ctx.font = font(weight, size);
  if (ctx.measureText(value).width <= maxWidth) return value;
  let cut = value;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  const paragraphs = text.split('\n');
  for (const para of paragraphs) {
    let line = '';
    for (const ch of para) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = ch === ' ' ? '' : ch;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

/** 폭에 맞을 때까지 글자를 줄이고, 최소 크기에서도 넘치면 …로 줄인다 */
function shrinkToFit(ctx: CanvasRenderingContext2D, value: string, maxWidth: number, size: number, minSize: number, weight: number) {
  let s = size;
  ctx.font = font(weight, s);
  while (s > minSize && ctx.measureText(value).width > maxWidth) {
    s -= 2;
    ctx.font = font(weight, s);
  }
  return { value: fitLine(ctx, value, maxWidth, s, weight), size: s };
}
// #endregion

// #region 리포트 디자인 토큰 & Canvas 도형 프리미티브
/* ───────── 리포트 디자인 ─────────
 * 인쇄·화면 열람 모두 편한 라벤더 톤 종이 위에, 제타 퍼플을 포인트로 쓴다.
 * 아이콘은 앱과 같은 스티커 아트(iconArt.ts)를 Canvas로 그린다.
 */
const W = 1240;
const H = 1754;
const M = 88; // 좌우 여백
const FONT = `'Pretendard Variable', Pretendard, 'Malgun Gothic', sans-serif`;
const C = {
  paper: '#FBFAFE',
  card: '#FFFFFF',
  ink: '#1B1830',
  ink2: '#4A4560',
  ink3: '#7C7794',
  line: '#E9E6F2',
  primary: '#6728FF',
  primarySoft: '#F0EAFF',
  champagne: '#C9A56B',
  plus: '#059669',
  plusBg: '#E7F8F0',
  minus: '#E11D48',
  minusBg: '#FDECEF',
};
/** 밝은 종이 위에서 잘 보이도록 금(은색)만 진하게 */
const elColor = (el: ElementKey) => (el === 'metal' ? '#94A3B8' : ELEMENT_META[el].color);
const AXIS_COLORS = { romance: '#FB7185', communication: '#34D399', tension: C.primary, longevity: '#F59E0B' };

function font(weight: number, size: number) {
  return `${weight} ${size}px ${FONT}`;
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, h / 2, w / 2));
}

function text(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  opts: { size: number; weight?: number; color?: string; align?: CanvasTextAlign }
) {
  ctx.font = font(opts.weight ?? 500, opts.size);
  ctx.fillStyle = opts.color ?? C.ink;
  ctx.textAlign = opts.align ?? 'left';
  ctx.fillText(value, x, y);
  ctx.textAlign = 'left';
}

function pill(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, bg: string, fg: string, size = 20, alignRight = false) {
  ctx.font = font(700, size);
  const w = ctx.measureText(label).width + size * 1.2;
  const h = size * 1.75;
  const left = alignRight ? x - w : x;
  rr(ctx, left, y, w, h, h / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  text(ctx, label, left + w / 2, y + h * 0.68, { size, weight: 700, color: fg, align: 'center' });
  return w;
}

function card(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r = 28, fill = C.card) {
  ctx.save();
  ctx.shadowColor = 'rgba(60, 40, 120, 0.08)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 8;
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function sectionTitle(ctx: CanvasRenderingContext2D, title: string, y: number, note?: string) {
  ctx.beginPath();
  ctx.arc(M + 7, y - 10, 7, 0, Math.PI * 2);
  ctx.fillStyle = C.primary;
  ctx.fill();
  text(ctx, title, M + 26, y, { size: 30, weight: 800 });
  if (note) text(ctx, note, W - M, y, { size: 19, color: C.ink3, align: 'right' });
}

/** 인터락 인연 링 로고 (샴페인 × 제타 퍼플) */
function drawLogo(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const s = size / 128;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  rr(ctx, 2, 2, 124, 124, 30);
  ctx.fillStyle = '#1B1830';
  ctx.fill();
  ctx.lineWidth = 10.5;
  const ring = (cx: number, color: string) => {
    ctx.beginPath();
    ctx.arc(cx, 64, 24, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.stroke();
  };
  ring(49, '#EADAC0');
  ring(79, '#8B5CFF');
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 128, 64);
  ctx.clip();
  ring(49, '#EADAC0');
  ctx.restore();
  ctx.restore();
}

interface ReportPage {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  footerNote: string;
}

function footer({ ctx, footerNote }: ReportPage, page: number, total: number) {
  ctx.fillStyle = C.line;
  ctx.fillRect(M, H - 104, W - M * 2, 2);
  text(ctx, fitLine(ctx, footerNote, W - M * 2 - 80, 18), M, H - 62, { size: 18, color: C.ink3 });
  text(ctx, `${page} / ${total}`, W - M, H - 62, { size: 18, weight: 700, color: C.ink3, align: 'right' });
}

function newPage(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H);
  // 상단 라벤더 오로라
  const glow = ctx.createRadialGradient(W * 0.78, 0, 0, W * 0.78, 0, 760);
  glow.addColorStop(0, 'rgba(103, 40, 255, 0.10)');
  glow.addColorStop(1, 'rgba(103, 40, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 760);
  return [canvas, ctx];
}

const SOURCE_NOTE: Record<SajuProfile['source'], string> = {
  user_birth: '입력한 생년월일',
  user_override: '직접 입력한 생일',
  profile_birth: '프로필에 적힌 생일',
  trait_inferred: '설정 키워드로 추정한 기질',
};

interface ReportParams {
  selfName: string;
  selfSaju: SajuProfile;
  partnerName: string;
  partnerSaju: SajuProfile;
  compatibility: CompatibilityResult;
  daily?: DailyFortuneResult | null;
  bestLine?: { approach: ApproachKey; label: string; line: string; affinityDelta: number } | null;
}

/** 유의사항 상자 (보험 안내문의 '꼭 알아 두세요'처럼 번호 붙인 짧은 문장) */
const NOTICE_NUMS = ['①', '②', '③', '④', '⑤', '⑥'];
function layoutNotice(ctx: CanvasRenderingContext2D) {
  ctx.font = font(400, 16);
  const textW = W - M * 2 - 92;
  const items = REPORT_NOTICE.map((t) => wrapLines(ctx, t, textW));
  const lineH = 24;
  const height = 60 + items.reduce((n, lines) => n + lines.length * lineH + 4, 0);
  return { items, lineH, height };
}

function drawNotice(ctx: CanvasRenderingContext2D, n: ReturnType<typeof layoutNotice>, top: number) {
  rr(ctx, M, top, W - M * 2, n.height, 22);
  ctx.fillStyle = '#F4F2FA';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = C.line;
  ctx.stroke();
  text(ctx, '꼭 알아 두세요', M + 30, top + 38, { size: 18, weight: 800, color: C.ink2 });
  let y = top + 68;
  n.items.forEach((lines, i) => {
    text(ctx, NOTICE_NUMS[i], M + 30, y, { size: 16, weight: 700, color: C.primary });
    lines.forEach((l, j) => text(ctx, l, M + 58, y + j * n.lineH, { size: 16, color: C.ink2 }));
    y += lines.length * n.lineH + 4;
  });
}
// #endregion

// #region 페이지별 렌더러 & 다운로드 진입점 (exportSajuReportPdf)
function renderReportPage1(p: ReportParams): ReportPage & { noticePlaced: boolean } {
  const [canvas, ctx] = newPage();
  const { selfName, selfSaju, partnerName, partnerSaju, compatibility } = p;

  // 머리
  drawLogo(ctx, M, 72, 56);
  text(ctx, 'ZETA FATE', M + 74, 100, { size: 22, weight: 800, color: C.primary });
  text(ctx, '사주 궁합 리포트', M + 74, 124, { size: 17, color: C.ink3 });
  text(ctx, p.daily?.dateLabel ?? '', W - M, 108, { size: 19, weight: 600, color: C.ink3, align: 'right' });

  const title = shrinkToFit(ctx, `${selfName} × ${partnerName}`, W - M * 2, 62, 36, 800);
  text(ctx, title.value, M, 236, { size: title.size, weight: 800 });
  ctx.font = font(500, 27);
  wrapLines(ctx, compatibility.headline, W - M * 2)
    .slice(0, 2)
    .forEach((l, i) => text(ctx, l, M, 290 + i * 38, { size: 27, color: C.ink2 }));

  // 히어로: 점수 링 + 관계 요약 + 두 사람
  const heroY = 350;
  const heroH = 420;
  card(ctx, M, heroY, W - M * 2, heroH, 36);
  const cx = M + 210;
  const cy = heroY + heroH / 2;
  const R = 138;
  ctx.lineCap = 'round';
  ctx.lineWidth = 26;
  ctx.strokeStyle = C.primarySoft;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();
  const grad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  grad.addColorStop(0, '#A78BFA');
  grad.addColorStop(1, C.primary);
  ctx.strokeStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * compatibility.score) / 100);
  ctx.stroke();
  text(ctx, String(compatibility.score), cx, cy + 22, { size: 104, weight: 800, align: 'center' });
  text(ctx, '/ 100', cx, cy + 66, { size: 22, weight: 600, color: C.ink3, align: 'center' });

  const rx = M + 430;
  pill(ctx, compatibility.grade, rx, heroY + 56, C.primarySoft, C.primary, 22);
  const heroTextW = W - M - 28 - rx;
  const relation = shrinkToFit(ctx, compatibility.plainRelationType, heroTextW, 34, 24, 800);
  text(ctx, relation.value, rx, heroY + 142, { size: relation.size, weight: 800 });
  text(ctx, fitLine(ctx, compatibility.relationType, heroTextW, 21), rx, heroY + 182, { size: 21, color: C.ink3 });

  const person = (name: string, saju: SajuProfile, y: number) => {
    const el = saju.dayMaster.stemElement;
    rr(ctx, rx, y, 76, 76, 22);
    ctx.fillStyle = `${elColor(el)}22`;
    ctx.fill();
    drawIconArt(ctx, ELEMENT_ART[el], rx + 8, y + 8, 60, elColor(el));
    text(ctx, fitLine(ctx, name, heroTextW - 96, 25, 800), rx + 96, y + 34, { size: 25, weight: 800 });
    text(
      ctx,
      `${ELEMENT_META[el].plainName} · ${saju.dayMaster.stem}${saju.dayMaster.branch}(${saju.dayMaster.stemHanja}${saju.dayMaster.branchHanja})일주`,
      rx + 96,
      y + 66,
      { size: 20, color: C.ink2 }
    );
  };
  person(selfName, selfSaju, heroY + 220);
  person(partnerName, partnerSaju, heroY + 316);

  // 세부 지표 2×2
  let y = heroY + heroH + 92;
  sectionTitle(ctx, '세부 궁합', y);
  y += 30;
  const axes = [
    { label: '설렘', val: compatibility.subScores.romance, color: AXIS_COLORS.romance },
    { label: '대화 호흡', val: compatibility.subScores.communication, color: AXIS_COLORS.communication },
    { label: '긴장·텐션', val: compatibility.subScores.tension, color: AXIS_COLORS.tension },
    { label: '지속력', val: compatibility.subScores.longevity, color: AXIS_COLORS.longevity },
  ];
  const colW = (W - M * 2 - 24) / 2;
  axes.forEach((ax, i) => {
    const bx = M + (i % 2) * (colW + 24);
    const by = y + Math.floor(i / 2) * 104;
    card(ctx, bx, by, colW, 88, 22);
    text(ctx, ax.label, bx + 28, by + 40, { size: 22, weight: 700, color: C.ink2 });
    text(ctx, String(ax.val), bx + colW - 28, by + 42, { size: 28, weight: 800, align: 'right' });
    rr(ctx, bx + 28, by + 58, colW - 56, 12, 6);
    ctx.fillStyle = '#F1EFF7';
    ctx.fill();
    rr(ctx, bx + 28, by + 58, ((colW - 56) * ax.val) / 100, 12, 6);
    ctx.fillStyle = ax.color;
    ctx.fill();
  });

  // 점수 근거
  y += 208 + 74;
  sectionTitle(ctx, '점수가 이렇게 나왔어요', y, '평궁합 50점에서 더하고 뺀 내역');
  y += 30;
  const rows = compatibility.scoreBreakdown;
  // 이유가 많으면 줄 높이를 줄여 꼬리말 위에서 끝내고, 두 줄이 안 들어가면 이름과 설명을 한 줄에 둔다
  const rowH = Math.min(74, Math.floor((H - 128 - y - 16) / rows.length));
  const twoLines = rowH >= 62;
  card(ctx, M, y, W - M * 2, rows.length * rowH + 16, 28);
  rows.forEach((row, idx) => {
    const ry = y + 8 + idx * rowH;
    if (idx > 0) {
      ctx.fillStyle = C.line;
      ctx.fillRect(M + 28, ry, W - M * 2 - 56, 1.5);
    }
    const labelY = twoLines ? ry + rowH * 0.43 : ry + rowH / 2 + 8;
    text(ctx, row.label, M + 32, labelY, { size: 22, weight: 700 });
    ctx.font = font(700, 22);
    const reasonX = twoLines ? M + 32 : M + 48 + ctx.measureText(row.label).width;
    const reason = fitLine(ctx, row.reason, W - M - 128 - reasonX, 18);
    text(ctx, reason, reasonX, twoLines ? ry + rowH * 0.78 : labelY, { size: 18, color: C.ink3 });
    const isBase = idx === 0;
    const label = isBase ? `평 ${row.delta}` : row.delta > 0 ? `+${row.delta}` : `${row.delta}`;
    pill(
      ctx,
      label,
      W - M - 28,
      ry + rowH / 2 - 19,
      isBase ? '#F1EFF7' : row.delta > 0 ? C.plusBg : C.minusBg,
      isBase ? C.ink2 : row.delta > 0 ? C.plus : C.minus,
      20,
      true
    );
  });

  // 서로에게 어떤 존재인지 (십신) — 근거 표가 짧아 남는 공간이 있을 때만
  y += rows.length * rowH + 16 + 40;

  // 유의사항: 1쪽 아래에 자리가 있으면 여기, 없으면 2쪽 맨 아래
  const notice = layoutNotice(ctx);
  const noticeTop = H - 124 - notice.height;
  const noticePlaced = y <= noticeTop;
  if (noticePlaced) drawNotice(ctx, notice, noticeTop);
  const bottomLimit = noticePlaced ? noticeTop - 24 : H - 128;

  const roleH = 128;
  if (y + roleH < bottomLimit) {
    const roles = [
      { who: `${josa(partnerName, '은/는')} 나에게`, god: compatibility.tenGodToPartner, el: partnerSaju.dayMaster.stemElement },
      { who: `나는 ${partnerName}에게`, god: compatibility.tenGodToSelf, el: selfSaju.dayMaster.stemElement },
    ];
    roles.forEach((r, i) => {
      const bx = M + i * (colW + 24);
      card(ctx, bx, y, colW, roleH, 26, C.primarySoft);
      drawIconArt(ctx, ELEMENT_ART[r.el], bx + 24, y + 24, 52, elColor(r.el));
      text(ctx, fitLine(ctx, r.who, colW - 116, 19), bx + 92, y + 44, { size: 19, color: C.ink3 });
      text(ctx, r.god.roleTitle, bx + 92, y + 78, { size: 24, weight: 800 });
      text(ctx, `${r.god.name}(${r.god.hanja})`, bx + 92, y + 108, { size: 18, color: C.ink2 });
    });
  }

  return {
    canvas,
    ctx,
    noticePlaced,
    footerNote: `재미로 보는 사주 해석이에요 · ${partnerName}: ${SOURCE_NOTE[partnerSaju.source]} 기준 · 제타 인연록`,
  };
}

/** 답변을 자르지 않고 bottom까지 들어가는 만큼만 그린 뒤, 남은 항목을 돌려준다 */
function drawQa(ctx: CanvasRenderingContext2D, items: CompatibilityQA[], top: number, bottom: number): CompatibilityQA[] {
  let y = top;
  for (const [i, qa] of items.entries()) {
    ctx.font = font(400, 21);
    const ans = wrapLines(ctx, qa.answer, W - M * 2 - 70);
    const need = 64 + ans.length * 32;
    if (y + need > bottom) return items.slice(i);
    ctx.beginPath();
    ctx.arc(M + 18, y + 38, 18, 0, Math.PI * 2);
    ctx.fillStyle = C.primary;
    ctx.fill();
    text(ctx, 'Q', M + 18, y + 45, { size: 19, weight: 800, color: '#FFFFFF', align: 'center' });
    const question = shrinkToFit(ctx, qa.question, W - M * 2 - 52, 23, 16, 700);
    text(ctx, question.value, M + 52, y + 46, { size: question.size, weight: 700 });
    ans.forEach((l, j) => text(ctx, l, M + 52, y + 84 + j * 32, { size: 21, color: C.ink2 }));
    y += need + 8;
  }
  return [];
}

function drawPageHeader(ctx: CanvasRenderingContext2D, { selfName, partnerName }: ReportParams) {
  drawLogo(ctx, M, 64, 44);
  text(ctx, fitLine(ctx, `${selfName} × ${partnerName}`, W - M * 2 - 260, 24, 800), M + 60, 96, { size: 24, weight: 800 });
  text(ctx, '사주 궁합 리포트', W - M, 96, { size: 19, color: C.ink3, align: 'right' });
}

const LAST_FOOTER = 'zeta-ai.io · 제타 인연록 (Zeta Fate) · 결과는 같은 날 같은 입력이면 항상 같아요';

/** 2쪽에 다 들어가지 않은 Q&A를 이어 싣는 쪽 */
function renderQaPage(p: ReportParams, items: CompatibilityQA[]): ReportPage {
  const [canvas, ctx] = newPage();
  drawPageHeader(ctx, p);
  sectionTitle(ctx, '궁합 Q&A (이어서)', 196);
  drawQa(ctx, items, 218, H - 128);
  return { canvas, ctx, footerNote: LAST_FOOTER };
}

function renderReportPage2(p: ReportParams, withNotice: boolean): ReportPage & { restQa: CompatibilityQA[] } {
  const [canvas, ctx] = newPage();
  const { selfName, selfSaju, partnerName, partnerSaju, compatibility, daily, bestLine } = p;

  drawPageHeader(ctx, p);

  // 오행 비교: 가운데 스티커, 왼쪽은 나, 오른쪽은 상대
  let y = 196;
  sectionTitle(ctx, '오행 밸런스', y, fitLine(ctx, `${selfName}  ←  기운 개수  →  ${partnerName}`, W - M * 2 - 240, 19));
  y += 30;
  const rowH = 70;
  card(ctx, M, y, W - M * 2, ELEMENT_ORDER.length * rowH + 28, 28);
  const mid = W / 2;
  const maxBar = 330;
  const maxCount = Math.max(3, ...ELEMENT_ORDER.map((el) => Math.max(selfSaju.elementCounts[el], partnerSaju.elementCounts[el])));
  ELEMENT_ORDER.forEach((el, i) => {
    const ry = y + 14 + i * rowH;
    const color = elColor(el);
    const u = selfSaju.elementCounts[el];
    const c = partnerSaju.elementCounts[el];
    drawIconArt(ctx, ELEMENT_ART[el], mid - 92, ry + 12, 44, color);
    text(ctx, ELEMENT_META[el].plainName.split(' · ')[0], mid - 40, ry + 44, { size: 21, weight: 700 });
    const lw = (maxBar * u) / maxCount;
    const cw = (maxBar * c) / maxCount;
    rr(ctx, mid - 120 - maxBar, ry + 26, maxBar, 16, 8);
    ctx.fillStyle = '#F1EFF7';
    ctx.fill();
    rr(ctx, mid + 60, ry + 26, maxBar, 16, 8);
    ctx.fill();
    if (lw > 0) {
      rr(ctx, mid - 120 - lw, ry + 26, lw, 16, 8);
      ctx.fillStyle = '#A78BFA';
      ctx.fill();
    }
    if (cw > 0) {
      rr(ctx, mid + 60, ry + 26, cw, 16, 8);
      ctx.fillStyle = color;
      ctx.fill();
    }
    text(ctx, String(u), mid - 140 - maxBar, ry + 42, { size: 22, weight: 800, align: 'right' });
    text(ctx, String(c), mid + 80 + maxBar, ry + 42, { size: 22, weight: 800 });
  });
  y += ELEMENT_ORDER.length * rowH + 28 + 64;

  // 바로 써먹는 한마디
  if (bestLine) {
    sectionTitle(ctx, '지금 가장 잘 먹히는 한마디', y);
    y += 30;
    ctx.font = font(500, 24);
    const lines = wrapLines(ctx, bestLine.line, W - M * 2 - 160).slice(0, 4);
    const h = 96 + lines.length * 38;
    card(ctx, M, y, W - M * 2, h, 28, C.primarySoft);
    rr(ctx, M + 28, y + 28, 84, 84, 24);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    drawIconArt(ctx, APPROACH_ART[bestLine.approach], M + 40, y + 40, 60, APPROACH_COLOR[bestLine.approach], {
      lineColor: C.ink2,
    });
    text(ctx, bestLine.label, M + 136, y + 58, { size: 24, weight: 800, color: C.primary });
    pill(ctx, `호감 +${bestLine.affinityDelta}`, W - M - 28, y + 30, C.plusBg, C.plus, 19, true);
    lines.forEach((l, i) => text(ctx, l, M + 136, y + 100 + i * 38, { size: 24, color: C.ink }));
    y += h + 64;
  }

  // Q&A (오늘의 케미 카드는 페이지 아래에 고정)
  const DAILY_CARD_H = 210;
  // 맨 아래 유의사항 상자 → 그 위에 오늘의 케미 → 남는 공간에 Q&A
  const notice = layoutNotice(ctx);
  const NOTICE_TOP = withNotice ? H - 124 - notice.height : H - 84;
  const DAILY_TITLE_Y = NOTICE_TOP - 40 - DAILY_CARD_H - 30;
  sectionTitle(ctx, '궁합 Q&A', y);
  y += 22;
  const restQa = drawQa(ctx, compatibility.qaItems, y, daily ? DAILY_TITLE_Y - 40 : NOTICE_TOP - 40);

  // 오늘의 케미
  if (daily) {
    y = DAILY_TITLE_Y;
    const tone = chemistryTone(daily.conditionTemp);
    sectionTitle(ctx, `오늘의 운세 · ${daily.dateLabel}`, y);
    y += 30;
    const h = DAILY_CARD_H;
    {
      card(ctx, M, y, W - M * 2, h, 28);
      text(ctx, '케미 온도', M + 32, y + 50, { size: 20, weight: 700, color: C.ink3 });
      text(ctx, `${daily.conditionTemp}°`, M + 32, y + 122, { size: 72, weight: 800, color: tone.hex });
      text(ctx, tone.label, M + 40 + ctx.measureText(`${daily.conditionTemp}°`).width, y + 120, {
        size: 24,
        weight: 800,
        color: tone.hex,
      });
      // 온도계
      const gx = M + 32;
      const gw = 300;
      const g = ctx.createLinearGradient(gx, 0, gx + gw, 0);
      g.addColorStop(0, '#0EA5E9');
      g.addColorStop(0.45, '#F59E0B');
      g.addColorStop(0.7, '#F97316');
      g.addColorStop(1, '#F43F5E');
      rr(ctx, gx, y + 152, gw, 10, 5);
      ctx.fillStyle = g;
      ctx.fill();
      const mx = gx + gw * Math.min(1, Math.max(0, (daily.conditionTemp - 20) / 80));
      rr(ctx, mx - 4, y + 144, 8, 26, 4);
      ctx.fillStyle = C.ink;
      ctx.fill();

      const tx = M + 420;
      const maxW = W - M - 28 - tx; // 카드 오른쪽 안쪽 여백까지
      // 긴 캐릭터 이름이 들어가도 카드 밖으로 넘치지 않게 한 줄에 맞춰 줄인다
      const fit = (value: string, size: number, weight = 500) => fitLine(ctx, value, maxW, size, weight);
      text(ctx, fit(daily.relationKeyword, 25, 800), tx, y + 50, { size: 25, weight: 800 });
      text(ctx, fit(`나의 오늘  ${daily.luck.myTitle} (${daily.luck.myTenGod})`, 20), tx, y + 88, { size: 20, color: C.ink2 });
      text(ctx, fit(`잘 먹히는 포인트  ${daily.goodKeywords.join(' · ')}`, 20), tx, y + 122, { size: 20, color: C.plus });
      text(ctx, fit(`피할 태도  ${daily.avoidAction}`, 20), tx, y + 156, { size: 20, color: C.minus });
      text(ctx, fit(`설렘 ${daily.loveScore} · 대화 ${daily.talkScore} · 반전 ${daily.twistScore}  ·  일진 ${daily.todayPillar.label}`, 18), tx, y + 188, {
        size: 18,
        color: C.ink3,
      });
    }
  }

  if (withNotice) drawNotice(ctx, notice, NOTICE_TOP);
  return { canvas, ctx, restQa, footerNote: LAST_FOOTER };
}

export async function exportSajuReportPdf(params: ReportParams): Promise<void> {
  // 리포트 글꼴이 아직 로드 전이면 기다린다 (Canvas는 미로드 글꼴을 대체 글꼴로 그려 버림)
  try {
    await document.fonts?.load(font(800, 40));
    await document.fonts?.ready;
  } catch {
    /* 글꼴 API 미지원: 대체 글꼴로 진행 */
  }
  const page1 = renderReportPage1(params);
  const page2 = renderReportPage2(params, !page1.noticePlaced);
  const pages: ReportPage[] = [page1, page2];
  if (page2.restQa.length) pages.push(renderQaPage(params, page2.restQa));
  // 전체 쪽수는 다 그려 봐야 알 수 있어 꼬리말은 마지막에 넣는다
  pages.forEach((page, i) => footer(page, i + 1, pages.length));
  const pdfBytes = buildPdfFromJpegPages(
    pages.map(({ canvas }) => ({ bytes: dataUrlToBytes(canvas.toDataURL('image/jpeg', 0.93)), width: W, height: H }))
  );
  const copy = new Uint8Array(pdfBytes.length);
  copy.set(pdfBytes);
  const blob = new Blob([copy.buffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `zeta-fate-report-${params.partnerName.replace(/[^\w가-힣]/g, '_')}.pdf`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}
// #endregion
