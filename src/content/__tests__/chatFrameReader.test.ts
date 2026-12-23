// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { readChatInFrame } from '../chatFrameReader';
import { toChatTurns } from '../../ui/chatImport';

/** happy-dom은 레이아웃이 없어서 data-rect="left,top,right,bottom"으로 위치를 흉내 낸다 */
function mount(html: string) {
  document.body.innerHTML = html;
  const all = [document.body, ...Array.from(document.body.querySelectorAll<HTMLElement>('*'))];
  for (const el of all) {
    const raw = el.getAttribute?.('data-rect') ?? (el === document.body ? '0,0,400,900' : '0,0,0,0');
    const [left, top, right, bottom] = raw.split(',').map(Number);
    el.getBoundingClientRect = () =>
      ({ left, top, right, bottom, width: right - left, height: bottom - top, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
  }
}

const BUBBLE = 'background-color: rgb(40, 40, 44); border-radius: 12px;';
const MINE = 'background-color: rgb(103, 40, 255); border-radius: 12px;';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('readChatInFrame', () => {
  it('오른쪽 말풍선은 나, 왼쪽은 캐릭터로 나누고 지문을 *…*로 살린다', () => {
    mount(`
      <div style="background-color: rgb(20,20,22); border-radius: 8px;" data-rect="10,0,390,880">
        <img data-rect="10,0,390,300" />
        <div style="${MINE}" data-rect="120,320,390,380"><em>떨리는 목소리로</em> 아니.. 내가 왜 그래.. 나연아..!</div>
        <span style="${BUBBLE}" data-rect="340,385,390,400">오후 3:12</span>
        <div data-rect="10,400,300,470">
          <span>진나연</span>
          <div style="${BUBBLE}" data-rect="40,420,300,470">
            됐고, 다시는 내 눈앞에 나타나지 마. <span style="font-style: italic">그 말을 끝으로 떠나간다</span>
            <span style="${BUBBLE}" data-rect="250,450,290,465">번역</span>
          </div>
        </div>
        <div style="${MINE}" data-rect="200,480,390,520">기다려 줘</div>
        <form><textarea style="${BUBBLE}" data-rect="10,840,390,880">내용 입력하기</textarea></form>
      </div>
    `);
    const result = readChatInFrame();
    expect(result.ok).toBe(true);
    expect(result.turns.map((t) => t.speaker)).toEqual(['me', 'partner', 'me']);
    expect(result.turns[0].text).toBe('*떨리는 목소리로* 아니.. 내가 왜 그래.. 나연아..!');
    expect(result.turns[1].text).toContain('*그 말을 끝으로 떠나간다*');
    expect(result.turns[1].text).toContain('됐고');
    expect(result.turns.map((t) => t.text).join(' ')).not.toContain('오후 3:12');
    expect(result.turns.map((t) => t.text).join(' ')).not.toContain('내용 입력하기');
  });

  it('말풍선은 하나씩 넘기고(합치기는 사이드패널), 합치면 같은 사람의 연속 말은 한 턴이 된다', () => {
    mount(`
      <div style="${BUBBLE}" data-rect="10,10,250,40">첫 줄</div>
      <div style="${BUBBLE}" data-rect="10,50,250,80">둘째 줄</div>
      <div style="${MINE}" data-rect="200,90,390,120">대답</div>
    `);
    const result = readChatInFrame();
    expect(result.turns).toEqual([
      { speaker: 'partner', text: '첫 줄' },
      { speaker: 'partner', text: '둘째 줄' },
      { speaker: 'me', text: '대답' },
    ]);
    const merged = toChatTurns(result.turns, { partnerName: '서도혁', otherNames: [] });
    expect(merged.map((t) => [t.speaker, t.text])).toEqual([
      ['partner', '첫 줄\n둘째 줄'],
      ['me', '대답'],
    ]);
  });

  it('캐릭터 말풍선 바로 위의 짧은 글자를 이름표로 넘긴다', () => {
    mount(`
      <span data-rect="10,8,60,22">밥풀</span>
      <div style="${BUBBLE}" data-rect="10,26,250,60">오~ 비밀 얘기?</div>
      <div style="${MINE}" data-rect="200,70,390,100">네.</div>
    `);
    const result = readChatInFrame();
    expect(result.turns[0]).toEqual({ speaker: 'partner', text: '오~ 비밀 얘기?', label: '밥풀' });
    expect(result.turns[1]).toEqual({ speaker: 'me', text: '네.' });
  });

  it('말풍선이 없거나 한쪽 말만 있으면 실패로 알린다 (붙여넣기로 안내)', () => {
    mount(`<div data-rect="10,10,390,100">그냥 글자</div><div style="${BUBBLE}" data-rect="10,120,250,160">혼잣말</div>`);
    const result = readChatInFrame();
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('no_bubbles');
  });

  it('허용 출처 배열을 넘기면 목록에 포함된 프레임(예: zeta-ai.io 본체)에서도 대화를 읽는다', () => {
    mount(`
      <div style="${BUBBLE}" data-rect="10,10,250,50">어서 와요.</div>
      <div style="${MINE}" data-rect="200,60,390,100">반가워요!</div>
    `);
    const currentOrigin = window.location.origin;
    expect(readChatInFrame(['https://frame.pingpong.ai', currentOrigin]).ok).toBe(true);
    expect(readChatInFrame(['https://frame.pingpong.ai', 'https://other.example.com']).ok).toBe(false);
  });
});
