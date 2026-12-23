/**
 * @file 창작 캐릭터 3단계 사주 산출 엔진 (직접 입력 > 프로필 생일·나이 파싱 > 설정 키워드 추론)
 * - 새 캐릭터 속성 키워드 추가: TRAIT_KEYWORDS / YIN_KEYWORDS / YANG_KEYWORDS
 * - 새 생일·나이 표기 패턴 추가: BIRTH_PATTERNS / parseBirthFromText / parseAgeFromText
 * - 캐릭터 사주 생성 진입점: buildCharacterSaju
 */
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
import { formatLunar, lunarToSolar } from './lunar';

// #region 오행·음양 키워드 사전 (새 캐릭터 속성 키워드 추가 위치)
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
// #endregion

// #region 프로필 텍스트 생일·나이 파서 (새 날짜 표기 추가 위치)
const BIRTH_LABEL = '(?:생년월일|생일|출생일?|탄생일|birthday|b-?day|\\bbd)\\s*(?:은|는|이)?\\s*[:|：(\\-]?\\s*(?:[음양]력?(?:으로)?\\s*[.):]*\\s*)?';
const Y4 = '(?<!\\d)((?:19|20)\\d{2})';
const Y2 = '(?<!\\d)(\\d{2})';
const MM = '(1[0-2]|0?[1-9])';
const DD = '(3[01]|[12]\\d|0?[1-9])(?!\\d)';
const MONTH_DAY = `(?:윤달?\\s*)?${MM}\\s*[월.\\-/]\\s*${DD}\\s*일?`;
const BORN_SUFFIX = '\\s*(?:에\\s*)?(?:생(?!각|활|명)|출생|태어|이?\\s*생일)';

/**
 * 생일 표기 (위에서부터 먼저 맞는 것을 쓴다). '생일' 표시가 붙은 날짜가 본문 속 다른 날짜보다 항상 우선이고,
 * 표시 없는 날짜는 프로필 칸처럼 따로 떨어져 있을 때만(예: "이름 / 1998.03.05 / 남자") 생일로 본다.
 */
const BIRTH_PATTERNS: Array<{ re: RegExp; hasYear: boolean }> = [
  { re: new RegExp(`${BIRTH_LABEL}${Y4}\\s*[년.\\-/]\\s*${MONTH_DAY}`, 'i'), hasYear: true },
  { re: new RegExp(`${BIRTH_LABEL}${Y4}(0[1-9]|1[0-2])(0[1-9]|[12]\\d|3[01])(?!\\d)`, 'i'), hasYear: true },
  { re: new RegExp(`${BIRTH_LABEL}${Y2}\\s*[년.\\-/]\\s*${MONTH_DAY}`, 'i'), hasYear: true },
  { re: new RegExp(`${BIRTH_LABEL}${Y2}(0[1-9]|1[0-2])(0[1-9]|[12]\\d|3[01])(?!\\d)`, 'i'), hasYear: true },
  { re: new RegExp(`${BIRTH_LABEL}${MONTH_DAY}`, 'i'), hasYear: false },
  { re: new RegExp(`${BIRTH_LABEL}(0[1-9]|1[0-2])(0[1-9]|[12]\\d|3[01])(?!\\d)`, 'i'), hasYear: false },
  { re: new RegExp(`${Y4}\\s*[년.\\-/]\\s*${MONTH_DAY}${BORN_SUFFIX}`), hasYear: true },
  { re: new RegExp(`${Y2}\\s*[년.\\-/]\\s*${MONTH_DAY}${BORN_SUFFIX}`), hasYear: true },
  { re: new RegExp(`(?<!\\d)(?:윤달?\\s*)?${MM}\\s*월\\s*${DD}\\s*일${BORN_SUFFIX}`), hasYear: false },
  { re: new RegExp(`(?:^|[/|,·•(\\[])\\s*(?:[음양]력\\s*)?${Y4}\\s*[년.\\-/]\\s*${MONTH_DAY}\\s*(?:$|[/|,·•)\\]])`), hasYear: true },
];

