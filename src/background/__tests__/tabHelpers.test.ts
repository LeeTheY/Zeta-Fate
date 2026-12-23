import { describe, expect, it } from 'vitest';
import { isZetaUrl, matchCachedPlotByTitle, mergeRoomWithCachedPlot } from '../tabHelpers';
import type { ZetaPlotContext } from '../../shared/types';

function makePlot(plotId: string, title: string, extractedAt: number): ZetaPlotContext {
  return {
    plotId,
    title,
    summary: `${title} 요약`,
    url: `https://zeta-ai.io/ko/plots/${plotId}/profile`,
    pageType: 'plot',
    characters: [
      {
        id: `${plotId}-char-0`,
        name: title,
        description: `${title} 설명`,
      },
    ],
    extractedAt,
  };
}

describe('isZetaUrl', () => {
  it('manifest.json host_permissions와 일치하는 https://zeta-ai.io만 허용한다', () => {
    expect(isZetaUrl('https://zeta-ai.io/ko/plots/abc/profile')).toBe(true);
    expect(isZetaUrl('https://zeta-ai.io/ko/rooms/123')).toBe(true);
    expect(isZetaUrl('https://zeta-ai.io')).toBe(true);
  });

  it('http, 미선언 서브도메인, 쿼리스트링·유사 도메인은 거부한다', () => {
    expect(isZetaUrl('http://zeta-ai.io/ko/plots/abc')).toBe(false);
    expect(isZetaUrl('https://www.zeta-ai.io/ko/rooms/123')).toBe(false);
    expect(isZetaUrl('https://google.com/search?q=zeta-ai.io')).toBe(false);
    expect(isZetaUrl('https://evil-zeta-ai.io/ko/plots/abc')).toBe(false);
    expect(isZetaUrl('https://zeta-ai.io.attacker.com/')).toBe(false);
    expect(isZetaUrl('chrome://extensions/?q=zeta-ai.io')).toBe(false);
    expect(isZetaUrl('')).toBe(false);
    expect(isZetaUrl(undefined)).toBe(false);
  });
});

describe('matchCachedPlotByTitle', () => {
  const cache: Record<string, ZetaPlotContext> = {
    p1: makePlot('p1', '서도혁', 1000),
    p2: makePlot('p2', '아르베시아 마법 아카데미', 2000),
  };

  it('제목이 일치하거나 포함 관계인 캐시 플롯을 찾는다', () => {
    expect(matchCachedPlotByTitle(cache, '서도혁')?.plotId).toBe('p1');
    expect(matchCachedPlotByTitle(cache, '아르베시아')?.plotId).toBe('p2');
  });

  it('짧은 제목이 다른 방 제목에 들어 있어도 연결하지 않는다', () => {
    const short = { p9: makePlot('p9', '민', 3000) };
    expect(matchCachedPlotByTitle(short, '민족의 영웅')).toBeNull();
    expect(matchCachedPlotByTitle(short, '민')?.plotId).toBe('p9');
  });

  it('더 최근의 부분 일치보다 정확히 같은 제목을 고르고, 부분 일치 후보가 여럿이면 고르지 않는다', () => {
    const similar = {
      a: makePlot('a', '검은 숲의 마녀', 1000),
      b: makePlot('b', '검은 숲의 마녀 외전', 2000),
      c: makePlot('c', '검은 숲의 마녀 후일담', 3000),
    };
    expect(matchCachedPlotByTitle(similar, '검은 숲의 마녀')?.plotId).toBe('a');
    expect(matchCachedPlotByTitle(similar, '검은 숲의')).toBeNull();
  });

  it('일치하는 캐시가 없으면 엉뚱한 최근 플롯을 반환하지 않고 null을 반환한다', () => {
    expect(matchCachedPlotByTitle(cache, '처음 들어간 미방문 캐릭터')).toBeNull();
    expect(matchCachedPlotByTitle(cache, '   ')).toBeNull();
  });
});

describe('mergeRoomWithCachedPlot', () => {
  it('캐시된 플롯의 캐릭터 목록을 유지하면서 room URL과 pageType을 반영한다', () => {
    const cached = makePlot('p1', '서도혁', 1000);
    const room: ZetaPlotContext = {
      plotId: 'room-99',
      title: '서도혁',
      summary: '현재 채팅방에서 플레이 중입니다.',
      url: 'https://zeta-ai.io/ko/rooms/room-99',
      pageType: 'room',
      characters: [],
      extractedAt: 1500,
    };
    const merged = mergeRoomWithCachedPlot(room, cached, 3000);
    expect(merged.plotId).toBe('p1');
    expect(merged.pageType).toBe('room');
    expect(merged.url).toBe('https://zeta-ai.io/ko/rooms/room-99');
    expect(merged.characters).toHaveLength(1);
    expect(merged.extractedAt).toBe(3000);
  });
});
