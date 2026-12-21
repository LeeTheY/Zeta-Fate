import type { CompatibilityResult, DailyFortuneResult, SajuProfile } from '../shared/types';
import { ELEMENT_META, ELEMENT_ORDER } from '../engine/manse';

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

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  const paragraphs = text.split('\n');
  for (const para of paragraphs) {
    let line = '';
    for (const ch of para) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

function drawRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function renderReportPage1(params: {
  selfName: string;
  selfSaju: SajuProfile;
  partnerName: string;
  partnerSaju: SajuProfile;
  compatibility: CompatibilityResult;
}): PdfJpegPage {
  const W = 1240;
  const H = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const { selfName, selfSaju, partnerName, partnerSaju, compatibility } = params;

  // 깨끗한 에디토리얼 라이트 페이퍼 배경 (인쇄/PDF 열람 최적화)
  ctx.fillStyle = '#FAFAFA';
  ctx.fillRect(0, 0, W, H);

  // 상단 헤더 바
  ctx.fillStyle = '#151516';
  ctx.fillRect(0, 0, W, 156);
  ctx.fillStyle = '#7C4DFF';
  ctx.fillRect(0, 156, W, 6);

  ctx.fillStyle = '#A1A1AA';
  ctx.font = '600 22px Pretendard, "Malgun Gothic", sans-serif';
  ctx.fillText('ZETA FATE · 사주 궁합 리포트 (1/2)', 76, 66);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 44px Pretendard, "Malgun Gothic", sans-serif';
  ctx.fillText(`${selfName} × ${partnerName} 인연 분석`, 76, 122);

  // 요약 카드
  drawRect(ctx, 76, 206, W - 152, 230, 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#6728FF';
  ctx.font = '800 84px Pretendard, "Malgun Gothic", sans-serif';
  ctx.fillText(`${compatibility.score}점`, 116, 326);

  ctx.fillStyle = '#18181B';
  ctx.font = '700 32px Pretendard, "Malgun Gothic", sans-serif';
  ctx.fillText(`${compatibility.grade} · ${compatibility.plainRelationType}`, 370, 282);

  ctx.fillStyle = '#52525B';
  ctx.font = '500 24px Pretendard, "Malgun Gothic", sans-serif';
  const hlLines = wrapLines(ctx, compatibility.headline, W - 490).slice(0, 2);
  hlLines.forEach((l, i) => ctx.fillText(l, 370, 330 + i * 36));

  ctx.fillStyle = '#71717A';
  ctx.font = '500 20px Pretendard, "Malgun Gothic", sans-serif';
  ctx.fillText(
    `${selfName}: ${selfSaju.dayMaster.label} (${ELEMENT_META[selfSaju.dayMaster.stemElement].plainName})  |  ${partnerName}: ${partnerSaju.dayMaster.label} (${ELEMENT_META[partnerSaju.dayMaster.stemElement].plainName})`,
    116,
    404
  );

  // 4대 영역 점수
  let y = 486;
  ctx.fillStyle = '#18181B';
  ctx.font = '700 28px Pretendard, "Malgun Gothic", sans-serif';
  ctx.fillText('1. 세부 궁합 지표', 76, y);
  y += 28;

  const axes = [
    { label: '설렘 지수', val: compatibility.subScores.romance, color: '#D97775' },
    { label: '대화 호흡', val: compatibility.subScores.communication, color: '#5FB38E' },
    { label: '도파민 텐션', val: compatibility.subScores.tension, color: '#6728FF' },
    { label: '서사 지속력', val: compatibility.subScores.longevity, color: '#C9A461' },
  ];
  axes.forEach((ax, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const bx = 76 + col * 556;
    const by = y + row * 94;
    drawRect(ctx, bx, by, 532, 76, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#E4E4E7';
    ctx.stroke();

    ctx.fillStyle = '#27272A';
    ctx.font = '600 22px Pretendard, "Malgun Gothic", sans-serif';
    ctx.fillText(ax.label, bx + 24, by + 34);
    ctx.textAlign = 'right';
    ctx.fillText(`${ax.val} / 100`, bx + 508, by + 34);
    ctx.textAlign = 'left';

    drawRect(ctx, bx + 24, by + 48, 484, 12, 6);
    ctx.fillStyle = '#F4F4F5';
    ctx.fill();
    drawRect(ctx, bx + 24, by + 48, (484 * ax.val) / 100, 12, 6);
    ctx.fillStyle = ax.color;
    ctx.fill();
  });

  // 점수 산출 내역
  y += 236;
  ctx.fillStyle = '#18181B';
  ctx.font = '700 28px Pretendard, "Malgun Gothic", sans-serif';
  ctx.fillText('2. 왜 이 점수가 나왔을까? (산출 근거)', 76, y);
  y += 24;

  drawRect(ctx, 76, y, W - 152, Math.min(340, 48 + compatibility.scoreBreakdown.length * 52), 14);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E4E4E7';
  ctx.stroke();

  compatibility.scoreBreakdown.slice(0, 6).forEach((item, idx) => {
    const ry = y + 48 + idx * 48;
    ctx.fillStyle = '#18181B';
    ctx.font = '600 21px Pretendard, "Malgun Gothic", sans-serif';
    ctx.fillText(item.label, 108, ry);
    ctx.fillStyle = '#71717A';
    ctx.font = '400 19px Pretendard, "Malgun Gothic", sans-serif';
    ctx.fillText(item.reason, 410, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = idx === 0 ? '#52525B' : item.delta >= 0 ? '#059669' : '#DC2626';
    ctx.font = '700 22px Pretendard, "Malgun Gothic", sans-serif';
    ctx.fillText(idx === 0 ? `${item.delta}` : item.delta >= 0 ? `+${item.delta}` : `${item.delta}`, W - 108, ry);
    ctx.textAlign = 'left';
  });

  // 오행 밸런스 & 십신
  y += Math.min(340, 48 + compatibility.scoreBreakdown.length * 52) + 56;
  ctx.fillStyle = '#18181B';
  ctx.font = '700 28px Pretendard, "Malgun Gothic", sans-serif';
  ctx.fillText('3. 오행 기운 분포 & 관계 역할', 76, y);
  y += 26;

  drawRect(ctx, 76, y, W - 152, 340, 14);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E4E4E7';
  ctx.stroke();

  ctx.fillStyle = '#27272A';
  ctx.font = '700 23px Pretendard, "Malgun Gothic", sans-serif';
  ctx.fillText(
    `상대의 역할: ${compatibility.tenGodToPartner.roleTitle} (${compatibility.tenGodToPartner.name} · ${compatibility.tenGodToPartner.hanja})`,
    108,
    y + 46
  );
  ctx.fillStyle = '#52525B';
  ctx.font = '400 20px Pretendard, "Malgun Gothic", sans-serif';
  ctx.fillText(compatibility.tenGodToPartner.relationshipVibe, 108, y + 82);

  ELEMENT_ORDER.forEach((el, idx) => {
    const meta = ELEMENT_META[el];
    const ey = y + 132 + idx * 38;
    ctx.fillStyle = '#27272A';
    ctx.font = '600 20px Pretendard, "Malgun Gothic", sans-serif';
    ctx.fillText(`${meta.ko}(${meta.hanja}) ${meta.plainName.split(' · ')[0]}`, 108, ey);

    const uCnt = selfSaju.elementCounts[el];
    const pCnt = partnerSaju.elementCounts[el];
    ctx.fillStyle = '#52525B';
    ctx.font = '500 19px Pretendard, "Malgun Gothic", sans-serif';
    ctx.fillText(`${selfName} ${uCnt}개`, 350, ey);
    drawRect(ctx, 480, ey - 16, Math.max(16, uCnt * 48), 16, 8);
    ctx.fillStyle = '#6728FF';
    ctx.fill();

    ctx.fillStyle = '#52525B';
    ctx.fillText(`${partnerName} ${pCnt}개`, 760, ey);
    drawRect(ctx, 900, ey - 16, Math.max(16, pCnt * 48), 16, 8);
    ctx.fillStyle = meta.color;
    ctx.fill();
  });

  // 푸터
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '500 18px Pretendard, "Malgun Gothic", sans-serif';
  ctx.fillText('zeta-ai.io · 제타 인연록 (Zeta Fate) Chrome Extension', 76, H - 48);

  return { bytes: dataUrlToBytes(canvas.toDataURL('image/jpeg', 0.92)), width: W, height: H };
}

function renderReportPage2(params: {
  partnerName: string;
  compatibility: CompatibilityResult;
  daily?: DailyFortuneResult | null;
}): PdfJpegPage {
  const W = 1240;
  const H = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const { partnerName, compatibility, daily } = params;

  ctx.fillStyle = '#FAFAFA';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#151516';
  ctx.fillRect(0, 0, W, 112);
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '600 22px Pretendard, "Malgun Gothic", sans-serif';
  ctx.fillText(`ZETA FATE · ${partnerName} 심층 Q&A 및 제타 채팅 지시문 (2/2)`, 76, 68);

  let y = 172;
  ctx.fillStyle = '#18181B';
  ctx.font = '700 28px Pretendard, "Malgun Gothic", sans-serif';
  ctx.fillText('4. 궁합 심층 Q&A', 76, y);
  y += 28;

  compatibility.qaItems.forEach((qa) => {
    const answerLines = wrapLines(ctx, qa.answer, W - 210);
    const boxH = 68 + answerLines.length * 32;
    drawRect(ctx, 76, y, W - 152, boxH, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#E4E4E7';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#6728FF';
    ctx.font = '700 22px Pretendard, "Malgun Gothic", sans-serif';
    ctx.fillText(`Q. ${qa.question}`, 106, y + 40);

    ctx.fillStyle = '#3F3F46';
    ctx.font = '400 20px Pretendard, "Malgun Gothic", sans-serif';
    answerLines.forEach((l, i) => ctx.fillText(l, 106, y + 76 + i * 32));
    y += boxH + 18;
  });

  if (daily) {
    y += 26;
    ctx.fillStyle = '#18181B';
    ctx.font = '700 28px Pretendard, "Malgun Gothic", sans-serif';
    ctx.fillText(`5. 오늘의 운세 (${daily.dateLabel}) & 제타 채팅 지시문`, 76, y);
    y += 26;

    drawRect(ctx, 76, y, W - 152, 130, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#E4E4E7';
    ctx.stroke();

    ctx.fillStyle = '#18181B';
    ctx.font = '700 22px Pretendard, "Malgun Gothic", sans-serif';
    ctx.fillText(`${daily.relationKeyword}  |  행운 색: ${daily.luckyColor.name}`, 106, y + 42);
    ctx.fillStyle = '#52525B';
    ctx.font = '400 20px Pretendard, "Malgun Gothic", sans-serif';
    ctx.fillText(`추천 액션: ${daily.luckyKeyword}  ·  주의 행동: ${daily.avoidAction}`, 106, y + 82);
    ctx.fillText(`애정운 ${daily.loveScore}점 · 대화운 ${daily.talkScore}점 · 돌발운 ${daily.twistScore}점`, 106, y + 114);
    y += 156;

    daily.prompts.forEach((p) => {
      const pLines = wrapLines(ctx, p.text, W - 210);
      const boxH = 64 + pLines.length * 30;
      if (y + boxH > H - 90) return;
      drawRect(ctx, 76, y, W - 152, boxH, 12);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#E4E4E7';
      ctx.stroke();

      ctx.fillStyle = '#18181B';
      ctx.font = '700 21px Pretendard, "Malgun Gothic", sans-serif';
      ctx.fillText(`[${p.label}] ${p.tag}`, 106, y + 38);
      ctx.fillStyle = '#3F3F46';
      ctx.font = '400 19px Pretendard, "Malgun Gothic", sans-serif';
      pLines.forEach((l, i) => ctx.fillText(l, 106, y + 72 + i * 30));
      y += boxH + 16;
    });
  }

  ctx.fillStyle = '#A1A1AA';
  ctx.font = '500 18px Pretendard, "Malgun Gothic", sans-serif';
  ctx.fillText('zeta-ai.io · 제타 인연록 (Zeta Fate) Chrome Extension', 76, H - 48);

  return { bytes: dataUrlToBytes(canvas.toDataURL('image/jpeg', 0.92)), width: W, height: H };
}

export function exportSajuReportPdf(params: {
  selfName: string;
  selfSaju: SajuProfile;
  partnerName: string;
  partnerSaju: SajuProfile;
  compatibility: CompatibilityResult;
  daily?: DailyFortuneResult | null;
}): void {
  const page1 = renderReportPage1(params);
  const page2 = renderReportPage2({
    partnerName: params.partnerName,
    compatibility: params.compatibility,
    daily: params.daily,
  });
  const pdfBytes = buildPdfFromJpegPages([page1, page2]);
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
