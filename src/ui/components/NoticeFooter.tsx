import React, { useState } from 'react';
import { ChevronDown, ShieldCheck, Trash2 } from 'lucide-react';
import { NOTICE_SECTIONS, SHORT_NOTICE } from '../../shared/notices';
import { Collapse } from './ui';

/**
 * 화면 맨 아래 유의사항. 한 줄 안내 + 펼치면 '꼭 알아 두세요' 전문과 저장 정보 삭제.
 * 보험 안내문처럼 번호를 붙인 항목으로, 읽기 쉽게 짧은 문장만 쓴다 (문구는 shared/notices.ts).
 */
export const NoticeFooter: React.FC<{ onClearAll: () => Promise<void> }> = ({ onClearAll }) => {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [clearing, setClearing] = useState(false);

  const clearAll = async () => {
    setClearing(true);
    await onClearAll();
    setClearing(false);
    setConfirming(false);
    setOpen(false);
  };

  return (
    <aside className="mt-6 rounded-2xl border border-line bg-well/60 px-3.5 py-3" aria-labelledby="notice-title">
      <div className="flex items-start gap-2">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-fg-4" aria-hidden="true" />
        <p className="flex-1 text-xs leading-relaxed text-fg-3">{SHORT_NOTICE.footer}</p>
      </div>
      <button
        type="button"
        id="notice-title"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="notice-body"
        className="mt-1.5 flex items-center gap-1 pl-6 text-xs font-semibold text-fg-2 underline-offset-2 hover:text-fg hover:underline"
      >
        유의사항 전체 보기
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      <Collapse open={open} id="notice-body">
        <div className="mt-3 border-t border-line pt-3">
          <p className="mb-3 text-xs font-bold text-fg">꼭 알아 두세요</p>
          <ol className="space-y-3">
            {NOTICE_SECTIONS.map((section, i) => (
              <li key={section.id}>
                <p className="text-xs font-semibold text-fg-2">
                  {i + 1}. {section.title}
                </p>
                <ul className="mt-1 space-y-1">
                  {section.items.map((item) => (
                    <li key={item} className="flex gap-1.5 text-[11px] leading-relaxed text-fg-3">
                      <span aria-hidden="true" className="text-fg-4">
                        ·
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>

          <div className="mt-4 flex items-center gap-2 border-t border-line pt-3">
            {!confirming ? (
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="flex items-center gap-1 text-xs font-semibold text-danger hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                저장된 정보 모두 지우기
              </button>
            ) : (
              <>
                <p className="flex-1 text-xs text-fg-2">내 생일·도감·캐릭터 생일을 모두 지울까요? 동기화된 다른 기기에서도 지워지고 되돌릴 수 없어요.</p>
                <button
                  type="button"
                  autoFocus
                  disabled={clearing}
                  onClick={clearAll}
                  className="rounded-lg bg-danger px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60"
                >
                  지우기
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="rounded-lg px-2 py-1.5 text-xs text-fg-3 hover:text-fg"
                >
                  취소
                </button>
              </>
            )}
          </div>
        </div>
      </Collapse>
    </aside>
  );
};
