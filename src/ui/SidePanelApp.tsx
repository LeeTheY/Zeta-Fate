/**
 * @file Chrome Side Panel 최상위 앱 셸
 * - 제타 탭 컨텍스트 수신(자동 푸시·수동 동기화) 및 기기 간 sync 스토리지 변경 구독
 * - 내 사주 · 등장인물 궁합 순위 · KST 오늘의 운세 파생 계산
 * - 상단 헤더(쉽게/명리 토글 · 동기화) 및 3개 탭(궁합 분석 / 오늘의 운세 / 내 사주·도감) 라우팅
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Compass, HeartHandshake, RefreshCw } from 'lucide-react';
import type {
  CharacterBirthOverride,
  HistoryEntry,
  UserBirthInput,
  ZetaPlotContext,
} from '../shared/types';
import {
  clearHistory,
  removeHistoryEntry,
  loadHistory,
  loadLastContext,
  loadOverrides,
  loadUserBirth,
  saveOverride,
  saveUserBirth,
  upsertHistoryEntry,
  clearAllSavedData,
  onSyncedDataChanged,
} from '../shared/storage';
import { DEMO_PLOTS } from '../shared/demoPlots';
import { birthKey, DEFAULT_SELF_NAME } from '../shared/birthValidation';
import { buildHistoryEntry, computeTieAwareRanks, nextSelectedCharId } from '../shared/history';
import { josa } from '../shared/korean';
import { calculateSajuFromBirth, seoulDate } from '../engine/manse';
import { buildCharacterSaju } from '../engine/traitMapper';
import { evaluateCompatibility } from '../engine/compatibility';
import { generateDailyFortune } from '../engine/promptGenerator';
import { UserBirthSetup } from './features/onboarding/UserBirthSetup';
import { BootSkeleton, EmptyState } from './features/onboarding/EmptyState';
import { CustomCharacterForm } from './features/onboarding/CustomCharacterForm';
import { CompatibilityTab, type RankedCharacterItem } from './features/compatibility/CompatibilityTab';
import type { CoachSession } from './features/compatibility/ChatCoachCard';
import { DailyFortuneTab } from './features/daily/DailyFortuneTab';
import { MySajuHistoryTab } from './features/my-saju/MySajuHistoryTab';
import { NoticeFooter } from './components/NoticeFooter';
import { ZetaSajuLogo } from './components/SajuIcons';
import { Segmented } from './components/ui';
import { useToast } from './components/Toast';

type TabKey = 'compat' | 'daily' | 'my';

const TABS: Array<{ key: TabKey; label: string; icon: typeof HeartHandshake }> = [
  { key: 'compat', label: '궁합 분석', icon: HeartHandshake },
  { key: 'daily', label: '오늘의 운세', icon: Compass },
  { key: 'my', label: '내 사주·도감', icon: BookOpen },
];

/** 이 시간 넘게 머문 캐릭터만 도감에 남긴다 (페이지 이동 중 스쳐 간 결과가 기기 간 동기화되지 않게) */
const HISTORY_DWELL_MS = 1200;

/** 이 패널이 열린 창 번호. 다른 창의 제타 탭 소식과 구분한다 */
const panelWindowId = async (): Promise<number | undefined> => {
  try {
    return (await chrome.windows.getCurrent()).id;
  } catch {
    return undefined;
  }
};

