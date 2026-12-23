import type {
  CharacterBirthOverride,
  HistoryEntry,
  UserBirthInput,
  ZetaPlotContext,
} from './types';
import { isDemoPlotId, withoutDemoEntries } from './history';
import { matchCachedPlotByTitle } from '../background/tabHelpers';

/**
 * 저장 위치 두 곳
 * - 동기화 저장소(chrome.storage.sync): 내 생일·닉네임, 직접 입력한 캐릭터 생일, 인연 도감.
 *   크롬 동기화를 켠 같은 구글 계정의 다른 기기로 따라간다. 동기화가 꺼져 있으면 이 기기에만 남는다.
 *   도감·캐릭터 생일은 항목마다 키를 따로 둬서, 두 기기에서 따로 추가한 기록이 서로 덮어쓰지 않고 합쳐진다.
 * - 기기 저장소(chrome.storage.local): 최근 플롯·캐릭터 소개 캐시. 크고 페이지를 열면 다시 읽으므로 옮기지 않는다.
 * 확장 저장소가 없는 개발 미리보기에서는 둘 다 localStorage를 쓴다.
 */
const KEYS = {
  USER_BIRTH: 'zeta_saju_user_birth',
  /** v7.8 이전: 도감 배열·캐릭터 생일 객체를 기기 저장소에 통째로 두던 키 (처음 실행 때 동기화 저장소로 옮김) */
  LEGACY_HISTORY: 'zeta_saju_history',
  LEGACY_OVERRIDES: 'zeta_saju_char_overrides',
  PLOT_CACHE: 'zeta_saju_plot_cache',
  LAST_CONTEXT: 'zeta_saju_last_context',
} as const;
const HISTORY_PREFIX = 'zeta_saju_h:';
const OVERRIDE_PREFIX = 'zeta_saju_ov:';
export const HISTORY_LIMIT = 40;
/** 동기화 저장소의 항목당 한도(8,192 UTF-8 바이트)보다 넉넉히 작게 */
const SYNC_ITEM_BYTE_BUDGET = 7000;
const utf8Bytes = (s: string): number =>
  typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(s).length : s.length * 3;

type Items = Record<string, unknown>;
interface Area {
  name: 'sync' | 'local' | 'web';
  get(keys: string[] | null): Promise<Items>;
  set(items: Items): Promise<void>;
  remove(keys: string[]): Promise<void>;
}

const webArea: Area = {
  name: 'web',
  async get(keys) {
    if (typeof localStorage === 'undefined') return {};
    const list = keys ?? Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i) ?? '');
    const out: Items = {};
    list.forEach((k) => {
      const raw = localStorage.getItem(k);
      if (raw === null) return;
      try {
        out[k] = JSON.parse(raw);
      } catch {
        // 이 앱이 쓰지 않은 값은 건너뛴다
      }
    });
    return out;
  },
  async set(items) {
    if (typeof localStorage === 'undefined') return;
    Object.entries(items).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)));
  },
  async remove(keys) {
    if (typeof localStorage === 'undefined') return;
    keys.forEach((k) => localStorage.removeItem(k));
  },
};

function chromeArea(name: 'sync' | 'local'): Area | null {
  if (typeof chrome === 'undefined') return null;
  const area = chrome.storage?.[name];
  if (!area) return null;
  return {
    name,
    get: async (keys) => ((await area.get(keys)) ?? {}) as Items,
    set: (items) => area.set(items),
    remove: (keys) => area.remove(keys),
  };
}

const syncArea = (): Area => chromeArea('sync') ?? chromeArea('local') ?? webArea;
const localArea = (): Area => chromeArea('local') ?? webArea;

async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    // 쿼터 초과·쓰기 빈도 제한·접근 불가에도 앱은 멈추지 않는다 (다음 저장 때 다시 시도)
    return fallback;
  }
}

async function getItem<T>(key: string, area: Area = localArea()): Promise<T | null> {
  return safe(async () => ((await area.get([key]))[key] as T) ?? null, null);
}

