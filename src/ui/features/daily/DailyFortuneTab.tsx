/**
 * @file [탭 2] 오늘의 운세 화면
 * - 오늘의 인연 기상도(케미 온도 · 오늘의 나/캐릭터 · 풀이 근거 드로어)
 * - 상황 이벤트 디렉터(배경 5종 × 분위기 3종 셔플 & 지시문 복사)
 * - 3D 시크릿 이벤트 카드(FateCardDeck) & 오늘의 인연 퀘스트(3/3 완료 시 히든 대사 해금)
 * - 캐릭터 생일 직접 입력(양력·음력·윤달) 보정 폼
 */
import React, { useEffect, useId, useRef, useState } from 'react';
import { Calendar, CalendarHeart, CheckCircle2, ChevronDown, Circle, Lock, MapPin, RotateCcw, Shuffle, Sparkles, ThumbsDown, ThumbsUp, Unlock } from 'lucide-react';
import type {
  CharacterBirthOverride,
  DailyFortuneResult,
  ElementKey,
  ExtractedCharacter,
} from '../../../shared/types';
import { formatLunar } from '../../../engine/lunar';
import { CalendarTypeField, isLeapSelected, type CalendarType } from '../../components/CalendarTypeField';
import { ENGINE_MAX_DATE, ENGINE_MIN_YEAR, validateBirthInput } from '../../../shared/birthValidation';
import { chemistryTone } from '../../../shared/chemistry';
import { josa } from '../../../shared/korean';
import { FateCardDeck } from './FateCardDeck';
import { SpotlightCard } from '../../components/SpotlightCard';
import { CharacterAvatar, Collapse, CopyButton, Panel, Segmented, SectionTitle } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { prefersReducedMotion } from '../../hooks';

interface Props {
  character: ExtractedCharacter;
  characterElement: ElementKey;
  daily: DailyFortuneResult;
  override?: CharacterBirthOverride;
  plainMode: boolean;
  onSaveOverride: (override: CharacterBirthOverride | null) => void;
  /** 궁합 탭에서 "생일 입력"을 눌러 넘어온 경우 입력칸을 펼치고 그 자리로 스크롤 */
  openBirthForm?: boolean;
  /** 위 요청을 한 번 처리했음을 알린다 (다른 플롯으로 바뀌어 다시 마운트돼도 또 열리지 않게) */
  onBirthFormOpened?: () => void;
}

// #region 장면 배경 프리셋 · 퀘스트 저장소 · 히든 클라이맥스 대사
/**
 * 캐릭터가 바뀌면 상위에서 key로 다시 마운트되므로
 * 생일 보정 폼 상태가 이전 캐릭터 값으로 남지 않는다.
 */
const SCENE_LOCATIONS = [
  { key: 'default', label: '기본 장면', prefix: '' },
  { key: 'rain', label: '비 오는 골목', prefix: '빗소리가 잦아드는 좁은 골목 처마 아래, ' },
  { key: 'library', label: '밤의 도서관', prefix: '사람들이 모두 떠난 고요한 밤의 도서관에서, ' },
  { key: 'rooftop', label: '옥상 난간', prefix: '선선한 밤바람이 부는 옥상 난간에 기대어, ' },
  { key: 'hideout', label: '둘만의 아지트', prefix: '아무도 방해하지 않는 둘만의 공간에서, ' },
] as const;

type LocationKey = (typeof SCENE_LOCATIONS)[number]['key'];

function loadMissionDone(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** 지난 날짜의 퀘스트 완료 기록 정리 (키: zeta_fate_mission_YYYY.MM.DD_캐릭터) */
export function pruneOldMissionKeys(missionKey: string): void {
  const today = missionKey.match(/^zeta_fate_mission_(\d{4}\.\d{2}\.\d{2})_/)?.[1];
  if (!today) return;
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      const day = k?.match(/^zeta_fate_mission_(\d{4}\.\d{2}\.\d{2})_/)?.[1];
      if (k && day && day !== today) localStorage.removeItem(k);
    }
  } catch {
    // ignore storage errors
  }
}

