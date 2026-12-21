import React, { useState } from 'react';

interface Props {
  children: React.ReactNode;
  /** 카드 상단 오로라 글로우 및 마우스 스포트라이트 틴트 컬러 (예: '#7C4DFF' 또는 오행 컬러) */
  glowColor?: string;
  className?: string;
}

/**
 * 마우스를 올리면 상하좌우 입체적으로 기울어지고(3D Tilt),
 * 커서를 따라 은은한 홀로그램 빛과 테두리 하이라이트가 흐르는 인터랙티브 카드
 */
export const InteractiveTiltCard: React.FC<Props> = ({
  children,
  glowColor = '#7C4DFF',
  className = '',
}) => {
  const [tilt, setTilt] = useState({
    rx: 0,
    ry: 0,
    mx: 50,
    my: 30,
    hover: false,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 6.5,
      ry: (x - 0.5) * 7.5,
      mx: x * 100,
      my: y * 100,
      hover: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, hover: false }));
  };

  return (
    <div style={{ perspective: '950px' }}>
      <section
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          borderColor: tilt.hover ? `${glowColor}55` : 'rgba(255,255,255,0.09)',
        }}
        className={`interactive-tilt-card relative overflow-hidden rounded-2xl border bg-[#191822] ${className}`}
      >
        {/* 상단 상시 은은한 오로라 앰비언트 컬러감 */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-28 opacity-75"
          style={{
            background: `radial-gradient(120% 90% at 50% 0%, ${glowColor}2B 0%, rgba(124,77,255,0.08) 48%, transparent 100%)`,
          }}
        />

        {/* 마우스를 따라 상하좌우 빛나는 홀로그램 스포트라이트 */}
        <div
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
          style={{
            opacity: tilt.hover ? 1 : 0,
            background: `radial-gradient(250px circle at ${tilt.mx}% ${tilt.my}%, rgba(234,218,192,0.14), ${glowColor}1A 45%, transparent 75%)`,
          }}
        />

        <div className="relative z-20">{children}</div>
      </section>
    </div>
  );
};
