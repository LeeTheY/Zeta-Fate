import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Compass, HeartHandshake, RefreshCw } from 'lucide-react';
import type {
  CharacterBirthOverride,
  HistoryEntry,
  UserBirthInput,
  ZetaPlotContext,
} from '../shared/types';
import {
  clearHistory,
  loadHistory,
  loadLastContext,
  loadOverrides,
  loadUserBirth,
  saveOverride,
  saveUserBirth,
  upsertHistoryEntry,
} from '../shared/storage';
import { DEMO_PLOTS } from '../shared/demoPlots';
import { calculateSajuFromBirth } from '../engine/manse';
import { buildCharacterSaju } from '../engine/traitMapper';
import { evaluateCompatibility } from '../engine/compatibility';
import { generateDailyFortune } from '../engine/promptGenerator';
import { UserBirthSetup } from './components/UserBirthSetup';
import { CompatibilityTab, type RankedCharacterItem } from './components/CompatibilityTab';
import { DailyFortuneTab } from './components/DailyFortuneTab';
import { MySajuHistoryTab } from './components/MySajuHistoryTab';
import { ZetaSajuLogo } from './components/SajuIcons';

type TabKey = 'compat' | 'daily' | 'my';

export const SidePanelApp: React.FC = () => {
  const [userInput, setUserInput] = useState<UserBirthInput | null>(null);
  const [editingUser, setEditingUser] = useState(false);
  const [context, setContext] = useState<ZetaPlotContext | null>(null);
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Record<string, CharacterBirthOverride>>({});
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [activeTab, setActiveTab] = useState<TabKey>('compat');
  const [plainMode, setPlainMode] = useState<boolean>(true);
  const [loadingPage, setLoadingPage] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setSyncNotice(msg);
    window.setTimeout(() => {
      setSyncNotice((cur) => (cur === msg ? null : cur));
    }, 2400);
  }, []);

  const requestActiveTabContext = useCallback(
    async (manual = false) => {
      if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) return;
      setLoadingPage(true);
      const minSpin = new Promise((r) => setTimeout(r, manual ? 420 : 0));

      try {
        const [res] = await Promise.all([
          chrome.runtime.sendMessage({ type: 'FORCE_REFRESH_ZETA_TAB' }),
          minSpin,
        ]);

        if (res?.ok && res.context && res.context.characters?.length > 0) {
          const nextCtx = res.context as ZetaPlotContext;
          setContext(nextCtx);
          setSelectedCharId(nextCtx.characters[0].id);
          if (manual) {
            if (res.status === 'synced') {
              showToast(`‘${nextCtx.title}’ 캐릭터를 불러왔어요`);
            } else if (res.status === 'zeta_home') {
              showToast('현재 제타 홈 화면이라 최근 캐릭터를 유지했어요');
            } else {
              showToast('최근 인식된 캐릭터를 불러왔어요');
            }
          }
          return;
        }

        const cached = await loadLastContext();
        if (cached && cached.characters.length > 0) {
          setContext(cached);
          setSelectedCharId(cached.characters[0].id);
          if (manual) showToast('열린 제타 캐릭터 탭이 없어 최근 기록을 표시해요');
        } else if (manual) {
          setContext(null);
          showToast('zeta-ai.io 캐릭터 상세 페이지를 열어주세요');
        }
      } catch {
        const cached = await loadLastContext();
        if (cached && cached.characters.length > 0) {
          setContext(cached);
          setSelectedCharId(cached.characters[0].id);
        }
        if (manual) showToast('제타 페이지를 다시 한 번 클릭한 뒤 눌러주세요');
      } finally {
        setLoadingPage(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    Promise.all([loadUserBirth(), loadOverrides(), loadHistory()]).then(([birth, ov, hist]) => {
      setUserInput(birth);
      setOverrides(ov);
      setHistory(hist);
    });
    requestActiveTabContext(false);
  }, [requestActiveTabContext]);

  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.runtime?.onMessage) return;
    const listener = (message: { type?: string; payload?: ZetaPlotContext }) => {
      if (message?.type === 'SIDEPANEL_CONTEXT_PUSH' && message.payload) {
        if (message.payload.characters.length > 0) {
          setContext(message.payload);
          setSelectedCharId(message.payload.characters[0].id);
        }
      }
    };
    chrome.runtime.onMessage.addListener(listener);
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, []);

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
    if (!userSaju || !context || context.characters.length === 0) return [];
    const items = context.characters.map((char) => {
      const charKey = `${context.plotId}::${char.name}`;
      const saju = buildCharacterSaju({
        plotId: context.plotId,
        plotTitle: context.title,
        plotSummary: context.summary,
        character: char,
        override: overrides[charKey],
      });
      const compatibility = evaluateCompatibility(userSaju, saju, char.name, {
        selfName: userInput?.name || '나',
      });
      return { character: char, saju, compatibility };
    });
    return items.sort((a, b) => b.compatibility.score - a.compatibility.score);
  }, [userSaju, context, overrides, userInput?.name]);

  const selectedItem = useMemo(() => {
    if (rankedCharacters.length === 0) return null;
    return (
      rankedCharacters.find((item) => item.character.id === selectedCharId) ??
      rankedCharacters[0]
    );
  }, [rankedCharacters, selectedCharId]);

  useEffect(() => {
    if (!selectedItem || !context || !userSaju) return;
    const entry: HistoryEntry = {
      key: `${context.plotId}::${selectedItem.character.name}`,
      plotId: context.plotId,
      plotTitle: context.title,
      characterId: selectedItem.character.id,
      characterName: selectedItem.character.name,
      imageUrl: selectedItem.character.imageUrl ?? context.imageUrl,
      url: context.url,
      score: selectedItem.compatibility.score,
      grade: selectedItem.compatibility.grade,
      characterElement: selectedItem.saju.dayMaster.stemElement,
      characterDayLabel: selectedItem.saju.dayMaster.label,
      source: selectedItem.saju.source,
      updatedAt: Date.now(),
    };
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

  const handleSaveUser = async (input: UserBirthInput) => {
    await saveUserBirth(input);
    setUserInput(input);
    setEditingUser(false);
  };

  const handleSaveCharOverride = async (ov: CharacterBirthOverride | null) => {
    if (!context || !selectedItem) return;
    const charKey = `${context.plotId}::${selectedItem.character.name}`;
    const next = await saveOverride(charKey, ov);
    setOverrides(next);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#111116] text-[#FAFAFA]">
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#111116]/95 px-4 pt-3 backdrop-blur">
        <div className="flex items-center justify-between pb-3">
          <div className="flex items-center gap-2.5">
            <ZetaSajuLogo className="h-8 w-8 shrink-0" />
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white">제타 인연록</h1>
              <p className="text-[11px] text-[#9B97B0]">
                {context?.isDemo
                  ? '예시 캐릭터 체험'
                  : context?.pageType === 'room'
                  ? '채팅방 연동 중'
                  : context?.pageType === 'plot'
                  ? `인식됨 · ${context.title.slice(0, 12)}`
                  : 'zeta-ai.io 대기 중'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {userInput && !editingUser && (
              <button
                type="button"
                onClick={() => setPlainMode((v) => !v)}
                className="rounded-lg border border-white/10 bg-[#191822] px-2.5 py-1.5 text-[11px] font-semibold text-[#EADAC0] transition hover:border-[#7C4DFF]/60 hover:bg-[#232230]"
                title="쉬운 풀이와 명리 한자 표기 전환"
              >
                {plainMode ? '쉬운 풀이' : '명리 한자'}
              </button>
            )}
            <button
              type="button"
              onClick={() => requestActiveTabContext(true)}
              disabled={loadingPage}
              className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#191822] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:border-[#7C4DFF] hover:bg-[#232230] active:scale-95 disabled:opacity-60"
              title="현재 열린 제타 탭에서 캐릭터 다시 불러오기"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#A78BFA] ${loadingPage ? 'animate-spin' : ''}`} />
              <span>{loadingPage ? '읽는 중' : '동기화'}</span>
            </button>
          </div>
        </div>

        {/* 새로고침 상태 알림 바 */}
        {syncNotice && (
          <div className="mb-2.5 rounded-lg border border-[#7C4DFF]/40 bg-[#7C4DFF]/15 px-3 py-1.5 text-xs font-medium text-[#E9D5FF]">
            {syncNotice}
          </div>
        )}

        {userInput && !editingUser && (
          <nav className="flex gap-5" aria-label="주요 메뉴">
            {[
              { key: 'compat' as TabKey, label: '궁합 분석', icon: HeartHandshake },
              { key: 'daily' as TabKey, label: '오늘의 운세', icon: Compass },
              { key: 'my' as TabKey, label: '내 사주·도감', icon: BookOpen },
            ].map(({ key, label, icon: Icon }) => {
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`relative flex items-center gap-1.5 pb-2.5 text-xs font-semibold transition ${
                    isActive ? 'text-white' : 'text-[#848099] hover:text-[#D4D2E0]'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-[#A78BFA]' : ''}`} />
                  {label}
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-[#7C4DFF] to-[#EADAC0]" />
                  )}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      <main className="flex-1 p-4">
        {!userInput || editingUser ? (
          <UserBirthSetup
            initial={userInput}
            onSave={handleSaveUser}
            onCancel={userInput ? () => setEditingUser(false) : undefined}
          />
        ) : activeTab === 'my' && userSaju ? (
          <MySajuHistoryTab
            userInput={userInput}
            userSaju={userSaju}
            history={history}
            plainMode={plainMode}
            onEditUser={() => setEditingUser(true)}
            onClearHistory={async () => {
              await clearHistory();
              setHistory([]);
            }}
          />
        ) : !selectedItem || !userSaju ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#191822] p-5 text-center">
              <ZetaSajuLogo className="mx-auto mb-3 h-12 w-12" />
              <h2 className="text-sm font-bold text-white">제타 캐릭터 페이지를 열어주세요</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A19FB5]">
                <a
                  href="https://zeta-ai.io/ko"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-[#C4B5FD] underline underline-offset-4"
                >
                  zeta-ai.io
                </a>
                에서 캐릭터 상세 페이지를 클릭하거나 상단 <strong>동기화</strong> 버튼을 눌러주세요.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#191822] p-4">
              <p className="mb-3 text-xs font-bold text-[#EADAC0]">예시 캐릭터로 바로 체험하기</p>
              <div className="space-y-2">
                {DEMO_PLOTS.map((demo) => (
                  <button
                    key={demo.plotId}
                    type="button"
                    onClick={() => {
                      setContext(demo);
                      setSelectedCharId(demo.characters[0].id);
                    }}
                    className="w-full rounded-xl border border-white/[0.06] bg-[#111116] p-3 text-left transition hover:border-[#7C4DFF]/50 hover:bg-[#1E1D2B]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">{demo.title}</span>
                      <span className="rounded-full bg-[#232230] px-2 py-0.5 text-[10px] font-medium text-[#C4B5FD]">
                        {demo.characters.length > 1
                          ? `${demo.characters.length}명 다인 플롯`
                          : demo.characters[0].parsedBirth
                          ? '생일 기재'
                          : '기질 분석'}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-[11px] text-[#A19FB5]">{demo.summary}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : activeTab === 'compat' ? (
          <CompatibilityTab
            userName={userInput.name}
            userSaju={userSaju}
            selected={selectedItem}
            rankedList={rankedCharacters}
            daily={dailyFortune}
            plainMode={plainMode}
            onSelectCharacter={setSelectedCharId}
          />
        ) : dailyFortune ? (
          <DailyFortuneTab
            character={selectedItem.character}
            daily={dailyFortune}
            override={overrides[`${context?.plotId}::${selectedItem.character.name}`]}
            plainMode={plainMode}
            onSaveOverride={handleSaveCharOverride}
          />
        ) : null}

        {userInput && !editingUser && context?.isDemo && activeTab !== 'my' && (
          <div className="mt-5 rounded-2xl border border-white/10 bg-[#191822] p-3">
            <p className="mb-2 text-[11px] text-[#9B97B0]">
              예시 전환 (실제 제타 페이지를 열고 상단 동기화를 누르면 전환됩니다)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_PLOTS.map((d) => (
                <button
                  key={d.plotId}
                  type="button"
                  onClick={() => {
                    setContext(d);
                    setSelectedCharId(d.characters[0].id);
                  }}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                    context.plotId === d.plotId
                      ? 'bg-[#7C4DFF] text-white'
                      : 'bg-[#111116] text-[#A19FB5] hover:text-white'
                  }`}
                >
                  {d.title.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
