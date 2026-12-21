import { cachePlotContext, findCachedPlotByTitle } from '../shared/storage';
import type { ZetaPlotContext } from '../shared/types';

// 확장 아이콘 클릭 시 바로 사이드 패널 열기
chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: true }).catch(() => {});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'ZETA_CONTEXT_UPDATED' && message.payload) {
    const ctx = message.payload as ZetaPlotContext;
    handleIncomingContext(ctx)
      .then((resolved) => {
        chrome.runtime
          .sendMessage({ type: 'SIDEPANEL_CONTEXT_PUSH', payload: resolved })
          .catch(() => {});
        sendResponse({ ok: true });
      })
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
  return false;
});

async function handleIncomingContext(ctx: ZetaPlotContext): Promise<ZetaPlotContext> {
  if (ctx.pageType === 'room') {
    const matched = await findCachedPlotByTitle(ctx.title);
    if (matched) {
      const merged: ZetaPlotContext = {
        ...matched,
        pageType: 'room',
        url: ctx.url,
        extractedAt: Date.now(),
      };
      await cachePlotContext(merged);
      return merged;
    }
  }
  await cachePlotContext(ctx);
  return ctx;
}
