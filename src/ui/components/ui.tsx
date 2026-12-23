import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Copy } from 'lucide-react';
import type { ElementKey } from '../../shared/types';
import { ELEMENT_META } from '../../engine/manse';
import { copyTextSafely } from '../../shared/clipboard';
import type { CopyState } from '../hooks';
import { useToast } from './Toast';

/* ───────── 카드 표면 ───────── */

export const Panel: React.FC<{
  children: React.ReactNode;
  className?: string;
  as?: 'section' | 'div';
  'aria-labelledby'?: string;
  /** React 19: 함수 컴포넌트도 ref를 일반 prop으로 받는다 */
  ref?: React.Ref<HTMLElement>;
}> = ({ children, className = '', as: Tag = 'section', ref, ...rest }) => (
  // section·div 모두 HTMLElement라 어느 태그로 그려도 같은 ref를 쓴다
  <Tag ref={ref as React.Ref<HTMLDivElement>} className={`rounded-2xl border border-line bg-surface p-4 ${className}`} {...rest}>
    {children}
  </Tag>
);

export const SectionTitle: React.FC<{
  id?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  tabIndex?: number;
}> = ({ id, icon, children, className = '', tabIndex }) => (
  <h3 id={id} tabIndex={tabIndex} className={`flex items-center gap-1.5 text-body font-bold text-fg ${className}`}>
    {icon}
    {children}
  </h3>
);

/* ───────── 접기/펼치기 (높이 전환) ───────── */

export const Collapse: React.FC<{ open: boolean; id?: string; children: React.ReactNode }> = ({
  open,
  id,
  children,
}) => (
  <div className="collapse-grid" data-open={open} id={id} aria-hidden={!open} inert={!open}>
    <div>{children}</div>
  </div>
);

/* ───────── 라디오 그룹 키보드 (로빙 tabindex) ───────── */

/**
 * ARIA radiogroup 패턴: 그룹당 탭 정지 1개(선택 항목), ←/→/↑/↓·Home/End로 이동과 동시에 선택.
 * 반환된 props를 각 role="radio" 버튼에 펼쳐 쓴다.
 */
export function useRadioGroup<T extends string>(values: T[], value: T, onChange: (v: T) => void) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const move = (from: number, key: string) => {
    const last = values.length - 1;
    const next =
      key === 'Home'
        ? 0
        : key === 'End'
        ? last
        : key === 'ArrowRight' || key === 'ArrowDown'
        ? (from + 1) % values.length
        : (from - 1 + values.length) % values.length;
    onChange(values[next]);
    refs.current[next]?.focus();
  };

  return (idx: number) => ({
    ref: (el: HTMLButtonElement | null) => {
      refs.current[idx] = el;
    },
    role: 'radio' as const,
    'aria-checked': values[idx] === value,
    tabIndex: values[idx] === value ? 0 : -1,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
        e.preventDefault();
        move(idx, e.key);
      }
    },
  });
}

/* ───────── 세그먼트 컨트롤 ───────── */

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  size = 'md',
  className = '',
}: {
  options: Array<{ value: T; label: React.ReactNode }>;
  value: T;
  onChange: (v: T) => void;
  label: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const radio = useRadioGroup(
    options.map((o) => o.value),
    value,
    onChange
  );
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`grid gap-1 rounded-lg bg-well p-1 ${className}`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((opt, idx) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            {...radio(idx)}
            onClick={() => onChange(opt.value)}
            className={`flex items-center justify-center gap-1.5 rounded-md font-semibold transition-colors ${
              size === 'sm' ? 'px-2 py-1 text-micro' : 'py-1.5 text-xs'
            } ${active ? 'bg-surface-2 text-fg shadow-[0_1px_0_rgb(255_255_255/0.06)_inset]' : 'text-fg-3 hover:text-fg'}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/* ───────── 복사 버튼 (성공/실패 피드백 포함) ───────── */

export const CopyButton: React.FC<{
  text: string | (() => string);
  label?: string;
  copiedLabel?: string;
  variant?: 'primary' | 'ghost';
  size?: 'sm' | 'md';
  className?: string;
  onCopied?: () => void;
}> = ({
  text,
  label = '복사',
  copiedLabel = '복사됨',
  variant = 'primary',
  size = 'sm',
  className = '',
  onCopied,
}) => {
  const [state, setState] = useState<CopyState>('idle');
  const timer = useRef<number | undefined>(undefined);
  const toast = useToast();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handle = async () => {
    const value = typeof text === 'function' ? text() : text;
    const ok = await copyTextSafely(value);
    setState(ok ? 'copied' : 'failed');
    if (ok) {
      onCopied?.();
    } else {
      toast('복사하지 못했어요. 텍스트를 길게 눌러 직접 복사해 주세요.', 'error');
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), 1800);
  };

  const base =
    variant === 'primary'
      ? 'bg-primary text-white hover:bg-primary-hover'
      : 'bg-surface-2 text-fg-2 hover:bg-surface-3 hover:text-fg';
  const sizing = size === 'md' ? 'py-2 text-xs w-full justify-center' : 'px-2.5 py-1.5 text-xs';

  return (
    <button
      type="button"
      onClick={handle}
      className={`flex shrink-0 items-center gap-1.5 rounded-lg font-semibold transition-colors active:scale-[0.97] ${base} ${sizing} ${className}`}
    >
      {state === 'copied' ? (
        <Check key="ok" className="h-3.5 w-3.5 animate-pop" aria-hidden="true" />
      ) : state === 'failed' ? (
        <AlertCircle key="fail" className="h-3.5 w-3.5 animate-pop" aria-hidden="true" />
      ) : (
        <Copy key="idle" className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span aria-live="polite">
        {state === 'copied' ? copiedLabel : state === 'failed' ? '복사 실패' : label}
      </span>
    </button>
  );
};

/* ───────── 캐릭터 아바타 (이미지 없으면 오행 색 이니셜) ───────── */

export const CharacterAvatar: React.FC<{
  name: string;
  imageUrl?: string;
  element: ElementKey;
  className?: string;
  rounded?: 'lg' | 'full';
  showHanja?: boolean;
}> = ({ name, imageUrl, element, className = 'h-11 w-11', rounded = 'lg', showHanja = false }) => {
  const [broken, setBroken] = useState(false);
  // 같은 인스턴스가 다른 캐릭터에 재사용될 때 이전 이미지 오류 상태를 넘기지 않는다
  useEffect(() => setBroken(false), [imageUrl]);
  const meta = ELEMENT_META[element];
  const radius = rounded === 'full' ? 'rounded-full' : 'rounded-lg';

  if (imageUrl && !broken) {
    return (
      <img
        src={imageUrl}
        alt=""
        onError={() => setBroken(true)}
        className={`shrink-0 object-cover ring-1 ring-line-strong ${radius} ${className}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`flex shrink-0 flex-col items-center justify-center font-bold ring-1 ${radius} ${className}`}
      style={{
        background: `radial-gradient(120% 120% at 30% 20%, ${meta.color}38, ${meta.color}10 60%, transparent), var(--color-well)`,
        color: meta.color,
        boxShadow: `inset 0 0 0 1px ${meta.color}40`,
      }}
    >
      <span className={showHanja ? 'text-xl leading-none' : 'text-sm leading-none'}>
        {showHanja ? meta.hanja : name.slice(0, 1)}
      </span>
      {showHanja && <span className="mt-1 text-micro font-semibold text-fg-3">{name.slice(0, 4)}</span>}
    </div>
  );
};
