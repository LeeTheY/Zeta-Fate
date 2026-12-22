import { APPROACH_OPTIONS, simulateCharacterReaction } from '../reactionSimulator';
import { describe, expect, it } from 'vitest';
import { classifyApproach, coachChat, splitChatLog } from '../chatCoach';

const NAME = '서도혁';

describe('splitChatLog', () => {
  it('이름표가 있으면 그 사람 말로, 이름표 없는 다음 블록도 같은 사람 말로 묶는다', () => {
    const raw = `서도혁
*창밖을 보다가 고개를 돌린다.* "왔어요?"

"늦었네요."

나
*가방을 내려놓으며* "기다렸어요?"
오후 9:12
복사`;
    const turns = splitChatLog(raw, { partnerName: NAME });
    expect(turns.map((t) => t.speaker)).toEqual(['partner', 'me']);
    expect(turns[0].text).toContain('늦었네요');
    expect(turns[1].text).not.toContain('복사');
    expect(turns.every((t) => !t.guessed)).toBe(true);
  });

  it('캐릭터 이름표만 맨 위에 있으면 이후 블록은 하나씩 추정한다', () => {
    const raw = `서도혁\n*서도혁은 서류를 덮고 한숨을 쉬며 차갑게 당신을 외면한다. 넥타이를 느슨하게 풀던 손이 잠시 멈춘다.* "또 왔습니까."\n\n괜찮아요?\n\n*서도혁은 싸늘하게 노려보다가 돌아선다. 바쁜 듯 서류를 다시 펼치며 펜을 든다.* "용건만 말하시죠."\n\n밥은 먹었어요?`;
    const turns = splitChatLog(raw, { partnerName: NAME });
    expect(turns.map((t) => t.speaker)).toEqual(['partner', 'me', 'partner', 'me']);
  });

  it('"이름: 내용" 형식도 인식한다', () => {
    const turns = splitChatLog(`서도혁: 뭐 해요?\n나: 그냥 있어요.`, { partnerName: NAME });
    expect(turns.map((t) => [t.speaker, t.text])).toEqual([
      ['partner', '뭐 해요?'],
      ['me', '그냥 있어요.'],
    ]);
  });

  it('이름표가 없으면 긴 3인칭 지문은 캐릭터, 짧은 말은 나로 추정한다', () => {
    const long = `*서도혁은 서류를 덮고 천천히 의자에 기대며 당신을 바라본다. 넥타이를 느슨하게 풀던 손이 잠시 멈춘다.* "오늘은 일찍 퇴근하려고 했는데요."`;
    const turns = splitChatLog(`${long}\n\n"저 때문에요?"`, { partnerName: NAME });
    expect(turns.map((t) => t.speaker)).toEqual(['partner', 'me']);
    expect(turns.every((t) => t.guessed)).toBe(true);
  });
});

describe('classifyApproach', () => {
  it('말투 키워드로 태도를 고른다', () => {
    expect(classifyApproach('괜찮아요? 밥은 먹었어요?')).toBe('warm');
    expect(classifyApproach('솔직히 말할게요, 좋아해요.')).toBe('direct');
    expect(classifyApproach('글쎄요, 별로 관심 없는데.')).toBe('pushpull');
    expect(classifyApproach('그때 왜 그랬어요? 진심이었어요?')).toBe('deep');
    expect(classifyApproach('네.')).toBeNull();
  });
});

describe('coachChat', () => {
  const turns = splitChatLog(
    `서도혁\n*한숨을 쉬며 차갑게 외면한다.*\n\n나\n괜찮아요?\n\n서도혁\n*싸늘하게 노려보며 돌아선다.*\n\n나\n밥은 먹었어요?\n\n서도혁\n*짜증 섞인 한숨.*\n\n나\n걱정돼서요.`,
    { partnerName: NAME }
  );

  it('결정적이다 (같은 입력 → 같은 결과)', () => {
    const a = coachChat(turns, { partnerName: NAME, partnerElement: 'metal' });
    const b = coachChat(turns, { partnerName: NAME, partnerElement: 'metal' });
    expect(a).toEqual(b);
  });

  it('지표를 계산하고, 식은 분위기·짧은 답·지문 없음을 짚는다', () => {
    const r = coachChat(turns, { partnerName: NAME, partnerElement: 'metal' });
    expect(r.myTurns).toBe(3);
    expect(r.partnerTurns).toBe(3);
    expect(r.mood.label).toBe('식었어요');
    expect(r.myMainApproach).toBe('warm');
    expect(r.actionRate).toBe(0);
    const titles = r.tips.map((t) => t.title).join(' | ');
    expect(titles).toContain('차가운 신호');
    // 식은 분위기에선 추천 태도·다음 대사가 부드러운 태도(속마음·다정) 하나로 일치한다
    expect(['deep', 'warm']).toContain(r.nextLineApproach);
    expect(titles).toContain('지문');
    expect(r.nextLine.length).toBeGreaterThan(10);
    expect(r.tips.length).toBeLessThanOrEqual(4);
  });

  it('추천 태도는 캐릭터 기운의 시뮬레이터 최고 반응과 같다', () => {
    for (const el of ['wood', 'fire', 'earth', 'metal', 'water'] as const) {
      const r = coachChat(turns, { partnerName: NAME, partnerElement: el });
      const top = APPROACH_OPTIONS.map((o) => simulateCharacterReaction(el, NAME, o.key)).sort(
        (a, b) => b.affinityDelta - a.affinityDelta
      )[0];
      expect(r.bestApproach).toBe(top.approach);
    }
  });
});
