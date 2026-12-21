import type {
  ElementKey,
  Pillar,
  SajuProfile,
  SajuSource,
  TenGodInfo,
  TenGodKey,
  YinYang,
} from '../shared/types';

export const ELEMENT_ORDER: ElementKey[] = ['wood', 'fire', 'earth', 'metal', 'water'];

export const ELEMENT_META: Record<
  ElementKey,
  {
    ko: string;
    hanja: string;
    color: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    trait: string;
    archetype: string;
    detailDesc: string;
  }
> = {
  wood: {
    ko: '목',
    hanja: '木',
    color: '#34D399',
    bgClass: 'bg-emerald-500/15',
    textClass: 'text-emerald-300',
    borderClass: 'border-emerald-500/35',
    trait: '성장·다정·추진력·호기심',
    archetype: '푸른 숲의 개척자',
    detailDesc: '봄의 생명력처럼 뻗어 나가며 관계를 따뜻하게 키우는 성장의 기운입니다.',
  },
  fire: {
    ko: '화',
    hanja: '火',
    color: '#F87171',
    bgClass: 'bg-rose-500/15',
    textClass: 'text-rose-300',
    borderClass: 'border-rose-500/35',
    trait: '열정·직진·화려함·감정표현',
    archetype: '타오르는 태양의 로맨티스트',
    detailDesc: '숨기지 않는 감정과 강렬한 존재감으로 서사의 온도를 끌어올리는 기운입니다.',
  },
  earth: {
    ko: '토',
    hanja: '土',
    color: '#FBBF24',
    bgClass: 'bg-amber-500/15',
    textClass: 'text-amber-300',
    borderClass: 'border-amber-500/35',
    trait: '신뢰·포용·묵직함·안정감',
    archetype: '흔들리지 않는 대지의 수호자',
    detailDesc: '흔들리는 감정을 중심에서 붙잡아 주고 묵직한 신뢰를 쌓는 포용의 기운입니다.',
  },
  metal: {
    ko: '금',
    hanja: '金',
    color: '#CBD5E1',
    bgClass: 'bg-slate-300/15',
    textClass: 'text-slate-200',
    borderClass: 'border-slate-400/35',
    trait: '결단·냉철·카리스마·원칙',
    archetype: '서늘한 빛의 완벽주의자',
    detailDesc: '선명한 기준과 절제된 카리스마로 긴장감 있는 서사를 만드는 결단의 기운입니다.',
  },
  water: {
    ko: '수',
    hanja: '水',
    color: '#60A5FA',
    bgClass: 'bg-sky-500/15',
    textClass: 'text-sky-300',
    borderClass: 'border-sky-500/35',
    trait: '지혜·신비·깊은 속마음·유연함',
    archetype: '깊은 밤바다의 전략가',
    detailDesc: '겉으로 드러나지 않는 깊은 속내와 통찰력으로 상대를 끌어당기는 신비의 기운입니다.',
  },
};