/** 두 자리 연도는 30 이상이면 1900년대로 본다 */
const toFullYear = (s: string) => (s.length === 4 ? Number(s) : Number(s) >= 30 ? 1900 + Number(s) : 2000 + Number(s));

/** 날짜 앞뒤의 음력 표시. "3월 5일 (음력 2월 7일)"처럼 뒤에 음력 날짜가 따로 있으면 앞 날짜는 양력이다 */
function isLunarMatch(text: string, m: RegExpMatchArray): boolean {
  if (/양/.test(m[0])) return false;
  return (
    /음/.test(m[0]) ||
    /음력\s*$/.test(text.slice(0, m.index)) ||
    /^\s*(?:[([]?\s*음력(?!\s*(?:윤|\d))|[([]\s*음\s*[)\]])/.test(text.slice(m.index! + m[0].length))
  );
}

/** 자유 텍스트에서 생년월일 또는 월/일 추출 (음력 표시 인식, 한국어·영문 표기 대응 + 날짜 유효성 검증) */
export function parseBirthFromText(rawText: string): ParsedBirth | undefined {
  const text = (rawText ?? '').slice(0, 4000);
  for (const { re, hasYear } of BIRTH_PATTERNS) {
    const m = text.match(re);
    if (!m) continue;
    const [month, day] = m.slice(hasYear ? 2 : 1).map(Number);
    if (isLunarMatch(text, m)) {
      const leap = m[0].includes('윤');
      const y = hasYear ? toFullYear(m[1]) : undefined;
      if (y ? !lunarToSolar(y, month, day, leap) : month > 12 || day > 30) continue;
      return { ...(y && { year: y }), month, day, lunar: true, ...(leap && { leap }) };
    }
    if (!hasYear) {
      if (isValidSolarDate(2000, month, day)) return { month, day };
      continue;
    }
    const year = toFullYear(m[1]);
    if (isValidSolarDate(year, month, day)) return { year, month, day };
  }
  return undefined;
}

const isHumanAge = (n: number) => n >= 10 && n <= 99;
/** 지금 나이가 아니라 과거 시점·나이 차이·이용 등급을 말하는 표현 */
const NOT_CURRENT_AGE = '(?!\\s*(?:때|부터|까지|무렵|이상|이하|미만|연상|연하|차이|터울|위|아래|어린|많|적))';
const LABELED_AGE = /(?:나이|연령)\s*(?:은|는)?\s*[:|：\-]?\s*만?\s*(\d{1,4})(?![\d,]|\s*대)/;
const AGE = new RegExp(`(?<![\\d,.])(\\d{1,4})\\s*(?:세(?!기|계|대)|살)${NOT_CURRENT_AGE}`, 'g');

/** 자유 텍스트에서 나이 추출 (예: 38세, 나이: 30살, 외형 30대). '나이:' 표시가 있으면 그 값을 우선한다 */
export function parseAgeFromText(rawText: string): number | undefined {
  const text = (rawText ?? '').slice(0, 4000);
  const labeled = text.match(LABELED_AGE);
  if (labeled && isHumanAge(Number(labeled[1]))) return Number(labeled[1]);
  if (!labeled) {
    for (const m of text.matchAll(AGE)) {
      if (isHumanAge(Number(m[1]))) return Number(m[1]);
    }
  }
  const decade = text.match(/(?<!\d)([1-5]0)대/);
  return decade ? Number(decade[1]) + 3 : undefined;
}
// #endregion

// #region 3단계 캐릭터 사주 생성 (buildCharacterSaju)
/** 다른 단어의 일부라서 뜻이 달라지는 경우 (앞 글자, 뒤 글자). '불안정·불성실'처럼 앞에 '불'이 붙는 것은 공통으로 거른다 */
const OTHER_WORD: Record<string, { before?: RegExp; after?: RegExp }> = {
  대지: { before: /기$/ },
  회장: { before: /[도연]$/ },
  판사: { before: /출$/ },
  사장: { before: /공$/ },
  자연: { after: /^스/ },
  불길: { after: /^[한함하]/ },
  대표: { after: /^[적작]/ },
  어른: { after: /^거/ },
};
/** "다정하지 않다", "집착이 없는"처럼 바로 뒤에서 부정하는 표현 */
const NEGATED = /^[가-힣]{0,2}(?:지\s*(?:도\s*)?(?:않|못)|\s*(?:없|아니|아닌))/;

function hasKeyword(text: string, keyword: string): boolean {
  const rule = OTHER_WORD[keyword];
  for (let i = text.indexOf(keyword); i >= 0; i = text.indexOf(keyword, i + 1)) {
    const before = text.slice(Math.max(0, i - 1), i);
    const after = text.slice(i + keyword.length, i + keyword.length + 10);
    if (before !== '불' && !rule?.before?.test(before) && !rule?.after?.test(after) && !NEGATED.test(after)) return true;
  }
  return false;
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

const dotDate = (d: { year: number; month: number; day: number }) =>
  `${d.year}.${String(d.month).padStart(2, '0')}.${String(d.day).padStart(2, '0')}`;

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
      birthLabel: override.lunar
        ? `${formatLunar(override.lunar)} (양력 ${dotDate(override)} · 직접 설정)`
        : `${dotDate(override)} (직접 설정)`,
    });
  }

  // 다인 플롯에서 다른 인물 정보가 섞이지 않도록 캐릭터 개인 설명을 최우선으로 보고,
  // 개인 설명이 비어 있을 때만 플롯 제목·줄거리로 생일·나이를 보완한다.
  const characterOwnText = `${safeName} / ${safeDesc}`;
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

  if (parsedBirth?.lunar) {
    const { month, day, leap = false } = parsedBirth;
    const year = parsedBirth.year ?? (parsedAge ? referenceYear - parsedAge : sameAgeYear);
    // 연도를 추정했으면 그해에 윤달이나 30일이 없을 수 있다: 평달, 그다음 하루 앞날로 계산하고 라벨에 밝힌다
    const used = [
      { year, month, day, leap },
      { year, month, day, leap: false },
      { year, month, day: day - 1, leap: false },
    ].find((d) => lunarToSolar(d.year, d.month, d.day, d.leap));
    const solar = used && lunarToSolar(used.year, used.month, used.day, used.leap);
    if (used && solar && isValidSolarDate(solar.year, solar.month, solar.day)) {
      const basis = parsedBirth.year ? '' : parsedAge ? ` · ${parsedAge}세 기준` : ' · 나이 정보 없음 · 나와 동갑으로 계산';
      return calculateSajuFromBirth({
        ...solar,
        source: 'profile_birth',
        birthLabel: `${formatLunar(used)} (양력 ${dotDate(solar)}${basis})`,
      });
    }
  }

  if (parsedBirth && !parsedBirth.lunar && isValidSolarDate(parsedBirth.year ?? 2000, parsedBirth.month, parsedBirth.day)) {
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
      const inOwn = hasKeyword(characterOwnText, kw);
      const inPlot = !inOwn && hasKeyword(sharedPlotText, kw);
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

  // 동점은 오행마다 따로 뽑은 해시로 가른다 (한쪽 오행으로 쏠리지 않게)
  const tieBreak = Object.fromEntries(
    keys.map((el) => [el, hashString(`${el}::${plotId || 'plot'}::${safeName}`)])
  ) as Record<ElementKey, number>;
  const sortedElements = [...keys].sort((a, b) => scores[b] - scores[a] || tieBreak[b] - tieBreak[a]);

  const primaryEl = sortedElements[0];
  const secondaryEl = sortedElements[1];

  const yinHits =
    YIN_KEYWORDS.filter((k) => hasKeyword(characterOwnText, k)).length * 2 +
    YIN_KEYWORDS.filter((k) => !hasKeyword(characterOwnText, k) && hasKeyword(sharedPlotText, k)).length;
  const yangHits =
    YANG_KEYWORDS.filter((k) => hasKeyword(characterOwnText, k)).length * 2 +
    YANG_KEYWORDS.filter((k) => !hasKeyword(characterOwnText, k) && hasKeyword(sharedPlotText, k)).length;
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
// #endregion
