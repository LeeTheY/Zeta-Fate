import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('확장 페이지 기본 스타일에 밀리지 않게 body 글꼴과 크기를 @layer 밖에 둔다', () => {
  const css = readFileSync('src/ui/styles/base.css', 'utf8');
  const beforeLayer = css.slice(0, css.indexOf('@layer base {'));
  expect(beforeLayer).toMatch(/body\s*\{[^}]*font-family: var\(--font-sans\);[^}]*font-size: 14px;/);
});
