// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ZetaPlotContext } from '../../shared/types';

const setURL = (url: string) => (window as unknown as { happyDOM: { setURL(u: string): void } }).happyDOM.setURL(url);
const render = (title: string, name: string) => {
  document.body.innerHTML = `<main><div data-sentry-component="PlotBasic"><span class="title1">${title}</span></div>
    <div data-sentry-component="PlotCharacter"><div class="heading2">${name}</div><p>${name}의 설명</p></div></main>`;
};
const renderRoom = (title: string) => {
  document.body.innerHTML = `<div data-testid="chat-header-profile"><span>${title}</span></div>`;
};

let sent: ZetaPlotContext[];
let request: () => ZetaPlotContext | null;

beforeEach(async () => {
  vi.useFakeTimers();
  sent = [];
  vi.stubGlobal('chrome', {
    runtime: {
      sendMessage: vi.fn(async (m: { payload: ZetaPlotContext }) => void sent.push(m.payload)),
      onMessage: {
        addListener: (l: (m: unknown, s: unknown, r: (x: { payload: ZetaPlotContext | null }) => void) => void) => {
          request = () => {
            let out: ZetaPlotContext | null = null;
            l({ type: 'REQUEST_ZETA_CONTEXT' }, {}, (r) => (out = r.payload));
            return out;
          };
        },
        removeListener: () => {},
      },
    },
  });
  setURL('https://zeta-ai.io/ko/plots/p1/profile');
  render('첫 플롯', '하늘');
  vi.resetModules();
  await import('../zetaExtractor');
  await vi.advanceTimersByTimeAsync(3000);
});
afterEach(() => {
  (window as unknown as { __zetaFateCleanup?: () => void }).__zetaFateCleanup?.();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('이동 직후 남아 있는 이전 화면을 새 플롯으로 보내지 않고, 바뀐 뒤에 보낸다', async () => {
  expect(sent.map((c) => c.plotId)).toEqual(['p1']); // 같은 내용은 한 번만
  setURL('https://zeta-ai.io/ko/plots/p2/profile');
  expect(request()).toBeNull(); // URL 폴링보다 먼저 온 요청에도 이전 화면을 주지 않는다
  await vi.advanceTimersByTimeAsync(3200);
  expect(sent).toHaveLength(1);
  render('둘째 플롯', '바다');
  await vi.advanceTimersByTimeAsync(6000);
  expect(sent.slice(1).map((c) => [c.plotId, c.characters[0].name])).toEqual([['p2', '바다']]);
});

it('상세 → 채팅방 이동 중 상세 화면이 남아 있으면 기다렸다가 방 제목으로 보낸다', async () => {
  setURL('https://zeta-ai.io/ko/rooms/r2');
  await vi.advanceTimersByTimeAsync(1500);
  expect(sent).toHaveLength(1);
  renderRoom('다른 플롯');
  await vi.advanceTimersByTimeAsync(3000);
  expect(sent.slice(1).map((c) => [c.pageType, c.title])).toEqual([['room', '다른 플롯']]);
});

it('캐릭터 카드가 아직 없으면 제목만으로 만든 임시 캐릭터를 바로 보내지 않는다', async () => {
  setURL('https://zeta-ai.io/ko/plots/p3/profile');
  document.body.innerHTML = '<main><span class="title1">로딩 중</span></main>';
  await vi.advanceTimersByTimeAsync(1500);
  expect(sent).toHaveLength(1);
  render('셋째 플롯', '구름');
  await vi.advanceTimersByTimeAsync(3000);
  expect(sent.slice(1).map((c) => c.characters[0].name)).toEqual(['구름']);
});

it('같은 플롯의 다른 방으로 옮기면 새 방 주소를 보낸다', async () => {
  setURL('https://zeta-ai.io/ko/rooms/r1');
  renderRoom('첫 플롯');
  await vi.advanceTimersByTimeAsync(3500);
  setURL('https://zeta-ai.io/ko/rooms/r2');
  await vi.advanceTimersByTimeAsync(6000);
  expect(sent.at(-1)?.url).toBe('https://zeta-ai.io/ko/rooms/r2');
});