export const TEN_GOD_META: Record<TenGodKey, TenGodInfo> = {
  bigyeon: {
    key: 'bigyeon',
    name: '비견',
    hanja: '比肩',
    roleTitle: '어깨를 나란히 하는 소울메이트',
    shortDesc: '나와 같은 결의 기운으로 대등한 호흡을 맞추는 관계',
    relationshipVibe: '편안한 공감과 팽팽한 자존심이 공존합니다.',
  },
  geopjae: {
    key: 'geopjae',
    name: '겁재',
    hanja: '劫財',
    roleTitle: '승부욕을 깨우는 라이벌 파트너',
    shortDesc: '닮았지만 음양이 달라 묘한 경쟁심과 끌림을 주는 관계',
    relationshipVibe: '질투와 승부욕이 도파민으로 바뀝니다.',
  },
  siksin: {
    key: 'siksin',
    name: '식신',
    hanja: '食神',
    roleTitle: '마음을 풀어주는 다정한 힐러',
    shortDesc: '내가 자연스럽게 마음을 열고 표현하게 만드는 관계',
    relationshipVibe: '함께 있을수록 긴장이 풀리고 애정이 쌓입니다.',
  },
  sanggwan: {
    key: 'sanggwan',
    name: '상관',
    hanja: '傷官',
    roleTitle: '감정을 흔드는 자유로운 스파크',
    shortDesc: '예측 불가한 매력으로 내 감정을 크게 자극하는 관계',
    relationshipVibe: '톡톡 튀는 티키타카와 강렬한 설렘이 넘칩니다.',
  },
  pyeonjae: {
    key: 'pyeonjae',
    name: '편재',
    hanja: '偏財',
    roleTitle: '모험심을 자극하는 매력적인 타깃',
    shortDesc: '내가 적극적으로 다가가고 싶어지는 역동적인 관계',
    relationshipVibe: '밀당과 유혹의 템포가 빠르고 화려합니다.',
  },
  jeongjae: {
    key: 'jeongjae',
    name: '정재',
    hanja: '正財',
    roleTitle: '끝까지 지키고 싶은 소중한 인연',
    shortDesc: '신뢰와 책임감으로 차근차근 깊어지는 안정적 관계',
    relationshipVibe: '서로에게 유일한 편이 되어주는 순애 서사입니다.',
  },
  pyeongwan: {
    key: 'pyeongwan',
    name: '편관',
    hanja: '偏官',
    roleTitle: '숨 막히는 텐션의 카리스마 지배자',
    shortDesc: '강한 압박감과 치명적인 매력으로 나를 사로잡는 관계',
    relationshipVibe: '위험하지만 거부하기 어려운 강렬한 끌림입니다.',
  },
  jeonggwan: {
    key: 'jeonggwan',
    name: '정관',
    hanja: '正官',
    roleTitle: '나를 단단히 이끄는 원칙의 수호자',
    shortDesc: '적당한 긴장감과 존경심 속에서 신뢰가 자라는 관계',
    relationshipVibe: '예의 바른 거리감이 무너질 때 설렘이 폭발합니다.',
  },
  pyeonin: {
    key: 'pyeonin',
    name: '편인',
    hanja: '偏印',
    roleTitle: '속마음을 꿰뚫는 신비로운 조력자',
    shortDesc: '독특한 시선과 직관으로 나를 이해해 주는 미스터리 관계',
    relationshipVibe: '말하지 않은 비밀까지 공유하게 되는 깊은 몰입감입니다.',
  },
  jeongin: {
    key: 'jeongin',
    name: '정인',
    hanja: '正印',
    roleTitle: '무조건 내 편이 되어주는 안식처',
    shortDesc: '따뜻한 배려와 포용력으로 나를 감싸 안아 주는 관계',
    relationshipVibe: '기대고 싶어지는 안정감과 치유의 서사가 흐릅니다.',
  },
};

export interface StemInfo {
  ko: string;
  hanja: string;
  element: ElementKey;
  yinYang: YinYang;
  title: string;
}

export interface BranchInfo {
  ko: string;
  hanja: string;
  element: ElementKey;
  yinYang: YinYang;
  animal: string;
}

export const STEMS: StemInfo[] = [
  { ko: '갑', hanja: '甲', element: 'wood', yinYang: 'yang', title: '큰 나무(갑목)' },
  { ko: '을', hanja: '乙', element: 'wood', yinYang: 'yin', title: '유연한 덩굴(을목)' },
  { ko: '병', hanja: '丙', element: 'fire', yinYang: 'yang', title: '강렬한 태양(병화)' },
  { ko: '정', hanja: '丁', element: 'fire', yinYang: 'yin', title: '은은한 촛불(정화)' },
  { ko: '무', hanja: '戊', element: 'earth', yinYang: 'yang', title: '웅장한 태산(무토)' },
  { ko: '기', hanja: '己', element: 'earth', yinYang: 'yin', title: '따뜻한 옥토(기토)' },
  { ko: '경', hanja: '庚', element: 'metal', yinYang: 'yang', title: '단단한 강철(경금)' },
  { ko: '신', hanja: '辛', element: 'metal', yinYang: 'yin', title: '섬세한 보석(신금)' },
  { ko: '임', hanja: '壬', element: 'water', yinYang: 'yang', title: '드넓은 바다(임수)' },
  { ko: '계', hanja: '癸', element: 'water', yinYang: 'yin', title: '맑은 빗물(계수)' },
];

export const BRANCHES: BranchInfo[] = [
  { ko: '자', hanja: '子', element: 'water', yinYang: 'yang', animal: '쥐' },
  { ko: '축', hanja: '丑', element: 'earth', yinYang: 'yin', animal: '소' },
  { ko: '인', hanja: '寅', element: 'wood', yinYang: 'yang', animal: '호랑이' },
  { ko: '묘', hanja: '卯', element: 'wood', yinYang: 'yin', animal: '토끼' },
  { ko: '진', hanja: '辰', element: 'earth', yinYang: 'yang', animal: '용' },
  { ko: '사', hanja: '巳', element: 'fire', yinYang: 'yin', animal: '뱀' },
  { ko: '오', hanja: '午', element: 'fire', yinYang: 'yang', animal: '말' },
  { ko: '미', hanja: '未', element: 'earth', yinYang: 'yin', animal: '양' },
  { ko: '신', hanja: '申', element: 'metal', yinYang: 'yang', animal: '원숭이' },
  { ko: '유', hanja: '酉', element: 'metal', yinYang: 'yin', animal: '닭' },
  { ko: '술', hanja: '戌', element: 'earth', yinYang: 'yang', animal: '개' },
  { ko: '해', hanja: '亥', element: 'water', yinYang: 'yin', animal: '돼지' },
];

