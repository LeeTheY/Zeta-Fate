import type {
  CharacterBirthOverride,
  ElementKey,
  ExtractedCharacter,
  ParsedBirth,
  Pillar,
  SajuProfile,
} from '../shared/types';
import {
  attachTenGods,
  buildPillar,
  calculateSajuFromBirth,
  countElements,
  ELEMENT_META,
  findDominantAndWeak,
  isValidSolarDate,
  mod,
  seoulDate,
  STEMS,
  BRANCHES,
  TEN_GOD_META,
} from './manse';

const TRAIT_KEYWORDS: Record<ElementKey, string[]> = {
  wood: [
    '다정', '온화', '순애', '성장', '소년', '청춘', '학원', '선배', '후배', '봄날', '봄바람',
    '치유', '힐링', '따뜻', '배려', '호기심', '초록', '숲', '엘프', '자연', '착한',
    '헌신', '유쾌', '발랄', '소꿉친구', '첫사랑', '생명', '정령',
  ],
  fire: [
    '집착', '열정', '직진', '화려', '도발', '불꽃', '불길', '태양', '질투', '격정', '광기',
    '톱스타', '아이돌', '연예인', '유혹', '능글', '장난', '카리스마', '적극',
    '폭군', '황제', '드래곤', '뜨거운', '로맨스', '충동', '화염',
  ],
  earth: [
    '듬직', '묵직', '신뢰', '호위', '기사단', '근위기사', '보호', '과묵', '안정', '성실',
    '큰형', '오빠', '선생', '교수', '집사', '가문', '책임감', '진중', '차분', '어른',
    '버팀목', '포용', '충성', '대지', '수호',
  ],
  metal: [
    '냉철', '차가운', '차갑', '회장', '대표', '재벌', '사장', '완벽', '결벽', '오만',
    '까칠', '츤데레', '무뚝뚝', '검사', '판사', '군인', '장교', '지휘관', '마피아',
    '조직', '보스', '칼날', '검술', '무협', '규칙', '냉미남', '냉미녀', '원칙', '철벽',
  ],
  water: [
    '신비', '비밀', '어둠', '한밤', '밤하늘', '피폐', '음침', '전략', '천재', '마법사', '마탑주',
    '뱀파이어', '악마', '퇴폐', '몽환', '유연', '속마음', '계략', '미스테리', '추리',
    '탐정', '바다', '눈물', '고독', '은밀', '위험한', '그림자', '심연',
  ],
};

const YIN_KEYWORDS = ['은밀', '조용', '차분', '속마음', '피폐', '섬세', '비밀', '고독', '퇴폐', '온화', '수줍'];
const YANG_KEYWORDS = ['직진', '카리스마', '회장', '황제', '폭군', '활발', '능글', '도발', '대담', '강압', '당당'];