/** 저장에 성공하면 true (쿼터 초과·쓰기 빈도 제한이면 false) */
async function setItem<T>(key: string, value: T, area: Area = localArea()): Promise<boolean> {
  return safe(async () => {
    await area.set({ [key]: value });
    return true;
  }, false);
}

function pick<T>(items: Items, prefix: string): Array<[string, T]> {
  return Object.entries(items)
    .filter(([k]) => k.startsWith(prefix))
    .map(([k, v]) => [k.slice(prefix.length), v as T]);
}

/** 동기화 항목 한도(UTF-8 바이트 + 키 길이)를 넘지 않게: 크면 이미지 주소부터 뺀다 */
function compactEntry(entry: HistoryEntry): HistoryEntry {
  const keyBytes = utf8Bytes(HISTORY_PREFIX + entry.key);
  if (keyBytes + utf8Bytes(JSON.stringify(entry)) <= SYNC_ITEM_BYTE_BUDGET) return entry;
  const { imageUrl: _drop, ...rest } = entry;
  if (keyBytes + utf8Bytes(JSON.stringify(rest)) <= SYNC_ITEM_BYTE_BUDGET) return rest;
  return {
    ...rest,
    plotTitle: rest.plotTitle.slice(0, 60),
    url: rest.url.slice(0, 200),
  };
}

/* ---------- v7.8 이전 기기 저장 → 동기화 저장 1회 이전 ---------- */

let migration: Promise<void> | null = null;
function ensureMigrated(): Promise<void> {
  if (!migration) {
    migration = (async () => {
      const sync = syncArea();
      const local = localArea();
      const legacy = await local.get([KEYS.USER_BIRTH, KEYS.LEGACY_HISTORY, KEYS.LEGACY_OVERRIDES]);
      const hasLegacyLists = KEYS.LEGACY_HISTORY in legacy || KEYS.LEGACY_OVERRIDES in legacy;
      const separateAreas = sync.name !== local.name;
      const legacyBirth = separateAreas ? legacy[KEYS.USER_BIRTH] : undefined;
      if (!hasLegacyLists && !legacyBirth) return;

      const current = await sync.get(null);
      const writes: Items = {};
      if (legacyBirth && !current[KEYS.USER_BIRTH]) writes[KEYS.USER_BIRTH] = legacyBirth;
      const oldHistory = legacy[KEYS.LEGACY_HISTORY];
      if (Array.isArray(oldHistory)) {
        withoutDemoEntries(oldHistory as HistoryEntry[])
          .slice(0, HISTORY_LIMIT)
          .forEach((e) => {
            const k = HISTORY_PREFIX + e.key;
            const there = current[k] as HistoryEntry | undefined;
            if (!there || there.updatedAt < e.updatedAt) writes[k] = compactEntry(e);
          });
      }
      const oldOverrides = legacy[KEYS.LEGACY_OVERRIDES];
      if (oldOverrides && typeof oldOverrides === 'object') {
        Object.entries(oldOverrides as Record<string, CharacterBirthOverride>).forEach(([charKey, ov]) => {
          if (!current[OVERRIDE_PREFIX + charKey]) writes[OVERRIDE_PREFIX + charKey] = ov;
        });
      }
      if (Object.keys(writes).length) await sync.set(writes);
      const stale: string[] = [KEYS.LEGACY_HISTORY, KEYS.LEGACY_OVERRIDES];
      if (separateAreas) stale.push(KEYS.USER_BIRTH);
      await local.remove(stale);
    })().catch(() => {
      // 일시적 스토리지 오류 시 다음 호출에서 다시 시도할 수 있도록 캐시를 비운다
      migration = null;
    });
  }
  return migration;
}

/* ---------- 동기화 저장소: 내 생일 ---------- */

export async function loadUserBirth(): Promise<UserBirthInput | null> {
  await ensureMigrated();
  return getItem<UserBirthInput>(KEYS.USER_BIRTH, syncArea());
}

export async function saveUserBirth(input: UserBirthInput): Promise<boolean> {
  return setItem(KEYS.USER_BIRTH, input, syncArea());
}

