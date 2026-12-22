import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Compass, HeartHandshake, MousePointerClick, RefreshCw, Sparkles, UserRound } from 'lucide-react';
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
import { DEFAULT_SELF_NAME } from '../shared/birthValidation';
import { buildHistoryEntry, computeTieAwareRanks, nextSelectedCharId } from '../shared/history';
import { josa } from '../shared/korean';
import { calculateSajuFromBirth } from '../engine/manse';
import { buildCharacterSaju } from '../engine/traitMapper';
import { evaluateCompatibility } from '../engine/compatibility';
import { generateDailyFortune } from '../engine/promptGenerator';
import { UserBirthSetup } from './components/UserBirthSetup';
import { CompatibilityTab, type RankedCharacterItem } from './components/CompatibilityTab';
import { DailyFortuneTab } from './components/DailyFortuneTab';
import { MySajuHistoryTab } from './components/MySajuHistoryTab';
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
  const tabRefs = useRef<Record<TabKey, HTMLButtonElement | null>>({ compat: null, daily: null, my: null });

  const currentPlotId = useRef<string | null>(null);

  const applyContext = useCallback((ctx: ZetaPlotContext) => {
    const prevPlotId = currentPlotId.current;
    currentPlotId.current = ctx.plotId;
    setContext(ctx);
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
          chrome.runtime.sendMessage({ type: 'FORCE_REFRESH_ZETA_TAB' }),
          minSpin,
        ]);

        if (res?.ok && res.context && res.context.characters?.length > 0) {
          const nextCtx = res.context as ZetaPlotContext;
          applyContext(nextCtx);
          if (manual) {
            if (res.status === 'synced') {
              toast(`‘${nextCtx.title}’ 캐릭터를 불러왔어요`, 'success');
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
    const listener = (message: { type?: string; payload?: ZetaPlotContext }) => {
      if (message?.type === 'SIDEPANEL_CONTEXT_PUSH' && message.payload?.characters.length) {
        applyContext(message.payload);
      }
    };
    chrome.runtime.onMessage.addListener(listener);
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, [applyContext]);

  const userSaju = useMemo(() => {
    if (!userInput) return null;
    return calculateSajuFromBirth({
      year: userInput.year,
      month: userInput.month,
      day: userInput.day,
      hour: userInput.hour,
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
    if (!selectedItem || !context || !userSaju) return;
    const entry = buildHistoryEntry(context, selectedItem);
    if (!entry) return; // 데모 체험은 도감에 남기지 않는다
    upsertHistoryEntry(entry).then(setHistory);
  }, [selectedItem, context, userSaju]);

  const dailyFortune = useMemo(() => {
    if (!userSaju || !selectedItem) return null;
    return generateDailyFortune({
      user: userSaju,
      character: selectedItem.saju,
      characterName: selectedItem.character.name,
    });
  }, [userSaju, selectedItem]);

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
    window.scrollTo({ top: 0 });
  };

  const showMain = Boolean(userInput) && !editingUser;
  const statusLabel = context?.isDemo
    ? '예시 캐릭터 체험 중'
    : context?.pageType === 'room'
    ? `채팅방 연동 · ${context.title}`
    : context?.pageType === 'plot'
    ? `인식됨 · ${context.title}`
    : 'zeta-ai.io 연결 대기 중';
  const isLive = Boolean(context && !context.isDemo);

  return (
    <div className="flex min-h-screen flex-col bg-ink text-fg">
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
                    isLive ? 'bg-success shadow-[0_0_0_3px_rgb(52_211_153/0.18)]' : context?.isDemo ? 'bg-warning' : 'bg-fg-4'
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

      <main
        className="flex-1 p-4"
        id="tab-panel"
        role={showMain ? 'tabpanel' : undefined}
        aria-labelledby={showMain ? `tab-${activeTab}` : undefined}
      >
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
                  setHistory(await removeHistoryEntry(entry.key));
                  toast(`${josa(entry.characterName, '을/를')} 도감에서 뺐어요`);
                }}
                onClearHistory={async () => {
                  await clearHistory();
                  setHistory([]);
                  toast('인연 도감을 비웠어요');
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

        {showMain && context?.isDemo && activeTab !== 'my' && (
          <div className="mt-5 rounded-2xl border border-dashed border-line-strong p-3">
            <p className="mb-2 text-xs text-fg-3">
              다른 예시로 바꿔보기 · 실제 제타 페이지를 열고 <strong className="text-fg-2">동기화</strong>를 누르면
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
            </div>
          </div>
        )}

        {booted && (
          <NoticeFooter
            onClearAll={async () => {
              await clearAllSavedData();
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

const BootSkeleton: React.FC = () => (
  <div className="space-y-4" aria-busy="true" aria-label="불러오는 중">
    {[176, 120].map((h) => (
      <div key={h} className="animate-pulse rounded-2xl border border-line bg-surface p-4" style={{ height: h }}>
        <div className="h-3 w-24 rounded-full bg-surface-2" />
        <div className="mt-3 h-5 w-40 rounded-full bg-surface-2" />
        <div className="mt-4 h-12 rounded-xl bg-well" />
      </div>
    ))}
  </div>
);

const STEPS = [
  { icon: UserRound, title: '내 생일 저장', desc: '처음 한 번이면 충분해요', done: true },
  { icon: MousePointerClick, title: '제타 캐릭터 열기', desc: 'zeta-ai.io 상세 페이지나 채팅방', done: false },
  { icon: RefreshCw, title: '동기화 누르기', desc: '탭을 옮기면 자동으로도 읽어요', done: false },
];

const EmptyState: React.FC<{ onPickDemo: (d: ZetaPlotContext) => void; onSync: () => void }> = ({
  onPickDemo,
  onSync,
}) => (
  <div className="space-y-4">
    <section className="rounded-2xl border border-line bg-surface p-5" aria-labelledby="empty-title">
      <div className="flex items-center gap-3">
        <ZetaSajuLogo className="h-11 w-11 shrink-0" />
        <div>
          <h2 id="empty-title" className="text-title font-bold text-fg">
            어떤 캐릭터와의 인연을 볼까요?
          </h2>
          <p className="text-xs text-fg-3">제타 캐릭터 페이지를 열면 자동으로 이어져요.</p>
        </div>
      </div>

      <ol className="mt-4 space-y-2">
        {STEPS.map(({ icon: Icon, title, desc, done }, idx) => (
          <li key={title} className="flex items-center gap-3 rounded-xl bg-well px-3 py-2.5">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                done ? 'bg-success/15 text-success' : 'bg-surface-2 text-primary-soft'
              }`}
            >
              {done ? <Icon className="h-3.5 w-3.5" aria-hidden="true" /> : idx + 1}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-fg">
                {title}
                {done && <span className="ml-1.5 text-micro font-medium text-success">완료</span>}
              </p>
              <p className="text-micro text-fg-3">{desc}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <a
          href="https://zeta-ai.io/ko"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center rounded-lg bg-primary py-2.5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover"
        >
          제타 열기
        </a>
        <button
          type="button"
          onClick={onSync}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface-2 py-2.5 text-xs font-semibold text-fg transition-colors hover:bg-surface-3"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          지금 동기화
        </button>
      </div>
    </section>

    <section className="rounded-2xl border border-line bg-surface p-4" aria-labelledby="demo-title">
      <h3 id="demo-title" className="mb-3 flex items-center gap-1.5 text-body font-bold text-fg">
        <Sparkles className="h-4 w-4 text-champagne" aria-hidden="true" />
        예시 캐릭터로 먼저 체험하기
      </h3>
      <div className="space-y-2">
        {DEMO_PLOTS.map((demo) => (
          <button
            key={demo.plotId}
            type="button"
            onClick={() => onPickDemo(demo)}
            className="group w-full rounded-xl border border-line bg-well p-3 text-left transition-colors hover:border-primary/50 hover:bg-surface-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-fg">{demo.title}</span>
              <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-micro font-medium text-primary-soft group-hover:bg-surface-3">
                {demo.characters.length > 1
                  ? `${demo.characters.length}명 다인 플롯`
                  : demo.characters[0].parsedBirth
                  ? '생일 기재'
                  : '설정으로 추정'}
              </span>
            </div>
            <p className="mt-1 line-clamp-1 text-xs text-fg-3">{demo.summary}</p>
          </button>
        ))}
      </div>
      <p className="mt-3 text-micro text-fg-4">예시 체험 결과는 인연 도감에 저장되지 않아요.</p>
    </section>
  </div>
);
