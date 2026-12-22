import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { HistoryEntry } from '../types';

/** chrome.storage의 sync·local 영역과 onChanged를 흉내 낸 가짜 */
function fakeChrome() {
  const listeners: Array<(c: Record<string, unknown>, area: string) => void> = [];
  const makeArea = (name: string) => {
    const data: Record<string, unknown> = {};
    return {
      data,
      async get(keys: string[] | null) {
        const list = keys ?? Object.keys(data);
        return Object.fromEntries(list.filter((k) => k in data).map((k) => [k, structuredClone(data[k])]));
      },
      async set(items: Record<string, unknown>) {
        Object.assign(data, structuredClone(items));
        listeners.forEach((l) => l(Object.fromEntries(Object.keys(items).map((k) => [k, {}])), name));
      },
      async remove(keys: string[]) {
        keys.forEach((k) => delete data[k]);
        listeners.forEach((l) => l(Object.fromEntries(keys.map((k) => [k, {}])), name));
      },
    };
  };
  const sync = makeArea('sync');
  const local = makeArea('local');
  return {
    sync,
    local,
    chrome: {
      storage: {
        sync,
        local,
        onChanged: {
          addListener: (l: (typeof listeners)[number]) => listeners.push(l),
          removeListener: (l: (typeof listeners)[number]) => listeners.splice(listeners.indexOf(l), 1),
        },
      },
    },
  };
}

const entry = (key: string, updatedAt: number, extra: Partial<HistoryEntry> = {}): HistoryEntry => ({
  key,
  plotId: key.split('::')[0],
  plotTitle: '플롯',
  characterId: key,
  characterName: key.split('::')[1] ?? key,
  url: 'https://zeta-ai.io/ko/plots/x',
  score: 70,
  grade: '찰떡',
  characterElement: 'wood',
  characterDayLabel: '갑자',
  source: 'user_birth',
  updatedAt,
  ...extra,
});

let fake: ReturnType<typeof fakeChrome>;
let storage: typeof import('../storage');

beforeEach(async () => {
  fake = fakeChrome();
  vi.stubGlobal('chrome', fake.chrome);
  vi.resetModules();
  storage = await import('../storage');
});
afterEach(() => vi.unstubAllGlobals());

