/**
 * @file 제타 웹 페이지 DOM 추출기 (content.js 단일 IIFE 번들)
 * - 상세 페이지(/plots/<id>)에서 제목·소개·등장인물 카드·생일·나이 추출
 * - 채팅방(/rooms/<id>)에서 상단 헤더 제목 추출 (상세 정보는 서비스 워커가 캐시와 병합)
 * - 제타 셀렉터 변경 시 수정 위치: extractPlotTitleFromDoc / extractCharactersFromDoc / findRoomTitleElement
 */
import type { ExtractedCharacter, ZetaPlotContext } from '../shared/types';
import { parseAgeFromText, parseBirthFromText } from '../engine/traitMapper';

// #region 페이지 판별 & 제목·소개 추출

function cleanText(text: string | null | undefined): string {
  return (text ?? '').replace(/\s+/g, ' ').trim();
}

export function detectPageType(pathname: string): { pageType: 'plot' | 'room' | 'other'; id: string } {
  const plotMatch = pathname.match(/\/plots\/([^/]+)/);
  if (plotMatch) return { pageType: 'plot', id: plotMatch[1] };
  const roomMatch = pathname.match(/\/rooms\/([^/]+)/);
  if (roomMatch) return { pageType: 'room', id: roomMatch[1] };
  return { pageType: 'other', id: 'zeta-home' };
}

function pickBestCoverImage(doc: Document): string | undefined {
  const og = doc.querySelector<HTMLMetaElement>('meta[property="og:image"]')?.content;
  const imgs = Array.from(doc.querySelectorAll('img')).filter((img) => {
    const src = img.currentSrc || img.src;
    if (!src || src.startsWith('data:')) return false;
    const rect = img.getBoundingClientRect();
    return rect.width >= 100 && rect.height >= 100;
  });
  if (imgs.length > 0) {
    imgs.sort((a, b) => {
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      return rb.width * rb.height - ra.width * ra.height;
    });
    return imgs[0].currentSrc || imgs[0].src;
  }
  return og || undefined;
}

/**
 * 실제 zeta-ai.io 실측 구조 기반 플롯 제목 추출
 * (주의: 마크다운 본문 안에 <h1>이 존재하므로 PlotBasic span.title1을 최우선 사용)
 */
export function extractPlotTitleFromDoc(doc: Document): string {
  const plotBasicTitle = doc.querySelector('[data-sentry-component="PlotBasic"] span.title1');
  if (plotBasicTitle && cleanText(plotBasicTitle.textContent)) {
    return cleanText(plotBasicTitle.textContent);
  }
  const mainTitle = doc.querySelector('main span.title1, span.title1');
  if (mainTitle && cleanText(mainTitle.textContent)) {
    return cleanText(mainTitle.textContent);
  }
  const ogTitle = doc.querySelector<HTMLMetaElement>('meta[property="og:title"]')?.content;
  if (ogTitle) {
    return cleanText(ogTitle.replace(/\s*[-|]\s*zeta.*$/i, ''));
  }
  return cleanText(doc.title.replace(/\s*[-|]\s*zeta.*$/i, '')) || '제타 캐릭터';
}

/**
 * "소개" 섹션 본문만 정밀 추출 (추천 플롯·댓글 노이즈 제외)
 */
export function extractIntroSummaryFromDoc(doc: Document): string {
  const headings = Array.from(doc.querySelectorAll('h3'));
  const introH3 = headings.find((h) => {
    const t = cleanText(h.textContent);
    return t === '소개' || t.toLowerCase() === 'intro';
  });
  const introBody = introH3?.nextElementSibling;
  if (introBody && cleanText(introBody.textContent)) {
    return cleanText(introBody.textContent).slice(0, 1800);
  }
  const plotBasicDesc = doc.querySelector('[data-sentry-component="PlotBasic"] p');
  if (plotBasicDesc && cleanText(plotBasicDesc.textContent)) {
    return cleanText(plotBasicDesc.textContent).slice(0, 300);
  }
  const metaDesc = doc.querySelector<HTMLMetaElement>('meta[name="description"]')?.content ?? '';
  return cleanText(metaDesc).slice(0, 300);
}
// #endregion

// #region 등장인물 카드 추출 (다인·웹툰·소개글 fallback)
/**
 * 카드 내부에서 이름 요소를 제외한 모든 상세 텍스트(태그·배지·여러 문단·목록)를 누락 없이 추출한다.
 */