/** 캐릭터 오행 기질에 맞춘 오늘의 히든 클라이맥스 대사 */
export function buildHiddenBonusPrompt(characterName: string, element: ElementKey): string {
  const withName = josa(characterName, '와/과');
  switch (element) {
    case 'wood':
      return `*해 질 녘 공기가 잔잔해진 순간, ${characterName}의 소매 끝을 살짝 잡으며 부드럽게 웃는다.* "오늘 ${withName} 나눈 이야기 덕분에 마음이 참 편해졌어요. 내일도 이 시간쯤 다시 만나도 될까요?"`;
    case 'fire':
      return `*대화 끝에 묘한 열기가 남은 순간, ${characterName}의 눈을 피하지 않고 한 걸음 가까이 다가선다.* "솔직히 오늘 내내 신경 쓰였어요. 지금 이 분위기, 그냥 넘어가긴 아깝지 않아요?"`;
    case 'earth':
      return `*소란이 잦아든 뒤 나란히 서서 잠시 숨을 고르며 ${characterName} 쪽으로 어깨를 기대본다.* "오늘 당신 덕분에 꽤 든든했어요. 조금만 더 이렇게 아무 말 없이 같이 있어도 괜찮을까요?"`;
    case 'metal':
      return `*차분하게 대화를 마무리하려는 ${characterName}의 앞을 살짝 막아서며 담백하게 시선을 맞춘다.* "오늘만큼은 빈틈 조금만 보여줘도 괜찮아요. 아까 하려다 삼킨 말, 지금은 들려줄래요?"`;
    case 'water':
      return `*주변이 조용해진 틈을 타 ${characterName}에게만 들릴 만큼 목소리를 낮춰 속삭인다.* "방금 표정, 다 읽혔어요. 오늘 밤 끝나기 전에 나한테만 진짜 속마음 하나만 털어놔 줄래요?"`;
  }
}
// #endregion

