import React, { useCallback, useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../hooks';

export interface WheelOption {
  value: number;
  label: string;
}

interface Props {
  id: string;
  /** 화면 낭독기용 이름 (예: '태어난 연도') */
  ariaLabel: string;
  options: WheelOption[];
  /** null이면 아직 고르지 않은 상태: restValue 자리에 흐리게 멈춰 있는다 */
  value: number | null;
  restValue: number;
  onChange: (v: number) => void;
  invalid?: boolean;
  describedBy?: string;
}

const ITEM_H = 34;
const VISIBLE = 5; // 홀수: 가운데 한 줄이 선택 줄
const PAD = ((VISIBLE - 1) / 2) * ITEM_H;

/**
 * 다이얼(휠) 선택기. 마우스 휠(한 번에 한 칸)·마우스 끌기·터치 스크롤·클릭·키보드(↑↓, PageUp/Down ±10, Home/End)로 돌린다.
 * 스크롤 스냅으로 한 칸씩 멈추고, 멈춘 칸이 값이 된다. 접근성은 spinbutton 역할로 값과 범위를 읽어 준다.
 */
export const WheelPicker: React.FC<Props> = ({
  id,
  ariaLabel,
  options,
  value,
  restValue,
  onChange,
  invalid,
  describedBy,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const settleTimer = useRef(0);
  /** 코드로 돌리는 중에는 스크롤을 사용자의 선택으로 보지 않는다 */
  const programmatic = useRef(false);

  const indexOf = useCallback(
    (v: number) => {
      const i = options.findIndex((o) => o.value === v);
      return i >= 0 ? i : Math.max(0, Math.min(options.length - 1, options.findIndex((o) => o.value >= v)));
    },
    [options]
  );
  const shownValue = value ?? restValue;
  const shownIndex = indexOf(shownValue);

  const scrollToIndex = useCallback((i: number, smooth: boolean) => {
    const el = ref.current;
    if (!el) return;
    const top = i * ITEM_H;
    if (Math.abs(el.scrollTop - top) < 1) return;
    programmatic.current = true;
    el.scrollTo({ top, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' });
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(() => (programmatic.current = false), smooth ? 450 : 60);
  }, []);

  // 값·선택지가 바뀌면(예: 2월로 바꿔 31일이 사라짐) 그 칸으로 맞춘다
  useEffect(() => {
    scrollToIndex(shownIndex, false);
  }, [shownIndex, options.length, scrollToIndex]);

  useEffect(() => () => window.clearTimeout(settleTimer.current), []);

  const commit = (i: number) => {
    const clamped = Math.max(0, Math.min(options.length - 1, i));
    const next = options[clamped].value;
    if (next !== value) onChange(next);
    return clamped;
  };

  /** 연속 입력(휠을 빠르게 여러 번)에서도 한 칸씩 정확히 쌓이도록, 렌더를 기다리지 않는 목표 칸 */
  const target = useRef(shownIndex);
  useEffect(() => {
    target.current = shownIndex;
  }, [shownIndex]);

  const handleScroll = () => {
    if (programmatic.current) return;
    window.clearTimeout(settleTimer.current);
    // 스크롤이 멈추면 가장 가까운 칸으로 확정
    settleTimer.current = window.setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      // 선택지가 줄어 브라우저가 스크롤을 당긴 경우는 사용자의 선택이 아니다
      const i = Math.round(el.scrollTop / ITEM_H);
      if (i !== target.current) commit(i);
    }, 90);
  };

  const step = (delta: number) => {
    const i = commit(target.current + delta);
    target.current = i;
    scrollToIndex(i, true);
  };
  // 네이티브 리스너(휠)에서 최신 step을 부르기 위한 참조
  const stepRef = useRef(step);
  useEffect(() => {
    stepRef.current = step;
  });

  // 휠: 한 번 굴릴 때마다 정확히 한 칸. 터치패드처럼 잘게 오는 입력은 모아서 한 칸으로 친다
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let acc = 0;
    let resetTimer = 0;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault(); // 페이지·다이얼이 제멋대로 여러 칸 굴러가지 않게
      const dy = e.deltaMode === 1 ? e.deltaY * ITEM_H : e.deltaY;
      acc += dy;
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => (acc = 0), 160);
      if (Math.abs(acc) >= 30) {
        stepRef.current(Math.sign(acc));
        acc = 0;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      window.clearTimeout(resetTimer);
    };
  }, []);

  // 마우스로 끌어서 돌리기 (터치는 브라우저 기본 스크롤을 그대로 쓴다)
  const drag = useRef<{ startY: number; startTop: number; moved: boolean; pointerId: number } | null>(null);
  /** 드래그 직후 브라우저가 발생시키는 합성 click을 무시해 값이 튀는 것을 막는다 */
  const justDragged = useRef(false);
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag.current = { startY: e.clientY, startTop: e.currentTarget.scrollTop, moved: false, pointerId: e.pointerId };
  };
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = ref.current;
    if (!d || !el) return;
    const dy = e.clientY - d.startY;
    if (!d.moved) {
      if (Math.abs(dy) < 4) return; // 이보다 작으면 클릭으로 본다
      d.moved = true;
      el.setPointerCapture(d.pointerId);
      el.style.scrollSnapType = 'none';
      programmatic.current = true;
      window.clearTimeout(settleTimer.current);
      el.focus({ preventScroll: true });
    }
    el.scrollTop = d.startTop - dy;
  };
  const endDrag = () => {
    const d = drag.current;
    const el = ref.current;
    drag.current = null;
    if (!d?.moved || !el) return;
    justDragged.current = true;
    window.setTimeout(() => {
      justDragged.current = false;
    }, 0);
    if (el.hasPointerCapture(d.pointerId)) el.releasePointerCapture(d.pointerId);
    el.style.scrollSnapType = 'y mandatory';
    programmatic.current = false;
    const i = commit(Math.round(el.scrollTop / ITEM_H));
    target.current = i;
    scrollToIndex(i, true);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, PageUp: -10, PageDown: 10 };
    if (e.key in map) {
      e.preventDefault();
      step(map[e.key]);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const i = commit(e.key === 'Home' ? 0 : options.length - 1);
      target.current = i;
      scrollToIndex(i, true);
    } else if ((e.key === 'Enter' || e.key === ' ') && ref.current) {
      // 아직 고르지 않았을 때 가운데 보이는 값(기본 자리)을 그대로 확정한다
      e.preventDefault();
      const i = commit(Math.round(ref.current.scrollTop / ITEM_H));
      target.current = i;
      scrollToIndex(i, true);
    }
  };

  const unset = value === null;

  return (
    <div
      className={`wheel-picker relative overflow-hidden rounded-xl border bg-well ${
        invalid ? 'border-danger' : 'border-field-border'
      } focus-within:border-primary-soft`}
      style={{ height: ITEM_H * VISIBLE }}
    >
      {/* 가운데 선택 줄 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1.5 rounded-lg bg-primary/15 ring-1 ring-primary-soft/35"
        style={{ top: PAD, height: ITEM_H }}
      />
      <div
        ref={ref}
        id={id}
        role="spinbutton"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-valuemin={options[0]?.value}
        aria-valuemax={options[options.length - 1]?.value}
        aria-valuenow={unset ? undefined : shownValue}
        aria-valuetext={unset ? '선택 안 함' : options[shownIndex]?.label}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onScroll={handleScroll}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="wheel-scroll relative h-full cursor-grab overflow-y-scroll outline-none active:cursor-grabbing"
        style={{ paddingBlock: PAD, scrollSnapType: 'y mandatory', scrollbarWidth: 'none' }}
      >
        {options.map((o, i) => {
          const dist = Math.abs(i - shownIndex);
          return (
            <div
              key={o.value}
              onClick={() => {
                if (justDragged.current) return;
                const idx = commit(i);
                target.current = idx;
                scrollToIndex(idx, true);
              }}
              className={`flex select-none items-center justify-center tabular-nums transition-[color,opacity,font-size] ${
                dist === 0
                  ? unset
                    ? 'text-sm font-semibold text-fg-4'
                    : 'text-sm font-bold text-fg'
                  : dist === 1
                    ? 'text-xs text-fg-3'
                    : 'text-xs text-fg-4 opacity-60'
              }`}
              style={{ height: ITEM_H, scrollSnapAlign: 'center' }}
            >
              {o.label}
            </div>
          );
        })}
      </div>
    </div>
  );
};
