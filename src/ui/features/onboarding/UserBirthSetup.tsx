import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import type { UserBirthInput } from '../../../shared/types';
import { getDefaultAdultBirth, MIN_BIRTH_YEAR, validateBirthInput } from '../../../shared/birthValidation';
import { seoulDate } from '../../../engine/manse';
import { CalendarTypeField, isLeapSelected, type CalendarType } from '../../components/CalendarTypeField';
import { WheelPicker, type WheelOption } from '../../components/WheelPicker';
import { ZetaSajuLogo } from '../../components/SajuIcons';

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

type Field = 'name' | 'year' | 'month' | 'day';
type DateField = 'year' | 'month' | 'day';

const range = (from: number, to: number, unit: string): WheelOption[] =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ value: from + i, label: `${from + i}${unit}` }));
const MONTHS = range(1, 12, '월');

export const UserBirthSetup: React.FC<Props> = ({ initial, onSave, onCancel }) => {
  const id = useId();
  const defaultBirth = useMemo(() => getDefaultAdultBirth(), []);
  const [name, setName] = useState(initial?.name ?? '');
  // 음력으로 입력했던 생일은 입력한 그대로 보여 준다
  const typed = initial?.lunar ?? initial;
  const [calendar, setCalendar] = useState<CalendarType>({ lunar: Boolean(initial?.lunar), leap: Boolean(initial?.lunar?.leap) });
  const [year, setYear] = useState(String(typed?.year ?? defaultBirth.year));
  const [month, setMonth] = useState(String(typed?.month ?? defaultBirth.month));
  const [day, setDay] = useState(String(typed?.day ?? defaultBirth.day));
  const [hourStr, setHourStr] = useState(
    initial?.hour !== null && initial?.hour !== undefined ? String(initial.hour) : ''
  );
  const [minuteStr, setMinuteStr] = useState(
    initial?.minute !== undefined ? String(initial.minute) : '0'
  );
  const [exactTimeMode, setExactTimeMode] = useState(
    // 12간지 목록에 없는 시(홀수 시)도 정확 입력으로 열어야 저장한 값이 그대로 보인다
    Boolean(initial?.minute || initial?.solarTimeCorrection || (initial?.hour ?? 0) % 2)
  );
  const [solarTimeCorrection, setSolarTimeCorrection] = useState(
    Boolean(initial?.solarTimeCorrection)
  );
  const [error, setError] = useState<{ field: Field; message: string } | null>(null);

  // 수정 화면으로 바뀌면 누른 버튼이 사라지므로 포커스를 제목으로 옮긴다
  const titleRef = useRef<HTMLHeadingElement>(null);
  const isEdit = Boolean(initial);
  useEffect(() => {
    if (isEdit) titleRef.current?.focus();
  }, [isEdit]);

  const toggleExactTime = () => {
    // 같은 시진의 대표 시로 맞춘다 (13시 → 미시 14)
    if (exactTimeMode && hourStr !== '') setHourStr(String((Math.floor((Number(hourStr) + 1) / 2) * 2) % 24));
    setExactTimeMode((v) => !v);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError({ field: 'name', message: '닉네임을 입력해 주세요.' });
      document.getElementById(`${id}-name`)?.focus();
      return;
    }
    const res = validateBirthInput(
      { year, month, day },
      undefined,
      undefined,
      calendar.lunar ? { leap: isLeapSelected(calendar, year, month) } : undefined
    );
    if (!res.ok) {
      setError({ field: res.field, message: res.message });
      document.getElementById(`${id}-${res.field}-input`)?.focus();
      return;
    }
    setError(null);
    const parsedHour = hourStr === '' ? null : Math.max(0, Math.min(23, Math.trunc(Number(hourStr) || 0)));
    const parsedMinute =
      parsedHour !== null && exactTimeMode
        ? Math.max(0, Math.min(59, Math.trunc(Number(minuteStr) || 0)))
        : 0;
    onSave({
      name: trimmedName,
      year: res.year,
      month: res.month,
      day: res.day,
      hour: parsedHour,
      minute: parsedHour !== null ? parsedMinute : undefined,
      solarTimeCorrection: parsedHour !== null ? solarTimeCorrection : undefined,
      lunar: res.lunar,
    });
  };

  const errId = `${id}-err`;
  const thisYear = seoulDate().year;
  const years = useMemo(() => range(MIN_BIRTH_YEAR, thisYear, '년'), [thisYear]);
  const numericYear = /^\d{4}$/.test(year) ? Number(year) : defaultBirth.year;
  const numericMonth = /^\d{1,2}$/.test(month) && Number(month) >= 1 && Number(month) <= 12 ? Number(month) : defaultBirth.month;
  const dayCount = calendar.lunar ? 30 : new Date(numericYear, numericMonth, 0).getDate();
  const days = useMemo(() => range(1, dayCount, '일'), [dayCount]);

  const toWheelValue = (field: DateField, raw: string): number | null => {
    if (!/^\d+$/.test(raw)) return null;
    const n = Number(raw);
    if (field === 'year') return n >= MIN_BIRTH_YEAR && n <= thisYear ? n : null;
    if (field === 'month') return n >= 1 && n <= 12 ? n : null;
    return n >= 1 && n <= dayCount ? n : null;
  };

  const handleDigitInput = (field: DateField, raw: string, setter: (v: string) => void, maxLen: number) => {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, maxLen);
    setter(digitsOnly);
    if (error?.field === field) setError(null);
  };

  const dial = (field: DateField, label: string, value: string, setter: (v: string) => void, options: WheelOption[], maxLen: number, placeholder: string) => (
    <div>
      <label htmlFor={`${id}-${field}-input`} className="mb-1 block text-center text-micro text-fg-3">
        {label}
      </label>
      <input
        id={`${id}-${field}-input`}
        type="text"
        inputMode="numeric"
        maxLength={maxLen}
        value={value}
        onChange={(e) => handleDigitInput(field, e.target.value, setter, maxLen)}
        placeholder={placeholder}
        aria-label={`태어난 ${label} 직접 입력`}
        aria-invalid={error?.field === field || undefined}
        aria-describedby={error ? errId : undefined}
        className="field mb-1.5 px-2 py-1.5 text-center text-xs font-semibold tabular-nums"
      />
      <WheelPicker
        id={`${id}-${field}`}
        ariaLabel={`태어난 ${label}`}
        options={options}
        value={toWheelValue(field, value)}
        // 그 달에 없는 날(2월 31일)은 값을 바꾸지 않고 다이얼만 마지막 날에 세워 둔다. 저장할 때 검증이 알려 준다
        restValue={field === 'day' ? Math.min(Number(day) || defaultBirth.day, dayCount) : defaultBirth[field]}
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
          <h2 ref={titleRef} tabIndex={-1} id={`${id}-title`} className="text-title font-bold text-fg">
            {initial ? '내 생년월일 수정' : '내 생년월일 설정'}
          </h2>
          <p className="text-xs text-fg-3">한 번만 입력하면 제타 캐릭터와의 궁합이 자동으로 열려요.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor={`${id}-name`} className="mb-1.5 block text-xs font-medium text-fg-2">
            닉네임 <span className="text-danger" aria-hidden="true">*</span>
          </label>
          <input
            id={`${id}-name`}
            type="text"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error?.field === 'name') setError(null);
            }}
            maxLength={14}
            placeholder="닉네임을 입력해 주세요"
            autoComplete="nickname"
            aria-invalid={error?.field === 'name' || undefined}
            aria-describedby={error ? errId : undefined}
            className="field"
          />
        </div>

        <fieldset>
          <legend className="mb-1.5 block text-xs font-medium text-fg-2">
            생년월일 <span className="font-normal text-fg-4">(직접 입력하거나 다이얼을 돌리세요)</span>
          </legend>
          <div className="mb-2">
            <CalendarTypeField
              value={calendar}
              onChange={(v) => {
                setCalendar(v);
                setError(null);
              }}
              year={year}
              month={month}
              day={day}
            />
          </div>
          <div className="grid grid-cols-[1.3fr_1fr_1fr] gap-2">
            {dial('year', '연도', year, setYear, years, 4, String(defaultBirth.year))}
            {dial('month', '월', month, setMonth, MONTHS, 2, String(defaultBirth.month))}
            {dial('day', '일', day, setDay, days, 2, String(defaultBirth.day))}
          </div>
          <p className="mt-1.5 text-micro text-fg-4">
            기본값은 오늘 기준 성년(만 19세 · {defaultBirth.year}년)이며, 1920~{thisYear}년 모두 입력할 수 있어요.
          </p>
        </fieldset>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={`${id}-hour`} className="text-xs font-medium text-fg-2">
              태어난 시간 <span className="font-normal text-fg-4">(선택)</span>
            </label>
            <button
              type="button"
              onClick={toggleExactTime}
              className="text-micro font-semibold text-primary-soft hover:underline"
            >
              {exactTimeMode ? '12간지 시간대로 고르기' : '정확한 시·분 입력'}
            </button>
          </div>
          {!exactTimeMode ? (
            <select id={`${id}-hour`} value={hourStr} onChange={(e) => setHourStr(e.target.value)} className="field appearance-none">
              {HOUR_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <input
                  id={`${id}-hour`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={23}
                  value={hourStr}
                  onChange={(e) => setHourStr(e.target.value)}
                  placeholder="시 (0~23)"
                  aria-label="태어난 시 (0~23)"
                  className="field pr-8 text-xs"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-fg-4">시</span>
              </div>
              <div className="relative">
                <input
                  id={`${id}-minute`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={59}
                  value={minuteStr}
                  onChange={(e) => setMinuteStr(e.target.value)}
                  placeholder="분 (0~59)"
                  aria-label="태어난 분 (0~59)"
                  className="field pr-8 text-xs"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-fg-4">분</span>
              </div>
            </div>
          )}
          {hourStr !== '' && (
            <label className="mt-2 flex cursor-pointer items-center gap-2 text-micro text-fg-3">
              <input
                type="checkbox"
                checked={solarTimeCorrection}
                onChange={(e) => setSolarTimeCorrection(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-primary"
              />
              <span>서울 진태양시 보정 (−32분 · 23:30 자시 기준)</span>
            </label>
          )}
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
