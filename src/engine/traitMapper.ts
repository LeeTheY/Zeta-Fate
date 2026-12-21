import type {
  CharacterBirthOverride,
  ElementKey,
  ExtractedCharacter,
  ParsedBirth,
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
  STEMS,
  TEN_GOD_META,
} from './manse';

const TRAIT_KEYWORDS: Record<ElementKey, string[]> = {
  wood: [
    '다정', '온화', '순애', '성장', '소년', '청춘', '학원', '선배', '후배', '봄',
    '치유', '힐링', '따뜻', '배려', '호기심', '초록', '숲', '엘프', '자연', '착한',
    '헌신', '유쾌', '발랄', '소꿉친구', '첫사랑', '생명', '정령',
  ],
  fire: [
    '집착', '열정', '직진', '화려', '도발', '불', '태양', '질투', '격정', '광기',
    '스타', '아이돌', '배우', '연예인', '유혹', '능글', '장난', '카리스마', '적극',
    '폭군', '황제', '드래곤', '뜨거운', '로맨스', '충동', '화염',
  ],
  earth: [
    '듬직', '묵직', '신뢰', '호위', '기사', '보호', '과묵', '안정', '성실', '헌신적',
    '형', '오빠', '선생', '교수', '집사', '가문', '책임감', '진중', '차분', '어른',
    '버팀목', '포용', '충성', '대지', '수호',
  ],
  metal: [
    '냉철', '차가운', '차갑', '회장', '대표', '재벌', '사장', '완벽', '결벽', '오만',
    '까칠', '츤데레', '무뚝뚝', '검사', '판사', '군인', '장교', '지휘관', '마피아',
    '조직', '보스', '칼', '검', '무협', '규칙', '냉미남', '냉미녀', '원칙', '철벽',
  ],
  water: [
    '신비', '비밀', '어둠', '밤', '피폐', '음침', '전략', '천재', '마법사', '마탑주',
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
 * 자유 텍스트에서 생년월일 또는 월/일 추출 (다양한 표기 대응 + 날짜 유효성 검증)
 */
export function parseBirthFromText(rawText: string): ParsedBirth | undefined {
  const text = (rawText ?? '').slice(0, 4000);
  if (!text) return undefined;

  // 1) YYYY년 M월 D일 / YYYY.MM.DD / YYYY-MM-DD / YYYY/MM/DD
  const fullMatch = text.match(
    /(?:생일|출생|생년월일)?\s*[:|]?\s*(19\d{2}|20[0-2]\d)\s*[년.\-/]\s*(1[0-2]|0?[1-9])\s*[월.\-/]\s*(3[01]|[12]\d|0?[1-9])\s*일?/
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
    /(?:생일|출생|생년월일)\s*[:|]?\s*(\d{2})[.\-/](1[0-2]|0?[1-9])[.\-/](3[01]|[12]\d|0?[1-9])/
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

  // 3) "생일: 3월 5일" / "생일 | 03.05" / "생일 12/25"
  const mdMatch = text.match(
    /(?:생일|탄생일)\s*[:|]?\s*(1[0-2]|0?[1-9])\s*(?:월\s*|[.\-/])\s*(3[01]|[12]\d|0?[1-9])\s*일?/
  );
  if (mdMatch) {
    const month = Number(mdMatch[1]);
    const day = Number(mdMatch[2]);
    if (isValidSolarDate(2000, month, day)) {
      return { month, day };
    }
  }

  // 4) "생일: 0305" (4자리 MMDD)
  const mmddMatch = text.match(/(?:생일|탄생일)\s*[:|]?\s*(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?:\b|[^0-9])/);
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

  const exactMatch = text.match(/(?:나이\s*[:|]?\s*)?(\d{1,2})\s*(?:세|살)/);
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
}): SajuProfile {
  const {
    plotId,
    plotTitle,
    plotSummary,
    character,
    override,
    referenceYear = new Date().getFullYear(),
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

  const combinedText = `${(plotTitle ?? '').slice(0, 200)} ${safeName} ${safeDesc} ${(plotSummary ?? '').slice(0, 1000)}`;
  const parsedBirth = character.parsedBirth ?? parseBirthFromText(combinedText);
  const parsedAge = character.parsedAge ?? parseAgeFromText(combinedText);

  if (parsedBirth && isValidSolarDate(parsedBirth.year ?? 2000, parsedBirth.month, parsedBirth.day)) {
    const inferredYear = parsedBirth.year ?? (parsedAge ? referenceYear - parsedAge : referenceYear - 25);
    const label = parsedBirth.year
      ? `${parsedBirth.year}.${String(parsedBirth.month).padStart(2, '0')}.${String(parsedBirth.day).padStart(2, '0')}`
      : `${parsedBirth.month}월 ${parsedBirth.day}일${parsedAge ? ` (${parsedAge}세 기준)` : ''}`;
    return calculateSajuFromBirth({
      year: inferredYear,
      month: parsedBirth.month,
      day: parsedBirth.day,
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

  (Object.keys(TRAIT_KEYWORDS) as ElementKey[]).forEach((el) => {
    for (const kw of TRAIT_KEYWORDS[el]) {
      if (combinedText.includes(kw)) {
        scores[el] += 2;
        if (!matchedKeywords.includes(kw)) matchedKeywords.push(kw);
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
  const tertiaryEl = sortedElements[2];

  const yinHits = YIN_KEYWORDS.filter((k) => combinedText.includes(k)).length;
  const yangHits = YANG_KEYWORDS.filter((k) => combinedText.includes(k)).length;
  const isYin = yinHits === yangHits ? (seed & 1) === 1 : yinHits > yangHits;

  const dayStemIdx = ELEMENT_STEM_INDICES[primaryEl][isYin ? 1 : 0];
  const dayBranchCandidates = ELEMENT_BRANCH_INDICES[secondaryEl];
  const dayBranchIdx = dayBranchCandidates[mod(seed, dayBranchCandidates.length)];

  const monthStemIdx = ELEMENT_STEM_INDICES[secondaryEl][mod(seed >> 2, 2)];
  const monthBranchCandidates = ELEMENT_BRANCH_INDICES[primaryEl];
  const monthBranchIdx = monthBranchCandidates[mod(seed >> 3, monthBranchCandidates.length)];

  const yearStemIdx = ELEMENT_STEM_INDICES[tertiaryEl][mod(seed >> 4, 2)];
  const yearBranchIdx = parsedAge ? mod(referenceYear - parsedAge - 4, 12) : mod(seed >> 5, 12);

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
    birthLabel: parsedAge ? `${parsedAge}세 · 기질 분석` : '기질 분석',
  };
}
