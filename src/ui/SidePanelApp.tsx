import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Compass, HeartHandshake, RefreshCw, User } from 'lucide-react';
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
import { TalismanEmblem, ZetaSajuLogo } from './components/SajuIcons';

type TabKey = 'compat' | 'daily' | 'my';

export const SidePanelApp: React.FC = () => {
  const [userInput, setUserInput] = useState<UserBirthInput | null>(null);
  const [editingUser, setEditingUser] = useState(false);
  const [context, setContext] = useState<ZetaPlotContext | null>(null);
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Record<string, CharacterBirthOverride>>({});
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [activeTab, setActiveTab] = useState<TabKey>('compat');
  const [loadingPage, setLoadingPage] = useState(false);

  const requestActiveTabContext = useCallback(async () => {
    if (typeof chrome === 'undefined' || !chrome.tabs?.query) return;
    setLoadingPage(true);
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id && tab.url?.includes('zeta-ai.io')) {
        const res = await chrome.tabs.sendMessage(tab.id, { type: 'REQUEST_ZETA_CONTEXT' });
        if (res?.ok && res.payload) {
          const payload = res.payload as ZetaPlotContext;
          if (payload.characters.length > 0) {
            setContext(payload);
            setSelectedCharId(payload.characters[0].id);
            setLoadingPage(false);
            return;
          }
        }
      }
      const cached = await loadLastContext();
      if (cached && cached.characters.length > 0) {
        setContext(cached);
        setSelectedCharId(cached.characters[0].id);
      }
    } catch {
      const cached = await loadLastContext();
      if (cached && cached.characters.length > 0) {
        setContext(cached);
        setSelectedCharId(cached.characters[0].id);
      }
    } finally {
      setLoadingPage(false);
    }
  }, []);

  useEffect(() => {
    Promise.all([loadUserBirth(), loadOverrides(), loadHistory()]).then(([birth, ov, hist]) => {
      setUserInput(birth);
      setOverrides(ov);
      setHistory(hist);
    });
    requestActiveTabContext();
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
    <div className="flex min-h-screen flex-col bg-[#151516] text-white">
      {/* 헤더 */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#151516]/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ZetaSajuLogo className="h-8 w-8 shrink-0" />
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white">제타 인연록</h1>
              <p className="text-[10px] text-white/55">
                {context?.isDemo
                  ? '데모 체험 모드'
                  : context?.pageType === 'room'
                  ? '채팅방 연동 중'
                  : context?.pageType === 'plot'
                  ? '제타 캐릭터 인식됨'
                  : 'zeta-ai.io 대기 중'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={requestActiveTabContext}
            className="flex items-center gap-1 rounded-md border border-white/10 bg-[#212122] px-2.5 py-1.5 text-[11px] text-white/80 transition hover:border-[#6728ff] hover:text-white"
            title="현재 제타 페이지 다시 읽기"
          >
            <RefreshCw className={`h-3 w-3 ${loadingPage ? 'animate-spin' : ''}`} />
            새로고침
          </button>
        </div>

        {/* 3탭 네비게이션 */}
        {userInput && !editingUser && (
          <nav className="mt-3 grid grid-cols-3 gap-1 rounded-lg bg-[#212122] p-1">
            {[
              { key: 'compat' as TabKey, label: '사주 궁합', icon: HeartHandshake },
              { key: 'daily' as TabKey, label: '오늘의 운세', icon: Compass },
              { key: 'my' as TabKey, label: '내 사주·도감', icon: User },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-semibold transition ${
                  activeTab === key
                    ? 'bg-[#6728ff] text-white'
                    : 'text-white/50 hover:text-white/85'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* 본문 */}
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
            onEditUser={() => setEditingUser(true)}
            onClearHistory={async () => {
              await clearHistory();
              setHistory([]);
            }}
          />
        ) : !selectedItem || !userSaju ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#212122] p-5 text-center">
              <ZetaSajuLogo className="mx-auto mb-3 h-12 w-12" />
              <h2 className="text-sm font-bold text-white">제타 캐릭터 페이지를 열어주세요</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-white/60">
                <a
                  href="https://zeta-ai.io/ko"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#a78bfa] underline underline-offset-2"
                >
                  zeta-ai.io
                </a>
                에서 캐릭터 상세 페이지를 열면 설정과 생일을 읽어 자동으로 사주 궁합이 표시됩니다.
              </p>
            </div>

            <div className="rounded-xl bg-[#212122] p-4">
              <div className="mb-2.5 flex items-center gap-1.5">
                <TalismanEmblem className="h-4 w-4" />
                <p className="text-xs font-bold text-[#c4b5fd]">예시 캐릭터로 바로 체험하기</p>
              </div>
              <div className="space-y-2">
                {DEMO_PLOTS.map((demo) => (
                  <button
                    key={demo.plotId}
                    type="button"
                    onClick={() => {
                      setContext(demo);
                      setSelectedCharId(demo.characters[0].id);
                    }}
                    className="w-full rounded-lg bg-[#151516] p-3 text-left transition hover:ring-1 hover:ring-[#6728ff]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">{demo.title}</span>
                      <span className="rounded-full bg-[#3e3e41] px-2 py-0.5 text-[10px] text-white/80">
                        {demo.characters.length > 1
                          ? `${demo.characters.length}인 다인 플롯`
                          : demo.characters[0].parsedBirth
                          ? '생일 기재형'
                          : '기질 추론형'}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-[11px] text-white/55">{demo.summary}</p>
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
            onSelectCharacter={setSelectedCharId}
          />
        ) : dailyFortune ? (
          <DailyFortuneTab
            character={selectedItem.character}
            daily={dailyFortune}
            override={overrides[`${context?.plotId}::${selectedItem.character.name}`]}
            onSaveOverride={handleSaveCharOverride}
          />
        ) : null}

        {userInput && !editingUser && context?.isDemo && activeTab !== 'my' && (
          <div className="mt-4 rounded-xl bg-[#212122] p-3">
            <p className="mb-2 text-[10px] font-medium text-white/50">
              데모 체험 전환 (실제 제타 캐릭터 페이지를 열면 자동 전환됩니다)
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
                  className={`rounded-full px-2.5 py-1 text-[11px] transition ${
                    context.plotId === d.plotId
                      ? 'bg-[#6728ff] font-semibold text-white'
                      : 'bg-[#151516] text-white/60 hover:text-white'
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
