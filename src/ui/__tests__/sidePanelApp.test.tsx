// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeChrome } from '../../test/fakeChrome';
import { button, click, flush, render, type } from '../../test/render';
import type { HistoryEntry, ZetaPlotContext } from '../../shared/types';

const PANEL_WINDOW = 7;
const plot = (id: string, title: string, names: string[]): ZetaPlotContext => ({
  plotId: id,
  title,
  summary: '',
  url: `https://zeta-ai.io/ko/plots/${id}/profile`,
  pageType: 'plot',
  characters: names.map((name, i) => ({ id: `${id}-${i}`, name, description: `${name} 다정한 사람`, parsedBirth: { year: 1998, month: 3, day: 5 + i } })),
  extractedAt: 1,
});
const quickRoom = (title: string): ZetaPlotContext => ({
  ...plot(`__room__:r9`, title, [title]),
  url: 'https://zeta-ai.io/ko/rooms/r9',
  pageType: 'room',
  isRoomFallback: true,
});
const emptyRoom = (title: string): ZetaPlotContext => ({ ...plot('r9', title, []), url: 'https://zeta-ai.io/ko/rooms/r9', pageType: 'room' });

let fake: ReturnType<typeof fakeChrome>;
let listeners: Array<(m: unknown) => void>;
let unmount: () => Promise<void>;
const push = (payload: ZetaPlotContext, windowId = PANEL_WINDOW) =>
  act(async () => {
    listeners.forEach((l) => l({ type: 'SIDEPANEL_CONTEXT_PUSH', payload, windowId }));
    await new Promise((r) => setTimeout(r, 0));
  });
const text = () => document.body.textContent ?? '';
const historyKeys = () => Object.keys(fake.sync.data).filter((k) => k.startsWith('zeta_saju_h:'));

async function mount() {
  vi.resetModules();
  const [{ SidePanelApp }, { ToastProvider }] = await Promise.all([import('../SidePanelApp'), import('../components/Toast')]);
  ({ unmount } = await render(<ToastProvider><SidePanelApp /></ToastProvider>));
  await flush(20);
}

// 화면 코드 전체를 처음 변환하는 시간이 첫 테스트의 제한 시간에 들어가지 않게 미리 불러온다
beforeAll(() => import('../SidePanelApp').then(() => undefined), 60_000);

beforeEach(async () => {
  fake = fakeChrome();
  listeners = [];
  window.scrollTo = vi.fn() as never;
  vi.stubGlobal('chrome', {
    ...fake.chrome,
    windows: { getCurrent: vi.fn(async () => ({ id: PANEL_WINDOW })) },
    runtime: {
      sendMessage: vi.fn(async () => ({ ok: true, status: 'no_zeta_tab', context: null })),
      onMessage: {
        addListener: (l: (m: unknown) => void) => listeners.push(l),
        removeListener: (l: (m: unknown) => void) => listeners.splice(listeners.indexOf(l), 1),
      },
    },
  });
  fake.sync.data.zeta_saju_user_birth = { name: '길동', year: 1997, month: 7, day: 7, hour: null };
});
afterEach(async () => {
  await unmount();
  vi.unstubAllGlobals();
});

describe('보고 있는 페이지와 패널 맞추기', () => {
  it('다른 창에서 온 알림은 무시한다', async () => {
    await mount();
    await push(plot('p1', '첫 플롯', ['하늘']));
    await push(plot('p2', '다른 창 플롯', ['바다']), 99);
    expect(text()).toContain('인식됨 · 첫 플롯');
    expect(text()).not.toContain('다른 창 플롯');
  });

  it('미방문 채팅방 간편 연결은 그 방 제목으로 바로 궁합을 보여주고 도감에는 남기지 않으며, 정식 플롯이 오면 안내를 지운다', async () => {
    await mount();
    await push(plot('p1', '첫 플롯', ['하늘']));
    await push(quickRoom('낯선 방'));
    expect(text()).toContain('간편 연결 · 낯선 방');
    expect(text()).toContain('상세 페이지를 한 번 열면');
    expect(text()).toContain('길동 × 낯선 방');
    await flush(1400);
    expect(historyKeys()).not.toContain('zeta_saju_h:__room__:r9::낯선 방');
    await push(plot('p1', '첫 플롯', ['하늘']));
    expect(text()).not.toContain('간편 연결');
  });

  it('방 제목조차 읽지 못한 빈 채팅방이면 연결 안내 배너를 띄운다', async () => {
    await mount();
    await push(plot('p1', '첫 플롯', ['하늘']));
    await push(emptyRoom('제목만 있는 빈 컨텍스트'));
    expect(text()).toContain('아직 연결되지 않았어요');
  });

  it('제타 페이지가 없어도 캐릭터 직접 입력으로 이름과 성격을 넣으면 바로 분석하고 도감은 오염시키지 않는다', async () => {
    await mount();
    await click('캐릭터 직접 입력');
    await type(document.querySelector<HTMLInputElement>('#custom-char-name')!, '백하진');
    await type(document.querySelector<HTMLTextAreaElement>('#custom-char-desc')!, '냉철하고 완벽주의적인 북부 대공');
    await click('이 캐릭터로 분석하기');
    expect(text()).toContain('직접 입력 · 백하진');
    expect(text()).toContain('길동 × 백하진');
    await flush(1400);
    expect(historyKeys()).toEqual([]);
  });

  it('잠깐 스쳐 간 플롯은 도감에 남기지 않고, 머문 플롯만 남긴다', async () => {
    await mount();
    await push(plot('p1', '첫 플롯', ['하늘']));
    await push(plot('p2', '둘째 플롯', ['바다']));
    await flush(1400);
    expect(historyKeys()).toEqual(['zeta_saju_h:p2::바다']);
  });
});