export const SidePanelApp: React.FC = () => {
  const toast = useToast();
  const [booted, setBooted] = useState(false);
  const [userInput, setUserInput] = useState<UserBirthInput | null>(null);
  const [editingUser, setEditingUser] = useState(false);
  const [context, setContext] = useState<ZetaPlotContext | null>(null);
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Record<string, CharacterBirthOverride>>({});
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [activeTab, setActiveTab] = useState<TabKey>('compat');
  const [plainMode, setPlainMode] = useState<boolean>(true);
  const [loadingPage, setLoadingPage] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const tabRefs = useRef<Record<TabKey, HTMLButtonElement | null>>({ compat: null, daily: null, my: null });

  const currentPlotId = useRef<string | null>(null);
  /** 지금 열린 채팅방이 상세 페이지를 연 적 없는 방이면 그 제목 (화면의 캐릭터는 이전 것) */
  const [unlinkedRoom, setUnlinkedRoom] = useState<string | null>(null);
  /** 플롯별 대화 코칭 상태. 원문은 저장하지 않으므로 메모리에만 둔다 */
  const coachSessions = useRef(new Map<string, { current: CoachSession | null }>());
  const coachSessionFor = (plotId: string) => {
    const found = coachSessions.current.get(plotId) ?? { current: null };
    coachSessions.current.set(plotId, found);
    return found;
  };

  // #region 제타 탭 동기화 & 스토리지 구독
  const applyContext = useCallback((ctx: ZetaPlotContext) => {
    const prevPlotId = currentPlotId.current;
    currentPlotId.current = ctx.plotId;
    setContext(ctx);
    setUnlinkedRoom(null);
    // 같은 플롯을 다시 불러오면 고른 캐릭터를 유지하고, 새 플롯이면 null(= 궁합 1위 자동 선택)
    setSelectedCharId((prev) => nextSelectedCharId(prevPlotId, prev, ctx));
  }, []);

  const requestActiveTabContext = useCallback(
    async (manual = false) => {
      if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
        if (manual) toast('확장 프로그램 환경에서만 제타 탭을 읽을 수 있어요', 'error');
        return;
      }
      setLoadingPage(true);
      const minSpin = new Promise((r) => setTimeout(r, manual ? 420 : 0));

      try {
        const [res] = await Promise.all([
          panelWindowId().then((windowId) => chrome.runtime.sendMessage({ type: 'FORCE_REFRESH_ZETA_TAB', windowId })),
          minSpin,
        ]);

        if (manual && res?.status === 'page_loading') {
          toast('제타 페이지를 아직 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요');
          return;
        }

        if (res?.ok && res.context && res.context.characters?.length > 0) {
          const nextCtx = res.context as ZetaPlotContext;
          applyContext(nextCtx);
          if (res.status === 'room_uncached') setUnlinkedRoom(res.roomTitle || '이 채팅방');
          if (manual) {
            if (res.status === 'synced') {
              toast(`‘${nextCtx.title}’ 캐릭터를 불러왔어요`, 'success');
            } else if (res.status === 'room_quick') {
              toast(`‘${nextCtx.title}’ 채팅방 제목으로 간편 연결했어요`, 'success');
            } else if (res.status === 'room_uncached') {
              toast(`‘${res.roomTitle || '이 채팅방'}’의 상세 프로필을 먼저 한 번 열어 주세요`, 'error');
            } else if (res.status === 'zeta_home') {
              toast('지금은 제타 홈 화면이라 최근 캐릭터를 유지했어요');
            } else {
              toast('최근 인식된 캐릭터를 불러왔어요');
            }
          }
          return;
        }

        const cached = await loadLastContext();
        if (cached && cached.characters.length > 0) {
          applyContext(cached);
          if (manual) toast('열린 제타 캐릭터 탭이 없어 최근 기록을 표시해요');
        } else if (manual) {
          setContext(null);
          toast('zeta-ai.io에서 캐릭터 상세 페이지를 먼저 열어주세요', 'error');
        }
      } catch {
        const cached = await loadLastContext();
        if (cached && cached.characters.length > 0) applyContext(cached);
        if (manual) toast('제타 페이지를 한 번 클릭한 뒤 다시 눌러주세요', 'error');
      } finally {
        setLoadingPage(false);
      }
    },
    [applyContext, toast]
  );

  useEffect(() => {
    Promise.all([loadUserBirth(), loadOverrides(), loadHistory()]).then(([birth, ov, hist]) => {
      setUserInput(birth);
      setOverrides(ov);
      setHistory(hist);
      setBooted(true);
    });
    requestActiveTabContext(false);
  }, [requestActiveTabContext]);

  // 다른 기기(같은 구글 계정·크롬 동기화)에서 바뀐 생일·도감·캐릭터 생일을 바로 반영
  useEffect(
    () =>
      onSyncedDataChanged(async (change) => {
        const same = <T,>(a: T, b: T) => JSON.stringify(a) === JSON.stringify(b);
        if (change.birth) {
          const birth = await loadUserBirth();
          setUserInput((prev) => (same(prev, birth) ? prev : birth));
        }
        if (change.overrides) {
          const ov = await loadOverrides();
          setOverrides((prev) => (same(prev, ov) ? prev : ov));
        }
        if (change.history) {
          const hist = await loadHistory();
          setHistory((prev) => (same(prev, hist) ? prev : hist));
        }
      }),
    []
  );

  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.runtime?.onMessage) return;
    const listener = (message: { type?: string; payload?: ZetaPlotContext; windowId?: number }) => {
      const { type, payload, windowId } = message ?? {};
      if (type !== 'SIDEPANEL_CONTEXT_PUSH' || !payload) return;
      panelWindowId().then((mine) => {
        if (mine !== undefined && windowId !== undefined && mine !== windowId) return;
        if (payload.characters.length > 0) applyContext(payload);
        else setUnlinkedRoom(payload.pageType === 'room' ? payload.title : null);
      });
    };
    chrome.runtime.onMessage.addListener(listener);
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, [applyContext]);
  // #endregion

  // #region 사주 · 궁합 순위 · 일운 파생 상태
  const userSaju = useMemo(() => {
    if (!userInput) return null;
    return calculateSajuFromBirth({
      year: userInput.year,
      month: userInput.month,
      day: userInput.day,
      hour: userInput.hour,
      minute: userInput.minute ?? 0,
      solarTimeCorrection: userInput.solarTimeCorrection,
      source: 'user_birth',
    });
  }, [userInput]);

  const rankedCharacters = useMemo<RankedCharacterItem[]>(() => {
    if (!userSaju || !userInput || !context || context.characters.length === 0) return [];
    const items = context.characters.map((char) => {
      const charKey = `${context.plotId}::${char.name}`;
      const saju = buildCharacterSaju({
        plotId: context.plotId,
        plotTitle: context.title,
        plotSummary: context.summary,
        character: char,
        override: overrides[charKey],
        // 나이 정보 없는 캐릭터는 나와 동갑 (띠는 입춘 기준 내 년주 그대로)
        sameAgeYear: userInput.year,
        sameAgeYearPillar: userSaju.year,
      });
      const compatibility = evaluateCompatibility(userSaju, saju, char.name, {
        selfName: userInput?.name || DEFAULT_SELF_NAME,
      });
      return { character: char, saju, compatibility, rank: 0 };
    });
    items.sort((a, b) => b.compatibility.score - a.compatibility.score);
    const ranks = computeTieAwareRanks(items.map((i) => i.compatibility.score));
    return items.map((item, idx) => ({ ...item, rank: ranks[idx] }));
  }, [userSaju, context, overrides, userInput]);

  const selectedItem = useMemo(() => {
    if (rankedCharacters.length === 0) return null;
    return (
      rankedCharacters.find((item) => item.character.id === selectedCharId) ??
      rankedCharacters[0]
    );
  }, [rankedCharacters, selectedCharId]);

  // 기본 선택(1위)을 한 번 확정해 고정한다. 생일 보정 등으로 순위가 바뀌어도 보던 캐릭터가 유지된다.
  useEffect(() => {
    if (selectedCharId === null && rankedCharacters.length > 0) {
      setSelectedCharId(rankedCharacters[0].character.id);
    }
  }, [selectedCharId, rankedCharacters]);

  useEffect(() => {
    if (!selectedItem || !context || !userInput) return;
    const entry = buildHistoryEntry(context, selectedItem);
    if (!entry) return; // 데모 체험은 도감에 남기지 않는다
    const id = window.setTimeout(() => {
      upsertHistoryEntry({ ...entry, selfKey: birthKey(userInput) }).then(setHistory);
    }, HISTORY_DWELL_MS);
    return () => window.clearTimeout(id);
  }, [selectedItem, context, userInput]);

  // 한국 시간(KST) 자정이 지나면 오늘의 운세·일진이 자동으로 갱신되도록 날짜 키를 추적한다
  const formatSeoulDateKey = () => {
    const { year, month, day } = seoulDate();
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  };
  const [todayKey, setTodayKey] = useState(formatSeoulDateKey);

  useEffect(() => {
    const id = window.setInterval(() => {
      const nextKey = formatSeoulDateKey();
      setTodayKey((prev) => (prev === nextKey ? prev : nextKey));
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  const dailyFortune = useMemo(() => {
    if (!userSaju || !selectedItem) return null;
    void todayKey;
    return generateDailyFortune({
      user: userSaju,
      character: selectedItem.saju,
      characterName: selectedItem.character.name,
    });
  }, [userSaju, selectedItem, todayKey]);
  // #endregion

  // #region 탭 전환 & 생일 저장 핸들러
  // 궁합 카드의 "생일 입력" 안내에서 넘어오면 운세 탭의 생일 입력칸을 펼친 채로 연다
  const [birthFormRequested, setBirthFormRequested] = useState(false);

  const changeTab = (key: TabKey) => {
    setActiveTab(key);
    setBirthFormRequested(false);
    window.scrollTo({ top: 0 });
  };

  const requestCharacterBirth = () => {
    setActiveTab('daily');
    setBirthFormRequested(true);
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    const nextIdx =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
        ? TABS.length - 1
        : (idx + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length;
    const next = TABS[nextIdx].key;
    changeTab(next);
    tabRefs.current[next]?.focus();
  };

  const handleSaveUser = async (input: UserBirthInput) => {
    const saved = await saveUserBirth(input);
    setUserInput(input);
    setEditingUser(false);
    if (saved) toast('생년월일을 저장했어요', 'success');
    else toast('이번 화면에는 적용했지만 저장하지 못했어요. 잠시 뒤 다시 저장해 주세요', 'error');
  };

  const handleSaveCharOverride = async (ov: CharacterBirthOverride | null) => {
    if (!context || !selectedItem) return;
    const charKey = `${context.plotId}::${selectedItem.character.name}`;
    const { overrides: next, ok } = await saveOverride(charKey, ov);
    setOverrides(next);
    if (!ok) toast('저장하지 못했어요. 직접 입력한 생일이 너무 많거나 잠시 저장이 막혔어요', 'error');
    else toast(ov ? `${selectedItem.character.name}의 생일을 적용했어요` : '생일 설정을 초기화했어요', 'success');
  };

  const pickDemo = (demo: ZetaPlotContext) => {
    applyContext(demo);
    setShowCustomForm(false);
    window.scrollTo({ top: 0 });
  };

  const showMain = Boolean(userInput) && !editingUser;
  // 생일 수정 화면에서 돌아오면 사라진 버튼 대신 현재 탭으로 포커스를 옮긴다
  const wasEditing = useRef(false);
  useEffect(() => {
    if (wasEditing.current && !editingUser) tabRefs.current[activeTab]?.focus();
    wasEditing.current = editingUser;
  }, [editingUser, activeTab]);

  const statusLabel = unlinkedRoom
    ? `연결 안 된 채팅방 · ${unlinkedRoom}`
    : context?.isCustom
    ? `직접 입력 · ${context.title}`
    : context?.isDemo
    ? '예시 캐릭터 체험 중'
    : context?.isRoomFallback
    ? `간편 연결 · ${context.title}`
    : context?.pageType === 'room'
    ? `채팅방 연동 · ${context.title}`
    : context?.pageType === 'plot'
    ? `인식됨 · ${context.title}`
    : 'zeta-ai.io 연결 대기 중';
  const isLive = Boolean(context && !context.isDemo && !context.isCustom && !context.isRoomFallback && !unlinkedRoom);
  // #endregion

  return (
    <div className="flex min-h-screen flex-col bg-ink text-fg">
      {/* 1. 상단 고정 헤더 & 탭 메뉴 */}
      <header className="sticky top-0 z-30 border-b border-line bg-ink/90 px-4 pt-3 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 pb-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <ZetaSajuLogo className="h-8 w-8 shrink-0" />
            <div className="min-w-0">
              <h1 className="text-sm font-bold tracking-tight text-fg">제타 인연록</h1>
              <p className="flex min-w-0 items-center gap-1.5 text-micro text-fg-3">
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                    isLive
                      ? 'bg-success shadow-[0_0_0_3px_rgb(52_211_153/0.18)]'
                      : context?.isDemo || context?.isCustom || context?.isRoomFallback || unlinkedRoom
                      ? 'bg-warning'
                      : 'bg-fg-4'
                  }`}
                />
                <span className="truncate">{statusLabel}</span>
              </p>
            </div>
          </div>

          {showMain && (
            <div className="flex shrink-0 items-center gap-1.5">
              <Segmented
                label="풀이 표기 방식"
                size="sm"
                value={plainMode ? 'plain' : 'hanja'}
                onChange={(v) => setPlainMode(v === 'plain')}
                options={[
                  { value: 'plain', label: '쉽게' },
                  { value: 'hanja', label: '명리' },
                ]}
              />
              <button
                type="button"
                onClick={() => requestActiveTabContext(true)}
                disabled={loadingPage}
                aria-busy={loadingPage}
                className="flex h-[30px] items-center gap-1 rounded-lg border border-line-strong bg-surface px-2.5 text-micro font-semibold text-fg transition-colors hover:border-primary/60 hover:bg-surface-2 active:scale-95 disabled:opacity-60"
                title="현재 열린 제타 탭에서 캐릭터 다시 불러오기"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-primary-soft ${loadingPage ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{loadingPage ? '읽는 중' : '동기화'}</span>
              </button>
            </div>
          )}
        </div>

        {showMain && (
          <nav aria-label="주요 메뉴">
            <div role="tablist" className="flex gap-5">
              {TABS.map(({ key, label, icon: Icon }, idx) => {
                const isActive = activeTab === key;
                return (
                  <button
                    key={key}
                    ref={(el) => {
                      tabRefs.current[key] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`tab-${key}`}
                    aria-selected={isActive}
                    aria-controls="tab-panel"
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => changeTab(key)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={`relative flex items-center gap-1.5 pb-2.5 text-xs font-semibold transition-colors ${
                      isActive ? 'text-fg' : 'text-fg-3 hover:text-fg-2'
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-primary-soft' : ''}`} aria-hidden="true" />
                    {label}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0 h-[2px] origin-left rounded-full bg-primary transition-transform duration-300 ease-out-expo ${
                        isActive ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {/* 2. 탭별 메인 화면 */}
      <main
        className="flex-1 p-4"
        id="tab-panel"
        role={showMain ? 'tabpanel' : undefined}
        aria-labelledby={showMain ? `tab-${activeTab}` : undefined}
      >
        {showMain && unlinkedRoom && activeTab !== 'my' && (
          <div role="status" className="mb-4 rounded-xl border border-warning/40 bg-warning/10 px-3 py-2.5 text-xs leading-relaxed text-fg-2">
            <p>
              ‘{unlinkedRoom}’ 채팅방은 아직 연결되지 않았어요. 이 캐릭터의 상세 페이지를 한 번 열어 주거나{' '}
              <button
                type="button"
                onClick={() => setShowCustomForm((v) => !v)}
                className="font-semibold text-primary-soft underline underline-offset-2 hover:text-fg"
              >
                직접 입력
              </button>
              으로 바로 볼 수 있어요.
              {context && ` 아래는 이전에 본 ‘${context.title}’ 결과예요.`}
            </p>
          </div>
        )}
        {showMain && !unlinkedRoom && context?.isRoomFallback && activeTab !== 'my' && (
          <div role="status" className="mb-4 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2.5 text-xs leading-relaxed text-fg-2">
            <p>
              ‘{context.title}’ 채팅방 제목으로 간편 연결했어요. 캐릭터 상세 페이지를 한 번 열면 세부 설정과 다인 캐릭터까지 반영돼요.{' '}
              <button
                type="button"
                onClick={() => setShowCustomForm((v) => !v)}
                className="font-semibold text-primary-soft underline underline-offset-2 hover:text-fg"
              >
                설정 직접 입력
              </button>
            </p>
          </div>
        )}
        {showMain && showCustomForm && activeTab !== 'my' && (
          <div className="mb-4 rounded-2xl border border-line-strong bg-surface p-3.5">
            <p className="mb-2.5 text-xs font-bold text-fg">캐릭터 직접 입력</p>
            <CustomCharacterForm
              initial={context}
              onApply={pickDemo}
              onCancel={() => setShowCustomForm(false)}
            />
          </div>
        )}
        {!booted ? (
          <BootSkeleton />
        ) : !userInput || editingUser ? (
          <UserBirthSetup
            initial={userInput}
            onSave={handleSaveUser}
            onCancel={userInput ? () => setEditingUser(false) : undefined}
          />
        ) : (
          <div key={`${activeTab}-${context?.plotId ?? 'none'}`} className="animate-enter">
            {activeTab === 'my' && userSaju ? (
              <MySajuHistoryTab
                userInput={userInput}
                userSaju={userSaju}
                history={history}
                plainMode={plainMode}
                onEditUser={() => setEditingUser(true)}
                onRemoveEntry={async (entry) => {
                  const ok = await removeHistoryEntry(entry.key);
                  setHistory(await loadHistory());
                  if (ok) toast(`${josa(entry.characterName, '을/를')} 도감에서 뺐어요`);
                  else toast('지우지 못했어요. 잠시 뒤 다시 시도해 주세요', 'error');
                }}
                onClearHistory={async () => {
                  const ok = await clearHistory();
                  setHistory(await loadHistory());
                  if (ok) toast('인연 도감을 비웠어요');
                  else toast('지우지 못했어요. 잠시 뒤 다시 시도해 주세요', 'error');
                }}
              />
            ) : !selectedItem || !userSaju ? (
              <EmptyState onPickDemo={pickDemo} onSync={() => requestActiveTabContext(true)} />
            ) : activeTab === 'compat' ? (
              <CompatibilityTab
                userName={userInput.name}
                userSaju={userSaju}
                selected={selectedItem}
                rankedList={rankedCharacters}
                daily={dailyFortune}
                plainMode={plainMode}
                onSelectCharacter={setSelectedCharId}
                onRequestBirthInput={requestCharacterBirth}
                contextUrl={context?.url ?? ''}
                coachSession={coachSessionFor(context?.plotId ?? '')}
              />
            ) : dailyFortune ? (
              <DailyFortuneTab
                key={`${context?.plotId}::${selectedItem.character.id}`}
                character={selectedItem.character}
                characterElement={selectedItem.saju.dayMaster.stemElement}
                daily={dailyFortune}
                override={overrides[`${context?.plotId}::${selectedItem.character.name}`]}
                plainMode={plainMode}
                onSaveOverride={handleSaveCharOverride}
                openBirthForm={birthFormRequested}
                onBirthFormOpened={() => setBirthFormRequested(false)}
              />
            ) : null}
          </div>
        )}

        {/* 3. 예시 캐릭터 전환 바 & 하단 유의사항 */}
        {showMain && (context?.isDemo || context?.isCustom) && activeTab !== 'my' && (
          <div className="mt-5 rounded-2xl border border-dashed border-line-strong p-3">
            <p className="mb-2 text-xs text-fg-3">
              다른 예시나 직접 입력으로 바꿔보기 · 실제 제타 페이지를 열고 <strong className="text-fg-2">동기화</strong>를 누르면
              그 캐릭터로 전환돼요
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_PLOTS.map((d) => (
                <button
                  key={d.plotId}
                  type="button"
                  aria-pressed={context.plotId === d.plotId}
                  onClick={() => pickDemo(d)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    context.plotId === d.plotId
                      ? 'bg-primary text-white'
                      : 'bg-surface text-fg-3 hover:bg-surface-2 hover:text-fg'
                  }`}
                >
                  {d.shortLabel ?? d.title}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={Boolean(context.isCustom) || showCustomForm}
                onClick={() => setShowCustomForm((v) => !v)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  context.isCustom || showCustomForm
                    ? 'bg-primary text-white'
                    : 'bg-surface text-fg-3 hover:bg-surface-2 hover:text-fg'
                }`}
              >
                {context.isCustom ? '직접 입력 수정' : '+ 직접 입력'}
              </button>
            </div>
          </div>
        )}

        {booted && (
          <NoticeFooter
            onClearAll={async () => {
              if (!(await clearAllSavedData())) {
                toast('일부 정보를 지우지 못했어요. 잠시 뒤 다시 시도해 주세요', 'error');
                return;
              }
              coachSessions.current.clear();
              setUserInput(null);
              setEditingUser(false);
              setHistory([]);
              setOverrides({});
              toast('저장된 정보를 모두 지웠어요');
            }}
          />
        )}
      </main>
    </div>
  );
};
