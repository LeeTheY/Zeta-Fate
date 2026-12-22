import { cachePlotContext, findCachedPlotByTitle, loadLastContext } from '../shared/storage';
import type { ZetaPlotContext } from '../shared/types';
import { isZetaUrl, mergeRoomWithCachedPlot } from './tabHelpers';

const setupPanelBehavior = () => {
  chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: true }).catch(() => {});
};
chrome.runtime?.onInstalled?.addListener(setupPanelBehavior);
setupPanelBehavior();

async function handleIncomingContext(ctx: ZetaPlotContext): Promise<ZetaPlotContext> {
  if (ctx.pageType === 'room') {
    const matched = await findCachedPlotByTitle(ctx.title);
    if (matched) {
      const merged = mergeRoomWithCachedPlot(ctx, matched);
      await cachePlotContext(merged);
      return merged;
    }
  }
  if (ctx.characters.length > 0) {
    await cachePlotContext(ctx);
  }
  return ctx;
}

async function extractFromTabWithAutoInject(tabId: number): Promise<ZetaPlotContext | null> {
  try {
    const res = await chrome.tabs.sendMessage(tabId, { type: 'REQUEST_ZETA_CONTEXT' });
    if (res?.ok && res.payload) {
      return handleIncomingContext(res.payload as ZetaPlotContext);
    }
  } catch {
    // 확장 리로드 직후 기존 탭의 content script가 끊긴 경우 즉시 라이브 재주입 후 재시도
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ['content.js'],
      });
      await new Promise((r) => setTimeout(r, 140));
      const retry = await chrome.tabs.sendMessage(tabId, { type: 'REQUEST_ZETA_CONTEXT' });
      if (retry?.ok && retry.payload) {
        return handleIncomingContext(retry.payload as ZetaPlotContext);
      }
    } catch {
      return null;
    }
  }
  return null;
}

async function forceRefreshFromZetaTab(): Promise<{
  status: 'synced' | 'zeta_home' | 'room_uncached' | 'cached' | 'no_zeta_tab';
  context: ZetaPlotContext | null;
  roomTitle?: string;
}> {
  // 1) 현재 포커스된 창의 활성 탭 우선 확인
  const activeTabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  let targetTab = activeTabs.find((t) => t.id && isZetaUrl(t.url));

  // 2) 활성 탭이 제타가 아니면 열려 있는 제타 탭 중 활성/최근 탭 탐색
  if (!targetTab) {
    const allZetaTabs = await chrome.tabs.query({ url: 'https://zeta-ai.io/*' });
    targetTab = allZetaTabs.find((t) => t.active) ?? allZetaTabs[allZetaTabs.length - 1];
  }

  if (targetTab?.id) {
    const extracted = await extractFromTabWithAutoInject(targetTab.id);
    if (extracted) {
      if (extracted.characters.length > 0) {
        return { status: 'synced', context: extracted };
      }
      const cached = await loadLastContext();
      if (extracted.pageType === 'room') {
        return { status: 'room_uncached', context: cached, roomTitle: extracted.title };
      }
      return { status: 'zeta_home', context: cached };
    }
  }

  const cached = await loadLastContext();
  if (cached && cached.characters.length > 0) {
    return { status: 'cached', context: cached };
  }
  return { status: 'no_zeta_tab', context: null };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'ZETA_CONTEXT_UPDATED' && message.payload) {
    const ctx = message.payload as ZetaPlotContext;
    handleIncomingContext(ctx)
      .then((resolved) => {
        if (resolved.characters.length > 0) {
          chrome.runtime
            .sendMessage({ type: 'SIDEPANEL_CONTEXT_PUSH', payload: resolved })
            .catch(() => {});
        }
        sendResponse({ ok: true });
      })
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message?.type === 'FORCE_REFRESH_ZETA_TAB') {
    forceRefreshFromZetaTab()
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch(() => sendResponse({ ok: false, status: 'no_zeta_tab', context: null }));
    return true;
  }

  return false;
});

// 사용자가 다른 제타 탭으로 전환하거나 제타 탭 로딩이 끝났을 때도 자동 동기화 푸시
const syncTabIfZeta = (tabId: number, url?: string | null) => {
  if (!isZetaUrl(url)) return;
  extractFromTabWithAutoInject(tabId)
    .then((resolved) => {
      if (resolved && resolved.characters.length > 0) {
        chrome.runtime
          .sendMessage({ type: 'SIDEPANEL_CONTEXT_PUSH', payload: resolved })
          .catch(() => {});
      }
    })
    .catch(() => {});
};

chrome.tabs?.onActivated?.addListener(({ tabId }) => {
  chrome.tabs
    .get(tabId)
    .then((tab) => syncTabIfZeta(tabId, tab?.url))
    .catch(() => {});
});

chrome.tabs?.onUpdated?.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab?.active) {
    syncTabIfZeta(tabId, tab.url);
  }
});
