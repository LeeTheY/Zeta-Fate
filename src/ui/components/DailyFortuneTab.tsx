import React, { useEffect, useId, useRef, useState } from 'react';
import { Calendar, CalendarHeart, ChevronDown, RotateCcw, Shuffle, ThumbsDown, ThumbsUp } from 'lucide-react';
import type {
  CharacterBirthOverride,
  DailyFortuneResult,
  ElementKey,
  ExtractedCharacter,
} from '../../shared/types';
import { ENGINE_MAX_DATE, ENGINE_MIN_YEAR, validateBirthInput } from '../../shared/birthValidation';
import { chemistryTone } from '../../shared/chemistry';
import { FateCardDeck } from './FateCardDeck';
import { SpotlightCard } from './SpotlightCard';
import { josa } from '../../shared/korean';
import { CharacterAvatar, Collapse, CopyButton, Panel, Segmented, SectionTitle } from './ui';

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

/**
 * 캐릭터가 바뀌면 상위에서 key로 다시 마운트되므로
 * 생일 보정 폼 상태가 이전 캐릭터 값으로 남지 않는다.
 */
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
  const temp = chemistryTone(daily.conditionTemp);
  const [selectedToneIdx, setSelectedToneIdx] = useState(0);
  const [sceneIdxByTone, setSceneIdxByTone] = useState<number[]>(() => daily.prompts.map(() => 0));
  const [showBirthForm, setShowBirthForm] = useState(openBirthForm);
  const [showWhy, setShowWhy] = useState(false);
  const luck = daily.luck;
  const birthPanelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!openBirthForm) return;
    setShowBirthForm(true);
    onBirthFormOpened?.();
    const t = window.setTimeout(() => {
      birthPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      birthPanelRef.current?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
    }, 120);
    return () => window.clearTimeout(t);
  }, [openBirthForm]); // eslint-disable-line react-hooks/exhaustive-deps
  const [year, setYear] = useState(override ? String(override.year) : '');
  const [month, setMonth] = useState(override ? String(override.month) : '');
  const [day, setDay] = useState(override ? String(override.day) : '');
  const [dateError, setDateError] = useState<{ field: 'year' | 'month' | 'day'; message: string } | null>(null);

  const activePrompt = daily.prompts[selectedToneIdx] ?? daily.prompts[0];
  const scenes = activePrompt.scenes;
  const currentSceneIdx = (sceneIdxByTone[selectedToneIdx] ?? 0) % scenes.length;
  const currentScene = scenes[currentSceneIdx] ?? scenes[0];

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
    const res = validateBirthInput({ year, month, day }, ENGINE_MAX_DATE, ENGINE_MIN_YEAR);
    if (!res.ok) {
      setDateError({ field: res.field, message: res.message });
      return;
    }
    setDateError(null);
    onSaveOverride({ year: res.year, month: res.month, day: res.day });
    setShowBirthForm(false);
  };

  const errId = `${formId}-err`;
  const fieldProps = (field: 'year' | 'month' | 'day') => ({
    id: `${formId}-${field}`,
    'aria-invalid': dateError?.field === field ? true : undefined,
    'aria-describedby': dateError ? errId : undefined,
  });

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
              오늘의 운세
            </h2>
          </div>
          <div
            className="w-[112px] shrink-0 rounded-xl px-3 py-2 text-right"
            style={{ backgroundColor: `color-mix(in srgb, ${temp.color} 12%, transparent)` }}
            role="img"
            aria-label={`케미 온도 ${daily.conditionTemp}도, ${temp.label}`}
          >
            <p className="text-micro font-semibold text-fg-3" aria-hidden="true">
              케미 온도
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

        {/* 나의 오늘: 오늘 일간이 내 일간에게 무슨 십신인지 */}
        <div className="mt-3 rounded-xl bg-surface-2/60 p-3">
          <p className="text-micro font-semibold text-fg-3">
            나의 오늘{!plainMode && <span className="text-primary-soft"> · {luck.myTenGod}</span>}
          </p>
          <p className="mt-0.5 text-body font-bold text-fg">{luck.myTitle}</p>
          <p className="mt-1 text-xs leading-relaxed text-fg-2">{luck.myDesc}</p>
        </div>

        {/* 우리 사이 오늘: 오늘 지지와 캐릭터 일지의 합·충 */}
        <div className="mt-2 rounded-xl bg-surface-2/60 p-3">
          <p className="text-micro font-semibold text-fg-3">
            {josa(character.name, '와/과')}의 오늘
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

      {/* 2. 롤플레이 장면 생성기 */}
      <Panel aria-labelledby="scene-title">
        <div className="mb-3 flex items-center justify-between gap-2">
          <SectionTitle id="scene-title">롤플레이 장면 넣기</SectionTitle>
          <button
            type="button"
            onClick={handleShuffleScene}
            className="flex items-center gap-1 rounded-lg bg-surface-2 px-2.5 py-1.5 text-xs font-medium text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg"
          >
            <Shuffle className="h-3 w-3" aria-hidden="true" />
            다른 장면 <span className="tabular-nums">({currentSceneIdx + 1}/{scenes.length})</span>
          </button>
        </div>

        <Segmented
          label="장면 분위기"
          className="mb-3"
          value={String(selectedToneIdx)}
          onChange={(v) => setSelectedToneIdx(Number(v))}
          options={daily.prompts.map((p, idx) => ({ value: String(idx), label: p.label }))}
        />

        {/* 제타 채팅 말풍선 미리보기 */}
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

          <div key={`${selectedToneIdx}-${currentSceneIdx}`} className="flex animate-enter flex-col items-end gap-2">
            <div className="max-w-[95%] rounded-xl rounded-br-sm bg-surface-2 px-3.5 py-2.5 text-body text-fg-2">
              *{currentScene.narration}*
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
            text={() => `*${currentScene.narration}*`}
            label="상황 지시문만"
            copiedLabel="상황 복사됨"
          />
          <CopyButton
            size="md"
            text={() => `*${currentScene.narration}* "${currentScene.speech}"`}
            label="대사까지 복사"
            copiedLabel="전체 복사됨"
          />
        </div>
      </Panel>

      {/* 3. 시크릿 이벤트 카드 */}
      <FateCardDeck storageKey={`zeta_fate_opened_${daily.dateLabel}_${character.id}`} cards={daily.fateCards} />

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
                ? `${override.year}.${override.month}.${override.day} 기준으로 계산 중이에요.`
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