/* ---------- 동기화 저장소: 인연 도감 ---------- */

export async function loadHistory(): Promise<HistoryEntry[]> {
  await ensureMigrated();
  const area = syncArea();
  const all = await safe(() => area.get(null), {} as Items);
  const list = withoutDemoEntries(pick<HistoryEntry>(all, HISTORY_PREFIX).map(([, e]) => e))
    .filter((e) => e && typeof e.key === 'string')
    .sort((a, b) => b.updatedAt - a.updatedAt);
  // 여러 기기에서 합쳐져 한도를 넘으면 오래된 기록부터 정리
  const overflow = list.slice(HISTORY_LIMIT);
  if (overflow.length) await safe(() => area.remove(overflow.map((e) => HISTORY_PREFIX + e.key)), undefined);
  return list.slice(0, HISTORY_LIMIT);
}

// chrome.storage는 객체 키 순서를 보존하지 않으므로 필드별로 비교한다
const sameExceptTime = (a: HistoryEntry, b: HistoryEntry) =>
  [...new Set([...Object.keys(a), ...Object.keys(b)])].every(
    (k) => k === 'updatedAt' || a[k as keyof HistoryEntry] === b[k as keyof HistoryEntry]
  );

export async function upsertHistoryEntry(entry: HistoryEntry): Promise<HistoryEntry[]> {
  if (isDemoPlotId(entry.plotId)) return loadHistory();
  await ensureMigrated();
  const area = syncArea();
  const k = HISTORY_PREFIX + entry.key;
  const there = (await safe(() => area.get([k]), {} as Items))[k] as HistoryEntry | undefined;
  const next = compactEntry(entry);
  // 같은 캐릭터를 잠깐 다시 본 것만으로는 쓰지 않는다 (동기화 쓰기 횟수 제한 대비)
  const unchanged = there && sameExceptTime(there, next) && next.updatedAt - there.updatedAt < 60_000;
  if (!unchanged) await setItem(k, next, area);
  return loadHistory();
}

/** 지웠으면 true */
export function removeHistoryEntry(key: string): Promise<boolean> {
  return safe(async () => {
    await syncArea().remove([HISTORY_PREFIX + key]);
    return true;
  }, false);
}

/** 모두 지웠으면 true */
export function clearHistory(): Promise<boolean> {
  const area = syncArea();
  return safe(async () => {
    const keys = Object.keys(await area.get(null)).filter((k) => k.startsWith(HISTORY_PREFIX));
    if (keys.length) await area.remove(keys);
    return true;
  }, false);
}

/* ---------- 동기화 저장소: 직접 입력한 캐릭터 생일 ---------- */

export async function loadOverrides(): Promise<Record<string, CharacterBirthOverride>> {
  await ensureMigrated();
  const all = await safe(() => syncArea().get(null), {} as Items);
  return Object.fromEntries(pick<CharacterBirthOverride>(all, OVERRIDE_PREFIX));
}

/** 직접 입력한 캐릭터 생일 최대 개수 (동기화 저장소 항목 한도 512개 중 도감·내 정보 몫을 남긴다) */
export const OVERRIDE_LIMIT = 300;

export async function saveOverride(
  charKey: string,
  override: CharacterBirthOverride | null
): Promise<{ overrides: Record<string, CharacterBirthOverride>; ok: boolean }> {
  const area = syncArea();
  let ok = true;
  if (override) {
    const current = await loadOverrides();
    const isNew = !(charKey in current);
    ok = isNew && Object.keys(current).length >= OVERRIDE_LIMIT ? false : await setItem(OVERRIDE_PREFIX + charKey, override, area);
  } else {
    ok = await safe(async () => {
      await area.remove([OVERRIDE_PREFIX + charKey]);
      return true;
    }, false);
  }
  return { overrides: await loadOverrides(), ok };
}

/* ---------- 다른 기기에서 바뀐 내용 반영 ---------- */

export interface SyncedChange {
  birth: boolean;
  history: boolean;
  overrides: boolean;
}

