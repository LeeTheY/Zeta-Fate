import React, { useState } from 'react';
import { Calendar, Check, Copy, RotateCcw, Shuffle } from 'lucide-react';
import type {
  CharacterBirthOverride,
  DailyFortuneResult,
  ExtractedCharacter,
} from '../../shared/types';
import { isValidSolarDate } from '../../engine/manse';
import { FateCardDeck } from './FateCardDeck';
import { InteractiveTiltCard } from './InteractiveTiltCard';

interface Props {
  character: ExtractedCharacter;
  daily: DailyFortuneResult;
  override?: CharacterBirthOverride;
  plainMode: boolean;
  onSaveOverride: (override: CharacterBirthOverride | null) => void;
}

async function copyTextSafely(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
}

export const DailyFortuneTab: React.FC<Props> = ({
  character,
  daily,
  override,
  plainMode,
  onSaveOverride,
}) => {
  const [selectedToneIdx, setSelectedToneIdx] = useState(0);
  const [sceneIdxByTone, setSceneIdxByTone] = useState<[number, number, number]>([0, 0, 0]);
  const [copiedType, setCopiedType] = useState<'narration' | 'full' | null>(null);
  const [showBirthForm, setShowBirthForm] = useState(false);
  const [year, setYear] = useState(String(override?.year ?? 1998));
  const [month, setMonth] = useState(String(override?.month ?? 1));
  const [day, setDay] = useState(String(override?.day ?? 1));
  const [dateError, setDateError] = useState('');

  const activePrompt = daily.prompts[selectedToneIdx] ?? daily.prompts[0];
  const scenes = activePrompt.scenes;
  const currentSceneIdx = sceneIdxByTone[selectedToneIdx] % scenes.length;
  const currentScene = scenes[currentSceneIdx] ?? scenes[0];

  const handleShuffleScene = () => {
    setSceneIdxByTone((prev) => {
      const next: [number, number, number] = [...prev];
      next[selectedToneIdx] = (prev[selectedToneIdx] + 1) % scenes.length;
      return next;
    });
    setCopiedType(null);
  };

  const handleCopy = async (mode: 'narration' | 'full') => {
    const text =
      mode === 'narration'
        ? `*${currentScene.narration}*`
        : `*${currentScene.narration}* "${currentScene.speech}"`;
    await copyTextSafely(text);
    setCopiedType(mode);
    window.setTimeout(() => setCopiedType(null), 1800);
  };

  const handleSubmitOverride = (e: React.FormEvent) => {
    e.preventDefault();
    const y = Number(year);
    const m = Number(month);
    const d = Number(day);
    if (!isValidSolarDate(y, m, d)) {
      setDateError('올바른 양력 날짜를 입력해 주세요.');
      return;
    }
    setDateError('');
    onSaveOverride({ year: y, month: m, day: d });
    setShowBirthForm(false);
  };

  return (
    <div className="space-y-4">
      {/* 1. 오늘의 케미 기상도 (3D 틸트 & 오로라 컬러 적용) */}
      <InteractiveTiltCard glowColor={daily.luckyColor.hex} className="p-4">
        <div className="mb-2.5 h-1 w-10 rounded-full bg-gradient-to-r from-[#7C4DFF] to-[#EADAC0]" />
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 tabular-nums text-xs text-[#A19FB5]">
              <Calendar className="h-3.5 w-3.5 text-[#A78BFA]" />
              {daily.dateLabel}
              {!plainMode && ` · ${daily.todayPillar.label}`}
            </p>
            <h2 className="mt-1 text-[16px] font-bold leading-snug text-white">
              {daily.relationKeyword}
            </h2>
          </div>
          <div
            className="shrink-0 rounded-xl border px-3 py-2 text-right"
            style={{
              backgroundColor: `${daily.luckyColor.hex}18`,
              borderColor: `${daily.luckyColor.hex}45`,
            }}
          >
            <p className="text-[10px] font-semibold" style={{ color: daily.luckyColor.hex }}>
              케미 온도
            </p>
            <p className="tabular-nums text-xl font-extrabold leading-tight text-white">
              {daily.conditionTemp}°
            </p>
          </div>
        </div>

        <p className="mt-2.5 text-[13px] leading-[1.65] text-[#D4D2E0]">{daily.summary}</p>

        {/* 오늘 먹히는 포인트 vs 피할 태도 */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-[#34D399]/20 bg-[#111116]/90 p-3">
            <p className="text-[11px] font-semibold text-[#34D399]">오늘 잘 먹히는 포인트</p>
            <ul className="mt-1.5 space-y-1 text-xs font-medium text-[#F4F4F5]">
              {daily.goodKeywords.map((kw) => (
                <li key={kw}>+ {kw}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-[#FB7185]/20 bg-[#111116]/90 p-3">
            <p className="text-[11px] font-semibold text-[#FB7185]">오늘 피할 태도</p>
            <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#D4D2E0]">
              - {daily.avoidAction}
            </p>
          </div>
        </div>
      </InteractiveTiltCard>

      {/* 2. 제타 롤플레이 장면 생성기 (분위기 선택 + 다른 장면 셔플 + 상황만/전체 복사) */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#1A1A1E] p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-[13px] font-bold text-white">롤플레이 장면 넣기</h3>
          <button
            type="button"
            onClick={handleShuffleScene}
            className="flex items-center gap-1 rounded-md bg-[#232328] px-2.5 py-1 text-xs font-medium text-[#E4E4E7] transition hover:bg-[#2E2E34] hover:text-white"
          >
            <Shuffle className="h-3 w-3" />
            다른 장면 ({currentSceneIdx + 1}/{scenes.length})
          </button>
        </div>

        {/* 분위기 3종 탭 */}
        <div className="mb-3 grid grid-cols-3 gap-1 rounded-lg bg-[#121214] p-1">
          {daily.prompts.map((p, idx) => (
            <button
              key={p.tone}
              type="button"
              onClick={() => {
                setSelectedToneIdx(idx);
                setCopiedType(null);
              }}
              className={`rounded-md py-1.5 text-xs font-semibold transition ${
                selectedToneIdx === idx
                  ? 'bg-[#28282E] text-white'
                  : 'text-[#71717A] hover:text-[#D4D4D8]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* 실제 제타 채팅 말풍선 미리보기 */}
        <div className="rounded-xl bg-[#121214] p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {character.imageUrl ? (
                <img
                  src={character.imageUrl}
                  alt={character.name}
                  className="h-6 w-6 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#232328] text-[11px] font-bold text-white">
                  {character.name.slice(0, 1)}
                </div>
              )}
              <span className="text-xs font-medium text-[#A1A1AA]">{character.name} 대화창</span>
            </div>
            <span className="text-[11px] text-[#71717A]">{activePrompt.tag}</span>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="max-w-[95%] rounded-xl rounded-br-sm bg-[#232328] px-3.5 py-2.5 text-[12.5px] leading-[1.6] text-[#D4D4D8]">
              *{currentScene.narration}*
            </div>
            <div className="max-w-[95%] rounded-xl rounded-tr-sm bg-[#6728FF] px-3.5 py-2.5 text-[13px] font-medium leading-[1.6] text-white">
              “{currentScene.speech}”
            </div>
          </div>
        </div>

        {/* 제타 유저 맞춤 2종 복사 버튼 */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleCopy('narration')}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-[#232328] py-2 text-xs font-semibold text-[#E4E4E7] transition hover:bg-[#2E2E34]"
          >
            {copiedType === 'narration' ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#34D399]" />
                상황 복사됨
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                상황 지시문만
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => handleCopy('full')}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-[#6728FF] py-2 text-xs font-semibold text-white transition hover:bg-[#5820DD]"
          >
            {copiedType === 'full' ? (
              <>
                <Check className="h-3.5 w-3.5" />
                전체 복사됨
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                대사까지 복사
              </>
            )}
          </button>
        </div>
      </section>

      {/* 3. 히든 이벤트 카드 3장 (열린 상태 영구 유지) */}
      <FateCardDeck
        storageKey={`zeta_fate_opened_${daily.dateLabel}_${character.id}`}
        cards={daily.fateCards}
        onCopyPrompt={copyTextSafely}
      />

      {/* 4. 캐릭터 생일 직접 보정 */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#1A1A1E] p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[13px] font-semibold text-white">캐릭터 생일 직접 입력</p>
            <p className="mt-0.5 text-xs text-[#71717A]">공식 생일이 있다면 직접 지정할 수 있어요.</p>
          </div>
          <button
            type="button"
            onClick={() => setShowBirthForm((v) => !v)}
            className="shrink-0 rounded-md bg-[#232328] px-2.5 py-1.5 text-xs font-medium text-[#E4E4E7] hover:bg-[#2E2E34]"
          >
            {showBirthForm ? '닫기' : override ? '수정' : '입력'}
          </button>
        </div>

        {showBirthForm && (
          <form onSubmit={handleSubmitOverride} className="mt-3 space-y-2.5 border-t border-white/[0.07] pt-3">
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="연도"
                className="rounded-md border border-white/10 bg-[#121214] px-2.5 py-1.5 text-xs text-white"
              />
              <input
                type="number"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                placeholder="월"
                className="rounded-md border border-white/10 bg-[#121214] px-2.5 py-1.5 text-xs text-white"
              />
              <input
                type="number"
                value={day}
                onChange={(e) => setDay(e.target.value)}
                placeholder="일"
                className="rounded-md border border-white/10 bg-[#121214] px-2.5 py-1.5 text-xs text-white"
              />
            </div>
            {dateError && <p className="text-xs text-[#FB7185]">{dateError}</p>}
            <div className="flex gap-2">
              {override && (
                <button
                  type="button"
                  onClick={() => {
                    onSaveOverride(null);
                    setShowBirthForm(false);
                  }}
                  className="flex items-center justify-center gap-1 rounded-md bg-[#232328] px-3 py-1.5 text-xs text-[#D4D4D8] hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  초기화
                </button>
              )}
              <button
                type="submit"
                className="flex-1 rounded-md bg-[#6728FF] py-1.5 text-xs font-semibold text-white hover:bg-[#5820DD]"
              >
                적용하기
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
};
