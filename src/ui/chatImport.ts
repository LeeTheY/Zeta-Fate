import { readChatInFrame, type FrameChatResult } from '../content/chatFrameReader';
import type { ChatTurn, Speaker } from '../engine/chatCoach';

/** 제타 채팅 본문이 들어 있는 iframe 출처 (2026-12-22 실측) 및 자체 렌더링 전환 대비 허용 출처 */
export const CHAT_FRAME_ORIGIN = 'https://frame.pingpong.ai';
export const ALLOWED_CHAT_ORIGINS = [CHAT_FRAME_ORIGIN, 'https://zeta-ai.io'];

export type ChatImportResult =
  | { ok: true; turns: ChatTurn[]; room: RoomTab }
  | { ok: false; reason: 'unsupported' | 'reload_needed' | 'denied' | 'not_room' | 'room_mismatch' | 'room_changed' | 'not_found' | 'error' };

/** 처음 가져온 채팅방 탭 (자동 따라가기는 이 탭만 다시 읽는다) */
export interface RoomTab {
  tabId: number;
  url: string;
}

const ROOM_URL = /^https:\/\/zeta-ai\.io\/[^/]+\/rooms\/[^/?#]+/;
const roomPath = (url: string) => url.match(ROOM_URL)?.[0] ?? '';

export const CHAT_IMPORT_MESSAGE: Record<Exclude<ChatImportResult, { ok: true }>['reason'], string> = {
  unsupported: '이 화면에서는 자동 가져오기를 쓸 수 없어요. 대화를 복사해 붙여 넣어 주세요.',
  reload_needed:
    '확장 프로그램을 새로 불러와야 권한 창이 떠요. 크롬 주소창에 chrome://extensions 를 열고 제타 인연록의 새로고침(↻)을 누른 뒤, 사이드패널을 다시 열어 주세요.',
  denied: '권한 창에서 허용을 눌러야 가져올 수 있어요. 대화를 복사해 붙여 넣어도 코칭받을 수 있어요.',
  not_room: '제타 채팅방 탭을 앞에 띄운 상태에서 다시 눌러 주세요.',
  room_mismatch: '지금 열린 채팅방과 위에 보이는 캐릭터가 달라요. 동기화를 누른 뒤 다시 가져와 주세요.',
  room_changed: '처음 가져온 채팅방이 닫혔거나 다른 페이지로 바뀌었어요. 다시 가져와 주세요.',
  not_found: '채팅창에서 대화를 찾지 못했어요. 대화를 복사해 붙여 넣어 주세요.',
  error: '대화를 읽지 못했어요. 대화를 복사해 붙여 넣어 주세요.',
};

export function canImportChat(): boolean {
  return typeof chrome !== 'undefined' && typeof chrome.scripting?.executeScript === 'function' && typeof chrome.permissions?.request === 'function';
}

/**
 * 현재 제타 채팅방의 대화를 읽어 온다.
 * 반드시 버튼 클릭 직후(사용자 제스처 안에서) 불러야 한다 — 권한 요청 창이 그 조건에서만 뜬다.
 * 권한은 설치 때가 아니라 이 버튼을 처음 누를 때만 묻는다 (manifest optional_host_permissions).
 */
export interface RoomNames {
  partnerName: string;
  otherNames: string[];
}

/**
 * 말풍선 목록 → 코칭용 말 차례.
 * 캐릭터 말풍선은 이름표(위쪽 글자 또는 첫 줄)가 대상 캐릭터면 partner, 같은 플롯의 다른 캐릭터면 other.
 * 이름표가 없으면 바로 앞 캐릭터 말풍선의 이름을 이어받고, 그것도 없으면 대상 캐릭터로 본다.
 * 같은 사람의 연속 말풍선은 합친다.
 */
export function toChatTurns(bubbles: FrameChatResult['turns'], names: RoomNames): ChatTurn[] {
  const known = [names.partnerName, ...names.otherNames].filter(Boolean);
  const turns: ChatTurn[] = [];
  let lastName: string | undefined;
  for (const b of bubbles) {
    let text = b.text;
    let name: string | undefined;
    if (b.speaker === 'partner') {
      const firstLine = text.split('\n')[0].trim();
      if (b.label && known.includes(b.label)) name = b.label;
      else if (known.includes(firstLine)) {
        name = firstLine;
        // 이름만 있는 말풍선은 대사가 없으므로 버린다
        text = text.includes('\n') ? text.slice(text.indexOf('\n') + 1).trim() : '';
      }
      name ??= lastName ?? names.partnerName;
      lastName = name;
    }
    if (!text) continue;
    const speaker: Speaker = b.speaker === 'me' ? 'me' : name === names.partnerName ? 'partner' : 'other';
    const last = turns[turns.length - 1];
    if (last && last.speaker === speaker && last.name === name) last.text += `\n${text}`;
    else turns.push({ id: turns.length, speaker, text, guessed: false, name });
  }
  return turns;
}

/**
 * 이미 허용된 권한으로만 처음 가져온 그 채팅방 탭을 다시 읽는다.
 * 자동 따라가기용: 사용자 클릭 없이 불리므로 권한 창을 띄우지 않고, 다른 탭·다른 방으로 옮겨 가면 읽지 않는다.
 */
export async function readZetaRoom(names: RoomNames, room: RoomTab): Promise<ChatImportResult> {
  if (!canImportChat()) return { ok: false, reason: 'unsupported' };
  const has = await chrome.permissions.contains({ origins: [`${CHAT_FRAME_ORIGIN}/*`] }).catch(() => false);
  if (!has) return { ok: false, reason: 'denied' };
  return readRoom(names, room);
}

async function readRoom(names: RoomNames, pinned?: RoomTab, contextUrl = ''): Promise<ChatImportResult> {
  try {
    const tab = pinned
      ? await chrome.tabs.get(pinned.tabId).catch(() => undefined)
      : (await chrome.tabs.query({ active: true, lastFocusedWindow: true }))[0];
    const path = roomPath(tab?.url ?? '');
    if (pinned && (!tab?.id || path !== pinned.url)) return { ok: false, reason: 'room_changed' };
    if (!tab?.id || !path) return { ok: false, reason: 'not_room' };
    if (!pinned && path !== roomPath(contextUrl)) return { ok: false, reason: 'room_mismatch' };
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: readChatInFrame,
      args: [ALLOWED_CHAT_ORIGINS],
    });
    const frame = results
      .map((r) => r.result as FrameChatResult | undefined)
      .filter((r): r is FrameChatResult => Boolean(r && r.ok && ALLOWED_CHAT_ORIGINS.includes(r.origin)))
      .sort((a, b) => b.turns.length - a.turns.length)[0];
    if (!frame) return { ok: false, reason: 'not_found' };
    return { ok: true, turns: toChatTurns(frame.turns, names), room: { tabId: tab.id, url: path } };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

/** contextUrl: 패널에 보이는 캐릭터를 인식한 페이지 주소. 다른 방의 대화를 이 캐릭터의 말로 읽지 않도록 비교한다 */
export async function importChatFromZetaTab(names: RoomNames, contextUrl: string): Promise<ChatImportResult> {
  if (!canImportChat()) return { ok: false, reason: 'unsupported' };
  const wanted = { origins: [`${CHAT_FRAME_ORIGIN}/*`] };
  // 설치된 매니페스트에 선택 권한이 없으면(빌드 후 확장을 새로 불러오지 않음) 크롬은 창을 띄우지 않고 오류만 낸다
  const declared = (chrome.runtime.getManifest().optional_host_permissions ?? []).includes(wanted.origins[0]);
  if (!declared) return { ok: false, reason: 'reload_needed' };
  let granted = false;
  try {
    // 제스처가 끊기지 않도록 다른 await보다 먼저 요청한다. 이미 허용돼 있으면 창 없이 바로 true가 온다
    granted = await chrome.permissions.request(wanted);
  } catch (err) {
    console.warn('[제타 인연록] 권한 요청 실패', err);
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, reason: /manifest|Only permissions/i.test(message) ? 'reload_needed' : 'error' };
  }
  if (!granted) return { ok: false, reason: 'denied' };
  return readRoom(names, undefined, contextUrl);
}