function extractCardDetailText(card: Element, nameEl: Element | null): string {
  const clone = card.cloneNode(true) as Element;
  // 이름 요소와 동일한 텍스트를 가진 첫 매칭 노드를 제거해 이름 중복을 피한다
  const rawName = cleanText(nameEl?.textContent);
  if (rawName) {
    const candidates = clone.querySelectorAll('.heading2, h2, h3, h4, strong, [class*="heading"]');
    for (const el of Array.from(candidates)) {
      if (cleanText(el.textContent) === rawName) {
        el.remove();
        break;
      }
    }
  }
  clone.querySelectorAll('button, svg, script, style').forEach((el) => el.remove());
  clone.querySelectorAll('br').forEach((b) => b.replaceWith(' '));
  clone.querySelectorAll('p, div, li, span').forEach((el) => {
    if (el.children.length === 0 && cleanText(el.textContent)) {
      el.append(' ');
    }
  });
  return cleanText(clone.textContent).slice(0, 1800);
}

/**
 * 웹툰·장편 플롯처럼 별도 캐릭터 카드 없이 '소개' 본문에 등장인물 목록이 정리된 경우 인물을 분리 추출한다.
 * 예: "1. 김독자 (28세, 2월 15일생) - ...", "- 유중혁: 28세 / 8월 3일생 / 냉철한 회귀자"
 */
function extractCharactersFromIntroFallback(
  summary: string,
  plotId: string,
  fallbackImg?: string
): ExtractedCharacter[] {
  if (!summary || summary.length < 20) return [];
  const characters: ExtractedCharacter[] = [];
  const seen = new Set<string>();
  const pattern =
    /(?:^|\s+(?=\d+\.)|[\n•·]|\d+\.\s*|-\s*)(?:\d+\.\s*)?(?:\[)?([가-힣A-Za-z0-9]{2,12})(?:\])?\s*(?:\(([^)]{2,40})\))?\s*[:\-–—]\s*([^\n]{8,260}?)(?=\s+(?:\d+\.\s*|[-•·]\s*)|$)/g;

  for (const m of summary.matchAll(pattern)) {
    const rawName = cleanText(m[1]);
    const meta = cleanText(m[2]);
    const body = cleanText(m[3]);
    if (!rawName || seen.has(rawName)) continue;
    // 일반 라벨("세계관:", "줄거리:", "배경:", "소개:", "나이:", "생일:")은 캐릭터로 오인하지 않는다
    if (/^(세계관|줄거리|배경|소개|시놉시스|장르|키워드|나이|생일|성별|외모|성격|특징|관계|주의|공지)$/i.test(rawName)) {
      continue;
    }
    const desc = meta ? `${meta} / ${body}` : body;
    const combined = `${rawName} / ${desc}`;
    seen.add(rawName);
    characters.push({
      id: `${plotId}-intro-char-${characters.length}`,
      name: rawName.slice(0, 32),
      description: desc.slice(0, 1200),
      imageUrl: fallbackImg,
      parsedBirth: parseBirthFromText(combined),
      parsedAge: parseAgeFromText(combined),
    });
    if (characters.length >= 12) break;
  }

  return characters.length >= 2 ? characters : [];
}

/**
 * 실제 zeta-ai.io 실측 구조 기반 다인/단일/웹툰 캐릭터 카드 추출
 * 1순위: [data-sentry-component="PlotCharacter"], [data-sentry-component="PlotCharacterAbout"], [data-sentry-component*="Character"]
 * 2순위: <h3>캐릭터|등장인물|주요 인물</h3> 직계 부모 안의 카드
 */
export function extractCharactersFromDoc(
  doc: Document,
  plotId: string,
  fallbackImg?: string
): ExtractedCharacter[] {
  const characters: ExtractedCharacter[] = [];
  const seenNames = new Set<string>();

  let cards: Element[] = Array.from(
    doc.querySelectorAll(
      '[data-sentry-component="PlotCharacter"], [data-sentry-component="PlotCharacterAbout"]'
    )
  );

  // Fallback: data-sentry 속성이 제거되거나 웹툰 전용 컴포넌트명이 쓰인 빌드 대비
  if (cards.length === 0) {
    const charHeading = Array.from(doc.querySelectorAll('h3')).find((h) => {
      const t = cleanText(h.textContent);
      return t === '캐릭터' || t === '등장인물' || t === '주요 인물';
    });
    const directSection = charHeading?.parentElement;
    if (directSection) {
      cards = Array.from(directSection.children).filter(
        (el) =>
          el !== charHeading &&
          Boolean(el.querySelector('.heading2, h2, h4, [class*="heading"], strong'))
      );
    }
  }

  for (const card of cards) {
    const nameEl =
      card.querySelector('.heading2') ??
      card.querySelector('h2, h4, [class*="heading"], strong');
    const rawName = cleanText(nameEl?.textContent);
    if (!rawName || rawName.length > 36 || seenNames.has(rawName)) continue;

    // 기존 nextElementSibling 한 개만 읽으면 중첩 헤더·여러 문단·태그가 잘리므로 카드 전체 상세 텍스트를 추출
    const siblingDesc = cleanText(nameEl?.nextElementSibling?.textContent);
    const fullDesc = extractCardDetailText(card, nameEl);
    const desc = (fullDesc.length >= siblingDesc.length ? fullDesc : siblingDesc).slice(0, 1800);
    const firstImg = card.querySelector<HTMLImageElement>('img');
    const imageUrl = firstImg?.currentSrc || firstImg?.getAttribute('src') || fallbackImg;

    seenNames.add(rawName);
    const combined = `${rawName} / ${desc}`;
    characters.push({
      id: `${plotId}-char-${characters.length}`,
      name: rawName.slice(0, 32),
      description: desc || `${rawName}의 캐릭터 설정`,
      imageUrl: imageUrl || undefined,
      parsedBirth: parseBirthFromText(combined),
      parsedAge: parseAgeFromText(combined),
    });

    if (characters.length >= 12) break;
  }

  return characters;
}
// #endregion

