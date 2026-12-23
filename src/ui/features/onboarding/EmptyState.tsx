import React, { useState } from 'react';
import { ChevronDown, MousePointerClick, PenLine, RefreshCw, Sparkles, UserRound } from 'lucide-react';
import type { ZetaPlotContext } from '../../../shared/types';
import { DEMO_PLOTS } from '../../../shared/demoPlots';
import { ZetaSajuLogo } from '../../components/SajuIcons';
import { Collapse } from '../../components/ui';
import { CustomCharacterForm } from './CustomCharacterForm';

export const BootSkeleton: React.FC = () => (
  <div className="space-y-4" aria-busy="true" aria-label="불러오는 중">
    {[176, 120].map((h) => (
      <div key={h} className="animate-pulse rounded-2xl border border-line bg-surface p-4" style={{ height: h }}>
        <div className="h-3 w-24 rounded-full bg-surface-2" />
        <div className="mt-3 h-5 w-40 rounded-full bg-surface-2" />
        <div className="mt-4 h-12 rounded-xl bg-well" />
      </div>
    ))}
  </div>
);

const STEPS = [
  { icon: UserRound, title: '내 생일 저장', desc: '처음 한 번이면 충분해요', done: true },
  { icon: MousePointerClick, title: '제타 캐릭터 열기', desc: 'zeta-ai.io 상세 페이지나 채팅방', done: false },
  { icon: RefreshCw, title: '동기화 누르기', desc: '탭을 옮기면 자동으로도 읽어요', done: false },
];

export const EmptyState: React.FC<{ onPickDemo: (d: ZetaPlotContext) => void; onSync: () => void }> = ({
  onPickDemo,
  onSync,
}) => {
  const [showCustom, setShowCustom] = useState(false);

  return (
  <div className="space-y-4">
    <section className="rounded-2xl border border-line bg-surface p-5" aria-labelledby="empty-title">
      <div className="flex items-center gap-3">
        <ZetaSajuLogo className="h-11 w-11 shrink-0" />
        <div>
          <h2 id="empty-title" className="text-title font-bold text-fg">
            어떤 캐릭터와의 인연을 볼까요?
          </h2>
          <p className="text-xs text-fg-3">제타 캐릭터 페이지를 열면 자동으로 이어져요.</p>
        </div>
      </div>

      <ol className="mt-4 space-y-2">
        {STEPS.map(({ icon: Icon, title, desc, done }, idx) => (
          <li key={title} className="flex items-center gap-3 rounded-xl bg-well px-3 py-2.5">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                done ? 'bg-success/15 text-success' : 'bg-surface-2 text-primary-soft'
              }`}
            >
              {done ? <Icon className="h-3.5 w-3.5" aria-hidden="true" /> : idx + 1}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-fg">
                {title}
                {done && <span className="ml-1.5 text-micro font-medium text-success">완료</span>}
              </p>
              <p className="text-micro text-fg-3">{desc}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <a
          href="https://zeta-ai.io/ko"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center rounded-lg bg-primary py-2.5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover"
        >
          제타 열기
        </a>
        <button
          type="button"
          onClick={onSync}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface-2 py-2.5 text-xs font-semibold text-fg transition-colors hover:bg-surface-3"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          지금 동기화
        </button>
      </div>
    </section>

    <section className="rounded-2xl border border-line bg-surface p-4" aria-labelledby="demo-title">
      <h3 id="demo-title" className="mb-3 flex items-center gap-1.5 text-body font-bold text-fg">
        <Sparkles className="h-4 w-4 text-champagne" aria-hidden="true" />
        예시 캐릭터로 먼저 체험하기
      </h3>
      <div className="space-y-2">
        {DEMO_PLOTS.map((demo) => (
          <button
            key={demo.plotId}
            type="button"
            onClick={() => onPickDemo(demo)}
            className="group w-full rounded-xl border border-line bg-well p-3 text-left transition-colors hover:border-primary/50 hover:bg-surface-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-fg">{demo.title}</span>
              <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-micro font-medium text-primary-soft group-hover:bg-surface-3">
                {demo.characters.length > 1
                  ? `${demo.characters.length}명 다인 플롯`
                  : demo.characters[0].parsedBirth
                  ? '생일 기재'
                  : '설정으로 추정'}
              </span>
            </div>
            <p className="mt-1 line-clamp-1 text-xs text-fg-3">{demo.summary}</p>
          </button>
        ))}
      </div>
      <p className="mt-3 text-micro text-fg-4">예시 체험 결과는 인연 도감에 저장되지 않아요.</p>
    </section>

    <section className="rounded-2xl border border-line bg-surface p-4" aria-labelledby="custom-char-title">
      <button
        type="button"
        onClick={() => setShowCustom((v) => !v)}
        aria-expanded={showCustom}
        className="flex w-full items-center justify-between gap-2 text-left"
      >
        <span id="custom-char-title" className="flex items-center gap-1.5 text-body font-bold text-fg">
          <PenLine className="h-4 w-4 text-primary-soft" aria-hidden="true" />
          캐릭터 직접 입력
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-fg-3 transition-transform duration-300 ${showCustom ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      <p className="mt-1 text-xs text-fg-3">
        제타에 로그인하지 않았거나 화면을 읽지 못할 때도 이름과 성격 한 줄로 바로 분석할 수 있어요.
      </p>
      <Collapse open={showCustom}>
        <div className="mt-3 border-t border-line pt-3">
          <CustomCharacterForm onApply={onPickDemo} onCancel={() => setShowCustom(false)} />
        </div>
      </Collapse>
    </section>
  </div>
  );
};
