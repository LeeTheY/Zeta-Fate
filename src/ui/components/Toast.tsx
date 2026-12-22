import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

type ToastTone = 'info' | 'success' | 'error';
interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

const ToastContext = createContext<(message: string, tone?: ToastTone) => void>(() => {});

export const useToast = () => useContext(ToastContext);

const TONE_STYLE: Record<ToastTone, { cls: string; Icon: typeof Info }> = {
  info: { cls: 'border-primary/40 bg-surface-2 text-fg', Icon: Info },
  success: { cls: 'border-success/40 bg-surface-2 text-fg', Icon: CheckCircle2 },
  error: { cls: 'border-danger/45 bg-surface-2 text-fg', Icon: AlertCircle },
};

const ICON_COLOR: Record<ToastTone, string> = {
  info: 'text-primary-soft',
  success: 'text-success',
  error: 'text-danger',
};

/**
 * 패널 하단 고정 토스트. 안내·성공은 role="status"(polite), 오류는 role="alert"(즉시)로 읽힌다.
 * 오류 토스트는 조금 더 오래 머물고, 토스트 자체는 클릭을 가로채지 않아 아래 버튼을 막지 않는다.
 */
export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const seq = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const show = useCallback((message: string, tone: ToastTone = 'info') => {
    seq.current += 1;
    const id = seq.current;
    setToast({ id, message, tone });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () => setToast((cur) => (cur?.id === id ? null : cur)),
      tone === 'error' ? 4000 : 2400
    );
  }, []);

  const style = toast ? TONE_STYLE[toast.tone] : null;

  return (
    <ToastContext.Provider value={show}>
      {children}
      {(['status', 'alert'] as const).map((role) => {
        const mine = toast && style && (role === 'alert') === (toast.tone === 'error');
        return (
          <div
            key={role}
            role={role}
            aria-live={role === 'alert' ? 'assertive' : 'polite'}
            className="pointer-events-none fixed inset-x-3 bottom-4 z-50 flex justify-center"
          >
            {mine && (
              <div
                key={toast.id}
                className={`flex animate-toast items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium shadow-[0_12px_28px_-12px_rgb(0_0_0/0.8)] ${style.cls}`}
              >
                <style.Icon className={`h-4 w-4 shrink-0 ${ICON_COLOR[toast.tone]}`} aria-hidden="true" />
                {toast.message}
              </div>
            )}
          </div>
        );
      })}
    </ToastContext.Provider>
  );
};
