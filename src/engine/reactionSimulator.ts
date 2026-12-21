import type { ElementKey } from '../shared/types';
import { josa } from '../shared/korean';

export type ApproachKey = 'warm' | 'direct' | 'pushpull' | 'deep';

export interface ApproachOption {
  key: ApproachKey;
  label: string;
  shortDesc: string;
}

export const APPROACH_OPTIONS: ApproachOption[] = [
  { key: 'warm', label: '다정하게 챙기기', shortDesc: '공감 · 배려' },
  { key: 'direct', label: '돌직구로 표현', shortDesc: '솔직 · 직진' },
  { key: 'pushpull', label: '한 발 빼고 밀당', shortDesc: '여유 · 반격' },
  { key: 'deep', label: '속마음 물어보기', shortDesc: '진담 · 독대' },
];

export interface SimulationOutcome {
  approach: ApproachKey;
  affinityDelta: number;
  tensionDelta: number;
  verdict: '최고의 선택' | '의외로 잘 먹힘' | '미묘한 긴장' | '역효과 주의';
  reactionSummary: string;
  innerMonologue: string;
  suggestedLine: string;
}

const MATRIX: Record<
  ElementKey,
  Record<
    ApproachKey,
    Omit<SimulationOutcome, 'approach' | 'suggestedLine'> & { line: (name: string) => string }
  >
