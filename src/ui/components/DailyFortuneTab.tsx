import React, { useState } from 'react';
import { AlertCircle, Calendar, Check, Copy, RotateCcw, Wand2 } from 'lucide-react';
import type {
  CharacterBirthOverride,
  DailyFortuneResult,
  ExtractedCharacter,
} from '../../shared/types';
import { isValidSolarDate } from '../../engine/manse';
import { FateCardDeck } from './FateCardDeck';

interface Props {
  character: ExtractedCharacter;
  daily: DailyFortuneResult;
  override?: CharacterBirthOverride;
  onSaveOverride: (override: CharacterBirthOverride | null) => void;
}

const TONE_BADGE = {
  sweet: 'border-rose-400/35 bg-rose-500/15 text-rose-300',
  tension: 'border-[#e5c158]/40 bg-[#e5c158]/15 text-[#e5c158]',
  twist: 'border-[#6728ff]/50 bg-[#6728ff]/20 text-[#c4b5fd]',
};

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
  onSaveOverride,
}) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [showBirthForm, setShowBirthForm] = useState(false);
  const [year, setYear] = useState(String(override?.year ?? 1998));
  const [month, setMonth] = useState(String(override?.month ?? 1));
  const [day, setDay] = useState(String(override?.day ?? 1));
  const [dateError, setDateError] = useState('');

  const handleCopy = async (text: string, idx: number) => {
    await copyTextSafely(text);
    setCopiedIndex(idx);
    window.setTimeout(() => setCopiedIndex(null), 1800);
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
      {/* 3D 운명의 패 뽑기 인터랙션 */}
      <FateCardDeck cards={daily.fateCards} onCopyPrompt={copyTextSafely} />

      {/* 오늘의 일진 & 행운 가이드 */}
      <section className="rounded-xl bg-[#212122] p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 tabular-nums text-xs font-semibold text-[#c4b5fd]">
            <Calendar className="h-3.5 w-3.5" />
            {daily.dateLabel} · {daily.todayPillar.label} 일진
          </span>
          <span className="text-[11px] text-white/50">{character.name}</span>
        </div>
        <h3 className="text-sm font-bold text-white">{daily.relationKeyword}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-white/75">{daily.summary}</p>

        <div className="mt-3.5 grid grid-cols-3 gap-2">
          {[
            { label: '애정운', val: daily.loveScore, color: 'bg-rose-400' },
            { label: '대화운', val: daily.talkScore, color: 'bg-emerald-400' },
            { label: '돌발운', val: daily.twistScore, color: 'bg-[#6728ff]' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg bg-[#151516] p-2.5 text-center">
              <p className="text-[10px] text-white/50">{stat.label}</p>
              <p className="my-0.5 tabular-nums text-sm font-bold text-white">{stat.val}</p>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div className={`h-full rounded-full ${stat.color}`} style={{ width: `${stat.val}%` }} />
              </div>
            </div>
          ))}
        </div>

        {/* 오늘의 행운 컬러 · 키워드 · 피할 행동 */}
        <div className="mt-3 space-y-2 rounded-lg bg-[#151516] p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-white/55">오늘의 행운 색</span>
            <span className="flex items-center gap-1.5 font-semibold text-white">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: daily.luckyColor.hex }}
              />
              {daily.luckyColor.name}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="shrink-0 text-white/55">추천 액션</span>
            <span className="truncate font-semibold text-[#e5c158]">{daily.luckyKeyword}</span>
          </div>
          <div className="flex items-start justify-between gap-2 border-t border-white/10 pt-2">
            <span className="flex shrink-0 items-center gap-1 text-rose-300">
              <AlertCircle className="h-3 w-3" />
              주의 행동
            </span>
            <span className="text-right text-[11px] text-white/70">{daily.avoidAction}</span>
          </div>
        </div>
      </section>

      {/* 제타 채팅용 지시문 3종 */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="flex items-center gap-1.5 text-xs font-bold text-[#c4b5fd]">
            <Wand2 className="h-3.5 w-3.5" />
            오늘의 제타 채팅 지시문
          </h3>
          <span className="text-[10px] text-white/50">복사 후 채팅창에 붙여넣기</span>
        </div>

        {daily.prompts.map((p, idx) => (
          <div
            key={p.tone}
            className="rounded-xl bg-[#212122] p-3.5 transition hover:ring-1 hover:ring-[#6728ff]/60"
          >
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${TONE_BADGE[p.tone]}`}
                >
                  {p.label}
                </span>
                <span className="text-[10px] text-white/50">{p.tag}</span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(p.text, idx)}
                className="flex items-center gap-1 rounded-md bg-[#3e3e41] px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-[#6728ff]"
              >
                {copiedIndex === idx ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-300" />
                    복사됨
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    복사
                  </>
                )}
              </button>
            </div>
            <p className="text-xs leading-relaxed text-white/80">{p.text}</p>
          </div>
        ))}
      </section>

      {/* 캐릭터 생일 직접 보정 */}
      <section className="rounded-xl bg-[#212122] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-white">캐릭터 생일 직접 설정</p>
            <p className="text-[11px] text-white/55">
              공식 생일을 알고 있다면 직접 입력해 정밀 사주로 전환할 수 있습니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowBirthForm((v) => !v)}
            className="shrink-0 rounded-md border border-white/15 bg-[#151516] px-2.5 py-1 text-[11px] text-white/80 hover:border-[#6728ff]"
          >
            {showBirthForm ? '닫기' : override ? '수정' : '설정'}
          </button>
        </div>

        {showBirthForm && (
          <form onSubmit={handleSubmitOverride} className="mt-3 space-y-2.5 border-t border-white/10 pt-3">
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="연도"
                className="rounded-md border border-white/10 bg-[#151516] px-2.5 py-1.5 text-xs text-white"
              />
              <input
                type="number"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                placeholder="월"
                className="rounded-md border border-white/10 bg-[#151516] px-2.5 py-1.5 text-xs text-white"
              />
              <input
                type="number"
                value={day}
                onChange={(e) => setDay(e.target.value)}
                placeholder="일"
                className="rounded-md border border-white/10 bg-[#151516] px-2.5 py-1.5 text-xs text-white"
              />
            </div>
            {dateError && <p className="text-[11px] text-rose-400">{dateError}</p>}
            <div className="flex gap-2">
              {override && (
                <button
                  type="button"
                  onClick={() => {
                    onSaveOverride(null);
                    setShowBirthForm(false);
                  }}
                  className="flex items-center justify-center gap-1 rounded-md border border-white/15 px-3 py-1.5 text-xs text-white/75 hover:bg-white/5"
                >
                  <RotateCcw className="h-3 w-3" />
                  자동 추론 복원
                </button>
              )}
              <button
                type="submit"
                className="flex-1 rounded-md bg-[#6728ff] py-1.5 text-xs font-bold text-white hover:bg-[#5220cc]"
              >
                생일 적용하기
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
};