export function mod(n: number, m: number): number {
  if (!Number.isFinite(n) || !Number.isFinite(m) || m === 0) return 0;
  return ((n % m) + m) % m;
}

/**
 * 일간(me) 기준으로 상대 천간(target)의 정통 십신(十神) 계산
 */
export function calculateTenGod(me: { stemElement: ElementKey; yinYang: YinYang }, target: { stemElement: ElementKey; yinYang: YinYang }): TenGodInfo {
  const meIdx = ELEMENT_ORDER.indexOf(me.stemElement);
  const targetIdx = ELEMENT_ORDER.indexOf(target.stemElement);
  const diff = mod(targetIdx - meIdx, 5);
  const sameYinYang = me.yinYang === target.yinYang;

  let key: TenGodKey = 'bigyeon';
  if (diff === 0) key = sameYinYang ? 'bigyeon' : 'geopjae';
  else if (diff === 1) key = sameYinYang ? 'siksin' : 'sanggwan';
  else if (diff === 2) key = sameYinYang ? 'pyeonjae' : 'jeongjae';
  else if (diff === 3) key = sameYinYang ? 'pyeongwan' : 'jeonggwan';
  else key = sameYinYang ? 'pyeonin' : 'jeongin';

  return TEN_GOD_META[key];
}

export function buildPillar(stemIdx: number, branchIdx: number): Pillar {
  const s = STEMS[mod(stemIdx, 10)];
  const b = BRANCHES[mod(branchIdx, 12)];
  return {
    stem: s.ko,
    branch: b.ko,
    stemHanja: s.hanja,
    branchHanja: b.hanja,
    stemElement: s.element,
    branchElement: b.element,
    yinYang: s.yinYang,
    animal: b.animal,
    label: `${s.ko}${b.ko}(${s.hanja}${b.hanja})`,
    dayMasterLabel: `${s.ko}${ELEMENT_META[s.element].ko}`,
  };
}

export function attachTenGods(dayMaster: Pillar, pillar: Pillar): Pillar {
  return {
    ...pillar,
    tenGod: calculateTenGod(dayMaster, pillar),
  };
}

function sanitizeDateArgs(year: number, month: number, day: number): [number, number, number] {
  const safeYear = Number.isFinite(year) ? Math.max(1900, Math.min(2100, Math.trunc(year))) : 2000;
  const safeMonth = Number.isFinite(month) ? Math.max(1, Math.min(12, Math.trunc(month))) : 1;
  const safeDay = Number.isFinite(day) ? Math.max(1, Math.min(31, Math.trunc(day))) : 1;
  return [safeYear, safeMonth, safeDay];
}

/**
 * 양력 날짜로부터 정확한 60갑자 일주 인덱스 산출
 * 기준일: 1900-01-01 = 갑술일(stem=0, branch=10)
 */
export function getDayPillar(year: number, month: number, day: number): Pillar {
  const [y, m, d] = sanitizeDateArgs(year, month, day);
  const baseUtc = Date.UTC(1900, 0, 1);
  const targetUtc = Date.UTC(y, m - 1, d);
  const diffDays = Math.floor((targetUtc - baseUtc) / 86_400_000);
  const stemIdx = mod(0 + diffDays, 10);
  const branchIdx = mod(10 + diffDays, 12);
  return buildPillar(stemIdx, branchIdx);
}

/**
 * 입춘(양력 2월 4일 근사) 기준 연주 계산
 */
export function getYearPillar(year: number, month: number, day: number): Pillar {
  const [y, m, d] = sanitizeDateArgs(year, month, day);
  const effectiveYear = m < 2 || (m === 2 && d < 4) ? y - 1 : y;
  const stemIdx = mod(effectiveYear - 4, 10);
  const branchIdx = mod(effectiveYear - 4, 12);
  return buildPillar(stemIdx, branchIdx);
}

/**
 * 절기 근사 기준 월주 계산
 */
