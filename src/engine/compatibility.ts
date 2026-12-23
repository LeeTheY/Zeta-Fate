/**
 * @file 사주 궁합 점수 · 해설 · 삼각관계 대사 계산 엔진
 * - 궁합 가중치 조정 및 새 가감점 규칙 추가: COMPAT_WEIGHTS / evaluateCompatibility
 *   (배점 변경 시 compatibilityWeights.test.ts 및 README 배점표도 함께 갱신)
 * - 일운(dailyLuck.ts)에서 함께 쓰는 합·충 판정: branchRelation / isStemHarmony
 */
import { DEFAULT_SELF_NAME } from '../shared/birthValidation';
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

// #region 오행 생극 · 합충 상수 & 궁합 배점표 (COMPAT_WEIGHTS)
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

/** 왕지(자오묘유): 삼합의 중심. 두 글자만 있는 반합은 왕지가 끼어야 성립한다는 견해가 일반적이다 */
const CARDINAL_BRANCHES = new Set(['자', '오', '묘', '유']);
/** 원진: 서로 미워하면서도 끌리는 엇갈림 (한국 궁합에서 널리 쓰임) */
const BRANCH_WONJIN_PAIRS = new Set(['자미', '미자', '축오', '오축', '인유', '유인', '묘신', '신묘', '진해', '해진', '사술', '술사']);

function isBranchHalfTrine(a: string, b: string): boolean {
  if (a === b) return false;
  if (!CARDINAL_BRANCHES.has(a) && !CARDINAL_BRANCHES.has(b)) return false;
  return BRANCH_TRINE_GROUPS.some((group) => group.has(a) && group.has(b));
}

/**
 * 궁합 가감점.
 *
 * 기준점: 명리 궁합은 원래 점수가 아니라 길(吉)·평(平)·흉(凶)으로 본다.
 * 두 사람 사이에 생·극도, 합·충도 없으면 '평' 궁합이다. 그래서 평 궁합을 100점 만점의
 * 한가운데인 50점에 두고, 실제 명리 관계(오행 생극·천간합충·일지/띠 합충·원진)마다 더하고 뺀다.
 * 50점보다 높으면 길한 쪽, 낮으면 흉한 쪽이다.
 *
 * 이력: v7.3까지는 기본 68점에 상극도 가점이라 실제 생일 2만 쌍의 중앙값이 82점이었다(worklog/010 9-4).
 */
export const COMPAT_WEIGHTS = {
  base: 50, // 평(平) 궁합 = 100점의 한가운데
  min: 30,
  aGen: 19, // 내가 상대를 생함 (식상)
  bGen: 21, // 상대가 나를 생함 (인성)
  aCtrl: -6, // 내가 상대를 극함 (재성): 끌림은 있지만 마찰
  bCtrl: -8, // 상대가 나를 극함 (관성): 긴장은 크고 안정은 낮음
  same: 8, // 같은 오행 (비견)
  stemHarmony: 18,
  stemClash: -8,
  branchHarmony: 14,
  branchTrine: 9,
  branchClash: -10,
  branchWonjin: -5,
  // 겉궁합(띠 = 년지): 한국 전통 궁합에서 속궁합(일주)과 함께 보는 항목
  yearHarmony: 6,
  yearTrine: 5,
  yearClash: -6,
  yearWonjin: -4,
  // 월지(생활 리듬·가치관 궁합)
  monthHarmony: 5,
  monthClash: -4,
  fillWeak: 6,
  fillPartner: 4,
  yinYang: 3,
} as const;
const W = COMPAT_WEIGHTS;

function clampScore(n: number, min = 45, max = 99): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}
// #endregion

