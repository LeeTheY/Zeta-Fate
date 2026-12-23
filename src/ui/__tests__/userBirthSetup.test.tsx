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

it('음력을 고르면 양력으로 바꿔 저장하고, 입력한 음력도 함께 남긴다', async () => {
  const onSave = await open({ ...birth, year: 1997, month: 8, day: 15 });
  await click('음력');
  expect(document.body.textContent).toContain('양력 1997년 9월 16일로 계산해요');
  await submit();
  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({ year: 1997, month: 9, day: 16, lunar: { year: 1997, month: 8, day: 15, leap: false } })
  );
});

it('음력으로 저장한 생일은 수정 화면에 음력 그대로 열리고, 양력으로 되돌릴 수 있다', async () => {
  const onSave = await open({ ...birth, year: 1997, month: 9, day: 16, lunar: { year: 1997, month: 8, day: 15, leap: false } });
  expect(field('month-input').value).toBe('8');
  await click('양력');
  await submit();
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ year: 1997, month: 8, day: 15, lunar: undefined }));
});

it('그해에 윤달이 있는 달에서만 윤달을 고를 수 있다', async () => {
  const onSave = await open({ ...birth, year: 2020, month: 4, day: 1 });
  await click('음력');
  const leap = () => document.querySelector<HTMLInputElement>('input[type="checkbox"]');
  await act(async () => leap()!.click());
  await submit();
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ year: 2020, month: 5, day: 23 }));
  await type(field('month-input'), '5');
  expect(leap()).toBeNull();
});

it('그 달에 없는 음력 날짜는 저장하지 않고 알려 준다', async () => {
  const onSave = await open({ ...birth, year: 2024, month: 1, day: 30 });
  await click('음력');
  await submit();
  expect(document.querySelector('[role="alert"]')?.textContent).toContain('음력 1월에는 30일이 없어요');
  expect(onSave).not.toHaveBeenCalled();
});
