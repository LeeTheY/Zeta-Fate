import React, { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../hooks';

interface Props {
  children: React.ReactNode;
  /** 카드 상단 오로라와 스포트라이트 틴트 색 (오행 색 등) */
  glowColor?: string;
  className?: string;
  'aria-labelledby'?: string;
}

/** 최대 기울기(도). 은은한 입체감은 살리되 과하게 흔들리지 않는 각도 */
const MAX_TILT_X = 1.9;
const MAX_TILT_Y = 2.5;

/**
 * 탭 대표 카드. 커서를 따라 상하좌우로 살짝 기울고(3D tilt), 커서 위치에 은은한 빛이 맺히며,
 * 상단에 대상의 오행 색 오로라가 번진다.
 * 기울기·광원은 rAF로 CSS 변수만 갱신해 React 리렌더를 일으키지 않고, 터치·모션 줄이기 설정에서는 끈다.
 */
export const SpotlightCard: React.FC<Props> = ({
  children,
  glowColor = 'var(--color-primary)',
  className = '',
  ...rest
}) => {
  const ref = useRef<HTMLElement>(null);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const el = ref.current;
    if (!el) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      // v6 기울기 카드와 같은 방향: 가운데가 0, 가장자리로 갈수록 최대 각도
      el.style.setProperty('--rx', `${((0.5 - y) * 2 * MAX_TILT_X).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${((x - 0.5) * 2 * MAX_TILT_Y).toFixed(2)}deg`);
      el.dataset.hover = 'true';
    });
  };

  const handlePointerLeave = () => {
    cancelAnimationFrame(frame.current);
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.dataset.hover = 'false';
  };

  return (
    <section
      ref={ref}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ '--glow': glowColor } as React.CSSProperties}
      className={`spotlight-card relative overflow-hidden rounded-2xl border bg-surface ${className}`}
      {...rest}
    >
      {/* 상단 오로라: 대상의 오행 색이 실크처럼 은은하게 번진다 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-36"
        style={{
          background:
            'radial-gradient(110% 85% at 50% -10%, color-mix(in srgb, var(--glow) 13%, transparent) 0%, color-mix(in srgb, var(--color-primary) 5%, transparent) 48%, transparent 100%)',
        }}
      />
      {/* 커서를 따라가는 스포트라이트 */}
      <div aria-hidden="true" className="tilt-spotlight pointer-events-none absolute inset-0 z-10" />
      <div className="relative z-20">{children}</div>
    </section>
  );
};