// #region 통합 컨텍스트 조립 (테스트 진입점: extractZetaContextFromDoc)
const HEADER_ACTION_LABEL = /^(뒤로|뒤로가기|이전|닫기|메뉴|더보기|설정|공유|신고|홈|채팅|프로필|zeta)$/i;

function findRoomTitleElement(doc: Document): Element | null {
  const direct =
    doc.querySelector('[data-testid="chat-header-profile"] span') ??
    doc.querySelector('button[aria-label="Open plot profile"] span') ??
    doc.querySelector('[data-testid="scene-header"] span.title16');
  if (direct && cleanText(direct.textContent)) return direct;

  // data-testid가 바뀐 빌드 대비: 상단 header 영역 안의 플롯 링크·제목 요소를 2차로 탐색
  const headers = Array.from(doc.querySelectorAll('header, [role="banner"]'));
  for (const header of headers) {
    if (header.closest('[data-sentry-component="PlotBasic"]')) continue;
    const candidates = Array.from(
      header.querySelectorAll('a[href*="/plots/"] h1, a[href*="/plots/"] h2, a[href*="/plots/"] span, h1, h2, [class*="title"]')
    );
    const hit = candidates.find((el) => {
      const t = cleanText(el.textContent);
      return t.length >= 1 && t.length <= 40 && !HEADER_ACTION_LABEL.test(t);
    });
    if (hit) return hit;
  }
  return null;
}

function findRoomAvatarUrl(doc: Document): string | undefined {
  const imgs = Array.from(
    doc.querySelectorAll<HTMLImageElement>(
      '[data-testid="chat-header-profile"] img, button[aria-label="Open plot profile"] img, header a[href*="/plots/"] img, [data-testid="scene-header"] img, header img'
    )
  );
  for (const img of imgs) {
    const src = img.currentSrc || img.getAttribute('src') || '';
    if (src && !src.startsWith('data:')) return src;
  }
  return undefined;
}

export function extractZetaContextFromDoc(doc: Document, href: string, pathname: string): ZetaPlotContext {
  const { pageType, id } = detectPageType(pathname);

  if (pageType === 'room') {
    const roomTitleEl = findRoomTitleElement(doc);
    const docTitle = cleanText(doc.title.replace(/^\s*zeta\s*$/i, '').replace(/\s*[-|]\s*zeta.*$/i, ''));
    const title = cleanText(roomTitleEl?.textContent) || docTitle;
    const imageUrl = findRoomAvatarUrl(doc);
    return {
      plotId: id,
      title,
      ...(imageUrl ? { imageUrl } : {}),
      summary: '현재 채팅방에서 플레이 중입니다.',
      url: href,
      pageType: 'room',
      characters: [],
      extractedAt: Date.now(),
    };
  }

  if (pageType === 'plot') {
    const title = extractPlotTitleFromDoc(doc);
    const coverImage = pickBestCoverImage(doc);
    const summary = extractIntroSummaryFromDoc(doc);

    let characters = extractCharactersFromDoc(doc, id, coverImage);

    if (characters.length === 0) {
      characters = extractCharactersFromIntroFallback(summary, id, coverImage);
    }

    if (characters.length === 0) {
      const fallbackText = summary || cleanText(doc.querySelector('main')?.textContent).slice(0, 1200);
      characters = [
        {
          id: `${id}-main`,
          name: title,
          description: fallbackText,
          imageUrl: coverImage,
          parsedBirth: parseBirthFromText(fallbackText),
          parsedAge: parseAgeFromText(fallbackText),
        },
      ];
    }

    return {
      plotId: id,
      title,
      summary,
      imageUrl: coverImage,
      url: href,
      pageType: 'plot',
      characters,
      extractedAt: Date.now(),
    };
  }

  return {
    plotId: 'zeta-home',
    title: '제타 메인',
    summary: '캐릭터 상세 페이지나 채팅방에 들어가면 자동으로 사주 궁합을 분석합니다.',
    url: href,
    pageType: 'other',
    characters: [],
    extractedAt: Date.now(),
  };
}