export function hashString(input: string): number {
  const safe = input || 'default';
  let hash = 2166136261;
  for (let i = 0; i < safe.length; i++) {
    hash ^= safe.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * 자유 텍스트에서 생년월일 또는 월/일 추출 (한국어·영문 다양한 표기 대응 + 날짜 유효성 검증)
 */
export function parseBirthFromText(rawText: string): ParsedBirth | undefined {
  const text = (rawText ?? '').slice(0, 4000);
  if (!text) return undefined;

  const BIRTH_PREFIX = '(?:생일|출생|생년월일|탄생일|birthday|b-?day|bd)';

  // 1) YYYY년 M월 D일 / YYYY.MM.DD / YYYY-MM-DD / YYYY/MM/DD (1900~2099)
  const fullMatch = text.match(
    new RegExp(
      `(?:${BIRTH_PREFIX})?\\s*[:|：]?\\s*(19\\d{2}|20\\d{2})\\s*[년.\\-/]\\s*(1[0-2]|0?[1-9])\\s*[월.\\-/]\\s*(3[01]|[12]\\d|0?[1-9])\\s*일?`,
      'i'
    )
  );
  if (fullMatch) {
    const year = Number(fullMatch[1]);
    const month = Number(fullMatch[2]);
    const day = Number(fullMatch[3]);
    if (isValidSolarDate(year, month, day)) {
      return { year, month, day };
    }
  }

  // 2) 생일: YY.MM.DD (2자리 연도 — 생일 키워드 필수)
  const shortYearMatch = text.match(
    new RegExp(
      `${BIRTH_PREFIX}\\s*[:|：]?\\s*(\\d{2})[.\\-/](1[0-2]|0?[1-9])[.\\-/](3[01]|[12]\\d|0?[1-9])`,
      'i'
    )
  );
  if (shortYearMatch) {
    const yy = Number(shortYearMatch[1]);
    const year = yy >= 30 ? 1900 + yy : 2000 + yy;
    const month = Number(shortYearMatch[2]);
    const day = Number(shortYearMatch[3]);
    if (isValidSolarDate(year, month, day)) {
      return { year, month, day };
    }
  }

  // 3) "생일: 3월 5일" / "Birthday: 03/05" / "B-day 12.25"
  const mdMatch = text.match(
    new RegExp(
      `${BIRTH_PREFIX}\\s*[:|：]?\\s*(1[0-2]|0?[1-9])\\s*(?:월\\s*|[.\\-/])\\s*(3[01]|[12]\\d|0?[1-9])\\s*일?`,
      'i'
    )
  );
  if (mdMatch) {
    const month = Number(mdMatch[1]);
    const day = Number(mdMatch[2]);
    if (isValidSolarDate(2000, month, day)) {
      return { month, day };
    }
  }

  // 4) "3월 5일생" / "3월 5일 출생" (키워드 없이 뒤 접미사로 명시된 경우)
  const suffixMdMatch = text.match(
    /(1[0-2]|0?[1-9])\s*월\s*(3[01]|[12]\d|0?[1-9])\s*일\s*(?:생|출생)/
  );
  if (suffixMdMatch) {
    const month = Number(suffixMdMatch[1]);
    const day = Number(suffixMdMatch[2]);
    if (isValidSolarDate(2000, month, day)) {
      return { month, day };
    }
  }

  // 5) "생일: 0305" / "BD: 1225" (4자리 MMDD)
  const mmddMatch = text.match(
    new RegExp(`${BIRTH_PREFIX}\\s*[:|：]?\\s*(0[1-9]|1[0-2])(0[1-9]|[12]\\d|3[01])(?:\\b|[^0-9])`, 'i')
  );
  if (mmddMatch) {
    const month = Number(mmddMatch[1]);
    const day = Number(mmddMatch[2]);
    if (isValidSolarDate(2000, month, day)) {
      return { month, day };
    }
  }

  return undefined;
}

/**
 * 자유 텍스트에서 나이 추출 (예: 38세, 나이: 30살, 외형 30대)
 */
export function parseAgeFromText(rawText: string): number | undefined {
  const text = (rawText ?? '').slice(0, 4000);
  if (!text) return undefined;

  const exactMatch = text.match(/(?:나이\s*[:|：]?\s*)?(\d{1,2})\s*(?:세(?!기)|살)/);
  if (exactMatch) {
    const age = Number(exactMatch[1]);
    if (age >= 10 && age <= 99) return age;
  }
  const decadeMatch = text.match(/(?:외형\s*)?([1-5]0)대/);
  if (decadeMatch) {
    return Number(decadeMatch[1]) + 3;
  }
  return undefined;
}

const ELEMENT_STEM_INDICES: Record<ElementKey, [number, number]> = {
  wood: [0, 1],
  fire: [2, 3],
  earth: [4, 5],
  metal: [6, 7],
  water: [8, 9],
};

const ELEMENT_BRANCH_INDICES: Record<ElementKey, number[]> = {
  wood: [2, 3],
  fire: [5, 6],
  earth: [1, 4, 7, 10],
  metal: [8, 9],
  water: [0, 11],
};

/**
 * 3단계 우선순위(직접 설정 > 프로필 생일 > 기질 추론)로 캐릭터 사주 생성
 */
export function buildCharacterSaju(params: {
  plotId: string;
  plotTitle: string;
  plotSummary: string;
  character: ExtractedCharacter;
  override?: CharacterBirthOverride;
  referenceYear?: number;
  /** 나이 정보가 없을 때 쓸 출생 연도 = 사용자와 동갑으로 맞춘다 (필수: 25세 같은 임의 가정을 두지 않는다) */
  sameAgeYear: number;
  /** 사용자의 실제 년주. 입춘 전 출생이면 달력 연도와 간지가 달라서, 생일 없는 캐릭터의 띠는 이것을 그대로 쓴다 */
  sameAgeYearPillar?: Pick<Pillar, 'stem' | 'branch'>;
}): SajuProfile {
  const {
    plotId,
    plotTitle,
    plotSummary,
    character,
    override,
    referenceYear = seoulDate().year,
    sameAgeYear,
    sameAgeYearPillar,
  } = params;

  const safeName = (character?.name ?? '').trim() || '제타 캐릭터';
  const safeDesc = (character?.description ?? '').slice(0, 2500);

  if (override && isValidSolarDate(override.year, override.month, override.day)) {
    return calculateSajuFromBirth({
      year: override.year,
      month: override.month,
      day: override.day,
      source: 'user_override',
      birthLabel: `${override.year}.${String(override.month).padStart(2, '0')}.${String(override.day).padStart(2, '0')} (직접 설정)`,
    });
  }

  // 다인 플롯에서 다른 인물 정보가 섞이지 않도록 캐릭터 개인 설명을 최우선으로 보고,
  // 개인 설명이 비어 있을 때만 플롯 제목·줄거리로 생일·나이를 보완한다.
  const characterOwnText = `${safeName} ${safeDesc}`.trim();
  const sharedPlotText = `${(plotTitle ?? '').slice(0, 200)} ${(plotSummary ?? '').slice(0, 1000)}`.trim();
  const hasOwnDesc = safeDesc.trim().length > 0;
  const parsedBirth =
    character.parsedBirth ??
    parseBirthFromText(characterOwnText) ??
    (hasOwnDesc ? undefined : parseBirthFromText(sharedPlotText));
  const parsedAge =
    character.parsedAge ??
    parseAgeFromText(characterOwnText) ??
    (hasOwnDesc ? undefined : parseAgeFromText(sharedPlotText));

  if (parsedBirth && isValidSolarDate(parsedBirth.year ?? 2000, parsedBirth.month, parsedBirth.day)) {
    // 연도가 없으면 나이로, 나이도 없으면 사용자와 동갑으로 계산한다
    const sameAge = !parsedBirth.year && !parsedAge;
    const inferredYear = parsedBirth.year ?? (parsedAge ? referenceYear - parsedAge : sameAgeYear);
    // 2월 29일 생일인데 정한 연도가 평년이면 2월 28일로 계산하고 라벨에 밝힌다
    const leapShift = !isValidSolarDate(inferredYear, parsedBirth.month, parsedBirth.day);
    const day = leapShift ? parsedBirth.day - 1 : parsedBirth.day;
    const label =
      (parsedBirth.year
        ? `${parsedBirth.year}.${String(parsedBirth.month).padStart(2, '0')}.${String(parsedBirth.day).padStart(2, '0')}`
        : `${parsedBirth.month}월 ${parsedBirth.day}일${parsedAge ? ` (${parsedAge}세 기준)` : sameAge ? ' (나이 정보 없음 · 나와 동갑으로 계산)' : ''}`) +
      (leapShift ? ` · ${inferredYear}년은 평년이라 ${parsedBirth.month}월 ${day}일로 계산` : '');
    return calculateSajuFromBirth({
      year: inferredYear,
      month: parsedBirth.month,
      day,
      source: 'profile_birth',
      birthLabel: label,
    });
  }

  // 생일이 없는 경우: 키워드 오행 추론 + 캐릭터 고유 시드 결정적 명식
  const scores: Record<ElementKey, number> = {
    wood: 0,
    fire: 0,
    earth: 0,
    metal: 0,
    water: 0,
  };
  const matchedKeywords: string[] = [];

  // 개인 설명 키워드는 가중치 +3, 공용 플롯 줄거리 키워드는 보조 맥락(+1)으로 분리해
  // 다인 플롯에서도 캐릭터별 고유 성향이 또렷하게 구분되도록 한다.
  (Object.keys(TRAIT_KEYWORDS) as ElementKey[]).forEach((el) => {
    for (const kw of TRAIT_KEYWORDS[el]) {
      const inOwn = characterOwnText.includes(kw);
      const inPlot = !inOwn && sharedPlotText.includes(kw);
      if (inOwn) {
        scores[el] += 3;
        if (!matchedKeywords.includes(kw)) matchedKeywords.push(kw);
      } else if (inPlot) {
        scores[el] += 1;
        if (!hasOwnDesc && !matchedKeywords.includes(kw)) matchedKeywords.push(kw);
      }
    }
  });

  const seed = hashString(`${plotId || 'plot'}::${safeName}`);
  const keys: ElementKey[] = ['wood', 'fire', 'earth', 'metal', 'water'];

  const sortedElements = [...keys].sort((a, b) => {
    if (scores[b] !== scores[a]) return scores[b] - scores[a];
    return mod(seed + keys.indexOf(b) * 17, 11) - mod(seed + keys.indexOf(a) * 17, 11);
  });

  const primaryEl = sortedElements[0];
  const secondaryEl = sortedElements[1];

  const yinHits =
    YIN_KEYWORDS.filter((k) => characterOwnText.includes(k)).length * 2 +
    YIN_KEYWORDS.filter((k) => !characterOwnText.includes(k) && sharedPlotText.includes(k)).length;
  const yangHits =
    YANG_KEYWORDS.filter((k) => characterOwnText.includes(k)).length * 2 +
    YANG_KEYWORDS.filter((k) => !characterOwnText.includes(k) && sharedPlotText.includes(k)).length;
  const isYin = yinHits === yangHits ? (seed & 1) === 1 : yinHits > yangHits;

  // 60갑자는 천간·지지 인덱스의 홀짝이 같아야 성립한다 (갑축·갑미 같은 조합은 존재하지 않음)
  const sameParity = (stemIdx: number, candidates: number[]) => {
    const ok = candidates.filter((b) => b % 2 === stemIdx % 2);
    return ok.length > 0 ? ok : candidates;
  };

  const dayStemIdx = ELEMENT_STEM_INDICES[primaryEl][isYin ? 1 : 0];
  const dayBranchCandidates = sameParity(dayStemIdx, ELEMENT_BRANCH_INDICES[secondaryEl]);
  const dayBranchIdx = dayBranchCandidates[mod(seed, dayBranchCandidates.length)];

  // 년주(띠): 나이가 있으면 그해 간지, 없으면 사용자와 동갑 (사용자 년주가 있으면 그 간지 그대로)
  let yearStemIdx: number;
  let yearBranchIdx: number;
  const userStemIdx = sameAgeYearPillar ? STEMS.findIndex((s) => s.ko === sameAgeYearPillar.stem) : -1;
  const userBranchIdx = sameAgeYearPillar ? BRANCHES.findIndex((b) => b.ko === sameAgeYearPillar.branch) : -1;
  if (!parsedAge && userStemIdx >= 0 && userBranchIdx >= 0) {
    // 나이가 없으면 띠를 사용자 년주 그대로 (입춘 전 출생도 사용자와 같은 간지가 되도록)
    yearStemIdx = userStemIdx;
    yearBranchIdx = userBranchIdx;
  } else {
    const birthYear = parsedAge ? referenceYear - parsedAge : sameAgeYear;
    const cycle = mod(birthYear - 4, 60);
    yearStemIdx = cycle % 10;
    yearBranchIdx = cycle % 12;
  }

  // 월주: 월지는 주 오행 계절, 월간은 년간 기준 월두법(갑기년 병인월)으로 맞춘다
  const monthBranchCandidates = ELEMENT_BRANCH_INDICES[primaryEl];
  const monthBranchIdx = monthBranchCandidates[mod(seed >> 3, monthBranchCandidates.length)];
  const monthStemIdx = mod((yearStemIdx % 5) * 2 + 2 + mod(monthBranchIdx - 2, 12), 10);

  const dayRaw = buildPillar(dayStemIdx, dayBranchIdx);
  const yearP = attachTenGods(dayRaw, buildPillar(yearStemIdx, yearBranchIdx));
  const monthP = attachTenGods(dayRaw, buildPillar(monthStemIdx, monthBranchIdx));
  const dayP = { ...dayRaw, tenGod: TEN_GOD_META.bigyeon };

  const elementCounts = countElements([yearP, monthP, dayP]);
  const { dominant, weak } = findDominantAndWeak(elementCounts, dayP.stemElement);
  const stemInfo = STEMS[dayStemIdx];
  const domMeta = ELEMENT_META[dominant];
  const kwPreview = matchedKeywords.slice(0, 4).join('·');

  return {
    year: yearP,
    month: monthP,
    day: dayP,
    dayMaster: dayP,
    elementCounts,
    dominantElement: dominant,
    weakElement: weak,
    archetypeTitle: `${stemInfo.title} · ${domMeta.archetype}`,
    summary: kwPreview
      ? `${kwPreview} 설정에서 ${domMeta.plainName} 성향이 뚜렷하게 나타나요.`
      : `${safeName}의 행동과 분위기에서 ${domMeta.plainName} 성향이 읽혀요.`,
    personalityTags: domMeta.tags,
    bestMatchDesc: domMeta.bestMatch,
    dopamineMatchDesc: domMeta.dopamineMatch,
    source: 'trait_inferred',
    matchedKeywords: matchedKeywords.slice(0, 6),
    birthLabel: parsedAge ? `${parsedAge}세 기준` : '나이 정보 없음 · 띠는 나와 동갑으로 계산',
  };
}
