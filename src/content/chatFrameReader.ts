/**
 * 제타 채팅 iframe(frame.pingpong.ai) 안에서 실행되는 대화 읽기 함수.
 *
 * chrome.scripting.executeScript({ func: readChatInFrame })로 주입되므로
 * **바깥 변수·import를 참조하면 안 된다** (함수 본문만 직렬화되어 iframe에서 실행됨).
 *
 * 제타가 내부 클래스 이름을 바꿔도 덜 깨지도록 '모양'으로 말풍선을 찾는다.
 * - 배경색이 있고 모서리가 둥근, 글자가 든 상자 = 말풍선 후보
 * - 다른 후보를 2개 이상 품은 상자는 목록 틀로 보고 제외, 남은 것 중 바깥쪽만 사용
 * - 오른쪽에 붙은 말풍선 = 나, 왼쪽 = 캐릭터 (실측: 내 말은 오른쪽 보라 말풍선)
 * - 기울임 글씨(지문)는 *…*로 되살린다
 * - 왼쪽 말풍선 바로 위의 짧은 글자(이름표)를 함께 넘긴다 → 다인 플롯에서 어느 캐릭터 말인지 가린다
 * - 말풍선은 합치지 않고 하나씩 넘긴다 (이름이 다른 캐릭터끼리 합쳐지지 않게, 합치기는 사이드패널에서)
 * 화면에 불러와진 대화만 읽는다 (위로 스크롤해 불러오지 않은 예전 대화는 없음).
 */
export interface FrameChatTurn {
  speaker: 'me' | 'partner';
  text: string;
  /** 말풍선 바로 위(또는 첫 줄)에 붙은 짧은 이름표 후보. 실제 캐릭터 이름인지는 사이드패널이 판단한다 */
  label?: string;
}

export interface FrameChatResult {
  origin: string;
  ok: boolean;
  turns: FrameChatTurn[];
  reason?: 'no_bubbles';
}

