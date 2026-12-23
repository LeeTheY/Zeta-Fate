import { describe, expect, it } from 'vitest';
import { josa } from '../../shared/korean';
import { detectRegister } from '../chatCoach';
import { CUE_LABEL, detectCue, pickNextLines, type PartnerCue, type SpeechRegister } from '../coachLines';
import { APPROACH_OPTIONS } from '../reactionSimulator';

const allLines = (register: SpeechRegister) =>
  APPROACH_OPTIONS.flatMap((a) =>
    (Object.keys(CUE_LABEL) as PartnerCue[]).flatMap((cue) =>
      pickNextLines({ approach: a.key, cue, name: '이안', lastPartnerText: '', myTexts: [], elementLine: '', register, max: 99 }).filter(Boolean)
    )
  );

describe('말투 감지', () => {
  it.each(['나 오늘 너무 피곤해. 안아줘.', '너 뭐하냐', '좋아해. 진심이야.', '필요 없어. 저리 가.', '왜 왔지?', '그건 중요. 빨리 와'])('반말: %s', (t) =>
    expect(detectRegister([t])).toBe('casual')
  );
  it.each(['오늘 좀 피곤해요.', '필요해요?', '그건 아닙니다', '뭐 하세요', '네.', '같이 가시죠'])('존댓말: %s', (t) =>
    expect(detectRegister([t])).toBe('polite')
  );
  it('앱이 권하는 대사를 그대로 쓰면 고른 말투로 읽힌다', () => {
    for (const register of ['casual', 'polite'] as const) {
      expect(allLines(register).filter((l) => detectRegister([l]) !== register)).toEqual([]);
    }
  });
});

describe('캐릭터 반응 신호', () => {
  it('부정된 차가운 표현은 거리 두기로 보지 않는다', () => {
    expect(detectCue('*그는 귀찮은 기색 없이 웃으며 손을 잡았다.*')).not.toBe('cold');
    expect(detectCue('"짜증 낸 건 아니에요." *그가 환하게 웃었다.*')).not.toBe('cold');
    expect(detectCue('*짜증을 내며 돌아섰다.*')).toBe('cold');
  });
});

it('이모지나 기호로 끝나는 이름도 받침에 맞는 조사를 붙인다', () => {
  expect(josa('이안♥', '은/는')).toBe('이안♥은');
  expect(josa('서도혁🔥', '은/는')).toBe('서도혁🔥은');
  expect(josa('유나★', '은/는')).toBe('유나★는');
});
