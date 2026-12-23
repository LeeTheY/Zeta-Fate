import { afterEach, describe, expect, it, vi } from 'vitest';
import { importChatFromZetaTab, readZetaRoom, toChatTurns } from '../chatImport';

const NAMES = { partnerName: '유기사', otherNames: ['밥풀'] };
const ROOM_URL = 'https://zeta-ai.io/ko/rooms/abc';

function stubChrome(opts: { optional?: string[]; request?: () => Promise<boolean>; frames?: unknown[] }) {
  const request = vi.fn(opts.request ?? (async () => true));
  vi.stubGlobal('chrome', {
    runtime: { getManifest: () => ({ optional_host_permissions: opts.optional }) },
    permissions: { request },
    scripting: { executeScript: vi.fn(async () => opts.frames ?? []) },
    // contains는 자동 이어 보기에서만 쓴다
    tabs: { query: vi.fn(async () => [{ id: 1, url: 'https://zeta-ai.io/ko/rooms/abc' }]) },
  });
  return request;
}

afterEach(() => vi.unstubAllGlobals());

describe('채팅 가져오기 권한 요청', () => {
  it('설치된 매니페스트에 선택 권한이 없으면 창을 시도하지 않고 새로 불러오라고 안내한다', async () => {
    const request = stubChrome({ optional: undefined });
    expect(await importChatFromZetaTab(NAMES, ROOM_URL)).toEqual({ ok: false, reason: 'reload_needed' });
    expect(request).not.toHaveBeenCalled();
  });

  it('크롬이 매니페스트 오류를 내면 새로 불러오라고 안내한다', async () => {
    stubChrome({
      optional: ['https://frame.pingpong.ai/*'],
      request: async () => {
        throw new Error('Only permissions specified in the manifest may be requested.');
      },
    });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await importChatFromZetaTab(NAMES, ROOM_URL)).toEqual({ ok: false, reason: 'reload_needed' });
  });

  it('권한 창에서 거부하면 denied', async () => {
    stubChrome({ optional: ['https://frame.pingpong.ai/*'], request: async () => false });
    expect(await importChatFromZetaTab(NAMES, ROOM_URL)).toEqual({ ok: false, reason: 'denied' });
  });

  it('허용하면 채팅방 탭을 읽으러 간다 (대화가 없으면 not_found)', async () => {
    const request = stubChrome({ optional: ['https://frame.pingpong.ai/*'] });
    expect(await importChatFromZetaTab(NAMES, ROOM_URL)).toEqual({ ok: false, reason: 'not_found' });
    expect(request).toHaveBeenCalledWith({ origins: ['https://frame.pingpong.ai/*'] });
  });

  it('제타가 iframe 없이 zeta-ai.io 본체 프레임에 말풍선을 그려도 대화를 정상적으로 가져온다', async () => {
    stubChrome({
      optional: ['https://frame.pingpong.ai/*'],
      frames: [
        {
          result: {
            origin: 'https://zeta-ai.io',
            ok: true,
            turns: [
              { speaker: 'partner', text: '왔어?', label: '유기사' },
              { speaker: 'me', text: '응, 방금 도착했어.' },
            ],
          },
        },
      ],
    });
    const res = await importChatFromZetaTab(NAMES, ROOM_URL);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.turns).toHaveLength(2);
      expect(res.turns[0].speaker).toBe('partner');
    }
  });
});

describe('다른 방의 대화를 섞지 않기', () => {
  it('패널에 보이는 캐릭터의 채팅방이 아니면 읽지 않는다', async () => {
    stubChrome({ optional: ['https://frame.pingpong.ai/*'] });
    expect(await importChatFromZetaTab(NAMES, 'https://zeta-ai.io/ko/rooms/other')).toEqual({ ok: false, reason: 'room_mismatch' });
    expect(await importChatFromZetaTab(NAMES, 'https://zeta-ai.io/ko/plots/p1/profile')).toEqual({ ok: false, reason: 'room_mismatch' });
    expect(chrome.scripting.executeScript).not.toHaveBeenCalled();
  });

  it('따라가기는 권한이 없거나 처음 그 방이 아니면 읽지 않는다', async () => {
    const contains = vi.fn(async () => false);
    const executeScript = vi.fn(async () => []);
    vi.stubGlobal('chrome', {
      permissions: { request: vi.fn(), contains },
      scripting: { executeScript },
      tabs: { get: vi.fn(async () => ({ id: 1, url: 'https://zeta-ai.io/ko/rooms/zzz' })) },
    });
    expect(await readZetaRoom(NAMES, { tabId: 1, url: ROOM_URL })).toEqual({ ok: false, reason: 'denied' });
    contains.mockResolvedValue(true);
    expect(await readZetaRoom(NAMES, { tabId: 1, url: ROOM_URL })).toEqual({ ok: false, reason: 'room_changed' });
    expect(executeScript).not.toHaveBeenCalled();
  });
});

describe('말풍선 → 말 차례 (다인 플롯)', () => {
  it('이름표로 대상·다른 캐릭터를 가르고, 이름표 없는 말풍선은 앞 캐릭터를 잇는다', () => {
    const turns = toChatTurns(
      [
        { speaker: 'me', text: '*옆에 앉는다.* "할 말이 있어요."' },
        { speaker: 'partner', text: '오~ 비밀 얘기?', label: '밥풀' },
        { speaker: 'partner', text: '다 들을게요~' },
        { speaker: 'me', text: '*받아친다.* "왜 계속 보는데요?"' },
        { speaker: 'partner', text: '유기사\n에이~ 그건 제가 눈이 예뻐서요.' },
        { speaker: 'partner', text: '혹시 할 말 있어요?', label: '오후 9:12' },
      ],
      NAMES
    );
    expect(turns.map((t) => [t.speaker, t.name ?? ''])).toEqual([
      ['me', ''],
      ['other', '밥풀'],
      ['me', ''],
      ['partner', '유기사'],
    ]);
    expect(turns[1].text).toContain('다 들을게요');
    expect(turns[3].text.startsWith('에이~')).toBe(true);
    expect(turns[3].text).toContain('할 말 있어요');
  });

  it('이름표가 하나도 없으면 캐릭터 말풍선은 모두 대상 캐릭터로 본다', () => {
    const turns = toChatTurns(
      [
        { speaker: 'partner', text: '안녕하세요.' },
        { speaker: 'me', text: '안녕!' },
      ],
      NAMES
    );
    expect(turns.map((t) => t.speaker)).toEqual(['partner', 'me']);
  });
  it('이름만 있는 말풍선은 대화 턴으로 남기지 않는다', () => {
    const turns = toChatTurns(
      [
        { speaker: 'partner', text: '도윤' },
        { speaker: 'partner', text: '도윤\n왔어요?' },
      ],
      { partnerName: '도윤', otherNames: [] }
    );
    expect(turns).toHaveLength(1);
    expect(turns[0].text).toBe('왔어요?');
  });
});