describe('기기 간 동기화 저장', () => {
  it('생일·도감·캐릭터 생일은 sync에, 플롯 캐시는 local에 둔다', async () => {
    await storage.saveUserBirth({ name: '길동', year: 2000, month: 1, day: 1, hour: null });
    await storage.upsertHistoryEntry(entry('p1::서도혁', 1));
    await storage.saveOverride('p1::서도혁', { year: 1999, month: 5, day: 5 });
    await storage.cachePlotContext({
      plotId: 'p1', title: '플롯', summary: '', url: 'u', pageType: 'plot', extractedAt: 1, characters: [{ id: 'c', name: '서도혁' }],
    } as never);
    expect(Object.keys(fake.sync.data).sort()).toEqual(['zeta_saju_h:p1::서도혁', 'zeta_saju_ov:p1::서도혁', 'zeta_saju_user_birth']);
    expect(Object.keys(fake.local.data).sort()).toEqual(['zeta_saju_last_context', 'zeta_saju_plot_cache']);
  });

  it('두 기기에서 따로 쌓은 도감은 덮어쓰지 않고 합쳐진다 (항목별 키)', async () => {
    await storage.upsertHistoryEntry(entry('p1::A', 1));
    // 다른 기기가 동기화로 넣은 기록
    fake.sync.data['zeta_saju_h:p2::B'] = entry('p2::B', 2);
    const list = await storage.loadHistory();
    expect(list.map((e) => e.key)).toEqual(['p2::B', 'p1::A']);
  });

  it('합쳐서 한도를 넘으면 오래된 기록부터 지운다', async () => {
    for (let i = 0; i < storage.HISTORY_LIMIT + 3; i++) fake.sync.data[`zeta_saju_h:p::${i}`] = entry(`p::${i}`, i);
    const list = await storage.loadHistory();
    expect(list).toHaveLength(storage.HISTORY_LIMIT);
    expect(fake.sync.data['zeta_saju_h:p::0']).toBeUndefined();
    expect(fake.sync.data[`zeta_saju_h:p::${storage.HISTORY_LIMIT + 2}`]).toBeDefined();
  });

  it('같은 기록을 1분 안에 다시 보면 쓰지 않는다 (동기화 쓰기 횟수 제한 대비)', async () => {
    const spy = vi.spyOn(fake.sync, 'set');
    await storage.upsertHistoryEntry(entry('p1::A', 1000));
    await storage.upsertHistoryEntry(entry('p1::A', 20_000));
    expect(spy).toHaveBeenCalledTimes(1);
    await storage.upsertHistoryEntry(entry('p1::A', 30_000, { score: 80 }));
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('항목 한도(8KB)를 넘을 만큼 크면 이미지 주소를 빼고 저장한다', async () => {
    await storage.upsertHistoryEntry(entry('p1::A', 1, { imageUrl: 'x'.repeat(9000) }));
    const saved = fake.sync.data['zeta_saju_h:p1::A'] as HistoryEntry;
    expect(saved.imageUrl).toBeUndefined();
    expect(saved.characterName).toBe('A');
  });

  it('이전 버전의 기기 저장 기록을 처음 실행 때 sync로 한 번 옮긴다', async () => {
    fake.local.data.zeta_saju_user_birth = { name: '나', year: 1995, month: 3, day: 3, hour: null };
    fake.local.data.zeta_saju_history = [entry('p1::A', 5), entry('x::D', 6, { plotId: '__demo__:x' })];
    fake.local.data.zeta_saju_char_overrides = { 'p1::A': { year: 1990, month: 1, day: 1 } };
    expect((await storage.loadUserBirth())?.year).toBe(1995);
    expect((await storage.loadHistory()).map((e) => e.key)).toEqual(['p1::A']); // 데모는 옮기지 않음
    expect(await storage.loadOverrides()).toEqual({ 'p1::A': { year: 1990, month: 1, day: 1 } });
    expect(fake.local.data).toEqual({});
  });

  it('이미 다른 기기의 생일이 sync에 있으면 이 기기의 예전 생일로 덮어쓰지 않는다', async () => {
    fake.sync.data.zeta_saju_user_birth = { name: '길동', year: 2001, month: 1, day: 1, hour: null };
    fake.local.data.zeta_saju_user_birth = { name: '나', year: 1995, month: 3, day: 3, hour: null };
    expect((await storage.loadUserBirth())?.name).toBe('길동');
  });

  it('다른 기기에서 바뀐 묶음을 알려 준다', async () => {
    const seen: unknown[] = [];
    const off = storage.onSyncedDataChanged((c) => seen.push(c));
    await fake.sync.set({ 'zeta_saju_h:p::A': entry('p::A', 1) });
    await fake.local.set({ zeta_saju_plot_cache: {} }); // 기기 저장소 변화는 무시
    off();
    await fake.sync.set({ zeta_saju_user_birth: {} });
    expect(seen).toEqual([{ birth: false, history: true, overrides: false }]);
  });

  it('모두 지우기는 sync·local의 이 앱 키만 지운다', async () => {
    fake.sync.data.zeta_saju_user_birth = {};
    fake.sync.data['zeta_saju_h:p::A'] = entry('p::A', 1);
    fake.sync.data['zeta_saju_ov:p::A'] = {};
    fake.sync.data.other_extension_key = 1;
    fake.local.data.zeta_saju_plot_cache = {};
    await storage.clearAllSavedData();
    expect(fake.sync.data).toEqual({ other_extension_key: 1 });
    expect(fake.local.data).toEqual({});
  });
});

describe('저장 실패 알림 (리뷰 반영)', () => {
  it('쿼터 초과 등으로 쓰기가 실패하면 false를 돌려준다', async () => {
    fake.sync.set = async () => {
      throw new Error('QUOTA_BYTES quota exceeded');
    };
    expect(await storage.saveUserBirth({ name: '길동', year: 2000, month: 1, day: 1, hour: null })).toBe(false);
    expect((await storage.saveOverride('p::A', { year: 1999, month: 1, day: 1 })).ok).toBe(false);
  });

  it('캐릭터 생일은 한도까지만 새로 저장하고, 이미 있는 항목은 고칠 수 있다', async () => {
    for (let i = 0; i < storage.OVERRIDE_LIMIT; i++) fake.sync.data[`zeta_saju_ov:p::c${i}`] = { year: 2000, month: 1, day: 1 };
    expect((await storage.saveOverride('p::new', { year: 1999, month: 1, day: 1 })).ok).toBe(false);
    const edited = await storage.saveOverride('p::c0', { year: 1999, month: 2, day: 2 });
    expect(edited.ok).toBe(true);
    expect(edited.overrides['p::c0']).toEqual({ year: 1999, month: 2, day: 2 });
  });
});