describe('저장 정보 지우기', () => {
  it('모두 지우면 저장소가 비고 첫 화면으로 돌아간다', async () => {
    await mount();
    await click('저장된 정보 모두 지우기');
    await click('지우기');
    await flush(20);
    expect(fake.sync.data).toEqual({});
    expect(text()).toContain('저장된 정보를 모두 지웠어요');
    expect(text()).toContain('내 생년월일 설정');
  });

  it('지우지 못하면 화면을 비우지 않고 실패를 알린다', async () => {
    await mount();
    fake.sync.remove = async () => {
      throw new Error('MAX_WRITE_OPERATIONS_PER_MINUTE');
    };
    await click('저장된 정보 모두 지우기');
    const confirm = Array.from(document.querySelectorAll('button')).find((b) => b.textContent === '지우기')!;
    await act(async () => confirm.click());
    await flush(20);
    expect(text()).toContain('일부 정보를 지우지 못했어요');
    expect(text()).not.toContain('모두 지웠어요');
    expect(text()).not.toContain('내 생년월일 설정');
  });

  it('도감 항목을 지우지 못하면 실패를 알리고, 지우면 포커스를 도감 제목으로 옮긴다', async () => {
    fake.sync.data['zeta_saju_h:p1::하늘'] = historyEntry('하늘', 70);
    await mount();
    await click('내 사주·도감');
    const remove = fake.sync.remove;
    fake.sync.remove = async () => {
      throw new Error('quota');
    };
    await click('하늘 도감에서 삭제');
    await clickExact('삭제');
    expect(text()).toContain('지우지 못했어요');
    expect(historyKeys()).toHaveLength(1);
    fake.sync.remove = remove;
    await click('하늘 도감에서 삭제');
    await clickExact('삭제');
    expect(historyKeys()).toHaveLength(0);
    expect(document.activeElement?.id).toBe('dex-title');
  });
});

const clickExact = async (label: string) => {
  await act(async () => Array.from(document.querySelectorAll('button')).find((b) => b.textContent === label)!.click());
  await flush(20);
};

function historyEntry(name: string, score: number, extra: Partial<HistoryEntry> = {}): HistoryEntry {
  return {
    key: `p1::${name}`, plotId: 'p1', plotTitle: '첫 플롯', characterId: name, characterName: name, url: 'https://zeta-ai.io/ko/plots/p1/profile',
    score, grade: '찰떡 케미', characterElement: 'wood', characterDayLabel: '갑자', source: 'profile_birth', updatedAt: 1, ...extra,
  };
}

describe('탭 이동과 생일 변경', () => {
  it('탭을 옮겨도 입력하던 대화와 코칭 결과가 남는다', async () => {
    await mount();
    await push(plot('p1', '첫 플롯', ['하늘']));
    await type(document.querySelector<HTMLTextAreaElement>('#coach-input')!, '하늘: 왜 왔어?');
    await click('오늘의 운세');
    await click('궁합 분석');
    expect(document.querySelector<HTMLTextAreaElement>('#coach-input')!.value).toBe('하늘: 왜 왔어?');
    await click('코칭 받기');
    await click('오늘의 운세');
    await click('궁합 분석');
    expect(text()).toContain('다음 대사');
    // 다른 플롯에는 섞이지 않는다
    await push(plot('p2', '둘째 플롯', ['바다']));
    expect(document.querySelector<HTMLTextAreaElement>('#coach-input')!.value).toBe('');
    // 원문은 어디에도 저장하지 않는다
    expect(JSON.stringify([fake.sync.data, fake.local.data, { ...localStorage }])).not.toContain('왜 왔어');
  });

  it('이전 생일로 계산한 도감 점수는 표시하고 최고 궁합·필터에서 뺀다', async () => {
    fake.sync.data['zeta_saju_h:p1::옛날'] = historyEntry('옛날', 95, { selfKey: 'old-birth' });
    fake.sync.data['zeta_saju_h:p1::예전'] = historyEntry('예전', 81);
    await mount();
    await click('내 사주·도감');
    const rows = Array.from(document.querySelectorAll('li')).filter((li) => /옛날|예전/.test(li.textContent ?? ''));
    const old = rows.find((li) => li.textContent!.includes('옛날'))!;
    const legacy = rows.find((li) => li.textContent!.includes('예전'))!;
    expect(old.textContent).toContain('이전 생일 기준');
    expect(old.textContent).not.toContain('최고 궁합');
    expect(legacy.textContent).toContain('최고 궁합');
    expect(button('80점+ 찰떡').textContent).toContain('1');
  });
});