// #region 궁합 종합 평가 (evaluateCompatibility)
export function evaluateCompatibility(
  self: SajuProfile,
  partner: SajuProfile,
  partnerName: string,
  options?: { selfName?: string; isCharacterPair?: boolean }
): CompatibilityResult {
  const safePartnerName = (partnerName || '상대').trim();
  const safeSelfName = (options?.selfName || DEFAULT_SELF_NAME).trim();
  const isPair = Boolean(options?.isCharacterPair);

  const uEl = self.dayMaster.stemElement;
  const cEl = partner.dayMaster.stemElement;
  const uMeta = ELEMENT_META[uEl];
  const cMeta = ELEMENT_META[cEl];

  const tenGodToPartner = calculateTenGod(self.dayMaster, partner.dayMaster);
  const tenGodToSelf = calculateTenGod(partner.dayMaster, self.dayMaster);

  let score = W.base;
  let romance = 60;
  let communication = 60;
  let tension = 55;
  let longevity = 58;

  const scoreBreakdown: ScoreBreakdownItem[] = [
    {
      label: '기준점 (평궁합)',
      delta: W.base,
      reason: '생극·합충이 하나도 없는 평(平) 궁합을 100점의 한가운데로 두고 시작해요.',
    },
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
    score += W.aGen;
    romance += 14;
    communication += 12;
    longevity += 10;
    relationType = isPair ? `식상 상생 · ${josa(safeSelfName, '이/가')} 경계를 푸는 사이` : '식상 상생 · 내가 무장해제시키는 사이';
    plainRelationType = isPair ? `${josa(safeSelfName, '이/가')} ${safePartnerName}의 경계를 푸는 사이` : '내가 상대의 경계를 푸는 사이';
    scoreBreakdown.push({
      label: '상생 흐름 (내가 풀어줌)',
      delta: W.aGen,
      reason: `${uMeta.plainName.split(' · ')[0]} 성향이 상대의 긴장을 자연스럽게 낮춰줘요.`,
    });
    chemistryPoints.push(
      `${josa(safeSelfName, '이/가')} 말을 걸수록 ${safePartnerName}의 경계심이 빠르게 풀려요.`
    );
    tips.push(`먼저 가벼운 질문을 던지고 리액션을 해주면 금방 가까워져요.`);
  } else if (GENERATES[cEl] === uEl) {
    flowType = 'b_generates_a';
    score += W.bGen;
    romance += 13;
    communication += 14;
    longevity += 15;
    relationType = isPair ? `인성 상생 · ${josa(safePartnerName, '이/가')} 챙겨 주는 사이` : '인성 상생 · 상대가 나를 챙기는 사이';
    plainRelationType = isPair ? `${josa(safePartnerName, '이/가')} 은근히 ${josa(safeSelfName, '을/를')} 챙기는 사이` : '상대가 은근히 나를 다 챙기는 사이';
    scoreBreakdown.push({
      label: '상생 흐름 (상대가 챙김)',
      delta: W.bGen,
      reason: `${safePartnerName} 쪽에서 자꾸 신경 쓰고 챙겨주게 되는 구조예요.`,
    });
    chemistryPoints.push(
      `${josa(safePartnerName, '이/가')} 나도 모르게 자꾸 챙겨주고 감싸주게 되는 궁합이에요.`
    );
    tips.push(`혼자 다 해결하려 하기보다 살짝 빈틈을 보여줄 때 보호 본능이 커져요.`);
  } else if (CONTROLS[uEl] === cEl) {
    flowType = 'a_controls_b';
    score += W.aCtrl;
    romance += 8;
    tension += 18;
    longevity -= 6;
    relationType = isPair ? `재성 긴장 · ${josa(safeSelfName, '이/가')} 페이스를 쥐는 밀당` : '재성 긴장 · 내가 페이스를 쥐는 밀당';
    plainRelationType = isPair ? `${josa(safeSelfName, '이/가')} 대화 주도권을 쥐는 밀당` : '내가 대화 주도권을 쥐는 밀당';
    scoreBreakdown.push({
      label: '주도권 줄다리기 (상극)',
      delta: W.aCtrl,
      reason: `${safeSelfName} 쪽이 페이스를 쥐기 쉬워 밀당은 재밌지만, 상대가 눌린다고 느끼면 마찰이 생겨요.`,
    });
    chemistryPoints.push(
      `${safePartnerName}의 평정심을 흔들고 본심을 끌어내는 재미가 커요.`
    );
    cautionPoints.push(`너무 몰아붙이면 입을 닫아버릴 수 있어요.`);
    tips.push(`결정적인 순간엔 상대가 먼저 선택하게 한 발 비켜서 주세요.`);
  } else if (CONTROLS[cEl] === uEl) {
    flowType = 'b_controls_a';
    score += W.bCtrl;
    romance += 10;
    tension += 22;
    communication -= 6;
    longevity -= 8;
    relationType = '관성 끌림 · 긴장감 터지는 도파민';
    plainRelationType = isPair ? `${josa(safePartnerName, '이/가')} 주도권을 쥐고 흔드는 도파민 관계` : '휘말리면서도 눈이 가는 도파민 관계';
    scoreBreakdown.push({
      label: '강한 긴장, 낮은 안정 (상극)',
      delta: W.bCtrl,
      reason: `시선은 못 떼지만 상대 페이스에 휘둘리기 쉬워 편안함은 깎여요.`,
    });
    chemistryPoints.push(
      `${safePartnerName}의 페이스에 말려들 듯하면서도 묘하게 설레는 구도예요.`
    );
    cautionPoints.push(`계속 맞춰주기만 하면 금방 지칠 수 있어요.`);
    tips.push(`순순히 따르지 않고 한 번씩 받아칠 때 상대 눈빛이 달라져요.`);
  } else {
    flowType = 'same_element';
    score += W.same;
    communication += 16;
    longevity += 8;
    tension += 10;
    relationType = '비견 공명 · 죽이 잘 맞는 단짝';
    plainRelationType = '첫 대화부터 죽이 잘 맞는 사이';
    scoreBreakdown.push({
      label: '같은 기질 공감대',
      delta: W.same,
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
    score += W.stemHarmony;
    romance += 14;
    tension += 8;
    scoreBreakdown.push({
      label: '첫인상 자석 끌림 (천간합)',
      delta: W.stemHarmony,
      reason: '이유 없이 처음부터 시선이 가고 신경 쓰이는 합이에요.',
    });
    chemistryPoints.push('첫인상부터 서로 시선이 꽂히는 강한 끌림이 있어요.');
  } else if (STEM_CLASH_PAIRS.has(stemPair)) {
    score += W.stemClash;
    tension += 14;
    longevity -= 6;
    scoreBreakdown.push({
      label: '초반 신경전 (천간충)',
      delta: W.stemClash,
      reason: '첫인상에서 기싸움이 붙기 쉽지만 넘기면 애증이 깊어져요.',
    });
    cautionPoints.push('초반에 말 한마디로 기싸움이 붙기 쉬워요.');
  }

  if (BRANCH_HARMONY_PAIRS.has(branchPair)) {
    score += W.branchHarmony;
    romance += 10;
    longevity += 12;
    scoreBreakdown.push({
      label: '단둘이 있을 때 편안함 (육합)',
      delta: W.branchHarmony,
      reason: '사적인 자리에서 속마음을 털어놓기 좋은 조합이에요.',
    });
    chemistryPoints.push('단둘이 남았을 때 유독 분위기가 깊어지고 편안해져요.');
  } else if (isBranchHalfTrine(self.dayMaster.branch, partner.dayMaster.branch)) {
    score += W.branchTrine;
    communication += 10;
    longevity += 9;
    scoreBreakdown.push({
      label: '사건 해결 호흡 (반합)',
      delta: W.branchTrine,
      reason: '위기나 사건이 터졌을 때 손발이 기가 막히게 맞아요.',
    });
    chemistryPoints.push('같이 사건에 휘말릴수록 팀워크와 신뢰가 확 쌓여요.');
  } else if (BRANCH_CLASH_PAIRS.has(branchPair)) {
    score += W.branchClash;
    tension += 15;
    longevity -= 8;
    scoreBreakdown.push({
      label: '오해와 급전개 변수 (일지충)',
      delta: W.branchClash,
      reason: '사소한 오해가 극적인 갈등 장면으로 번지기 쉬워요.',
    });
    cautionPoints.push('사소한 말실수가 오해로 커지기 쉬우니 바로 푸는 게 좋아요.');
  } else if (BRANCH_WONJIN_PAIRS.has(branchPair)) {
    score += W.branchWonjin;
    tension += 10;
    communication -= 4;
    scoreBreakdown.push({
      label: '묘한 엇갈림 (원진)',
      delta: W.branchWonjin,
      reason: '미운 정 고운 정이 같이 쌓여서, 서운함이 쌓이기 전에 자주 풀어줘야 해요.',
    });
    cautionPoints.push('말투 하나로 서운함이 쌓이기 쉬우니, 오해는 그날 바로 풀어 주세요.');
  }

  // 겉궁합: 띠(년지) 관계
  const yearPair = `${self.year.branch}${partner.year.branch}`;
  const yearRule =
    BRANCH_HARMONY_PAIRS.has(yearPair)
      ? { delta: W.yearHarmony, label: '띠 궁합이 맞물림 (겉궁합 육합)', reason: '처음 만났을 때 서로 편하게 느끼는 띠 조합이에요.' }
      : isBranchHalfTrine(self.year.branch, partner.year.branch)
        ? { delta: W.yearTrine, label: '띠가 같은 편 (겉궁합 반합)', reason: '같은 목표 앞에서 손발이 잘 맞는 띠 조합이에요.' }
        : BRANCH_CLASH_PAIRS.has(yearPair)
          ? { delta: W.yearClash, label: '띠가 부딪힘 (겉궁합 충)', reason: '생활 리듬과 겉모습에서 부딪히기 쉬운 띠 조합이에요.' }
          : BRANCH_WONJIN_PAIRS.has(yearPair)
            ? { delta: W.yearWonjin, label: '띠가 엇갈림 (겉궁합 원진)', reason: '괜히 서운한 일이 생기기 쉬운 띠 조합이에요.' }
            : null;
  if (yearRule) {
    score += yearRule.delta;
    if (yearRule.delta > 0) longevity += 4;
    else tension += 6;
    scoreBreakdown.push(yearRule);
  }

  // 월지(계절·생활 리듬 궁합)
  const monthPair = `${self.month.branch}${partner.month.branch}`;
  if (BRANCH_HARMONY_PAIRS.has(monthPair)) {
    score += W.monthHarmony;
    communication += 5;
    longevity += 5;
    scoreBreakdown.push({
      label: '생활 리듬이 맞물림 (월지 육합)',
      delta: W.monthHarmony,
      reason: '일상 속도와 가치관이 자연스럽게 맞물리는 계절 조합이에요.',
    });
  } else if (BRANCH_CLASH_PAIRS.has(monthPair)) {
    score += W.monthClash;
    tension += 5;
    longevity -= 4;
    scoreBreakdown.push({
      label: '생활 방식의 온도차 (월지 충)',
      delta: W.monthClash,
      reason: '중요하게 여기는 우선순위가 달라 가끔 의견이 갈릴 수 있어요.',
    });
  }

  if (partner.dominantElement === self.weakElement) {
    score += W.fillWeak;
    longevity += 8;
    scoreBreakdown.push({
      label: '빈틈을 채우는 보완',
      delta: W.fillWeak,
      reason: `내게 부족한 ${ELEMENT_META[self.weakElement].plainName.split(' · ')[0]} 에너지를 상대가 채워줘요.`,
    });
  }
  if (self.dominantElement === partner.weakElement) {
    score += W.fillPartner;
    romance += 6;
    scoreBreakdown.push({
      label: '상대에게 꼭 필요한 자극',
      delta: W.fillPartner,
      reason: '상대가 평소 목말라하던 매력을 내가 갖고 있어요.',
    });
  }

  if (self.dayMaster.yinYang !== partner.dayMaster.yinYang) {
    score += W.yinYang;
    romance += 5;
    scoreBreakdown.push({
      label: '외향·내향 균형',
      delta: W.yinYang,
      reason: '한쪽이 끌면 한쪽이 받아주는 대화 리듬이 자연스러워요.',
    });
  }

  if (cautionPoints.length === 0) {
    cautionPoints.push('너무 평화로워서 설렘이 느슨해질 수 있으니 가끔 돌발 상황을 던져 보세요.');
  }
  if (tips.length < 2) {
    tips.push(cMeta.chatTip);
  }

  const finalScore = clampScore(score, W.min, 99);
  const withPartner = josa(safePartnerName, '와/과');

  let grade = '강렬한 극과 극';
  let headline = `${withPartner} 정반대 결이라 충돌과 변수가 큰 관계`;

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
  } else if (!scoreBreakdown.some((item) => item.delta < 0)) {
    // 감점 없이 평(平)에 가까운 점수: 나쁜 것이 아니라 두드러진 합이 없는 관계
    grade = '잔잔한 평궁합';
    headline = `${withPartner} 큰 부딪힘 없이 천천히 가까워지는 사이`;
  } else if (flowType === 'same_element') {
    grade = '닮은꼴 신경전';
    headline = `${withPartner} 닮은 만큼 사소한 일로 자주 티격태격하는 사이`;
  }

  const clampedLongevity = clampScore(longevity);
  const qaItems: CompatibilityQA[] = [
    {
      id: 'style',
      question: '둘이 붙으면 어떤 분위기야?',
      answer: `${josa(safePartnerName, '은/는')} ${isPair ? `${safeSelfName}에게` : '나에게'} ${tenGodToPartner.roleTitle} 같은 존재예요. ${tenGodToPartner.relationshipVibe}`,
    },
    {
      id: 'fight',
      question: '어색하거나 싸웠을 때 어떻게 풀어?',
      answer: cMeta.chatTip,
    },
    {
      id: 'inner',
      question: `${josa(safePartnerName, '은/는')} ${isPair ? josa(safeSelfName, '을/를') : '나를'} 어떻게 봐?`,
      answer: `${safePartnerName} 시선에서 ${josa(safeSelfName, '은/는')} ${tenGodToSelf.roleTitle}에 가까워요. ${tenGodToSelf.shortDesc}라고 느끼고 있어요.`,
    },
    {
      id: 'timing',
      question: '언제 관계가 확 가까워져?',
      answer:
        tension >= 80
          ? `긴장감(${clampScore(tension)}점)이 높은 조합이라, 단둘이 고립되거나 비밀을 들키는 돌발 장면에서 진도가 확 나가요.`
          : clampedLongevity >= 65
            ? `안정감(${clampedLongevity}점)이 좋은 조합이라, 늦은 밤 힘을 빼고 속이야기를 나눌 때 결정적으로 가까워져요.`
            : `극적인 충돌보다는 사소한 일상 대화를 차근차근 쌓아 갈 때 조금씩 거리가 좁혀지는 조합이에요.`,
    },
  ];

  const buildTrianglePrompt = (): string => {
    const withSelf = josa(safeSelfName, '와/과');
    const selfSubj = josa(safeSelfName, '이/가');
    const partnerSubj = josa(safePartnerName, '이/가');
    if (flowType === 'a_controls_b' || flowType === 'b_controls_a') {
      return `*${withSelf} ${safePartnerName} 사이에 날 선 기싸움이 오가는 순간, 둘 사이를 자연스럽게 가로질러 서며 시선을 끌어당긴다.* "둘이 또 신경전 중이에요? 잠깐 멈추고 내 얘기부터 들어볼래요?"`;
    }
    if (flowType === 'a_generates_b') {
      return finalScore >= 80
        ? `*${selfSubj} 유독 ${safePartnerName}만 챙기는 모습을 보고 장난스럽게 둘 사이로 고개를 내민다.* "와, 두 사람 분위기가 너무 다정한데요? 나도 이 자리에 끼워줄 거죠?"`
        : `*${selfSubj} ${safePartnerName} 눈치를 살피며 말을 아끼는 순간, 가볍게 대화를 받으며 분위기를 환기한다.* "두 사람 지금 무슨 얘기 중이었어요? 나한테도 살짝 알려줘요."`;
    }
    if (flowType === 'b_generates_a') {
      return finalScore >= 80
        ? `*${partnerSubj} 자연스럽게 ${safeSelfName} 편을 들어주는 장면을 보고 살짝 웃으며 둘 곁에 선다.* "둘이 벌써 한 팀 된 거예요? 나 빼고 작전 짜는 건 반칙인데."`
        : `*${partnerSubj} ${safeSelfName}에게 조심스레 다가가는 틈에 자연스럽게 합류한다.* "마침 잘 만났네요. 둘이 같이 있으니까 분위기가 색다른데, 무슨 일 있어요?"`;
    }
    // same_element
    return finalScore >= 80
      ? `*${withSelf} ${safePartnerName} 둘이서만 죽이 맞아 웃고 있는 자리에 슬쩍 끼어든다.* "두 사람만 아는 비밀 얘기라도 있어요? 표정이 아주 똑같은데요?"`
      : `*${withSelf} ${safePartnerName} 둘 다 먼저 말을 안 꺼내고 자존심 싸움을 하는 순간, 문을 열고 걸어 들어간다.* "두 사람 표정이 왜 그래요? 내가 중재라도 해줄까요?"`;
  };

  const trianglePrompt = isPair ? buildTrianglePrompt() : undefined;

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
// #endregion

// #region 일운 공용 지지·천간 관계 헬퍼
/* ───────── 일운(오늘의 운세)에서도 쓰는 합·충 판정 ───────── */

export type BranchRelation = 'same' | 'clash' | 'harmony' | 'wonjin' | 'trine' | 'none';

/** 두 지지의 관계. 같은 글자 > 충 > 육합 > 원진 > 반합(왕지 포함) 순으로 하나만 고른다 */
export function branchRelation(a: string, b: string): BranchRelation {
  if (a === b) return 'same';
  const pair = a + b;
  if (BRANCH_CLASH_PAIRS.has(pair)) return 'clash';
  if (BRANCH_HARMONY_PAIRS.has(pair)) return 'harmony';
  if (BRANCH_WONJIN_PAIRS.has(pair)) return 'wonjin';
  if (isBranchHalfTrine(a, b)) return 'trine';
  return 'none';
}

/** 천간합 (갑기·을경·병신·정임·무계) */
export function isStemHarmony(a: string, b: string): boolean {
  return STEM_HARMONY_PAIRS.has(a + b);
}
// #endregion
