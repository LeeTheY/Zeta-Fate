import type {
  CharacterBirthOverride,
  HistoryEntry,
  UserBirthInput,
  ZetaPlotContext,
} from './types';

const KEYS = {
  USER_BIRTH: 'zeta_saju_user_birth',
  HISTORY: 'zeta_saju_history',
  OVERRIDES: 'zeta_saju_char_overrides',
  PLOT_CACHE: 'zeta_saju_plot_cache',
  LAST_CONTEXT: 'zeta_saju_last_context',
} as const;

const hasChromeStorage = (): boolean =>
  typeof chrome !== 'undefined' && Boolean(chrome.storage?.local);

async function getItem<T>(key: string): Promise<T | null> {
  try {
    if (hasChromeStorage()) {
      const res = await chrome.storage.local.get(key);
      return (res?.[key] as T) ?? null;
    }
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function setItem<T>(key: string, value: T): Promise<void> {
  try {
    if (hasChromeStorage()) {
      await chrome.storage.local.set({ [key]: value });
      return;
    }
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 스토리지 쿼터 초과 또는 접근 불가 시 앱 크래시 방지
  }
}

export async function loadUserBirth(): Promise<UserBirthInput | null> {
  return getItem<UserBirthInput>(KEYS.USER_BIRTH);
}

export async function saveUserBirth(input: UserBirthInput): Promise<void> {
  await setItem(KEYS.USER_BIRTH, input);
}

export async function loadHistory(): Promise<HistoryEntry[]> {
  const res = await getItem<HistoryEntry[]>(KEYS.HISTORY);
  return Array.isArray(res) ? res : [];
}

export async function upsertHistoryEntry(entry: HistoryEntry): Promise<HistoryEntry[]> {
  const list = await loadHistory();
  const filtered = list.filter((item) => item.key !== entry.key);
  const next = [entry, ...filtered].slice(0, 40);
  await setItem(KEYS.HISTORY, next);
  return next;
}

export async function clearHistory(): Promise<void> {
  await setItem(KEYS.HISTORY, []);
}

export async function loadOverrides(): Promise<Record<string, CharacterBirthOverride>> {
  const res = await getItem<Record<string, CharacterBirthOverride>>(KEYS.OVERRIDES);
  return res && typeof res === 'object' ? res : {};
}

export async function saveOverride(
  charKey: string,
  override: CharacterBirthOverride | null
): Promise<Record<string, CharacterBirthOverride>> {
  const current = await loadOverrides();
  if (override) {
    current[charKey] = override;
  } else {
    delete current[charKey];
  }
  await setItem(KEYS.OVERRIDES, current);
  return current;
}

export async function cachePlotContext(ctx: ZetaPlotContext): Promise<void> {
  if (!ctx || ctx.isDemo) return;
  await setItem(KEYS.LAST_CONTEXT, ctx);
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
  const normalized = (title ?? '').trim().toLowerCase();
  const list = Object.values(cache).sort((a, b) => b.extractedAt - a.extractedAt);
  if (!normalized) return list[0] ?? null;
  return (
    list.find(
      (p) =>
        p.title.toLowerCase().includes(normalized) || normalized.includes(p.title.toLowerCase())
    ) ??
    list[0] ??
    null
  );
}
