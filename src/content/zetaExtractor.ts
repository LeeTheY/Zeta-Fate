import type { ExtractedCharacter, ZetaPlotContext } from '../shared/types';
import { parseAgeFromText, parseBirthFromText } from '../engine/traitMapper';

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
  const introH3 = headings.find((h) => cleanText(h.textContent) === '소개');
  const introBody = introH3?.nextElementSibling;
  if (introBody && cleanText(introBody.textContent)) {
    return cleanText(introBody.textContent).slice(0, 600);
  }
  const plotBasicDesc = doc.querySelector('[data-sentry-component="PlotBasic"] p');
  if (plotBasicDesc && cleanText(plotBasicDesc.textContent)) {
    return cleanText(plotBasicDesc.textContent).slice(0, 300);
  }
  const metaDesc = doc.querySelector<HTMLMetaElement>('meta[name="description"]')?.content ?? '';
  return cleanText(metaDesc).slice(0, 300);
}

/**
 * 실제 zeta-ai.io 실측 구조 기반 다인/단일 캐릭터 카드 추출
 * 1순위: [data-sentry-component="PlotCharacter"], [data-sentry-component="PlotCharacterAbout"]
 * 2순위: <h3>캐릭터</h3> 직계 부모 안의 카드(.heading2 포함 div)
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

  // Fallback: data-sentry 속성이 제거된 빌드 대비 시맨틱/클래스 기반 탐색
  if (cards.length === 0) {
    const charHeading = Array.from(doc.querySelectorAll('h3')).find(
      (h) => cleanText(h.textContent) === '캐릭터' || cleanText(h.textContent) === '등장인물'
    );
    const directSection = charHeading?.parentElement;
    if (directSection) {
      cards = Array.from(directSection.children).filter(
        (el) => el !== charHeading && Boolean(el.querySelector('.heading2'))
      );
    }
  }

  for (const card of cards) {
    const nameEl = card.querySelector('.heading2');
    const rawName = cleanText(nameEl?.textContent);
    if (!rawName || seenNames.has(rawName)) continue;

    const descEl = nameEl?.nextElementSibling;
    const desc = cleanText(descEl?.textContent).slice(0, 800);
    const firstImg = card.querySelector<HTMLImageElement>('img');
    const imageUrl = firstImg?.currentSrc || firstImg?.getAttribute('src') || fallbackImg;

    seenNames.add(rawName);
    const combined = `${rawName} ${desc}`;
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

export function extractZetaContextFromDoc(doc: Document, href: string, pathname: string): ZetaPlotContext {
  const { pageType, id } = detectPageType(pathname);

  if (pageType === 'room') {
    const roomTitleEl =
      doc.querySelector('[data-testid="chat-header-profile"] span') ??
      doc.querySelector('button[aria-label="Open plot profile"] span') ??
      doc.querySelector('[data-testid="scene-header"] span.title16');
    const title = cleanText(roomTitleEl?.textContent) || extractPlotTitleFromDoc(doc);
    return {
      plotId: id,
      title,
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
      const fallbackText = summary || cleanText(doc.body?.textContent).slice(0, 900);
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

// 브라우저 확장 content script 환경에서만 리스너 등록 (Vitest 테스트 환경 보호)
if (typeof window !== 'undefined' && typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
  const sendContextToExtension = (): void => {
    try {
      const ctx = extractCurrentZetaPage();
      chrome.runtime.sendMessage({ type: 'ZETA_CONTEXT_UPDATED', payload: ctx }).catch(() => {});
    } catch {
      // 확장 컨텍스트 무효화 시 무시
    }
  };

  let lastUrl = window.location.href;
  let timers: number[] = [];

  const scheduleExtraction = (): void => {
    timers.forEach((t) => window.clearTimeout(t));
    timers = [
      window.setTimeout(sendContextToExtension, 450),
      window.setTimeout(sendContextToExtension, 1400),
      window.setTimeout(sendContextToExtension, 2800),
    ];
  };

  scheduleExtraction();

  window.addEventListener('popstate', () => {
    lastUrl = window.location.href;
    scheduleExtraction();
  });

  window.setInterval(() => {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      scheduleExtraction();
    }
  }, 900);

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === 'REQUEST_ZETA_CONTEXT') {
      const ctx = extractCurrentZetaPage();
      sendResponse({ ok: true, payload: ctx });
      return true;
    }
    return false;
  });
}
