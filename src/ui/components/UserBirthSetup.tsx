import React, { useId, useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import type { UserBirthInput } from '../../shared/types';
import { DEFAULT_SELF_NAME, MIN_BIRTH_YEAR, validateBirthInput } from '../../shared/birthValidation';
import { WheelPicker, type WheelOption } from './WheelPicker';
import { ZetaSajuLogo } from './SajuIcons';

interface Props {
  initial?: UserBirthInput | null;
  onSave: (input: UserBirthInput) => void;
  onCancel?: () => void;
}

const HOUR_OPTIONS: Array<{ label: string; value: string }> = [
  { label: '태어난 시간 모름', value: '' },
  { label: '자시 (23:30~01:29)', value: '0' },
  { label: '축시 (01:30~03:29)', value: '2' },
  { label: '인시 (03:30~05:29)', value: '4' },
  { label: '묘시 (05:30~07:29)', value: '6' },
  { label: '진시 (07:30~09:29)', value: '8' },
  { label: '사시 (09:30~11:29)', value: '10' },
  { label: '오시 (11:30~13:29)', value: '12' },
  { label: '미시 (13:30~15:29)', value: '14' },
  { label: '신시 (15:30~17:29)', value: '16' },
  { label: '유시 (17:30~19:29)', value: '18' },
  { label: '술시 (19:30~21:29)', value: '20' },
  { label: '해시 (21:30~23:29)', value: '22' },
];

type Field = 'year' | 'month' | 'day';

/** 다이얼이 처음 멈춰 있는 자리 (아직 고르지 않은 상태라 흐리게 보인다) */
const REST = { year: 2000, month: 1, day: 1 } as const;
const range = (from: number, to: number, unit: string): WheelOption[] =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ value: from + i, label: `${from + i}${unit}` }));
const MONTHS = range(1, 12, '월');

export const UserBirthSetup: React.FC<Props> = ({ initial, onSave, onCancel }) => {
  const id = useId();
  const [name, setName] = useState(initial?.name ?? '');
  // 처음 설정할 때는 빈 칸으로 시작해 기본값을 그대로 저장하는 실수를 막는다
  const [year, setYear] = useState(initial ? String(initial.year) : '');
  const [month, setMonth] = useState(initial ? String(initial.month) : '');
  const [day, setDay] = useState(initial ? String(initial.day) : '');
  const [hourStr, setHourStr] = useState(
    initial?.hour !== null && initial?.hour !== undefined ? String(initial.hour) : ''
  );
  const [error, setError] = useState<{ field: Field; message: string } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateBirthInput({ year, month, day });
    if (!res.ok) {
      const unpicked = [year, month, day].some((v) => v === '');
      setError({ field: res.field, message: unpicked ? '연도·월·일 다이얼을 돌려 골라 주세요.' : res.message });
      document.getElementById(`${id}-${res.field}`)?.focus();
      return;
    }
    setError(null);
    onSave({
      name: name.trim() || DEFAULT_SELF_NAME,
      year: res.year,
      month: res.month,
      day: res.day,
      hour: hourStr === '' ? null : Number(hourStr),
    });
  };

  const errId = `${id}-err`;
  const thisYear = new Date().getFullYear();
  const years = useMemo(() => range(MIN_BIRTH_YEAR, thisYear, '년'), [thisYear]);
  // 고른 연·월에 맞춰 일 수를 바꾼다 (윤년 2월 29일 포함). 넘치는 날은 마지막 날로 당긴다
  const dayCount = new Date(Number(year || REST.year), Number(month || REST.month), 0).getDate();
  const days = useMemo(() => range(1, dayCount, '일'), [dayCount]);
  if (day !== '' && Number(day) > dayCount) setDay(String(dayCount));

  const dial = (field: Field, label: string, value: string, setter: (v: string) => void, options: WheelOption[]) => (
    <div>
      <p aria-hidden="true" className="mb-1 text-center text-micro text-fg-3">
        {label}
      </p>
      <WheelPicker
        id={`${id}-${field}`}
        ariaLabel={`태어난 ${label}`}
        options={options}
        value={value === '' ? null : Number(value)}
        restValue={REST[field]}
        onChange={(v) => {
          setter(String(v));
          if (error?.field === field) setError(null);
        }}
        invalid={error?.field === field}
        describedBy={error ? errId : undefined}
      />
    </div>
  );

  return (
    <section className="animate-enter rounded-2xl border border-line bg-surface p-5" aria-labelledby={`${id}-title`}>
      <div className="mb-5 flex items-center gap-3">
        <ZetaSajuLogo className="h-10 w-10 shrink-0" />
        <div>
          <h2 id={`${id}-title`} className="text-title font-bold text-fg">
            {initial ? '내 생년월일 수정' : '내 생년월일 설정'}
          </h2>
          <p className="text-xs text-fg-3">한 번만 입력하면 제타 캐릭터와의 궁합이 자동으로 열려요.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor={`${id}-name`} className="mb-1.5 block text-xs font-medium text-fg-2">
            닉네임 <span className="font-normal text-fg-4">(비우면 ‘{DEFAULT_SELF_NAME}’)</span>
          </label>
          <input
            id={`${id}-name`}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={14}
            placeholder="예: 길동"
            autoComplete="nickname"
            className="field"
          />
        </div>

        <fieldset>
          <legend className="mb-1.5 block text-xs font-medium text-fg-2">
            양력 생년월일 <span className="font-normal text-fg-4">(돌리거나 눌러서 고르세요)</span>
          </legend>
          <div className="grid grid-cols-[1.3fr_1fr_1fr] gap-2">
            {dial('year', '연도', year, setYear, years)}
            {dial('month', '월', month, setMonth, MONTHS)}
            {dial('day', '일', day, setDay, days)}
          </div>
        </fieldset>

        <div>
          <label htmlFor={`${id}-hour`} className="mb-1.5 block text-xs font-medium text-fg-2">
            태어난 시간 <span className="font-normal text-fg-4">(선택 · 모르면 그대로 두세요)</span>
          </label>
          <select id={`${id}-hour`} value={hourStr} onChange={(e) => setHourStr(e.target.value)} className="field">
            {HOUR_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <p id={errId} role="alert" className="text-xs text-danger">
            {error.message}
          </p>
        )}

        <div className="flex gap-2 pt-1">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 rounded-lg bg-surface-2 py-2.5 text-sm font-medium text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg"
            >
              취소
            </button>
          )}
          <button
            type="submit"
            className="flex-1 rounded-lg bg-primary py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover active:scale-[0.99]"
          >
            {initial ? '저장하기' : '저장하고 시작하기'}
          </button>
        </div>

        <p className="flex items-center justify-center gap-1 text-micro text-fg-4">
          <Lock className="h-3 w-3" aria-hidden="true" />
          크롬 동기화로 내 다른 기기에도 이어져요 · 제작자 서버로는 보내지 않아요
        </p>
      </form>
    </section>
  );
};