export function getMonthPillar(year: number, month: number, day: number): Pillar {
  const [y, m, d] = sanitizeDateArgs(year, month, day);
  const yearPillar = getYearPillar(y, m, d);
  const yearStemIdx = STEMS.findIndex((s) => s.ko === yearPillar.stem);
  const solarTermDays = [6, 4, 6, 5, 6, 6, 7, 8, 8, 8, 7, 7];
  let lunarMonthOrder = m - 1;
  if (d < solarTermDays[m - 1]) {
    lunarMonthOrder -= 1;
  }
  if (lunarMonthOrder <= 0) {
    lunarMonthOrder += 12;
  }
  const branchIdx = mod(lunarMonthOrder + 1, 12);
  const firstMonthStem = mod((yearStemIdx % 5) * 2 + 2, 10);
  const stemIdx = mod(firstMonthStem + (lunarMonthOrder - 1), 10);
  return buildPillar(stemIdx, branchIdx);
}

/**
 * 시간(0~23시) 기준 시주 계산
 */
export function getHourPillar(dayPillar: Pillar, hour: number): Pillar {
  const safeHour = Number.isFinite(hour) ? mod(Math.trunc(hour), 24) : 0;
  const dayStemIdx = STEMS.findIndex((s) => s.ko === dayPillar.stem);
  const branchIdx = mod(Math.floor((safeHour + 1) / 2), 12);
  const firstHourStem = mod((dayStemIdx % 5) * 2, 10);
  const stemIdx = mod(firstHourStem + branchIdx, 10);
  return buildPillar(stemIdx, branchIdx);
}

export function countElements(pillars: Pillar[]): Record<ElementKey, number> {
  const counts: Record<ElementKey, number> = {
    wood: 0,
    fire: 0,
    earth: 0,
    metal: 0,
    water: 0,
  };
  for (const p of pillars) {
    counts[p.stemElement] += 1;
    counts[p.branchElement] += 1;
  }
  return counts;
}

export function findDominantAndWeak(
  counts: Record<ElementKey, number>,
  fallbackMain: ElementKey
): { dominant: ElementKey; weak: ElementKey } {
  let dominant = fallbackMain;
  let maxVal = counts[fallbackMain];
  let weak: ElementKey = ELEMENT_ORDER[0];
  let minVal = Infinity;

  for (const k of ELEMENT_ORDER) {
    if (counts[k] > maxVal) {
      maxVal = counts[k];
      dominant = k;
    }
    if (counts[k] < minVal) {
      minVal = counts[k];
      weak = k;
    }
  }
  return { dominant, weak };
}

export function calculateSajuFromBirth(params: {
  year: number;
  month: number;
  day: number;
  hour?: number | null;
  source?: SajuSource;
  birthLabel?: string;
}): SajuProfile {
  const { year, month, day, hour = null, source = 'user_birth', birthLabel } = params;
  const [y, m, d] = sanitizeDateArgs(year, month, day);
  const dayRaw = getDayPillar(y, m, d);
  const yearP = attachTenGods(dayRaw, getYearPillar(y, m, d));
  const monthP = attachTenGods(dayRaw, getMonthPillar(y, m, d));
  const dayP: Pillar = { ...dayRaw, tenGod: TEN_GOD_META.bigyeon };
  const hourP =
    hour !== null && hour !== undefined && Number.isFinite(hour)
      ? attachTenGods(dayRaw, getHourPillar(dayRaw, hour))
      : undefined;

  const pillars = hourP ? [yearP, monthP, dayP, hourP] : [yearP, monthP, dayP];
  const elementCounts = countElements(pillars);
  const { dominant, weak } = findDominantAndWeak(elementCounts, dayP.stemElement);
  const stemInfo = STEMS.find((s) => s.ko === dayP.stem) ?? STEMS[0];
  const domMeta = ELEMENT_META[dominant];

  return {
    year: yearP,
    month: monthP,
    day: dayP,
    hour: hourP,
    dayMaster: dayP,
    elementCounts,
    dominantElement: dominant,
    weakElement: weak,
    archetypeTitle: `${stemInfo.title} · ${domMeta.archetype}`,
    summary: `${dayP.label} 일주(${dayP.animal}띠 기운)로, ${ELEMENT_META[dayP.stemElement].trait}의 기운이 중심을 이룹니다. 전체적으로는 ${domMeta.ko}(${domMeta.hanja}) 기운이 강해 관계에서 ${domMeta.trait.split('·')[0]} 매력이 돋보입니다.`,
    source,
    birthLabel:
      birthLabel ??
      `${y}.${String(m).padStart(2, '0')}.${String(d).padStart(2, '0')}${
        hourP && hour !== null ? ` ${String(mod(Math.trunc(hour), 24)).padStart(2, '0')}시` : ''
      }`,
  };
}

export function isValidSolarDate(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

export function getTodayPillar(date: Date = new Date()): Pillar {
  return getDayPillar(date.getFullYear(), date.getMonth() + 1, date.getDate());
}
