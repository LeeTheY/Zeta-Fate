type Listener = (changes: Record<string, unknown>, area: string) => void;

/** 실제 chrome.storage처럼 객체 키를 정렬해 돌려준다 (저장한 순서가 보존되지 않음) */
function sortedClone<T>(value: T): T {
  if (Array.isArray(value)) return value.map(sortedClone) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, sortedClone(v)])
    ) as T;
  }
  return value;
}

/** chrome.storage의 sync·local 영역과 onChanged를 흉내 낸 가짜 */
export function fakeChrome() {
  const listeners: Listener[] = [];
  const makeArea = (name: string) => {
    const data: Record<string, unknown> = {};
    return {
      data,
      async get(keys: string[] | null) {
        const list = keys ?? Object.keys(data);
        return Object.fromEntries(list.filter((k) => k in data).map((k) => [k, sortedClone(data[k])]));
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
          addListener: (l: Listener) => listeners.push(l),
          removeListener: (l: Listener) => listeners.splice(listeners.indexOf(l), 1),
        },
      },
    },
  };
}