/** expectedOrigin: 허용할 출처(문자열 또는 배열). 목록에 없는 프레임이면 읽지 않고 끝낸다 */
export function readChatInFrame(expectedOrigin?: string | string[]): FrameChatResult {
  const doc = document;
  const win = window;
  const allowed = Array.isArray(expectedOrigin)
    ? expectedOrigin
    : expectedOrigin
    ? [expectedOrigin]
    : null;
  if (allowed && !allowed.includes(win.location.origin)) {
    return { origin: win.location.origin, ok: false, turns: [], reason: 'no_bubbles' };
  }
  const MAX_TURNS = 120;

  const alphaOf = (color: string): number => {
    const m = color.match(/rgba?\(([^)]+)\)/);
    if (!m) return color && color !== 'transparent' ? 1 : 0;
    const parts = m[1].split(/[\s,/]+/).filter(Boolean);
    return parts.length >= 4 ? parseFloat(parts[3]) : 1;
  };
  const radiusOf = (cs: CSSStyleDeclaration) =>
    Math.max(
      parseFloat(cs.borderTopLeftRadius) || 0,
      parseFloat(cs.borderTopRightRadius) || 0,
      parseFloat(cs.borderBottomLeftRadius) || 0,
      parseFloat(cs.borderBottomRightRadius) || 0
    );

  const SKIP_TAGS = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'PATH', 'IMG', 'BR', 'HR', 'LINK', 'META', 'IFRAME',
  ]);

  // 1) 대화가 스크롤되는 가장 큰 영역을 기준 틀로 삼는다
  const all = Array.from(doc.body.querySelectorAll<HTMLElement>('*'));
  let root: HTMLElement = doc.body;
  let bestArea = 0;
  for (const el of all) {
    if (SKIP_TAGS.has(el.tagName)) continue;
    if (el.scrollHeight <= el.clientHeight + 40) continue;
    const cs = win.getComputedStyle(el);
    if (/(auto|scroll)/.test(cs.overflowY)) {
      const area = el.clientWidth * el.clientHeight;
      if (area > bestArea) {
        bestArea = area;
        root = el;
      }
    }
  }
  const rootRect = root.getBoundingClientRect();
  const rootWidth = rootRect.width || win.innerWidth;

  // 2) 말풍선 후보
  const NOISE = /^(오전|오후)?\s*\d{1,2}:\d{2}$/;
  const rootEls = Array.from(root.querySelectorAll<HTMLElement>('*'));
  const candidates = rootEls.filter((el) => {
    if (SKIP_TAGS.has(el.tagName)) return false;
    if (el.closest('textarea, input, button, select, form, [contenteditable="true"], [role="textbox"]')) return false;
    if (el.querySelector('textarea, input, [contenteditable="true"]')) return false;
    const text = (el.textContent || '').trim();
    if (!text || NOISE.test(text)) return false;
    const cs = win.getComputedStyle(el);
    if (alphaOf(cs.backgroundColor) < 0.05) return false;
    if (radiusOf(cs) < 4) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 24 || r.height < 14 || r.width > rootWidth * 0.97) return false;
    return true;
  });
  // 부모 체인 순회로 O(N * depth)에 목록 틀·중첩 후보를 걸러낸다 (기존 O(N^2) contains 제거)
  const candidateSet = new Set(candidates);
  const childCandidateCount = new Map<HTMLElement, number>();
  for (const el of candidates) {
    let p = el.parentElement;
    while (p && p !== root) {
      if (candidateSet.has(p)) {
        childCandidateCount.set(p, (childCandidateCount.get(p) ?? 0) + 1);
      }
      p = p.parentElement;
    }
  }
  const notList = candidates.filter((el) => (childCandidateCount.get(el) ?? 0) < 2);
  const notListSet = new Set(notList);
  const bubbles = notList.filter((el) => {
    let p = el.parentElement;
    while (p && p !== root) {
      if (notListSet.has(p)) return false;
      p = p.parentElement;
    }
    return true;
  });
  const bubbleSet = new Set(bubbles);

  // 3) 글자 추출: 기울임(지문)은 *…*, 줄바꿈은 살린다
  const textOf = (el: HTMLElement): string => {
    const originals = Array.from(el.querySelectorAll<HTMLElement>('*'));
    const italic = originals.map(
      (o) => o.tagName === 'EM' || o.tagName === 'I' || win.getComputedStyle(o).fontStyle === 'italic'
    );
    const clone = el.cloneNode(true) as HTMLElement;
    const copies = Array.from(clone.querySelectorAll<HTMLElement>('*'));
    // 먼저 <br>을 줄바꿈으로 복원한 뒤 바깥 기울임만 *…*로 감싼다 (기울임 안 줄바꿈 보존)
    clone.querySelectorAll('br').forEach((b) => b.replaceWith('\n'));
    const origIdx = new Map<HTMLElement, number>();
    originals.forEach((o, idx) => origIdx.set(o, idx));
    copies.forEach((c, i) => {
      if (!italic[i]) return;
      const parent = originals[i].parentElement;
      const pIdx = parent && parent !== el ? origIdx.get(parent as HTMLElement) : undefined;
      if (pIdx !== undefined && italic[pIdx]) return;
      const t = (c.textContent || '').trim();
      if (t) c.textContent = `*${t}*`;
    });
    clone.querySelectorAll('p, div, li').forEach((b) => b.append('\n'));
    return (clone.textContent || '')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n\s*\n+/g, '\n')
      .trim();
  };

  // 4) 이름표 후보: 말풍선 밖의 짧은 글자 조각 (자식 요소 없는 글자, 16자 이하)
  const insideBubble = (el: HTMLElement): boolean => {
    let cur: HTMLElement | null = el;
    while (cur && cur !== root) {
      if (bubbleSet.has(cur)) return true;
      cur = cur.parentElement;
    }
    return false;
  };
  const labels = rootEls
    .filter((el) => !SKIP_TAGS.has(el.tagName) && el.children.length === 0 && !insideBubble(el))
    .map((el) => ({ text: (el.textContent || '').trim(), r: el.getBoundingClientRect() }))
    .filter((l) => l.text && l.text.length <= 16 && !NOISE.test(l.text) && l.r.height > 0);
  const labelAbove = (r: DOMRect): string | undefined => {
    let best: { text: string; gap: number } | undefined;
    for (const l of labels) {
      const gap = r.top - l.r.bottom;
      const overlaps = l.r.right >= r.left - 72 && l.r.left <= r.right;
      if (gap >= -4 && gap <= 40 && overlaps && (!best || gap < best.gap)) best = { text: l.text, gap };
    }
    return best?.text;
  };

  // 5) 위에서 아래 순서로, 오른쪽 = 나
  const rows = bubbles
    .map((el) => ({ el, r: el.getBoundingClientRect() }))
    .sort((a, b) => a.r.top - b.r.top);
  const turns: FrameChatTurn[] = [];
  for (const { el, r } of rows) {
    const gapLeft = r.left - rootRect.left;
    const gapRight = rootRect.left + rootWidth - r.right;
    const speaker: FrameChatTurn['speaker'] = gapRight < gapLeft ? 'me' : 'partner';
    const text = textOf(el);
    if (!text) continue;
    const label = speaker === 'partner' ? labelAbove(r) : undefined;
    turns.push(label ? { speaker, text, label } : { speaker, text });
  }

  const ok = turns.length >= 2 && turns.some((t) => t.speaker === 'me') && turns.some((t) => t.speaker === 'partner');
  return {
    origin: win.location.origin,
    ok,
    turns: turns.slice(-MAX_TURNS),
    reason: ok ? undefined : 'no_bubbles',
  };
}
