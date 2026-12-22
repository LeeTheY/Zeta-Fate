import { describe, expect, it } from 'vitest';
import { classifyApproach, coachChat, splitChatLog } from '../chatCoach';
import { detectCue } from '../coachLines';

/**
 * 실제 제타 다인 플롯 채팅을 복사했을 때의 모양을 그대로 본뜬 기록 (내용은 새로 씀).
 * - 캐릭터마다 이름이 한 줄로 먼저 나온다. 내 말에는 이름표가 없다.
 * - 캐릭터 답은 지문 문단과 대사 문단이 빈 줄로 나뉜다.
 * - 같은 방에 대화 상대가 아닌 캐릭터(밥풀)도 말한다. 내 말에 그 이름이 들어간다.
 */
const ROOM = `조용한 밤, 밥풀 옆에 앉아 솔직한 속내를 꺼낸다. "다른 데서는 못 한 얘긴데… 당신한테는 털어놓고 싶었어요."

소등 시간이 지난 복도는 고요했다. 형광등이 희미하게 깜빡이고, 멀리서 발소리만 간간이 들려왔다.


밥풀
선글라스를 이마 위로 올린 채, 어둠 속에서 눈을 반짝였다.

오~ 비밀 얘기를 나한테?

침대에 기대앉아 턱을 괴며 능글맞게 웃었다.

좋아요, 다 들을게요. 저 입 무거운 거 아시잖아요~

유기사를 똑바로 바라보며 여유 있게 받아친다. "원칙대로만 하실 거면, 아까부터 왜 계속 내 쪽을 보신 건데요?"


유기사
순간 붉은 눈이 크게 떠졌다. 당황한 기색이 스쳤지만 금방 장난스러운 미소를 되찾았다.

에이~ 그건 제가 원래 눈이 예쁜 쪽이라서 그래요.

근데요, 원칙 타령하시면서 왜 지금 이 시간에 제 방 앞에 계신 거예요?

유기사의 목소리가 살짝 낮아졌다. 묘하게 도발적인 울림이 섞여 있었다.


유기사
입꼬리를 올리며 속삭이듯 말했다.

혹시… 저한테 할 말 있어서 온 거 아니에요?`;

const OPTS = { partnerName: '유기사', selfName: '주인공', otherNames: ['밥풀', '멜로우', '벨키'] };

describe('다인 플롯 실제 형태', () => {
  const turns = splitChatLog(ROOM, OPTS);

  it('대화 상대가 아닌 캐릭터의 말은 따로 표시한다', () => {
    const bobpul = turns.filter((t) => t.name === '밥풀');
    expect(bobpul.length).toBeGreaterThan(0);
    expect(bobpul.every((t) => t.speaker === 'other')).toBe(true);
    expect(turns.filter((t) => t.speaker === 'partner').every((t) => !t.text.includes('입 무거운'))).toBe(true);
  });

  it('내 말 두 개를 나로 잡는다', () => {
    const mine = turns.filter((t) => t.speaker === 'me').map((t) => t.text);
    expect(mine.some((t) => t.includes('털어놓고 싶었어요'))).toBe(true);
    expect(mine.some((t) => t.includes('원칙대로만'))).toBe(true);
  });

  it('유기사의 연속 답은 하나로 묶고, 마지막 말이 유기사다', () => {
    const last = turns[turns.length - 1];
    expect(last.speaker).toBe('partner');
    expect(last.text).toContain('할 말 있어서 온 거');
    expect(last.text).toContain('원칙 타령');
  });

  it('캐릭터 이름 속 글자(밥풀의 "밥")로 말투를 잘못 고르지 않는다', () => {
    expect(classifyApproach('조용한 밤, 밥풀 옆에 앉아 솔직한 속내를 꺼낸다. "털어놓고 싶었어요."', ['밥풀'])).toBe('deep');
    expect(classifyApproach('유기사를 똑바로 바라보며 여유 있게 받아친다. "원칙대로만 하실 거면, 왜 계속 내 쪽을 보신 건데요?"', ['유기사'])).toBe('pushpull');
  });

  it('코칭: 밥풀 말은 분위기·통계에서 빼고, 마지막 질문에 반응하는 새 대사를 준다', () => {
    const report = coachChat(turns, { partnerName: '유기사', partnerElement: 'metal', otherNames: OPTS.otherNames });
    expect(report.partnerTurns).toBe(turns.filter((t) => t.speaker === 'partner').length);
    expect(report.approachCounts.warm).toBe(0);
    expect(report.lastPartnerCue).toBe('tease');
    // 내가 이미 쓴 대사를 다시 권하지 않는다
    const mine = turns.filter((t) => t.speaker === 'me').map((t) => t.text).join('\n');
    for (const line of report.nextLines) expect(mine).not.toContain(line.replace(/\*[^*]*\*\s*/, '').slice(1, 15));
    expect(report.nextLines.length).toBeGreaterThanOrEqual(2);
    expect(new Set(report.nextLines).size).toBe(report.nextLines.length);
  });
});

