import React from 'react';
import { hasLeapMonth, lunarToSolar } from '../../engine/lunar';
import { Segmented } from './ui';

export interface CalendarType {
  lunar: boolean;
  leap: boolean;
}

/** 연·월 입력값에 맞는 윤달만 인정한다 (윤달이 없는 달로 옮기면 평달) */
export const isLeapSelected = (type: CalendarType, year: string, month: string) =>
  type.lunar && type.leap && hasLeapMonth(Number(year), Number(month));

/** 생일 입력의 양력·음력 선택. 음력이면 바뀐 양력 날짜를 바로 보여 준다 */
export const CalendarTypeField: React.FC<{
  value: CalendarType;
  onChange: (v: CalendarType) => void;
  year: string;
  month: string;
  day: string;
}> = ({ value, onChange, year, month, day }) => {
  const leap = isLeapSelected(value, year, month);
  const solar = value.lunar ? lunarToSolar(Number(year), Number(month), Number(day), leap) : undefined;
  return (
    <div className="space-y-1.5">
      <Segmented
        label="생일 달력"
        size="sm"
        value={value.lunar ? 'lunar' : 'solar'}
        onChange={(v) => onChange({ ...value, lunar: v === 'lunar' })}
        options={[
          { value: 'solar', label: '양력' },
          { value: 'lunar', label: '음력' },
        ]}
      />
      {value.lunar && hasLeapMonth(Number(year), Number(month)) && (
        <label className="flex cursor-pointer items-center gap-2 text-xs text-fg-2">
          <input
            type="checkbox"
            checked={leap}
            onChange={(e) => onChange({ ...value, leap: e.target.checked })}
            className="h-3.5 w-3.5 rounded accent-primary"
          />
          윤{Number(month)}월에 태어났어요
        </label>
      )}
      <p aria-live="polite" className="text-xs text-fg-3 empty:hidden">
        {solar && `양력 ${solar.year}년 ${solar.month}월 ${solar.day}일로 계산해요`}
      </p>
    </div>
  );
};