> = {
  wood: {
    warm: {
      affinityDelta: 18,
      tensionDelta: 8,
      verdict: '최고의 선택',
      reactionSummary: '다정하게 챙겨주면 경계심이 눈 녹듯 풀려요.',
      innerMonologue: '“이렇게 편하게 대해주는 사람 앞에서는 자꾸 솔직해지네.”',
      line: (n) => `*${n} 앞에 따뜻한 음료를 내려놓으며 눈을 맞춘다.* "오늘 고생 많았죠. 잠깐만 숨 돌리고 해요."`,
    },
    direct: {
      affinityDelta: 13,
      tensionDelta: 16,
      verdict: '의외로 잘 먹힘',
      reactionSummary: '갑작스러운 직구에 당황하면서도 싫지 않은 기색이 역력해요.',
      innerMonologue: '“갑자기 그렇게 훅 들어오면… 표정 관리가 안 되잖아.”',
      line: (n) => `*${n}의 시선을 피하지 않고 담백하게 말한다.* "다른 사람 말고, 난 처음부터 당신이 제일 신경 쓰였어요."`,
    },
    pushpull: {
      affinityDelta: -4,
      tensionDelta: 9,
      verdict: '역효과 주의',
      reactionSummary: '일부러 차갑게 굴면 자기가 실수한 줄 알고 시무룩해져요.',
      innerMonologue: '“내가 아까 말실수했나? 왜 갑자기 거리를 두지…”',
      line: (n) => `*${n}의 시선을 슬쩍 피하며 짧게 대답한다.* "글쎄요, 지금은 혼자 생각할 시간이 좀 필요해서요."`,
    },
    deep: {
      affinityDelta: 15,
      tensionDelta: 12,
      verdict: '최고의 선택',
      reactionSummary: '진지하게 물어봐 주면 평소 못 하던 속얘기를 기꺼이 꺼내요.',
      innerMonologue: '“내 얘기를 이렇게 진심으로 들어주는 사람은 오랜만이야.”',
      line: (n) => `*조용해진 틈에 ${n}에게 나직이 묻는다.* "남들 챙기는 거 말고, 지금 본인 기분은 어때요?"`,
    },
  },
  fire: {
    warm: {
      affinityDelta: 9,
      tensionDelta: 6,
      verdict: '미묘한 긴장',
      reactionSummary: '고마워하긴 하지만 조금 더 확실한 자극을 기다리고 있어요.',
      innerMonologue: '“친절하긴 한데… 나한테만 이러는 건지 아직 모르겠네.”',
      line: (n) => `*${n} 옆에 나란히 서서 가볍게 미소 짓는다.* "무리하지 마요. 내가 옆에서 맞춰 줄게요."`,
    },
    direct: {
      affinityDelta: 20,
      tensionDelta: 22,
      verdict: '최고의 선택',
      reactionSummary: '재지 않는 솔직한 직구에 호감과 텐션이 동시에 터져요.',
      innerMonologue: '“좋네, 이렇게 확실하게 나와주면 나도 참을 이유가 없지.”',
      line: (n) => `*한 걸음 가까이 다가가 ${n}의 눈을 똑바로 본다.* "돌려 말하기 싫어서 그냥 말할게요. 나 당신한테 관심 있어요."`,
    },
    pushpull: {
      affinityDelta: 14,
      tensionDelta: 24,
      verdict: '의외로 잘 먹힘',
      reactionSummary: '쉽게 안 넘어오는 태도에 오기와 승부욕이 강하게 불붙어요.',
      innerMonologue: '“사람 이렇게 애타게 만들어놓고 그냥 가겠다고? 두고 봐.”',
      line: (n) => `*${josa(n, '을/를')} 향해 가볍게 웃어 보인 뒤 한 발 물러선다.* "그 정도 말로는 안 흔들려요. 다음엔 좀 더 분발해 봐요."`,
    },
    deep: {
      affinityDelta: 12,
      tensionDelta: 15,
      verdict: '의외로 잘 먹힘',
      reactionSummary: '밝거나 강한 척 뒤에 숨긴 외로움을 짚어주면 갑자기 순해져요.',
      innerMonologue: '“…티 안 냈다고 생각했는데, 그걸 어떻게 눈치챘지.”',
      line: (n) => `*장난기를 지우고 ${n}의 손등에 조심스레 손을 얹는다.* "내 앞에서까지 계속 센 척 안 해도 괜찮아요."`,
    },
  },
  earth: {
    warm: {
      affinityDelta: 17,
      tensionDelta: 8,
      verdict: '최고의 선택',
      reactionSummary: '꾸준하고 따뜻한 태도에 가장 단단한 믿음을 보여줘요.',
      innerMonologue: '“이 사람 곁에 있으면 마음이 참 편하단 말이야.”',
      line: (n) => `*${n}에게 작은 간식을 건네며 담백하게 웃는다.* "오다가 생각나서 챙겼어요. 늘 든든하게 있어 줘서 고마워요."`,
    },
    direct: {
      affinityDelta: 11,
      tensionDelta: 13,
      verdict: '미묘한 긴장',
      reactionSummary: '잠깐 멈칫하지만 가벼운 장난이 아닌 걸 알면 진지하게 받아줘요.',
      innerMonologue: '“갑작스럽긴 한데… 진심으로 하는 말 같군.”',
      line: (n) => `*숨을 고르고 ${n}에게 차분하게 진심을 전한다.* "가볍게 하는 말 아니에요. 요즘 계속 당신 생각이 나요."`,
    },
    pushpull: {
      affinityDelta: -5,
      tensionDelta: 7,
      verdict: '역효과 주의',
      reactionSummary: '신뢰를 중요하게 여겨서 괜한 밀당에는 피로감을 느껴요.',
      innerMonologue: '“필요한 말이 있으면 그냥 편하게 해주면 좋을 텐데.”',
      line: (n) => `*${n}의 질문에 애매하게 미소만 지으며 말을 아낀다.* "글쎄요, 굳이 지금 다 말해야 할까요?"`,
    },
    deep: {
      affinityDelta: 19,
      tensionDelta: 14,
      verdict: '최고의 선택',
      reactionSummary: '내 약점이나 고민을 솔직히 기대오면 끝까지 내 편이 되어줘요.',
      innerMonologue: '“나한테만큼은 이렇게 기대줘서 다행이다.”',
      line: (n) => `*조용한 밤, ${n} 옆에 앉아 솔직한 속내를 꺼낸다.* "다른 데서는 못 한 얘긴데… 당신한테는 털어놓고 싶었어요."`,
    },
  },
  metal: {
    warm: {
      affinityDelta: 8,
      tensionDelta: 6,
      verdict: '미묘한 긴장',
      reactionSummary: '겉으로는 무덤덤하게 받지만 속으로는 은근히 신경 쓰고 있어요.',
      innerMonologue: '“굳이 이런 것까지 챙기다니… 이상한 사람이네.”',
      line: (n) => `*말없이 서 있는 ${n} 쪽으로 우산을 살짝 기울여 씌워준다.* "어깨 다 젖잖아요. 이쪽으로 조금만 더 와요."`,
    },
    direct: {
      affinityDelta: 15,
      tensionDelta: 18,
      verdict: '의외로 잘 먹힘',
      reactionSummary: '군더더기 없이 깔끔한 직구가 오히려 철벽을 흔들어 놓아요.',
      innerMonologue: '“빙빙 돌리지 않는 건 마음에 드네. 꽤 당돌한데.”',
      line: (n) => `*${n} 앞을 막아서며 군더더기 없이 묻는다.* "계산은 그만하고 답해줘요. 내가 신경 쓰여요, 안 쓰여요?"`,
    },
    pushpull: {
      affinityDelta: 19,
      tensionDelta: 23,
      verdict: '최고의 선택',
      reactionSummary: '기죽지 않고 당당하게 받아치는 모습에 강하게 매력을 느껴요.',
      innerMonologue: '“보통은 다 내 눈치를 보는데… 생각보다 만만치 않군.”',
      line: (n) => `*${josa(n, '을/를')} 똑바로 바라보며 여유 있게 받아친다.* "원칙대로만 하실 거면, 아까부터 왜 계속 내 쪽을 보신 건데요?"`,
    },
    deep: {
      affinityDelta: 14,
      tensionDelta: 16,
      verdict: '의외로 잘 먹힘',
      reactionSummary: '완벽해 보이는 겉모습 뒤의 피로감을 짚어주면 방어가 느슨해져요.',
      innerMonologue: '“…주제넘는 소리야. 그런데 묘하게 반박할 수가 없네.”',
      line: (n) => `*목소리를 낮추고 ${n}에게 조용히 건넨다.* "늘 흔들림 없이 버티는 거, 가끔은 좀 지치지 않아요?"`,
    },
  },
  water: {
    warm: {
      affinityDelta: 13,
      tensionDelta: 10,
      verdict: '의외로 잘 먹힘',
      reactionSummary: '조건 없는 다정함에 의심 많던 경계가 조금씩 풀려요.',
      innerMonologue: '“바라는 것도 없이 이렇게 잘해주면 의심할 수가 없잖아.”',
      line: (n) => `*창가에 선 ${n} 옆에 조용히 서서 같은 곳을 바라본다.* "아무 말 안 해도 괜찮아요. 그냥 옆에 같이 있으려고요."`,
    },
    direct: {
      affinityDelta: 10,
      tensionDelta: 15,
      verdict: '미묘한 긴장',
      reactionSummary: '바로 믿기보다 진심이 맞는지 한 번 더 떠보려 해요.',
      innerMonologue: '“입으로는 쉽지만… 어디까지 진심인지 조금 더 봐야겠어.”',
      line: (n) => `*미소 뒤에 숨은 ${n}의 눈을 가만히 응시한다.* "농담으로 넘기지 마요. 난 지금 꽤 진지하게 말하는 거예요."`,
    },
    pushpull: {
      affinityDelta: 15,
      tensionDelta: 21,
      verdict: '의외로 잘 먹힘',
      reactionSummary: '속내를 다 안 보여주는 여유에 호기심이 크게 자극돼요.',
      innerMonologue: '“내 페이스를 읽고 받아치다니, 점점 더 궁금해지는데.”',
      line: (n) => `*${n} 앞에서 의미심장하게 웃으며 말을 아낀다.* "다 안다고 생각하지 마요. 나도 아직 안 보여준 게 많거든요."`,
    },
    deep: {
      affinityDelta: 21,
      tensionDelta: 22,
      verdict: '최고의 선택',
      reactionSummary: '숨겨둔 진심을 알아봐 주는 순간 유일한 공범으로 받아들여요.',
      innerMonologue: '“이 사람한테는 숨겨봤자 소용없겠네. 아니, 숨기고 싶지 않은 건가.”',
      line: (n) => `*단둘이 남은 고요한 밤, ${n}에게 낮게 묻는다.* "남들한테 하는 대답 말고요. 나한테만 진짜 이유를 말해줄래요?"`,
    },
  },
};

export function simulateCharacterReaction(
  characterElement: ElementKey,
  characterName: string,
  approach: ApproachKey
): SimulationOutcome {
  const safeName = (characterName || '캐릭터').trim();
  const entry = MATRIX[characterElement][approach];
  return {
    approach,
    affinityDelta: entry.affinityDelta,
    tensionDelta: entry.tensionDelta,
    verdict: entry.verdict,
    reactionSummary: entry.reactionSummary,
    innerMonologue: entry.innerMonologue,
    suggestedLine: entry.line(safeName),
  };
}
