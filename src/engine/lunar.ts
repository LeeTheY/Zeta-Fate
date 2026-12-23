import type { LunarDate } from '../shared/types';

/**
 * 음력(한국 태음태양력) → 양력. 브라우저에 내장된 'dangi' 달력을 쓴다 (추가 데이터·라이브러리 없음).
 * 1900~2100년 2,499개 달의 시작일을 독립 천문 계산과 대조했고, 삭이 자정 20분 이내인 10개 달만 하루 달랐다.
 * shortcut: 그중 내 생일 범위(1920년~현재)에 드는 2017년 2월만 바로잡는다. 1903~1911년과 2051·2097년의 나머지 달은
 * 하루 어긋날 수 있으니, 정확히 필요해지면 한국천문연구원 음양력 표로 바꾼다.
 */
const DAY = 86_400_000;
const dangi = (() => {
  try {
    const f = new Intl.DateTimeFormat('en-u-ca-dangi', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
    return f.resolvedOptions().calendar === 'dangi' ? f : null;
  } catch {
    return null;
  }
})();

export function lunarToSolar(year: number, month: number, day: number, leap = false) {
  if (!dangi || month < 1 || month > 12 || day < 1 || day > 30) return undefined;
  const toDate = (ms: number) => {
    const d = new Date(ms);
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
  };
  // 2017년 음력 2월 1일은 양력 2월 26일이다 (삭 23:58 KST). 내장 달력은 27일로 본다
  if (year === 2017 && !leap) {
    if (month === 2) return toDate(Date.UTC(2017, 1, 26) + (day - 1) * DAY);
    if (month === 1 && day === 30) return undefined;
  }
  const target = `${month}${leap ? 'bis' : ''}/${day}/${year}`;
  // 음력 날짜는 같은 숫자의 양력보다 약 2주~두 달 반 뒤에 온다
  const from = Date.UTC(year, month - 1, day);
  for (let i = 0; i <= 90; i++) {
    const parts = Object.fromEntries(dangi.formatToParts(from + i * DAY).map((p) => [p.type, p.value]));
    if (`${parts.month}/${parts.day}/${parts.relatedYear}` === target) return toDate(from + i * DAY);
  }
  return undefined;
}

/** 그해에 이 달의 윤달이 있는지 */
export const hasLeapMonth = (year: number, month: number) => Boolean(lunarToSolar(year, month, 1, true));

export const formatLunar = ({ year, month, day, leap }: LunarDate) => `음력 ${year}년 ${leap ? '윤' : ''}${month}월 ${day}일`;
