// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { extractZetaContextFromDoc } from '../zetaExtractor';

function parseHtml(html: string): Document {
  const parser = new DOMParser();
  return parser.parseFromString(html, 'text/html');
}

describe('Zeta DOM Extractor (Real zeta-ai.io Structure Regression Tests)', () => {
  it('ignores markdown <h1> inside intro and extracts PlotBasic span.title1 + multi-character cards without image duplication', () => {
    const doc = parseHtml(`
      <html>
        <head><title>Arvesia - zeta</title></head>
        <body>
          <main>
            <div data-sentry-component="PlotBasic">
              <span class="shrink title1">Arvesia</span>
              <p>정령계 7개의 영역 이야기</p>
            </div>
            <div>
              <h3 class="heading1">소개</h3>
              <div>
                <h1 class="heading1">정령계 아르베시아.</h1>
                <p>생명의 영역 에버블룸과 신비로운 정령왕들</p>
              </div>
            </div>
            <div>
              <h3 class="heading1">캐릭터</h3>
              <div data-sentry-component="PlotCharacterAbout" class="rounded-12 bg-gray-sub1">
                <div>
                  <img src="https://cdn.example.com/e1.png" />
                  <img src="https://cdn.example.com/e2.png" />
                  <img src="https://cdn.example.com/e3.png" />
                </div>
                <div class="heading2">에르세리아</div>
                <div><p>외형30대/남자/다정하고 생명의 영역을 다스림</p></div>
              </div>
              <div data-sentry-component="PlotCharacterAbout" class="rounded-12 bg-gray-sub1">
                <div><img src="https://cdn.example.com/l1.png" /></div>
                <div class="heading2">루시안</div>
                <div><p>나이: 27세 / 생일: 4월 18일 / 신비로운 마탑주</p></div>
              </div>
            </div>
          </main>
        </body>
      </html>
    `);

    const ctx = extractZetaContextFromDoc(
      doc,
      'https://zeta-ai.io/ko/plots/arvesia-uuid/profile',
      '/ko/plots/arvesia-uuid/profile'
    );

    expect(ctx.pageType).toBe('plot');
    expect(ctx.title).toBe('Arvesia');
    expect(ctx.characters).toHaveLength(2);
    expect(ctx.characters[0].name).toBe('에르세리아');
    expect(ctx.characters[0].parsedAge).toBe(33);
    expect(ctx.characters[0].imageUrl).toBe('https://cdn.example.com/e1.png');
    expect(ctx.characters[1].name).toBe('루시안');
    expect(ctx.characters[1].parsedBirth).toEqual({ month: 4, day: 18 });
  });

  it('falls back cleanly to semantic h3("캐릭터") structure when data-sentry attributes are stripped', () => {
    const doc = parseHtml(`
      <html>
        <body>
          <main>
            <span class="title1">서도혁</span>
            <div>
              <h3 class="heading1">소개</h3>
              <p>냉철한 재벌 회장 서도혁과의 계약</p>
            </div>
            <div>
              <h3 class="heading1">캐릭터</h3>
              <div class="rounded-12 bg-gray-sub1">
                <img src="https://cdn.example.com/seo.png" />
                <div class="heading2">서도혁</div>
                <p>남자/38세/190cm/S그룹 회장</p>
              </div>
            </div>
          </main>
        </body>
      </html>
    `);

    const ctx = extractZetaContextFromDoc(
      doc,
      'https://zeta-ai.io/ko/plots/seo-uuid/profile',
      '/ko/plots/seo-uuid/profile'
    );

    expect(ctx.title).toBe('서도혁');
    expect(ctx.characters).toHaveLength(1);
    expect(ctx.characters[0].parsedAge).toBe(38);
  });

  it('extracts room title accurately from chat-header-profile selector', () => {
    const doc = parseHtml(`
      <html>
        <body>
          <div data-testid="scene-header">
            <header>
              <nav>
                <button aria-label="Open plot profile" data-testid="chat-header-profile">
                  <span class="title16">Arvesia</span>
                </button>
              </nav>
            </header>
          </div>
        </body>
      </html>
    `);

    const ctx = extractZetaContextFromDoc(
      doc,
      'https://zeta-ai.io/ko/rooms/room-123',
      '/ko/rooms/room-123'
    );

    expect(ctx.pageType).toBe('room');
    expect(ctx.title).toBe('Arvesia');
    expect(ctx.plotId).toBe('room-123');
  });

  it('falls back to semantic header title and avatar in room page when data-testid attributes are removed', () => {
    const doc = parseHtml(`
      <html>
        <head><title>zeta</title></head>
        <body>
          <header class="top-bar">
            <button type="button">뒤로</button>
            <a href="/ko/plots/plot-xyz/profile">
              <img src="https://cdn.example.com/room-avatar.png" alt="프로필" />
              <h2>백하진</h2>
            </a>
            <button type="button">더보기</button>
          </header>
          <main>채팅 영역</main>
        </body>
      </html>
    `);

    const ctx = extractZetaContextFromDoc(
      doc,
      'https://zeta-ai.io/ko/rooms/room-456',
      '/ko/rooms/room-456'
    );

    expect(ctx.pageType).toBe('room');
    expect(ctx.title).toBe('백하진');
    expect(ctx.imageUrl).toBe('https://cdn.example.com/room-avatar.png');
  });

  it('handles empty plot DOM, deduplicates duplicate character names, and caps character count at 12', () => {
    const emptyDoc = parseHtml('<html><body></body></html>');
    const emptyCtx = extractZetaContextFromDoc(
      emptyDoc,
      'https://zeta-ai.io/ko/plots/empty-id/profile',
      '/ko/plots/empty-id/profile'
    );
    expect(emptyCtx.characters).toHaveLength(1);
    expect(emptyCtx.title).toBe('제타 캐릭터');

    const manyCards = Array.from({ length: 16 }, (_, i) => {
      const name = i === 1 ? '인물0' : `인물${i}`; // 의도적 중복 포함
      return `<div data-sentry-component="PlotCharacter"><div class="heading2">${name}</div><p>설명 ${i}</p></div>`;
    }).join('');
    const manyDoc = parseHtml(`<html><body><span class="title1">대규모 플롯</span>${manyCards}</body></html>`);
    const manyCtx = extractZetaContextFromDoc(
      manyDoc,
      'https://zeta-ai.io/ko/plots/many/profile',
      '/ko/plots/many/profile'
    );
    expect(manyCtx.characters).toHaveLength(12);
    expect(new Set(manyCtx.characters.map((c) => c.name)).size).toBe(12);
  });

  it('returns other pageType on home or ranking pages', () => {
    const homeDoc = parseHtml('<html><body><div>홈</div></body></html>');
    const homeCtx = extractZetaContextFromDoc(homeDoc, 'https://zeta-ai.io/ko?tab=home', '/ko');
    expect(homeCtx.pageType).toBe('other');
    expect(homeCtx.characters).toHaveLength(0);
  });

  it('extracts multi-block webtoon character details (nested header, tags, multiple paragraphs) without losing birthdate', () => {
    const doc = parseHtml(`
      <html>
        <body>
          <main>
            <div data-sentry-component="PlotBasic"><span class="title1">웹툰 전지적 연애 시점</span></div>
            <div>
              <h3>등장인물</h3>
              <div data-sentry-component="PlotCharacterAbout">
                <div class="header-wrap">
                  <img src="https://cdn.example.com/char1.png" />
                  <div class="heading2">한유진</div>
                </div>
                <div class="tags"><span>#헌터</span><span>#다정</span></div>
                <p>직업: 길드장 / 나이: 25세</p>
                <p>생일: 5월 11일 / 동생을 끔찍이 아끼며 따뜻한 배려심이 돋보인다.</p>
              </div>
            </div>
          </main>
        </body>
      </html>
    `);

    const ctx = extractZetaContextFromDoc(
      doc,
      'https://zeta-ai.io/ko/plots/webtoon-1/profile',
      '/ko/plots/webtoon-1/profile'
    );
    expect(ctx.characters).toHaveLength(1);
    expect(ctx.characters[0].name).toBe('한유진');
    expect(ctx.characters[0].parsedAge).toBe(25);
    expect(ctx.characters[0].parsedBirth).toEqual({ month: 5, day: 11 });
    expect(ctx.characters[0].description).toContain('#헌터');
    expect(ctx.characters[0].description).toContain('따뜻한 배려심');
  });

  it('falls back to parsing structured character list inside intro when no character cards exist', () => {
    const doc = parseHtml(`
      <html>
        <body>
          <main>
            <div data-sentry-component="PlotBasic"><span class="title1">황궁 로맨스 웹툰</span></div>
            <div>
              <h3>소개</h3>
              <div>
                1. 레온 (26세, 3월 5일생) - 제국 황태자. 냉철하고 완벽주의적인 성격이지만 속으로는 다정하다.
                2. 세라피나 (23세, 11월 9일생) - 마탑의 천재 마법사. 신비롭고 비밀이 많다.
              </div>
            </div>
          </main>
        </body>
      </html>
    `);

    const ctx = extractZetaContextFromDoc(
      doc,
      'https://zeta-ai.io/ko/plots/webtoon-2/profile',
      '/ko/plots/webtoon-2/profile'
    );
    expect(ctx.characters).toHaveLength(2);
    expect(ctx.characters[0].name).toBe('레온');
    expect(ctx.characters[0].parsedAge).toBe(26);
    expect(ctx.characters[0].parsedBirth).toEqual({ month: 3, day: 5 });
    expect(ctx.characters[1].name).toBe('세라피나');
    expect(ctx.characters[1].parsedBirth).toEqual({ month: 11, day: 9 });
  });
});
