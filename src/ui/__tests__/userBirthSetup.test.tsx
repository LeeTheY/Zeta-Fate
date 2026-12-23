// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { click, render, type } from '../../test/render';
import { UserBirthSetup } from '../features/onboarding/UserBirthSetup';
import type { UserBirthInput } from '../../shared/types';

let unmount: () => Promise<void>;
afterEach(() => unmount());

const field = (suffix: string) => document.querySelector<HTMLInputElement>(`[id$="-${suffix}"]`)!;
async function open(initial: UserBirthInput) {
  const onSave = vi.fn();
  ({ unmount } = await render(<UserBirthSetup initial={initial} onSave={onSave} />));
  return onSave;
}
const submit = () => act(async () => document.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
const birth: UserBirthInput = { name: '길동', year: 2001, month: 1, day: 31, hour: null };

it('홀수 시로 저장한 출생 시각을 수정 화면에서 그대로 보여 준다', async () => {
  await open({ ...birth, hour: 13, minute: 0 });
  expect(field('hour').tagName).toBe('INPUT');
  expect(field('hour').value).toBe('13');
});

it('정확한 시각에서 12간지로 바꾸면 같은 시진이 선택된다', async () => {
  const onSave = await open({ ...birth, hour: 13, minute: 20 });
  await click('12간지 시간대로 고르기');
  expect(field('hour').value).toBe('14'); // 미시
  await submit();
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ hour: 14, minute: 0 }));
});

it('월을 2월을 거쳐 3월로 바꿔도 고른 31일이 유지된다', async () => {
  const onSave = await open(birth);
  await type(field('month-input'), '2');
  expect(field('day-input').value).toBe('31');
  await submit();
  expect(document.querySelector('[role="alert"]')?.textContent).toContain('2월에는 31일이 없어요');
  expect(onSave).not.toHaveBeenCalled();
  await type(field('month-input'), '3');
  await submit();
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ month: 3, day: 31 }));
});

it('윤년 사이에서 연도를 고쳐 쳐도 2월 29일이 유지된다', async () => {
  await open({ ...birth, year: 2004, month: 2, day: 29 });
  await type(field('year-input'), '200');
  await type(field('year-input'), '2000');
  expect(field('day-input').value).toBe('29');
});