export const DailyFortuneTab: React.FC<Props> = ({
  character,
  characterElement,
  daily,
  override,
  plainMode,
  onSaveOverride,
  openBirthForm = false,
  onBirthFormOpened,
}) => {
  const formId = useId();
  const toast = useToast();
  const temp = chemistryTone(daily.conditionTemp);
  const [selectedToneIdx, setSelectedToneIdx] = useState(0);
  const [selectedLoc, setSelectedLoc] = useState<LocationKey>('default');
  const [sceneIdxByTone, setSceneIdxByTone] = useState<number[]>(() => daily.prompts.map(() => 0));
  const [showBirthForm, setShowBirthForm] = useState(openBirthForm);
  const [showWhy, setShowWhy] = useState(false);
  // #region 퀘스트 상태 · 장면 디렉터 · 생일 보정 폼 핸들러
  const missionKey = `zeta_fate_mission_${daily.dateLabel}_${character.id}`;
  const [doneMissions, setDoneMissions] = useState<string[]>(() => loadMissionDone(missionKey));
  useEffect(() => {
    pruneOldMissionKeys(missionKey);
    setDoneMissions(loadMissionDone(missionKey));
  }, [missionKey]);
  const persistMissions = (next: string[]) => {
    try {
      localStorage.setItem(missionKey, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };
  const completeMission = (id: string, label: string) => {
    if (doneMissions.includes(id)) return;
    const next = [...doneMissions, id];
    setDoneMissions(next);
    persistMissions(next);
    toast(
      next.length === 3 ? '퀘스트 3/3 완료! 오늘의 히든 클라이맥스 대사가 해금됐어요' : `미션 자동 달성: ${label}`,
      'success'
    );
  };
  const toggleManualMission = (id: string) => {
    const adding = !doneMissions.includes(id);
    const next = adding ? [...doneMissions, id] : doneMissions.filter((x) => x !== id);
    setDoneMissions(next);
    persistMissions(next);
    if (adding && next.length === 3) {
      toast('퀘스트 3/3 완료! 오늘의 히든 클라이맥스 대사가 해금됐어요', 'success');
    }
  };
  const luck = daily.luck;
  const birthPanelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!openBirthForm) return;
    setShowBirthForm(true);
    onBirthFormOpened?.();
    const t = window.setTimeout(() => {
      birthPanelRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      birthPanelRef.current?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
    }, 120);
    return () => window.clearTimeout(t);
  }, [openBirthForm]); // eslint-disable-line react-hooks/exhaustive-deps
  const typedBirth = override?.lunar ?? override;
  const [calendar, setCalendar] = useState<CalendarType>({ lunar: Boolean(override?.lunar), leap: Boolean(override?.lunar?.leap) });
  const [year, setYear] = useState(typedBirth ? String(typedBirth.year) : '');
  const [month, setMonth] = useState(typedBirth ? String(typedBirth.month) : '');
  const [day, setDay] = useState(typedBirth ? String(typedBirth.day) : '');
  const [dateError, setDateError] = useState<{ field: 'year' | 'month' | 'day'; message: string } | null>(null);

  const activePrompt = daily.prompts[selectedToneIdx] ?? daily.prompts[0];
  const scenes = activePrompt.scenes;
  const currentSceneIdx = (sceneIdxByTone[selectedToneIdx] ?? 0) % scenes.length;
  const currentScene = scenes[currentSceneIdx] ?? scenes[0];
  const activeLoc = SCENE_LOCATIONS.find((l) => l.key === selectedLoc) ?? SCENE_LOCATIONS[0];
  const directedNarration = `${activeLoc.prefix}${currentScene.narration}`;
  const missions: Array<{
    id: string;
    text: string;
    mode: 'auto' | 'manual';
    targetId?: string;
  }> = [
    { id: 'point', text: `오늘 잘 먹히는 포인트(“${daily.goodKeywords[0]}”) 대화에 써보기`, mode: 'manual' },
    { id: 'scene', text: '상황 이벤트 디렉터에서 장면 복사하기', mode: 'auto', targetId: 'scene-title' },
    { id: 'card', text: '시크릿 이벤트 카드 뒤집고 복사하기', mode: 'auto', targetId: 'fate-title' },
  ];
  const allMissionsDone = doneMissions.length >= missions.length;
  const hiddenBonusPrompt = buildHiddenBonusPrompt(character.name, characterElement);

  const handleShuffleScene = () => {
    setSceneIdxByTone((prev) => {
      const next = [...prev];
      next[selectedToneIdx] = ((prev[selectedToneIdx] ?? 0) + 1) % scenes.length;
      return next;
    });
  };

  const handleSubmitOverride = (e: React.FormEvent) => {
    e.preventDefault();
    // 창작 캐릭터는 미래 설정 생일도 허용 (엔진 지원 범위 1900~2100)
    const res = validateBirthInput(
      { year, month, day },
      ENGINE_MAX_DATE,
      ENGINE_MIN_YEAR,
      calendar.lunar ? { leap: isLeapSelected(calendar, year, month) } : undefined
    );
    if (!res.ok) {
      setDateError({ field: res.field, message: res.message });
      return;
    }
    setDateError(null);
    onSaveOverride({ year: res.year, month: res.month, day: res.day, ...(res.lunar && { lunar: res.lunar }) });
    setShowBirthForm(false);
  };

  const errId = `${formId}-err`;
  const fieldProps = (field: 'year' | 'month' | 'day') => ({
    id: `${formId}-${field}`,
    'aria-invalid': dateError?.field === field ? true : undefined,
    'aria-describedby': dateError ? errId : undefined,
  });
  // #endregion

  return (
    <div className="space-y-4">
      {/* 1. 오늘의 케미 기상도 */}
      <SpotlightCard glowColor={daily.luckyColor.hex} className="p-4" aria-labelledby="daily-title">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 tabular-nums text-xs text-fg-3">
              <Calendar className="h-3.5 w-3.5 text-primary-soft" aria-hidden="true" />
              {daily.dateLabel}
              {!plainMode && ` · ${daily.todayPillar.label}`}
            </p>
            <h2 id="daily-title" className="mt-1 text-title font-bold text-fg">
              오늘의 인연 기상도
            </h2>
            <p className="mt-0.5 text-micro text-fg-4">
              오늘 일진 기준 · 나와 {character.name}의 애정·대화 흐름을 합산한 관계 온도예요
            </p>
          </div>
          <div
            className="w-[112px] shrink-0 rounded-xl px-3 py-2 text-right"
            style={{ backgroundColor: `color-mix(in srgb, ${temp.color} 12%, transparent)` }}
            role="img"
            aria-label={`오늘의 케미 온도 ${daily.conditionTemp}도, ${temp.label}`}
          >
            <p className="text-micro font-semibold text-fg-3" aria-hidden="true">
              둘의 케미 온도
            </p>
            <p className="flex items-baseline justify-end gap-1" style={{ color: temp.color }} aria-hidden="true">
              <span className="whitespace-nowrap text-micro font-semibold">{temp.label}</span>
              <span className="tabular-nums text-lead font-extrabold">{daily.conditionTemp}°</span>
            </p>
            {/* 온도계: 미지근(파랑) → 따뜻(노랑) → 뜨거움(주황) → 불타는 중(빨강) */}
            <div className="relative mt-1.5 h-1 rounded-full bg-[linear-gradient(90deg,var(--color-info),var(--color-warning)_45%,var(--color-el-fire-warm)_70%,var(--color-danger))] opacity-80" aria-hidden="true">
              <span
                className="absolute top-1/2 h-2.5 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg shadow-[0_0_0_2px_var(--color-surface)]"
                style={{ left: `${Math.min(100, Math.max(0, ((daily.conditionTemp - 20) / 80) * 100))}%` }}
              />
            </div>
          </div>
        </div>

        {/* ① 오늘의 나 */}
        <div className="mt-3 rounded-xl bg-surface-2/60 p-3">
          <p className="text-micro font-semibold text-fg-3">
            ① 오늘의 나 (내 컨디션){!plainMode && <span className="text-primary-soft"> · {luck.myTenGod}</span>}
          </p>
          <p className="mt-0.5 text-body font-bold text-fg">{luck.myTitle}</p>
          <p className="mt-1 text-xs leading-relaxed text-fg-2">{luck.myDesc}</p>
        </div>

        {/* ② 오늘의 캐릭터 & 우리 사이 */}
        <div className="mt-2 rounded-xl bg-surface-2/60 p-3">
          <p className="text-micro font-semibold text-fg-3">
            ② 오늘의 {character.name} &amp; 우리 사이
            {!plainMode && <span className="text-primary-soft"> · {character.name}에게 {luck.charTenGod}</span>}
          </p>
          <p className="mt-0.5 text-body font-bold text-fg">{luck.relationTitle}</p>
          <p className="mt-1 text-xs leading-relaxed text-fg-2">
            {luck.relationDesc} {luck.charMood}
          </p>
          {luck.estimated && (
            <p className="mt-1.5 text-micro text-fg-4">
              {character.name}의 생일 정보가 없어 일주를 설정으로 추정했어요. 생일을 넣으면 정확해져요.
            </p>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-success/[0.07] p-3">
            <p className="flex items-center gap-1 text-xs font-semibold text-success">
              <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
              오늘 잘 먹히는 포인트
            </p>
            <ul className="mt-1.5 space-y-1 text-xs font-medium text-fg">
              {daily.goodKeywords.map((kw) => (
                <li key={kw}>{kw}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl bg-danger/[0.07] p-3">
            <p className="flex items-center gap-1 text-xs font-semibold text-danger">
              <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
              오늘 피할 태도
            </p>
            <p className="mt-1.5 text-xs font-medium leading-relaxed text-fg-2">{daily.avoidAction}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowWhy((v) => !v)}
          aria-expanded={showWhy}
          aria-controls={`${formId}-why`}
          className="mt-3 flex w-full items-center justify-between rounded-lg px-1 py-1 text-xs font-medium text-fg-3 transition-colors hover:text-fg"
        >
          왜 이런 풀이인가요?
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showWhy ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        <Collapse open={showWhy} id={`${formId}-why`}>
          <ul className="mt-1 space-y-1.5 border-t border-line pt-2.5">
            {luck.reasons.map((r) => (
              <li key={r.text} className="flex gap-2 text-xs leading-relaxed text-fg-2">
                <span
                  className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${
                    r.tone === 'plus' ? 'bg-success' : r.tone === 'minus' ? 'bg-danger' : 'bg-fg-4'
                  }`}
                  aria-hidden="true"
                />
                <span>
                  <span className="sr-only">{r.tone === 'plus' ? '좋은 기운: ' : r.tone === 'minus' ? '조심할 기운: ' : ''}</span>
                  {r.text}
                </span>
              </li>
            ))}
            <li className="pt-1 text-micro text-fg-4">
              십신·합·충은 명리 규칙대로 계산하고, 점수 배점만 이 앱이 정한 기준이에요. 운명의 패는 날짜별 뽑기예요.
            </li>
          </ul>
        </Collapse>
      </SpotlightCard>

      {/* 2. 상황 이벤트 디렉터 */}
      <Panel aria-labelledby="scene-title">
        <div className="mb-2 flex items-start justify-between gap-2">
          <div>
            <SectionTitle id="scene-title">상황 이벤트 디렉터</SectionTitle>
            <p className="mt-0.5 text-micro text-fg-3">
              대화가 막혔을 때 배경과 돌발 상황을 새로 던지는 장면 메이커예요
            </p>
          </div>
          <button
            type="button"
            onClick={handleShuffleScene}
            className="flex shrink-0 items-center gap-1 rounded-lg bg-surface-2 px-2.5 py-1.5 text-xs font-medium text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg"
          >
            <Shuffle className="h-3 w-3" aria-hidden="true" />
            다른 전개 <span className="tabular-nums">({currentSceneIdx + 1}/{scenes.length})</span>
          </button>
        </div>

        <Segmented
          label="장면 분위기"
          className="mb-2.5"
          value={String(selectedToneIdx)}
          onChange={(v) => setSelectedToneIdx(Number(v))}
          options={daily.prompts.map((p, idx) => ({ value: String(idx), label: p.label }))}
        />

        <div className="mb-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="장면 배경 선택">
          <MapPin className="h-3.5 w-3.5 text-fg-4" aria-hidden="true" />
          {SCENE_LOCATIONS.map((loc) => (
            <button
              key={loc.key}
              type="button"
              aria-pressed={selectedLoc === loc.key}
              onClick={() => setSelectedLoc(loc.key)}
              className={`rounded-full px-2.5 py-1 text-micro font-medium transition-colors ${
                selectedLoc === loc.key
                  ? 'bg-primary/20 font-semibold text-primary-soft ring-1 ring-primary-soft/40'
                  : 'bg-well text-fg-3 hover:bg-surface-2 hover:text-fg'
              }`}
            >
              {loc.label}
            </button>
          ))}
        </div>

        <div className="rounded-xl bg-well p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CharacterAvatar
                name={character.name}
                imageUrl={character.imageUrl}
                element={characterElement}
                className="h-6 w-6 text-micro"
                rounded="full"
              />
              <span className="text-xs font-medium text-fg-3">{character.name} 대화창</span>
            </div>
            <span className="text-micro text-fg-4">{activePrompt.tag}</span>
          </div>

          <div key={`${selectedToneIdx}-${currentSceneIdx}-${selectedLoc}`} className="flex animate-enter flex-col items-end gap-2">
            <div className="max-w-[95%] rounded-xl rounded-br-sm bg-surface-2 px-3.5 py-2.5 text-body text-fg-2">
              *{directedNarration}*
            </div>
            <div className="max-w-[95%] rounded-xl rounded-tr-sm bg-primary px-3.5 py-2.5 text-body font-medium text-white">
              “{currentScene.speech}”
            </div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <CopyButton
            size="md"
            variant="ghost"
            text={() => `*${directedNarration}*`}
            label="상황 지시문만"
            copiedLabel="상황 복사됨"
            onCopied={() => completeMission('scene', '상황 이벤트 복사')}
          />
          <CopyButton
            size="md"
            text={() => `*${directedNarration}* "${currentScene.speech}"`}
            label="대사까지 복사"
            copiedLabel="전체 복사됨"
            onCopied={() => completeMission('scene', '상황 이벤트 복사')}
          />
        </div>
      </Panel>

      {/* 3. 시크릿 이벤트 카드 */}
      <FateCardDeck
        storageKey={`zeta_fate_opened_${daily.dateLabel}_${character.id}`}
        cards={daily.fateCards}
        onCardCopied={() => completeMission('card', '시크릿 카드 투입')}
      />

      {/* 3-1. 오늘의 인연 퀘스트 */}
      <Panel aria-labelledby="mission-title">
        <div className="mb-1 flex items-center justify-between gap-2">
          <SectionTitle
            id="mission-title"
            icon={<Sparkles className="h-4 w-4 text-champagne" aria-hidden="true" />}
          >
            오늘의 인연 퀘스트
          </SectionTitle>
          <span className="tabular-nums text-micro font-bold text-champagne">
            {doneMissions.length} / {missions.length}
          </span>
        </div>
        <p className="mb-2.5 text-micro text-fg-4">
          장면·카드 복사는 자동 달성되며, 3개를 모두 채우면 오늘의 히든 대사가 열려요
        </p>
        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-well" aria-hidden="true">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300"
            style={{ width: `${(doneMissions.length / missions.length) * 100}%` }}
          />
        </div>
        <ul className="space-y-1.5">
          {missions.map((m) => {
            const done = doneMissions.includes(m.id);
            const handleClick = () => {
              if (m.mode === 'manual') {
                toggleManualMission(m.id);
              } else if (!done && m.targetId) {
                document.getElementById(m.targetId)?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
              }
            };
            return (
              <li key={m.id}>
                <button
                  type="button"
                  role={m.mode === 'manual' ? 'checkbox' : undefined}
                  aria-checked={m.mode === 'manual' ? done : undefined}
                  onClick={handleClick}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                    done
                      ? 'bg-success/[0.08] text-fg-3'
                      : 'bg-well text-fg-2 hover:bg-surface-2 hover:text-fg'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-fg-4" aria-hidden="true" />
                    )}
                    <span className={done ? 'line-through' : ''}>{m.text}</span>
                  </span>
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                      done
                        ? 'bg-success/15 text-success'
                        : m.mode === 'auto'
                          ? 'bg-primary/15 text-primary-soft'
                          : 'bg-surface-2 text-fg-3'
                    }`}
                  >
                    {done ? '완료' : m.mode === 'auto' ? '자동 달성' : '직접 체크'}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div
          className={`mt-3 rounded-xl border p-3 transition-colors ${
            allMissionsDone
              ? 'animate-enter border-champagne/40 bg-champagne/[0.08]'
              : 'border-dashed border-line-strong bg-well/60'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-champagne">
              {allMissionsDone ? (
                <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-fg-4" aria-hidden="true" />
              )}
              {allMissionsDone ? '히든 클라이맥스 대사 해금!' : '보상: 오늘의 히든 클라이맥스 대사'}
            </span>
            {allMissionsDone && <CopyButton text={hiddenBonusPrompt} label="보상 복사" />}
          </div>
          {allMissionsDone ? (
            <p className="mt-2 text-body text-fg">{hiddenBonusPrompt}</p>
          ) : (
            <p className="mt-1 text-micro text-fg-4">
              남은 미션 {missions.length - doneMissions.length}개를 완료하면 오늘 전용 히든 대사가 열려요.
            </p>
          )}
        </div>
      </Panel>

      {/* 4. 캐릭터 생일 직접 보정 */}
      <Panel ref={birthPanelRef} aria-labelledby={`${formId}-title`} className="scroll-mt-28">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p id={`${formId}-title`} className="flex items-center gap-1.5 text-body font-semibold text-fg">
              <CalendarHeart className="h-4 w-4 text-champagne" aria-hidden="true" />
              캐릭터 생일 직접 입력
            </p>
            <p className="mt-0.5 text-xs text-fg-3">
              {override
                ? `${override.lunar ? formatLunar(override.lunar) : `${override.year}.${override.month}.${override.day}`} 기준으로 계산 중이에요.`
                : '공식 생일이 있다면 직접 지정할 수 있어요.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowBirthForm((v) => !v)}
            aria-expanded={showBirthForm}
            aria-controls={`${formId}-form`}
            className="shrink-0 rounded-lg bg-surface-2 px-3 py-1.5 text-xs font-medium text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg"
          >
            {showBirthForm ? '닫기' : override ? '수정' : '입력'}
          </button>
        </div>

        <Collapse open={showBirthForm} id={`${formId}-form`}>
          <form onSubmit={handleSubmitOverride} noValidate className="mt-3 space-y-2.5 border-t border-line pt-3">
            <CalendarTypeField
              value={calendar}
              onChange={(v) => {
                setCalendar(v);
                setDateError(null);
              }}
              year={year}
              month={month}
              day={day}
            />
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['year', '연도', year, setYear, '예: 1998'],
                  ['month', '월', month, setMonth, '1~12'],
                  ['day', '일', day, setDay, '1~31'],
                ] as const
              ).map(([field, label, value, setter, ph]) => (
                <div key={field}>
                  <label htmlFor={`${formId}-${field}`} className="mb-1 block text-micro font-medium text-fg-3">
                    {label}
                  </label>
                  <input
                    {...fieldProps(field)}
                    type="number"
                    inputMode="numeric"
                    value={value}
                    onChange={(e) => setter(e.target.value)}
                    placeholder={ph}
                    className="field px-2.5 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>
            {dateError && (
              <p id={errId} role="alert" className="text-xs text-danger">
                {dateError.message}
              </p>
            )}
            <div className="flex gap-2">
              {override && (
                <button
                  type="button"
                  onClick={() => {
                    onSaveOverride(null);
                    setShowBirthForm(false);
                    setYear('');
                    setMonth('');
                    setDay('');
                    setCalendar({ lunar: false, leap: false });
                  }}
                  className="flex items-center justify-center gap-1 rounded-lg bg-surface-2 px-3 py-1.5 text-xs text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  초기화
                </button>
              )}
              <button
                type="submit"
                className="flex-1 rounded-lg bg-primary py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover"
              >
                적용하기
              </button>
            </div>
          </form>
        </Collapse>
      </Panel>
    </div>
  );
};
