import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { UserBirthInput } from '../../shared/types';
import { isValidSolarDate } from '../../engine/manse';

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

export const UserBirthSetup: React.FC<Props> = ({ initial, onSave, onCancel }) => {
  const [name, setName] = useState(initial?.name ?? '나');
  const [year, setYear] = useState(String(initial?.year ?? 2000));
  const [month, setMonth] = useState(String(initial?.month ?? 5));
  const [day, setDay] = useState(String(initial?.day ?? 15));
  const [hourStr, setHourStr] = useState(
    initial?.hour !== null && initial?.hour !== undefined ? String(initial.hour) : ''
  );
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const y = Number(year);
    const m = Number(month);
    const d = Number(day);
    if (!Number.isInteger(y) || y < 1920 || y > 2025) {
      setError('출생 연도는 1920~2025 사이로 입력해 주세요.');
      return;
    }
    if (!isValidSolarDate(y, m, d)) {
      setError('존재하지 않는 양력 날짜입니다. 월과 일을 다시 확인해 주세요.');
      return;
    }
    setError('');
    onSave({
      name: name.trim() || '나',
      year: y,
      month: m,
      day: d,
      hour: hourStr === '' ? null : Number(hourStr),
    });
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#212122] p-5 shadow-lg">
      <div className="mb-4 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#6728ff]/20 text-[#a78bfa]">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-white">내 사주 정보 설정</h2>
          <p className="text-xs text-white/60">
            최초 1회만 입력하면 모든 제타 캐릭터와 궁합을 바로 볼 수 있어요.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="mb-1 block text-xs font-medium text-white/75">닉네임</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={14}
            placeholder="예: 유진"
            className="w-full rounded-md border border-white/10 bg-[#151516] px-3 py-2 text-sm text-white outline-none focus:border-[#6728ff]"
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-white/75">양력 연도</label>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full rounded-md border border-white/10 bg-[#151516] px-3 py-2 text-sm text-white outline-none focus:border-[#6728ff]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-white/75">월</label>
            <input
              type="number"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-full rounded-md border border-white/10 bg-[#151516] px-3 py-2 text-sm text-white outline-none focus:border-[#6728ff]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-white/75">일</label>
            <input
              type="number"
              value={day}
              onChange={(e) => setDay(e.target.value)}
              className="w-full rounded-md border border-white/10 bg-[#151516] px-3 py-2 text-sm text-white outline-none focus:border-[#6728ff]"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-white/75">태어난 시간 (선택)</label>
          <select
            value={hourStr}
            onChange={(e) => setHourStr(e.target.value)}
            className="w-full rounded-md border border-white/10 bg-[#151516] px-3 py-2 text-sm text-white outline-none focus:border-[#6728ff]"
          >
            {HOUR_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {error && <p className="text-xs text-rose-400">{error}</p>}

        <div className="flex gap-2 pt-1">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 rounded-md border border-white/10 bg-[#2d2d2f] py-2.5 text-sm font-medium text-white/75 hover:bg-[#38383b]"
            >
              취소
            </button>
          )}
          <button
            type="submit"
            className="flex-1 rounded-md bg-[#6728ff] py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-[#5220cc]"
          >
            내 사주 저장하기
          </button>
        </div>
      </form>
    </div>
  );
};
