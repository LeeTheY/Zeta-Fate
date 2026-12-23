// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render } from '../../test/render';
import { ChatCoachCard, type CoachSession } from '../features/compatibility/ChatCoachCard';
import { ToastProvider } from '../components/Toast';
import { readZetaRoom, type ChatImportResult } from '../chatImport';

vi.mock('../chatImport', async (original) => ({
  ...(await original<typeof import('../chatImport')>()),
  canImportChat: () => true,
  readZetaRoom: vi.fn(),
}));

const turns = [{ id: 0, speaker: 'partner' as const, text: '왔어요?', guessed: false, name: '하늘' }];
const room = { tabId: 1, url: 'https://zeta-ai.io/ko/rooms/r1' };
const STALE = '새 대화를 읽지 못하고 있어요';
const reply = (r: ChatImportResult) => vi.mocked(readZetaRoom).mockResolvedValue(r);
const tick = (times = 1) => act(async () => void (await vi.advanceTimersByTimeAsync(4000 * times)));
const text = () => document.body.textContent ?? '';
let unmount: () => Promise<void>;

beforeEach(async () => {
  vi.useFakeTimers();
  vi.mocked(readZetaRoom).mockReset();
  const session: { current: CoachSession | null } = {
    current: { draft: '', rawTurns: turns, source: 'room', follow: true, followNote: '', room, registerOverride: null, manual: new Map() },
  };
  ({ unmount } = await render(
    <ToastProvider>
      <ChatCoachCard selfName="나" characterName="하늘" characterElement="wood" contextUrl={room.url} session={session} />
    </ToastProvider>
  ));
});
afterEach(async () => {
  await unmount();
  vi.useRealTimers();
});

it('연속 세 번 못 읽으면 알리고, 다시 읽히면 안내를 지운다', async () => {
  reply({ ok: false, reason: 'not_found' });
  await tick(2);
  expect(text()).not.toContain(STALE);
  await tick();
  expect(text()).toContain(STALE);
  reply({ ok: true, turns, room });
  await tick();
  expect(text()).not.toContain(STALE);
});

it.each([
  ['room_changed', '채팅방이 닫히거나 바뀌어 따라가기를 멈췄어요'],
  ['denied', '권한이 꺼져 따라가기를 멈췄어요'],
] as const)('%s이면 이유를 알리고 더 읽지 않는다', async (reason, message) => {
  reply({ ok: false, reason });
  await tick();
  expect(text()).toContain(message);
  await tick(3);
  expect(readZetaRoom).toHaveBeenCalledTimes(1);
});