/** 동기화 저장소가 바뀌면(다른 기기 포함) 어떤 묶음이 바뀌었는지 알려 준다. 해제 함수를 돌려준다 */
export function onSyncedDataChanged(cb: (change: SyncedChange) => void): () => void {
  if (typeof chrome === 'undefined' || !chrome.storage?.onChanged) return () => {};
  const watched = syncArea().name;
  const listener = (changes: Record<string, unknown>, areaName: string) => {
    if (areaName !== watched) return;
    const keys = Object.keys(changes);
    const change = {
      birth: keys.includes(KEYS.USER_BIRTH),
      history: keys.some((k) => k.startsWith(HISTORY_PREFIX)),
      overrides: keys.some((k) => k.startsWith(OVERRIDE_PREFIX)),
    };
    if (change.birth || change.history || change.overrides) cb(change);
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}

/* ---------- 기기 저장소: 플롯 캐시 ---------- */

// 읽고-고쳐-쓰는 캐시라 동시에 들어오면 서로 덮어쓴다. 한 번에 하나씩 처리한다.
let cacheQueue: Promise<void> = Promise.resolve();

/** remember=false면 플롯 캐시에만 넣고 최근 기록은 바꾸지 않는다 */
export function cachePlotContext(ctx: ZetaPlotContext, remember = true): Promise<void> {
  cacheQueue = cacheQueue.then(() => writePlotCache(ctx, remember));
  return cacheQueue;
}

async function writePlotCache(ctx: ZetaPlotContext, remember: boolean): Promise<void> {
  if (!ctx || ctx.isDemo || ctx.isCustom) return;
  if (remember) await setItem(KEYS.LAST_CONTEXT, ctx);
  if (ctx.pageType === 'plot' && ctx.characters.length > 0) {
    const cache = (await getItem<Record<string, ZetaPlotContext>>(KEYS.PLOT_CACHE)) ?? {};
    cache[ctx.plotId] = ctx;
    const entries = Object.entries(cache)
      .sort((a, b) => b[1].extractedAt - a[1].extractedAt)
      .slice(0, 25);
    await setItem(KEYS.PLOT_CACHE, Object.fromEntries(entries));
  }
}

export async function loadLastContext(): Promise<ZetaPlotContext | null> {
  return getItem<ZetaPlotContext>(KEYS.LAST_CONTEXT);
}

export async function findCachedPlotByTitle(title: string): Promise<ZetaPlotContext | null> {
  const cache = (await getItem<Record<string, ZetaPlotContext>>(KEYS.PLOT_CACHE)) ?? {};
  return matchCachedPlotByTitle(cache, title);
}

/**
 * 유의사항의 "저장된 정보 모두 지우기": 이 앱이 쓰는 키만 지운다 (다른 확장·사이트 데이터는 건드리지 않음).
 * 동기화 저장소도 지우므로 같은 계정의 다른 기기에서도 함께 지워진다.
 * 한 곳이라도 지우지 못하면 false를 돌려준다.
 */
export async function clearAllSavedData(): Promise<boolean> {
  let ok = true;
  const ours = (k: string) =>
    (Object.values(KEYS) as string[]).includes(k) ||
    k.startsWith(HISTORY_PREFIX) ||
    k.startsWith(OVERRIDE_PREFIX) ||
    k.startsWith('zeta_fate_opened_') || // 운명의 패 열람 기록 (localStorage)
    k.startsWith('zeta_fate_mission_'); // 오늘의 인연 미션 기록 (localStorage)
  for (const area of new Set([syncArea(), localArea(), webArea])) {
    const cleared = await safe(async () => {
      const keys = Object.keys(await area.get(null)).filter(ours);
      if (keys.length) await area.remove(keys);
      return true;
    }, false);
    ok = ok && cleared;
  }
  // 손상된 JSON으로 webArea.get에서 건너뛴 localStorage 키도 직접 정리한다
  if (typeof localStorage !== 'undefined') {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && ours(k)) localStorage.removeItem(k);
    }
  }
  return ok;
}
