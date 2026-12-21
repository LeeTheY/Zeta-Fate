import type {
  CompatibilityQA,
  CompatibilityResult,
  ElementFlowType,
  ElementKey,
  SajuProfile,
  ScoreBreakdownItem,
} from '../shared/types';
import { josa } from '../shared/korean';
import { calculateTenGod, ELEMENT_META } from './manse';

const GENERATES: Record<ElementKey, ElementKey> = {
  wood: 'fire',
  fire: 'earth',
  earth: 'metal',
  metal: 'water',
  water: 'wood',
};

const CONTROLS: Record<ElementKey, ElementKey> = {
  wood: 'earth',
  earth: 'water',
  water: 'fire',
  fire: 'metal',
  metal: 'wood',
};

const STEM_HARMONY_PAIRS = new Set(['갑기', '기갑', '을경', '경을', '병신', '신병', '정임', '임정', '무계', '계무']);
const STEM_CLASH_PAIRS = new Set(['갑경', '경갑', '을신', '신을', '병임', '임병', '정계', '계정']);
const BRANCH_HARMONY_PAIRS = new Set([
  '자축', '축자', '인해', '해인', '묘술', '술묘', '진유', '유진', '사신', '신사', '오미', '미오',
]);
const BRANCH_TRINE_GROUPS = [
  new Set(['인', '오', '술']),
  new Set(['해', '묘', '미']),
  new Set(['신', '자', '진']),
  new Set(['사', '유', '축']),
];
const BRANCH_CLASH_PAIRS = new Set([
  '자오', '오자', '축미', '미축', '인신', '신인', '묘유', '유묘', '진술', '술진', '사해', '해사',
]);

function isBranchTrine(a: string, b: string): boolean {
  if (a === b) return false;
  return BRANCH_TRINE_GROUPS.some((group) => group.has(a) && group.has(b));
}

