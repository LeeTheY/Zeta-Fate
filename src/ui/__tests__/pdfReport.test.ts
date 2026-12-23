// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { calculateSajuFromBirth } from '../../engine/manse';
import { evaluateCompatibility } from '../../engine/compatibility';
import { generateDailyFortune } from '../../engine/promptGenerator';
import type { ScoreBreakdownItem } from '../../shared/types';
import { exportSajuReportPdf } from '../pdfExporter';

const PAGE_W = 1240;
const MARGIN = 88;
type Drawn = { text: string; x: number; y: number; width: number; align: string };
let drawn: Drawn[];
let pdf: Blob;

beforeEach(() => {
  drawn = [];
  const sizeOf = (font: string) => Number(font.match(/(\d+)px/)?.[1] ?? 10);
  const widthOf = (text: string, font: string) => [...text].length * sizeOf(font) * 0.9;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => {
    const state: Record<string, unknown> = { font: '10px x', textAlign: 'left' };
    return new Proxy(state, {
      get: (t, k: string) => {
        if (k in t) return t[k];
        if (k === 'measureText') return (s: string) => ({ width: widthOf(s, t.font as string) });
        if (k === 'fillText') return (text: string, x: number, y: number) => drawn.push({ text, x, y, width: widthOf(text, t.font as string), align: t.textAlign as string });
        if (k.startsWith('create')) return () => ({ addColorStop: () => {} });
        return () => {};
      },
    });
  }) as never);
  vi.stubGlobal('Path2D', class {});
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;base64,/9j/2Q==');
  vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => ((pdf = b as Blob), 'blob:x'));
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function exportFor(partnerName: string, extraReasons: ScoreBreakdownItem[] = []) {
  const selfSaju = calculateSajuFromBirth({ year: 1997, month: 7, day: 7, source: 'user_birth' });
  const partnerSaju = calculateSajuFromBirth({ year: 1998, month: 3, day: 5, source: 'profile_birth' });
  const compatibility = evaluateCompatibility(selfSaju, partnerSaju, partnerName, { selfName: '테스트사용자이름' });
  compatibility.scoreBreakdown.push(...extraReasons);
  const daily = generateDailyFortune({ user: selfSaju, character: partnerSaju, characterName: partnerName });
  await exportSajuReportPdf({
    selfName: '테스트사용자이름', selfSaju, partnerName, partnerSaju, compatibility, daily,
    bestLine: { approach: 'warm', label: '다정하게 챙기기', line: '*우산을 씌워 준다.* "어깨 다 젖잖아요."'.repeat(3), affinityDelta: 8 },
  });
  return compatibility;
}

it('앱에 보이는 Q&A 네 개를 답변 끝까지 모두 담고, 쪽 번호가 실제 쪽수와 맞는다', async () => {
  const { qaItems } = await exportFor('루시안');
  const all = drawn.map((d) => d.text).join('').replace(/\s/g, '');
  for (const qa of qaItems) {
    expect(all).toContain(qa.question.replace(/\s/g, ''));
    expect(all).toContain(qa.answer.replace(/\s/g, ''));
  }
  const pages = Number((await pdf.text()).match(/\/Count (\d+)/)![1]);
  for (let i = 1; i <= pages; i++) expect(drawn.some((d) => d.text === `${i} / ${pages}`)).toBe(true);
});

it('점수 이유가 가장 많은 9개여도 빠짐없이, 꼬리말과 겹치지 않게 담는다', async () => {
  const extra = Array.from({ length: 9 }, (_, i) => ({ label: `추가 이유 ${i}`, delta: 3, reason: `설명 ${i}` }));
  const base = (await exportFor('루시안')).scoreBreakdown.length;
  drawn = [];
  await exportFor('루시안', extra.slice(base));
  for (const { label, reason } of extra.slice(base)) {
    for (const t of [label, reason]) {
      const found = drawn.find((d) => d.text === t);
      expect(found, t).toBeDefined();
      expect(found!.y).toBeLessThan(1754 - 110);
    }
  }
});

it('긴 캐릭터 이름도 종이 밖으로 나가지 않는다', async () => {
  await exportFor('블라디미르 알렉산드로비치 폰 에버블룸 황태자 전하');
  const over = drawn.filter((d) => d.align === 'left' && d.x >= MARGIN && d.x + d.width > PAGE_W - MARGIN + 1);
  expect(over.map((d) => d.text)).toEqual([]);
});
