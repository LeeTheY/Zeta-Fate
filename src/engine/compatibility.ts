import type {
  CompatibilityQA,
  CompatibilityResult,
  ElementFlowType,
  ElementKey,
  SajuProfile,
} from '../shared/types';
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
  const safeSelfName = (options?.selfName || '당신').trim();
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

  let flowType: ElementFlowType = 'same_element';
  let relationType = '비화(比和) · 닮은꼴 케미';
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
    relationType = '식상 상생 · 내가 빛내주는 관계';
    chemistryPoints.push(
      `${safeSelfName}의 ${uMeta.ko} 기운이 ${safePartnerName}의 ${cMeta.ko} 기운을 자연스럽게 북돋워, 대화할수록 상대가 마음을 열기 쉽습니다.`
    );
    tips.push(`먼저 질문을 던지고 리액션을 크게 해줄수록 ${safePartnerName}의 호감도가 빠르게 올라갑니다.`);
  } else if (GENERATES[cEl] === uEl) {
    flowType = 'b_generates_a';
    score += 14;
    romance += 13;
    communication += 14;
    longevity += 15;
    relationType = '인성 상생 · 나를 품어주는 관계';
    chemistryPoints.push(
      `${safePartnerName}의 ${cMeta.ko} 기운이 ${safeSelfName}의 ${uMeta.ko} 기운을 채워주어, 기대고 싶어지는 든든한 케미가 생깁니다.`
    );
    tips.push(`약한 모습이나 고민을 솔직하게 꺼내면 ${safePartnerName}의 보호 본능이 강하게 자극됩니다.`);
  } else if (CONTROLS[uEl] === cEl) {
    flowType = 'a_controls_b';
    score += 4;
    romance += 8;
    tension += 18;
    communication += 4;
    relationType = '재성 긴장 · 주도권을 쥐는 밀당';
    chemistryPoints.push(
      `${safeSelfName} 쪽이 대화의 템포를 쥐기 쉬운 구도라, ${safePartnerName}의 숨겨진 본심을 끌어내는 재미가 큽니다.`
    );
    cautionPoints.push(`너무 직설적으로 몰아붙이면 ${safePartnerName} 쪽이 방어적으로 벽을 세울 수 있습니다.`);
    tips.push(`가끔은 한 발 물러서서 ${safePartnerName}에게 선택권을 넘겨주면 텐션이 확 살아납니다.`);
  } else if (CONTROLS[cEl] === uEl) {
    flowType = 'b_controls_a';
    score += 5;
    romance += 10;
    tension += 22;
    longevity += 4;
    relationType = '관성 끌림 · 아슬아슬한 도파민';
    chemistryPoints.push(
      `${safePartnerName}의 강한 아우라에 휘말리면서도 묘하게 끌리는 ‘강렬한 서사형’ 궁합입니다.`
    );
    cautionPoints.push(`상대의 페이스에만 끌려가면 감정 소모가 커질 수 있어, 가끔은 단호한 태도가 필요합니다.`);
    tips.push(`순순히 따르기보다 예상 밖의 반격 대사를 던지면 ${safePartnerName}의 흥미가 폭발합니다.`);
  } else {
    flowType = 'same_element';
    score += 8;
    communication += 16;
    longevity += 8;
    tension += 10;
    relationType = '비견 공명 · 말없이 통하는 결';
    chemistryPoints.push(
      `같은 ${uMeta.ko} 기운을 공유해 첫 대화부터 유머 코드와 가치관이 빠르게 맞물립니다.`
    );
    cautionPoints.push(`비슷한 성향 때문에 자존심 싸움이 붙으면 둘 다 쉽게 굽히지 않을 수 있습니다.`);
    tips.push(`티키타카 농담으로 분위기를 푼 뒤 진지한 속내를 한 줄 섞어 보세요.`);
  }

  const stemPair = `${self.dayMaster.stem}${partner.dayMaster.stem}`;
  const branchPair = `${self.dayMaster.branch}${partner.dayMaster.branch}`;

  if (STEM_HARMONY_PAIRS.has(stemPair)) {
    score += 11;
    romance += 14;
    tension += 8;
    chemistryPoints.push(
      `일간 천간합(${self.dayMaster.stem}·${partner.dayMaster.stem} 합)이 성립해, 첫눈에 시선이 꽂히는 강한 인연의 끌림이 있습니다.`
    );
  } else if (STEM_CLASH_PAIRS.has(stemPair)) {
    score -= 4;
    tension += 14;
    longevity -= 6;
    cautionPoints.push(
      `일간 천간충(${self.dayMaster.stem}·${partner.dayMaster.stem} 충)이 있어 첫인상부터 팽팽한 기싸움이 붙기 쉽지만, 극복하면 강렬한 애증 서사가 됩니다.`
    );
  }

  if (BRANCH_HARMONY_PAIRS.has(branchPair)) {
    score += 8;
    romance += 10;
    longevity += 12;
    chemistryPoints.push(
      `일지 육합(${self.dayMaster.branch}·${partner.dayMaster.branch})이 들어 있어, 사적인 공간이나 깊은 대화에서 유독 편안함을 느낍니다.`
    );
  } else if (isBranchTrine(self.dayMaster.branch, partner.dayMaster.branch)) {
    score += 6;
    communication += 10;
    longevity += 9;
    chemistryPoints.push(
      `일지 삼합(${self.dayMaster.branch}·${partner.dayMaster.branch}) 기운으로, 같은 사건이나 위기에 휘말릴 때 환상의 호흡을 보여줍니다.`
    );
  } else if (BRANCH_CLASH_PAIRS.has(branchPair)) {
    score -= 6;
    tension += 15;
    longevity -= 8;
    cautionPoints.push(
      `일지 충(${self.dayMaster.branch}·${partner.dayMaster.branch})이 있어 사소한 말실수가 극적인 갈등 이벤트로 번지기 쉽습니다.`
    );
    tips.push(`갈등이 생겼을 때 피하지 말고 솔직한 감정 지시문을 넣으면 오히려 관계가 한 단계 깊어집니다.`);
  }

  if (partner.dominantElement === self.weakElement) {
    score += 6;
    longevity += 8;
    chemistryPoints.push(
      `${safeSelfName}에게 부족한 ${ELEMENT_META[self.weakElement].ko}(${ELEMENT_META[self.weakElement].hanja}) 기운을 ${safePartnerName}가 채워주는 상호 보완 궁합입니다.`
    );
  }
  if (self.dominantElement === partner.weakElement) {
    score += 4;
    romance += 6;
    tips.push(
      `${safeSelfName}의 강한 ${ELEMENT_META[self.dominantElement].ko} 매력을 드러낼수록 ${safePartnerName}가 특별하게 기억합니다.`
    );
  }

  if (self.dayMaster.yinYang !== partner.dayMaster.yinYang) {
    score += 3;
    romance += 5;
  }

  if (cautionPoints.length === 0) {
    cautionPoints.push(
      `무난하게 잘 맞는 편이라 대화가 단조로워질 수 있습니다. 가끔 돌발 상황 지시문으로 변주를 주세요.`
    );
  }
  if (tips.length < 2) {
    tips.push(
      `${safePartnerName}의 핵심 기운인 '${ELEMENT_META[partner.dominantElement].trait.split('·')[0]}' 키워드를 칭찬하거나 자극해 보세요.`
    );
  }

  const finalScore = clampScore(score, 48, 99);

  let grade = '반전 매력 인연';
  let headline = `${safePartnerName}와(과) 천천히 스며드는 서사형 궁합`;

  if (finalScore >= 90) {
    grade = '천생연분';
    headline = `${safePartnerName}와(과) 운명처럼 맞물리는 역대급 케미`;
  } else if (finalScore >= 80) {
    grade = '운명적 끌림';
    headline = `대화할수록 과몰입하게 되는 ${safePartnerName}와의 찰떡 궁합`;
  } else if (finalScore >= 70) {
    grade = '아슬아슬 케미';
    headline = `설렘과 긴장감이 공존하는 ${safePartnerName}와의 도파민 관계`;
  } else if (finalScore >= 60) {
    grade = '애증의 서사';
    headline = `부딪힐수록 더 기억에 남는 ${safePartnerName}와의 입체적 관계`;
  }

  const qaItems: CompatibilityQA[] = [
    {
      id: 'style',
      question: '둘의 연애·관계 템포는?',
      answer: `${safePartnerName}는 ${safeSelfName}에게 '${tenGodToPartner.name}(${tenGodToPartner.hanja})' 위치입니다. ${tenGodToPartner.relationshipVibe}`,
    },
    {
      id: 'fight',
      question: '싸우거나 어색해졌을 때 화해법은?',
      answer: `${cMeta.ko}(${cMeta.hanja}) 기운이 강한 ${safePartnerName}에게는 감정적인 추궁보다 '${cMeta.trait.split('·')[0]}' 가치를 인정해 주는 한 마디가 가장 빠르게 벽을 허뭅니다.`,
    },
    {
      id: 'inner',
      question: `${safePartnerName}가 속으로 나를 보는 시선은?`,
      answer: `${safePartnerName} 입장에서 ${safeSelfName}는 '${tenGodToSelf.name}(${tenGodToSelf.hanja}) — ${tenGodToSelf.roleTitle}'로 비칩니다. ${tenGodToSelf.shortDesc}.`,
    },
    {
      id: 'timing',
      question: '호감도를 확 끌어올리는 결정적 이벤트는?',
      answer:
        tension >= 80
          ? `둘 사이 텐션 지수(${clampScore(tension)}점)가 매우 높습니다. 좁은 공간이나 비밀을 공유하는 돌발 상황 지시문에서 관계가 급진전됩니다.`
          : `신뢰·지속력(${clampScore(longevity)}점)이 탄탄한 궁합입니다. 진솔한 속마음을 묻는 밤 대화나 위로 이벤트가 결정타가 됩니다.`,
    },
  ];

  const trianglePrompt = isPair
    ? `(${safeSelfName}와(과) ${safePartnerName} 사이에 '${tenGodToPartner.name}' 기운 특유의 미묘한 기류가 흐르는 순간, 나는 자연스럽게 두 사람 사이로 걸어 들어가며 말을 건넨다.) "방금 두 분 분위기, 내가 방해한 건가요? 아니면 마침 잘 온 건가요?"`
    : undefined;

  return {
    score: finalScore,
    grade,
    headline,
    relationType,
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
    chemistryPoints: chemistryPoints.slice(0, 3),
    cautionPoints: cautionPoints.slice(0, 2),
    tips: tips.slice(0, 3),
    qaItems,
    trianglePrompt,
  };
}