describe('추천 대사 다양성', () => {
  it('같은 기운·같은 상황이라도 마지막 답이 다르면 다른 대사를 먼저 보여 준다', () => {
    const make = (last: string) =>
      coachChat(splitChatLog(`유기사\n${last}\n\n나\n"안녕하세요."\n\n유기사\n${last}`, { partnerName: '유기사' }), {
        partnerName: '유기사',
        partnerElement: 'fire',
      }).nextLines[0];
    const seen = new Set(['"어디 가요?"', '"오늘 뭐 했어요?"', '"배고프지 않아요?"', '"왜 그렇게 봐요?"'].map(make));
    expect(seen.size).toBeGreaterThan(1);
  });
});

describe('문장 조사·지문 비율', () => {
  it('태도 이름 뒤 조사를 받침에 맞추고, 복사로 사라진 기울임 대신 현재형 서술을 지문으로 센다', () => {
    const turns = splitChatLog(
      `유기사\n입꼬리를 올리며 웃었다.\n\n혹시 할 말 있어요?\n\n유기사를 바라보며 여유 있게 받아친다. "글쎄요, 맞혀 봐요."\n\n유기사\n피식 웃었다.\n\n그쪽이 먼저 말해요.\n\n팔짱을 끼고 한 발 물러선다. "흥, 관심 없는데요."`,
      { partnerName: '유기사' }
    );
    const report = coachChat(turns, { partnerName: '유기사', partnerElement: 'fire' });
    expect(report.actionRate).toBe(1);
    const all = [...report.tips.map((t) => t.body), ...report.strengths].join(' ');
    expect(all).not.toMatch(/밀당'로|표현'가|밀당'가/);
  });
});

describe('리뷰 반영 회귀 (코칭 규칙)', () => {
  it('기쁘거나 무관한 말은 거리 두기로 보지 않고, 끝에 홀로 오는 "됐어요"는 거리 두기로 본다', () => {
    expect(detectCue('*환하게 웃었다.* "정말 잘됐어요!"')).not.toBe('cold');
    expect(detectCue('한숨 돌리며 미소 지었다.')).not.toBe('cold');
    expect(detectCue('무시무시한 이야기를 장난스럽게 꺼냈다.')).not.toBe('cold');
    expect(detectCue('고개를 돌렸다. "됐어요."')).toBe('cold');
  });

  it('이름 뒤 "-이"가 붙은 캐릭터 지문(도윤이는)은 내 말로 보지 않는다', () => {
    const turns = splitChatLog('도윤이는 창밖을 본다. "왜요?"\n\n*옆에 앉는다.* "그냥요."', { partnerName: '도윤' });
    expect(turns[0].speaker).toBe('partner');
  });

  it('"있다"로 끝나는 내 지문은 현재형으로 센다', () => {
    const turns = splitChatLog('*옆에 서 있다.* "안녕하세요"\n\n도윤: 왔어요?', { partnerName: '도윤' });
    expect(turns[0].speaker).toBe('me');
    expect(turns).toHaveLength(2);
  });

  it('너무 긴 대화는 최근 부분을 남긴다', () => {
    const old = '옛날 이야기 '.repeat(3000);
    const turns = splitChatLog(`${old}\n\n도윤: 마지막 말이에요?`, { partnerName: '도윤' });
    expect(turns[turns.length - 1].text).toContain('마지막 말이에요');
  });

  it('내 말 태도가 동점이면 분류기와 같은 순서(밀당 우선)로 주 태도를 고른다', () => {
    const turns = [
      { id: 0, speaker: 'me' as const, text: '*손을 꼭 잡아 준다.* "밥은 먹었어요? 걱정했어요."', guessed: false },
      { id: 1, speaker: 'partner' as const, text: '먹었어요.', guessed: false },
      { id: 2, speaker: 'me' as const, text: '*팔짱을 끼고 한 발 물러선다.* "흥, 관심 없는데요?"', guessed: false },
      { id: 3, speaker: 'partner' as const, text: '그래요?', guessed: false },
    ];
    expect(classifyApproach(turns[0].text)).toBe('warm');
    expect(classifyApproach(turns[2].text)).toBe('pushpull');
    expect(coachChat(turns, { partnerName: '도윤', partnerElement: 'fire' }).myMainApproach).toBe('pushpull');
  });
});
