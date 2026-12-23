import { act, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** 테스트용 렌더 도우미 (추가 라이브러리 없이 react-dom만 쓴다) */
export async function render(node: ReactNode) {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(node));
  return { host, unmount: () => act(async () => root.unmount()).then(() => host.remove()) };
}

export const flush = (ms = 0) =>
  act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });

export function button(text: string): HTMLButtonElement {
  const found = Array.from(document.querySelectorAll('button')).find((b) =>
    `${b.textContent} ${b.getAttribute('aria-label') ?? ''}`.includes(text)
  );
  if (!found) throw new Error(`버튼 없음: ${text}`);
  return found;
}

export const click = (text: string) => act(async () => button(text).click());

export async function type(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, value);
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });
}
