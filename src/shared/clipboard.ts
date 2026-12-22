/**
 * 클립보드 복사 공용 헬퍼.
 * Clipboard API가 막힌 환경(포커스 없음·권한 거부)에서는 textarea + execCommand로 한 번 더 시도하고,
 * 최종 성공 여부를 boolean으로 돌려줘 UI가 실패를 사용자에게 알릴 수 있게 한다.
 */
export async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 아래 대체 경로로 재시도
  }

  if (typeof document === 'undefined') return false;
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  try {
    ta.select();
    return typeof document.execCommand === 'function' ? document.execCommand('copy') : false;
  } catch {
    return false;
  } finally {
    document.body.removeChild(ta);
  }
}