export function extractCurrentZetaPage(): ZetaPlotContext {
  return extractZetaContextFromDoc(document, window.location.href, window.location.pathname);
}
// #endregion

// #region 브라우저 런타임 리스너 & SPA 화면 전환 감지
// 브라우저 확장 content script 환경에서만 리스너 등록 (Vitest 테스트 환경 보호)
if (typeof window !== 'undefined' && typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
  const win = window as Window & { __zetaFateCleanup?: () => void };
  // 라이브 재주입 시 이전 인스턴스의 타이머·리스너를 정리해 중복 실행을 막는다
  win.__zetaFateCleanup?.();

  // 제타는 SPA라 URL이 바뀐 뒤에도 한동안 이전 화면이 남는다. 새 화면으로 바뀐 것이 보일 때까지 결과를 내보내지 않는다.
  const SETTLE_MS = 2500;
  const FORCE_AFTER_MS = 5000;
  const pageKey = (): string => {
    const { pageType, id } = detectPageType(window.location.pathname);
    return `${pageType}:${id}`;
  };
  const signatureOf = (ctx: ZetaPlotContext): string =>
    [ctx.pageType, ctx.title, ...ctx.characters.map((c) => c.name)].join('|');

  let currentKey = pageKey();
  let changedAt = Date.now();
  let navigated = false;
  let staleSignature: string | null = null;
  let lastSignature: string | null = null;
  let lastSent = '';

  const readSettledPage = (force = false): ZetaPlotContext | null => {
    const key = pageKey();
    if (key !== currentKey) {
      currentKey = key;
      changedAt = Date.now();
      navigated = true;
      staleSignature = lastSignature;
    }
    const ctx = extractCurrentZetaPage();
    const signature = signatureOf(ctx);
    const elapsed = force && !navigated ? Infinity : Date.now() - changedAt;
    const forced = force && elapsed > FORCE_AFTER_MS;

    if (!forced && ctx.pageType === 'plot') {
      if (signature === staleSignature) return null;
      // 캐릭터 카드 없이 제목으로 만든 임시 캐릭터는 로딩이 끝날 시간을 준다
      if (ctx.characters[0]?.id === `${ctx.plotId}-main` && elapsed < SETTLE_MS) return null;
    }
    if (!forced && ctx.pageType === 'room') {
      if (!findRoomTitleElement(document) && document.querySelector('[data-sentry-component="PlotBasic"]')) return null;
      // 같은 플롯의 다른 방은 제목이 같을 수 있어 잠시만 기다린다
      if (signature === staleSignature && elapsed < SETTLE_MS) return null;
    }
    lastSignature = signature;
    return ctx;
  };

  const sendContextToExtension = (): void => {
    try {
      const ctx = readSettledPage();
      if (!ctx) return;
      const content = JSON.stringify({ ...ctx, extractedAt: 0 });
      if (content === lastSent) return;
      lastSent = content;
      chrome.runtime.sendMessage({ type: 'ZETA_CONTEXT_UPDATED', payload: ctx }).catch(() => {});
    } catch {
      // 확장 컨텍스트 무효화 시 무시
    }
  };

  let lastUrl = window.location.href;
  let timers: number[] = [];

  const scheduleExtraction = (): void => {
    timers.forEach((t) => window.clearTimeout(t));
    timers = [450, 1400, 2800, 5000, 8000].map((ms) => window.setTimeout(sendContextToExtension, ms));
  };

  const handlePopState = (): void => {
    lastUrl = window.location.href;
    scheduleExtraction();
  };

  const handleMessage = (
    message: { type?: string; force?: boolean },
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response?: unknown) => void
  ): boolean => {
    if (message?.type === 'REQUEST_ZETA_CONTEXT') {
      // payload가 null이면 아직 새 화면을 불러오는 중이라는 뜻
      sendResponse({ ok: true, payload: readSettledPage(message.force) });
      return true;
    }
    return false;
  };

  scheduleExtraction();
  window.addEventListener('popstate', handlePopState);

  const pollId = window.setInterval(() => {
    if (document.hidden) return;
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      scheduleExtraction();
    }
  }, 900);

  chrome.runtime.onMessage.addListener(handleMessage);

  win.__zetaFateCleanup = () => {
    timers.forEach((t) => window.clearTimeout(t));
    timers = [];
    window.clearInterval(pollId);
    window.removeEventListener('popstate', handlePopState);
    try {
      chrome.runtime.onMessage.removeListener(handleMessage);
    } catch {
      // 확장 컨텍스트가 이미 무효화된 경우 무시
    }
  };
}
// #endregion
