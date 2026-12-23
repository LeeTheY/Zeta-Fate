/**
 * @file Background Service Worker (background.js)
 * - 툴바 아이콘 클릭 시 Chrome Side Panel 열기 설정
 * - Content Script가 보낸 제타 페이지 컨텍스트 수신 및 채팅방-플롯 캐시 병합
 * - 확장 리로드로 끊긴 기존 제타 탭에 content.js 라이브 재주입 후 즉시 추출
 */
import { cachePlotContext, findCachedPlotByTitle, loadLastContext } from '../shared/storage';
import type { ZetaPlotContext } from '../shared/types';
import { buildRoomFallbackContext, isZetaUrl, mergeRoomWithCachedPlot } from './tabHelpers';

const setupPanelBehavior = () => {
  chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: true }).catch(() => {});
};
chrome.runtime?.onInstalled?.addListener(setupPanelBehavior);
setupPanelBehavior();

// #region 컨텍스트 병합 및 탭 추출 (끊긴 탭 자동 재주입)
/** active=false(보고 있지 않은 탭)이면 플롯 캐시만 쌓고 최근 기록은 바꾸지 않는다 */
async function handleIncomingContext(ctx: ZetaPlotContext, active = true): Promise<ZetaPlotContext> {
  if (ctx.pageType === 'room') {
    const matched = await findCachedPlotByTitle(ctx.title);
    if (matched) {
      const merged = mergeRoomWithCachedPlot(ctx, matched);
      await cachePlotContext(merged, active);
      return merged;
    }
    const quick = buildRoomFallbackContext(ctx);
    if (quick) {
      await cachePlotContext(quick, active);
      return quick;
    }
  }
  if (ctx.characters.length > 0) {
    await cachePlotContext(ctx, active);
  }
  return ctx;
}

/** 'loading': 페이지가 아직 새 화면으로 바뀌지 않음 */
async function extractFromTabWithAutoInject(tabId: number, force = false): Promise<ZetaPlotContext | 'loading' | null> {
  const request = { type: 'REQUEST_ZETA_CONTEXT', force };
  try {
    const res = await chrome.tabs.sendMessage(tabId, request);
    if (res?.ok) return res.payload ? handleIncomingContext(res.payload as ZetaPlotContext) : 'loading';
  } catch {
    // 확장 리로드 직후 기존 탭의 content script가 끊긴 경우 즉시 라이브 재주입 후 재시도
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ['content.js'],
      });
      await new Promise((r) => setTimeout(r, 140));
      const retry = await chrome.tabs.sendMessage(tabId, request);
      if (retry?.ok) return retry.payload ? handleIncomingContext(retry.payload as ZetaPlotContext) : 'loading';
    } catch {
      return null;
    }
  }
  return null;
}

const pushToPanel = (payload: ZetaPlotContext, windowId?: number) => {
  chrome.runtime.sendMessage({ type: 'SIDEPANEL_CONTEXT_PUSH', payload, windowId }).catch(() => {});
};

async function forceRefreshFromZetaTab(windowId?: number): Promise<{
  status: 'synced' | 'room_quick' | 'page_loading' | 'zeta_home' | 'room_uncached' | 'cached' | 'no_zeta_tab';
  context: ZetaPlotContext | null;
  roomTitle?: string;
}> {
  // 1) 패널이 열린 창의 활성 탭 우선 확인
  const activeTabs = await chrome.tabs.query(
    windowId === undefined ? { active: true, lastFocusedWindow: true } : { active: true, windowId }
  );
  let targetTab = activeTabs.find((t) => t.id && isZetaUrl(t.url));

  // 2) 활성 탭이 제타가 아니면 열려 있는 제타 탭 중 활성/최근 탭 탐색
  if (!targetTab) {
    const allZetaTabs = await chrome.tabs.query({ url: 'https://zeta-ai.io/*' });
    targetTab = allZetaTabs.find((t) => t.active) ?? allZetaTabs[allZetaTabs.length - 1];
  }

  if (targetTab?.id) {
    const extracted = await extractFromTabWithAutoInject(targetTab.id, true);
    if (extracted === 'loading') return { status: 'page_loading', context: null };
    if (extracted) {
      if (extracted.characters.length > 0) {
        if (extracted.isRoomFallback) {
          return { status: 'room_quick', context: extracted, roomTitle: extracted.title };
        }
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
// #endregion

// #region 메시지 라우터 & 탭 전환 자동 동기화
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'ZETA_CONTEXT_UPDATED' && message.payload) {
    const ctx = message.payload as ZetaPlotContext;
    const active = sender.tab?.active === true;
    handleIncomingContext(ctx, active)
      .then((resolved) => {
        if (active) pushToPanel(resolved, sender.tab?.windowId);
        sendResponse({ ok: true });
      })
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message?.type === 'FORCE_REFRESH_ZETA_TAB') {
    forceRefreshFromZetaTab(message.windowId)
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch(() => sendResponse({ ok: false, status: 'no_zeta_tab', context: null }));
    return true;
  }

  return false;
});

// 사용자가 다른 제타 탭으로 전환하거나 제타 탭 로딩이 끝났을 때도 자동 동기화 푸시
const syncTabIfZeta = (tabId: number, url: string | undefined, windowId: number) => {
  if (!isZetaUrl(url)) return;
  extractFromTabWithAutoInject(tabId)
    .then((resolved) => {
      if (resolved && resolved !== 'loading') pushToPanel(resolved, windowId);
    })
    .catch(() => {});
};

chrome.tabs?.onActivated?.addListener(({ tabId }) => {
  chrome.tabs
    .get(tabId)
    .then((tab) => syncTabIfZeta(tabId, tab.url, tab.windowId))
    .catch(() => {});
});

chrome.tabs?.onUpdated?.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab?.active) {
    syncTabIfZeta(tabId, tab.url, tab.windowId);
  }
});
// #endregion
