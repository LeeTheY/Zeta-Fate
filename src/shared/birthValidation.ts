import { isValidSolarDate, seoulDate } from '../engine/manse';
import { lunarToSolar } from '../engine/lunar';
import { hashString } from '../engine/traitMapper';
import type { LunarDate, UserBirthInput } from './types';

export const MIN_BIRTH_YEAR = 1920;
/** 닉네임을 비웠을 때 쓰는 이름 — 제타에서 플롯을 이끄는 쪽이라 '주인공' */
export const DEFAULT_SELF_NAME = '주인공';
/** 만세력 엔진 기준일(1900-01-01) — 캐릭터 생일 보정의 하한 */
export const ENGINE_MIN_YEAR = 1900;
/** 만세력 엔진이 다루는 마지막 날 (캐릭터 설정상 미래 생일 허용용) */
export const ENGINE_MAX_DATE = new Date(2100, 11, 31);

/**
 * 실시간 한국 날짜(KST) 기준 만 19세(성년)가 되는 해의 오늘 날짜를 반환한다.
 * 윤일(2월 29일)에는 19년 전 평년의 마지막 날(2월 28일)로 보정한다.
 */
export function getDefaultAdultBirth(now: Date = new Date()): { year: number; month: number; day: number } {
  const { year, month, day } = seoulDate(now);
  const adultYear = Math.max(MIN_BIRTH_YEAR, year - 19);
  const maxDay = new Date(Date.UTC(adultYear, month, 0)).getUTCDate();
  return { year: adultYear, month, day: Math.min(day, maxDay) };
}

/** 도감 점수가 지금 생일로 계산된 것인지 비교하는 짧은 식별값 (닉네임은 점수와 무관해 뺀다) */
export function birthKey(b: UserBirthInput): string {
  return hashString([b.year, b.month, b.day, b.hour, b.minute ?? 0, Boolean(b.solarTimeCorrection)].join('/')).toString(36);
}

export type BirthValidationResult =
  | { ok: true; year: number; month: number; day: number; lunar?: LunarDate }
  | { ok: false; field: 'year' | 'month' | 'day'; message: string };

/**
 * 사용자 생년월일 입력 검증.
 * 음력이면(lunar) 양력으로 바꾼 날짜와 입력한 음력을 함께 돌려준다.
 * 연도 상한은 하드코딩하지 않고 `now` 기준 올해로 계산하며, 미래 날짜는 거부한다.
 */
export function validateBirthInput(
  raw: { year: string; month: string; day: string },
  now: Date = new Date(),
  minYear: number = MIN_BIRTH_YEAR,
  lunar?: { leap: boolean }
): BirthValidationResult {
  const maxYear = now.getFullYear();
  if (raw.year.trim() === '' || raw.month.trim() === '' || raw.day.trim() === '') {
    const field = raw.year.trim() === '' ? 'year' : raw.month.trim() === '' ? 'month' : 'day';
    return { ok: false, field, message: '연도·월·일을 모두 입력해 주세요.' };
  }

  const digits = /^\d+$/;
  const badField = !digits.test(raw.year.trim())
    ? 'year'
    : !digits.test(raw.month.trim())
    ? 'month'
    : !digits.test(raw.day.trim())
    ? 'day'
    : null;
  if (badField) {
    return { ok: false, field: badField, message: '숫자만 입력해 주세요.' };
  }

  const year = Number(raw.year);
  const month = Number(raw.month);
  const day = Number(raw.day);

  if (!Number.isInteger(year) || year < minYear || year > maxYear) {
    return {
      ok: false,
      field: 'year',
      message: `출생 연도는 ${minYear}~${maxYear} 사이로 입력해 주세요.`,
    };
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    return { ok: false, field: 'month', message: '월은 1~12 사이로 입력해 주세요.' };
  }
  const solar = lunar ? lunarToSolar(year, month, day, lunar.leap) : { year, month, day };
  if (!solar || !isValidSolarDate(solar.year, solar.month, solar.day)) {
    return {
      ok: false,
      field: 'day',
      message: `${lunar ? `음력 ${lunar.leap ? '윤' : ''}` : ''}${month}월에는 ${day}일이 없어요. 날짜를 다시 확인해 주세요.`,
    };
  }

  const birth = new Date(solar.year, solar.month - 1, solar.day);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (birth.getTime() > today.getTime()) {
    return { ok: false, field: 'day', message: '아직 오지 않은 날짜예요. 생일을 다시 확인해 주세요.' };
  }

  return { ok: true, ...solar, lunar: lunar && { year, month, day, leap: lunar.leap } };
}
