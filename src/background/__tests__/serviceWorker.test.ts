import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeChrome } from '../../test/fakeChrome';
import type { ZetaPlotContext } from '../../shared/types';

const plot = (id: string, title = id): ZetaPlotContext => ({
  plotId: id,
  title,
  summary: '',
  url: `https://zeta-ai.io/ko/plots/${id}/profile`,
  pageType: 'plot',
  characters: [{ id: `${id}-c`, name: title, description: '' }],
  extractedAt: 1,
});
const room = (id: string, title: string): ZetaPlotContext => ({
  ...plot(id, title),
  url: `https://zeta-ai.io/ko/rooms/${id}`,
  pageType: 'room',
  characters: [],
});

type OnMessage = (msg: unknown, sender: unknown, reply: (r: unknown) => void) => boolean;
let fake: ReturnType<typeof fakeChrome>;
let onMessage: OnMessage;
let push: ReturnType<typeof vi.fn>;
let tabs: { query: ReturnType<typeof vi.fn>; sendMessage: ReturnType<typeof vi.fn>; get: ReturnType<typeof vi.fn> };
let executeScript: ReturnType<typeof vi.fn>;

const send = (msg: unknown, tab?: { id: number; windowId: number; active: boolean }) =>
  new Promise<Record<string, unknown>>((resolve) => onMessage(msg, { tab }, (r) => resolve(r as Record<string, unknown>)));
const updated = (payload: ZetaPlotContext, tab: { id: number; windowId: number; active: boolean }) =>
  send({ type: 'ZETA_CONTEXT_UPDATED', payload }, tab);

beforeEach(async () => {
  fake = fakeChrome();
  push = vi.fn(async () => {});
  tabs = { query: vi.fn(async () => []), sendMessage: vi.fn(), get: vi.fn() };
  executeScript = vi.fn(async () => []);
  vi.stubGlobal('chrome', {
    ...fake.chrome,
    runtime: { sendMessage: push, onMessage: { addListener: (l: OnMessage) => (onMessage = l) } },
    tabs,
    scripting: { executeScript },
  });
  vi.resetModules();
  await import('../serviceWorker');
});
afterEach(() => vi.unstubAllGlobals());

describe('페이지 → 패널 전달', () => {
  it('활성 탭의 캐릭터를 창 번호와 함께 패널에 알린다', async () => {
    await updated(plot('p1'), { id: 1, windowId: 7, active: true });
    expect(push).toHaveBeenCalledWith(expect.objectContaining({ type: 'SIDEPANEL_CONTEXT_PUSH', windowId: 7, payload: expect.objectContaining({ plotId: 'p1' }) }));
  });

  it('비활성 탭은 플롯 캐시만 갱신하고 패널과 최근 기록은 건드리지 않는다', async () => {
    await updated(plot('p1'), { id: 1, windowId: 7, active: true });
    push.mockClear();
    await updated(plot('p3'), { id: 2, windowId: 7, active: false });
    expect(push).not.toHaveBeenCalled();
    expect(fake.local.data.zeta_saju_last_context).toMatchObject({ plotId: 'p1' });
    expect(fake.local.data.zeta_saju_plot_cache).toHaveProperty('p3');
  });

  it('상세 페이지를 연 적 있는 방은 캐시 캐릭터로, 없는 방은 방 제목 기반 간편 연결 캐릭터로 알린다', async () => {
    const tab = { id: 1, windowId: 7, active: true };
    await updated(plot('p1', '첫번째 플롯'), tab);
    await updated(room('r1', '첫번째 플롯'), tab);
    expect(push).toHaveBeenLastCalledWith(expect.objectContaining({ payload: expect.objectContaining({ plotId: 'p1', pageType: 'room' }) }));
    await updated(room('r9', '처음 보는 방'), tab);
    expect(push).toHaveBeenLastCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          plotId: '__room__:r9',
          pageType: 'room',
          title: '처음 보는 방',
          isRoomFallback: true,
          characters: [expect.objectContaining({ name: '처음 보는 방' })],
        }),
      })
    );
    expect(fake.local.data.zeta_saju_plot_cache).not.toHaveProperty('__room__:r9');
  });
});

describe('동기화 버튼', () => {
  const zetaTab = { id: 5, url: 'https://zeta-ai.io/ko/plots/p1/profile', active: true, windowId: 7 };

  it('패널이 있는 창의 활성 탭을 읽어 synced를 돌려준다', async () => {
    tabs.query.mockResolvedValue([zetaTab]);
    tabs.sendMessage.mockResolvedValue({ ok: true, payload: plot('p1') });
    expect(await send({ type: 'FORCE_REFRESH_ZETA_TAB', windowId: 7 })).toMatchObject({ ok: true, status: 'synced', context: { plotId: 'p1' } });
    expect(tabs.query).toHaveBeenCalledWith({ active: true, windowId: 7 });
  });

  it('미방문 방이어도 방 제목이 있으면 room_quick과 간편 연결 컨텍스트를 돌려주고, 제목이 없으면 room_uncached를 돌려준다', async () => {
    tabs.query.mockResolvedValue([zetaTab]);
    tabs.sendMessage.mockResolvedValueOnce({ ok: true, payload: room('r9', '새 방') });
    expect(await send({ type: 'FORCE_REFRESH_ZETA_TAB', windowId: 7 })).toMatchObject({
      status: 'room_quick',
      roomTitle: '새 방',
      context: { plotId: '__room__:r9', isRoomFallback: true },
    });

    tabs.sendMessage.mockResolvedValueOnce({ ok: true, payload: room('r0', '') });
    expect(await send({ type: 'FORCE_REFRESH_ZETA_TAB', windowId: 7 })).toMatchObject({ status: 'room_uncached' });
  });

  it('끊긴 탭에는 content.js를 다시 넣고 재시도한다', async () => {
    tabs.query.mockResolvedValue([zetaTab]);
    tabs.sendMessage.mockRejectedValueOnce(new Error('no receiver')).mockResolvedValueOnce({ ok: true, payload: plot('p1') });
    expect(await send({ type: 'FORCE_REFRESH_ZETA_TAB', windowId: 7 })).toMatchObject({ status: 'synced' });
    expect(executeScript).toHaveBeenCalledWith({ target: { tabId: 5 }, files: ['content.js'] });
  });

  it('제타 탭도 기록도 없으면 no_zeta_tab', async () => {
    expect(await send({ type: 'FORCE_REFRESH_ZETA_TAB', windowId: 7 })).toMatchObject({ status: 'no_zeta_tab', context: null });
  });
});