function clampScore(n: number, min = 45, max = 99): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function evaluateCompatibility(
  self: SajuProfile,
  partner: SajuProfile,
  partnerName: string,
  options?: { selfName?: string; isCharacterPair?: boolean }
): CompatibilityResult {
  const safePartnerName = (partnerName || '상대').trim();
  const safeSelfName = (options?.selfName || '나').trim();
  const isPair = Boolean(options?.isCharacterPair);

  const uEl = self.dayMaster.stemElement;
  const cEl = partner.dayMaster.stemElement;
  const uMeta = ELEMENT_META[uEl];
  const cMeta = ELEMENT_META[cEl];

  const tenGodToPartner = calculateTenGod(self.dayMaster, partner.dayMaster);
  const tenGodToSelf = calculateTenGod(partner.dayMaster, self.dayMaster);

  let score = 68;
  let romance = 70;
  let communication = 70;
  let tension = 65;
  let longevity = 68;

  const scoreBreakdown: ScoreBreakdownItem[] = [
    { label: '기본 호감도', delta: 68, reason: '첫 만남 기준 기본 점수' },
  ];

  let flowType: ElementFlowType = 'same_element';
  let relationType = '비화 · 닮은꼴 공명';
  let plainRelationType = '말 안 해도 통하는 닮은꼴';
  const elementSynergy = `${uMeta.ko}(${uMeta.hanja}) × ${cMeta.ko}(${cMeta.hanja})`;

  const chemistryPoints: string[] = [];
  const cautionPoints: string[] = [];
  const tips: string[] = [];

  if (GENERATES[uEl] === cEl) {
    flowType = 'a_generates_b';
    score += 12;
    romance += 14;
    communication += 12;
    longevity += 10;
    relationType = '식상 상생 · 내가 무장해제시키는 사이';
    plainRelationType = '내가 상대의 경계를 푸는 사이';
    scoreBreakdown.push({
      label: '상생 흐름 (내가 풀어줌)',
      delta: 12,
      reason: `${uMeta.plainName.split(' · ')[0]} 성향이 상대의 긴장을 자연스럽게 낮춰줘요.`,
    });
    chemistryPoints.push(
      `${josa(safeSelfName, '이/가')} 말을 걸수록 ${safePartnerName}의 경계심이 빠르게 풀려요.`
    );
    tips.push(`먼저 가벼운 질문을 던지고 리액션을 해주면 금방 가까워져요.`);
  } else if (GENERATES[cEl] === uEl) {
    flowType = 'b_generates_a';
    score += 14;
    romance += 13;
    communication += 14;
    longevity += 15;
    relationType = '인성 상생 · 상대가 나를 챙기는 사이';
    plainRelationType = '상대가 은근히 나를 다 챙기는 사이';
    scoreBreakdown.push({
      label: '상생 흐름 (상대가 챙김)',
      delta: 14,
      reason: `${safePartnerName} 쪽에서 자꾸 신경 쓰고 챙겨주게 되는 구조예요.`,
    });
    chemistryPoints.push(
      `${josa(safePartnerName, '이/가')} 나도 모르게 자꾸 챙겨주고 감싸주게 되는 궁합이에요.`
    );
    tips.push(`혼자 다 해결하려 하기보다 살짝 빈틈을 보여줄 때 보호 본능이 커져요.`);
  } else if (CONTROLS[uEl] === cEl) {
    flowType = 'a_controls_b';
    score += 4;
    romance += 8;
    tension += 18;
    communication += 4;
    relationType = '재성 긴장 · 내가 페이스를 쥐는 밀당';
    plainRelationType = '내가 대화 주도권을 쥐는 밀당';
    scoreBreakdown.push({
      label: '주도권 우위',
      delta: 4,
      reason: `${safeSelfName} 쪽이 대화 속도와 분위기를 이끌기 쉬워요.`,
    });
    chemistryPoints.push(
      `${safePartnerName}의 평정심을 흔들고 본심을 끌어내는 재미가 커요.`
    );
    cautionPoints.push(`너무 몰아붙이면 입을 닫아버릴 수 있어요.`);
    tips.push(`결정적인 순간엔 상대가 먼저 선택하게 한 발 비켜서 주세요.`);
  } else if (CONTROLS[cEl] === uEl) {
    flowType = 'b_controls_a';
    score += 5;
    romance += 10;
    tension += 22;
    longevity += 4;
    relationType = '관성 끌림 · 긴장감 터지는 도파민';
    plainRelationType = '휘말리면서도 눈이 가는 도파민 관계';
    scoreBreakdown.push({
      label: '강한 긴장과 끌림',
      delta: 5,
      reason: `부딪히면서도 서로 시선을 못 떼는 강한 텐션이 생겨요.`,
    });
    chemistryPoints.push(
      `${safePartnerName}의 페이스에 말려들 듯하면서도 묘하게 설레는 구도예요.`
    );
    cautionPoints.push(`계속 맞춰주기만 하면 금방 지칠 수 있어요.`);
    tips.push(`순순히 따르지 않고 한 번씩 받아칠 때 상대 눈빛이 달라져요.`);
  } else {
    flowType = 'same_element';
    score += 8;
    communication += 16;
    longevity += 8;
    tension += 10;
    relationType = '비견 공명 · 죽이 잘 맞는 단짝';
    plainRelationType = '첫 대화부터 죽이 잘 맞는 사이';
    scoreBreakdown.push({
      label: '같은 기질 공감대',
      delta: 8,
      reason: `생각하는 방식과 유머 코드가 비슷해 대화가 편해요.`,
    });
    chemistryPoints.push(
      `첫 만남부터 어색함 없이 농담과 진담이 자연스럽게 오가요.`
    );
    cautionPoints.push(`한 번 자존심 싸움이 붙으면 둘 다 먼저 안 굽혀요.`);
    tips.push(`장난으로 분위기를 푼 뒤 진심 한 마디를 툭 던져 보세요.`);
  }

  const stemPair = `${self.dayMaster.stem}${partner.dayMaster.stem}`;
  const branchPair = `${self.dayMaster.branch}${partner.dayMaster.branch}`;

  if (STEM_HARMONY_PAIRS.has(stemPair)) {
    score += 11;
    romance += 14;
    tension += 8;
    scoreBreakdown.push({
      label: '첫인상 자석 끌림 (천간합)',
      delta: 11,
      reason: '이유 없이 처음부터 시선이 가고 신경 쓰이는 합이에요.',
    });
    chemistryPoints.push('첫인상부터 서로 시선이 꽂히는 강한 끌림이 있어요.');
  } else if (STEM_CLASH_PAIRS.has(stemPair)) {
    score -= 4;
    tension += 14;
    longevity -= 6;
    scoreBreakdown.push({
      label: '초반 신경전 (천간충)',
      delta: -4,
      reason: '첫인상에서 기싸움이 붙기 쉽지만 넘기면 애증이 깊어져요.',
    });
    cautionPoints.push('초반에 말 한마디로 기싸움이 붙기 쉬워요.');
  }

  if (BRANCH_HARMONY_PAIRS.has(branchPair)) {
    score += 8;
    romance += 10;
    longevity += 12;
    scoreBreakdown.push({
      label: '단둘이 있을 때 편안함 (육합)',
      delta: 8,
      reason: '사적인 자리에서 속마음을 털어놓기 좋은 조합이에요.',
    });
    chemistryPoints.push('단둘이 남았을 때 유독 분위기가 깊어지고 편안해져요.');
  } else if (isBranchTrine(self.dayMaster.branch, partner.dayMaster.branch)) {
    score += 6;
    communication += 10;
    longevity += 9;
    scoreBreakdown.push({
      label: '사건 해결 호흡 (삼합)',
      delta: 6,
      reason: '위기나 사건이 터졌을 때 손발이 기가 막히게 맞아요.',
    });
    chemistryPoints.push('같이 사건에 휘말릴수록 팀워크와 신뢰가 확 쌓여요.');
  } else if (BRANCH_CLASH_PAIRS.has(branchPair)) {
    score -= 6;
    tension += 15;
    longevity -= 8;
    scoreBreakdown.push({
      label: '오해와 급전개 변수 (일지충)',
      delta: -6,
      reason: '사소한 오해가 극적인 갈등 장면으로 번지기 쉬워요.',
    });
    cautionPoints.push('사소한 말실수가 오해로 커지기 쉬우니 바로 푸는 게 좋아요.');
  }

  if (partner.dominantElement === self.weakElement) {
    score += 6;
    longevity += 8;
    scoreBreakdown.push({
      label: '빈틈을 채우는 보완',
      delta: 6,
      reason: `내게 부족한 ${ELEMENT_META[self.weakElement].plainName.split(' · ')[0]} 에너지를 상대가 채워줘요.`,
    });
  }
  if (self.dominantElement === partner.weakElement) {
    score += 4;
    romance += 6;
    scoreBreakdown.push({
      label: '상대에게 꼭 필요한 자극',
      delta: 4,
      reason: '상대가 평소 목말라하던 매력을 내가 갖고 있어요.',
    });
  }

  if (self.dayMaster.yinYang !== partner.dayMaster.yinYang) {
    score += 3;
    romance += 5;
    scoreBreakdown.push({
      label: '외향·내향 균형',
      delta: 3,
      reason: '한쪽이 끌면 한쪽이 받아주는 대화 리듬이 자연스러워요.',
    });
  }

  if (cautionPoints.length === 0) {
    cautionPoints.push('너무 평화로워서 설렘이 느슨해질 수 있으니 가끔 돌발 상황을 던져 보세요.');
  }
  if (tips.length < 2) {
    tips.push(cMeta.chatTip);
  }

  const finalScore = clampScore(score, 48, 99);
  const withPartner = josa(safePartnerName, '와/과');

  let grade = '은근히 스며드는 사이';
  let headline = `${withPartner} 천천히 정들수록 깊어지는 관계`;

  if (finalScore >= 90) {
    grade = '천생연분';
    headline = `${withPartner} 첫 대화부터 빈틈없이 맞물리는 사이`;
  } else if (finalScore >= 80) {
    grade = '찰떡 케미';
    headline = `${withPartner} 대화할수록 자꾸 과몰입하게 되는 사이`;
  } else if (finalScore >= 70) {
    grade = '도파민 밀당';
    headline = `${withPartner} 설렘과 신경전이 아슬아슬하게 오가는 사이`;
  } else if (finalScore >= 60) {
    grade = '애증 서사';
    headline = `${withPartner} 부딪힐수록 오히려 더 신경 쓰이는 사이`;
  }

  const qaItems: CompatibilityQA[] = [
    {
      id: 'style',
      question: '둘이 붙으면 어떤 분위기야?',
      answer: `${josa(safePartnerName, '은/는')} 나에게 ${tenGodToPartner.roleTitle} 같은 존재예요. ${tenGodToPartner.relationshipVibe}`,
    },
    {
      id: 'fight',
      question: '어색하거나 싸웠을 때 어떻게 풀어?',
      answer: cMeta.chatTip,
    },
    {
      id: 'inner',
      question: `${josa(safePartnerName, '은/는')} 나를 어떻게 봐?`,
      answer: `${safePartnerName} 시선에서 ${josa(safeSelfName, '은/는')} ${tenGodToSelf.roleTitle}에 가까워요. ${tenGodToSelf.shortDesc}라고 느끼고 있어요.`,
    },
    {
      id: 'timing',
      question: '언제 관계가 확 가까워져?',
      answer:
        tension >= 80
          ? `긴장감(${clampScore(tension)}점)이 높은 조합이라, 단둘이 고립되거나 비밀을 들키는 돌발 장면에서 진도가 확 나가요.`
          : `안정감(${clampScore(longevity)}점)이 좋은 조합이라, 늦은 밤 힘을 빼고 속이야기를 나눌 때 결정적으로 가까워져요.`,
    },
  ];

  const trianglePrompt = isPair
    ? `*${josa(safeSelfName, '와/과')} ${safePartnerName} 사이에 미묘한 침묵이 흐르는 순간, 문을 열고 자연스럽게 둘 사이로 걸어 들어간다.* "두 사람 표정이 왜 그래요? 내가 못 들을 얘기라도 하고 있었어요?"`
    : undefined;

  return {
    score: finalScore,
    grade,
    headline,
    relationType,
    plainRelationType,
    elementSynergy,
    flowType,
    tenGodToPartner,
    tenGodToSelf,
    subScores: {
      romance: clampScore(romance),
      communication: clampScore(communication),
      tension: clampScore(tension),
      longevity: clampScore(longevity),
    },
    scoreBreakdown,
    chemistryPoints: chemistryPoints.slice(0, 3),
    cautionPoints: cautionPoints.slice(0, 2),
    tips: tips.slice(0, 3),
    qaItems,
    trianglePrompt,
  };
}
