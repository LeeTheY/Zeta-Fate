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
    plainName: string;
    color: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    trait: string;
    archetype: string;
    detailDesc: string;
    chatTip: string;
    tags: string[];
    bestMatch: string;
    dopamineMatch: string;
  }
> = {
  wood: {
    ko: '목',
    hanja: '木',
    plainName: '다정 · 성장형',
    color: '#34D399',
    bgClass: 'bg-[#34D399]/10',
    textClass: 'text-[#34D399]',
    borderClass: 'border-[#34D399]/25',
    trait: '다정함·호기심·추진력',
    archetype: '다정한 시작을 여는 사람',
    detailDesc: '처음 보는 사람에게도 먼저 말을 걸고 분위기를 편하게 풀어주는 성향이에요.',
    chatTip: '거창한 이벤트보다 소소한 안부나 같이 밥 먹자는 일상 대화가 제일 잘 먹혀요.',
    tags: ['다정한 배려', '솔직한 호기심', '은근한 고집'],
    bestMatch: '내 텐션을 맞춰주는 직진·열정형(화) 또는 조용히 챙겨주는 신비형(수)',
    dopamineMatch: '차갑게 선을 그어 승부욕을 자극하는 냉철·원칙형(금)',
  },
  fire: {
    ko: '화',
    hanja: '火',
    plainName: '솔직 · 직진형',
    color: '#FB7185',
    bgClass: 'bg-[#FB7185]/10',
    textClass: 'text-[#FB7185]',
    borderClass: 'border-[#FB7185]/25',
    trait: '직진·열정·확실한 호불호',
    archetype: '좋으면 숨기지 못하는 직진파',
    detailDesc: '마음이 가면 표정부터 티가 나고, 애매하게 재는 것보다 확실한 표현을 좋아해요.',
    chatTip: '빙빙 돌려 떠보지 말고 칭찬이든 서운함이든 바로 직구로 말할 때 반응이 커요.',
    tags: ['숨김없는 직진', '빠른 감정 몰입', '뒤끝 없는 성격'],
    bestMatch: '내 감정을 묵직하게 받아주는 안정·포용형(토) 또는 다정형(목)',
    dopamineMatch: '속을 알 수 없어 자꾸 신경 쓰이게 만드는 심연·계략형(수)',
  },
  earth: {
    ko: '토',
    hanja: '土',
    plainName: '안정 · 포용형',
    color: '#FBBF24',
    bgClass: 'bg-[#FBBF24]/10',
    textClass: 'text-[#FBBF24]',
    borderClass: 'border-[#FBBF24]/25',
    trait: '신뢰·포용·느긋한 중심',
    archetype: '끝까지 내 편이 되어주는 버팀목',
    detailDesc: '쉽게 흔들리지 않고 한 번 내 사람이라 생각하면 묵묵히 끝까지 챙기는 성향이에요.',
    chatTip: '가벼운 장난보다는 말 못 한 고민을 털어놓으며 의지할 때 마음이 확 열려요.',
    tags: ['든든한 내 편', '신중한 시작', '깊고 긴 여운'],
    bestMatch: '솔직하게 다가와 웃게 만드는 직진형(화) 또는 단단한 원칙형(금)',
    dopamineMatch: '어디로 튈지 몰라 자꾸 챙겨주고 싶어지는 자유분방 성장형(목)',
  },
  metal: {
    ko: '금',
    hanja: '金',
    plainName: '냉철 · 원칙형',
    color: '#CBD5E1',
    bgClass: 'bg-[#CBD5E1]/10',
    textClass: 'text-[#E2E8F0]',
    borderClass: 'border-[#CBD5E1]/25',
    trait: '결단·원칙·절제된 다정함',
    archetype: '차갑지만 내 사람에겐 약한 원칙파',
    detailDesc: '겉으로는 선이 분명하고 빈틈없어 보이지만, 인정한 상대에게는 누구보다 진심이에요.',
    chatTip: '무조건 맞춰주기보다 내 기준을 또박또박 말할 때 오히려 흥미와 신뢰를 느껴요.',
    tags: ['분명한 선 긋기', '내 사람 한정 다정', '자존심과 의리'],
    bestMatch: '편안하게 품어주는 안정형(토) 또는 속 깊은 대화가 통하는 신비형(수)',
    dopamineMatch: '철벽을 겁 없이 허물고 들어오는 뜨거운 직진형(화)',
  },
  water: {
    ko: '수',
    hanja: '水',
    plainName: '섬세 · 심연형',
    color: '#38BDF8',
    bgClass: 'bg-[#38BDF8]/10',
    textClass: 'text-[#38BDF8]',
    borderClass: 'border-[#38BDF8]/25',
    trait: '통찰·신비·깊은 속마음',
    archetype: '말하지 않은 감정까지 읽는 관찰자',
    detailDesc: '겉으로는 유연하고 조용해 보여도 속으로는 상대의 사소한 변화까지 다 읽고 있어요.',
    chatTip: '억지로 텐션을 높이기보다 단둘이 있을 때 조용히 진짜 속내를 물어봐 주세요.',
    tags: ['깊은 눈치와 공감', '밤에 강해지는 감성', '비밀 공유 선호'],
    bestMatch: '내 속도를 기다려주는 다정형(목) 또는 깔끔하게 중심을 잡아주는 원칙형(금)',
    dopamineMatch: '내 계산을 자꾸 벗어나 흔들어 놓는 불꽃 직진형(화)',
  },
};

export const TEN_GOD_META: Record<TenGodKey, TenGodInfo> = {
  bigyeon: {
    key: 'bigyeon',
    name: '비견',
    hanja: '比肩',
    roleTitle: '결이 닮은 단짝',
    shortDesc: '말하지 않아도 생각과 속도가 비슷한 사이',
    relationshipVibe: '편한 친구 같다가도 자존심이 걸리면 둘 다 한 발도 안 물러서요.',
  },
  geopjae: {
    key: 'geopjae',
    name: '겁재',
    hanja: '劫財',
    roleTitle: '신경 쓰이는 라이벌',
    shortDesc: '닮은 듯 달라 묘한 경쟁심과 끌림이 생기는 사이',
    relationshipVibe: '지기 싫어 티격태격하다가 어느새 서로 제일 의식하게 돼요.',
  },
  siksin: {
    key: 'siksin',
    name: '식신',
    hanja: '食神',
    roleTitle: '무장해제시키는 힐러',
    shortDesc: '옆에 있으면 긴장이 풀리고 챙겨주고 싶어지는 사이',
    relationshipVibe: '억지로 꾸미지 않아도 대화가 술술 이어지고 마음이 놓여요.',
  },
  sanggwan: {
    key: 'sanggwan',
    name: '상관',
    hanja: '傷官',
    roleTitle: '예측 불가 도파민',
    shortDesc: '평소 내 리듬을 깨고 감정을 크게 흔드는 사이',
    relationshipVibe: '어디로 튈지 모르는 티키타카 때문에 지루할 틈이 없어요.',
  },
  pyeonjae: {
    key: 'pyeonjae',
    name: '편재',
    hanja: '偏財',
    roleTitle: '호기심을 자극하는 타깃',
    shortDesc: '내가 먼저 다가가 말을 걸고 싶어지는 사이',
    relationshipVibe: '가볍게 시작된 장난과 밀당이 빠르게 설렘으로 번져요.',
  },
  jeongjae: {
    key: 'jeongjae',
    name: '정재',
    hanja: '正財',
    roleTitle: '오래 아끼고 싶은 사람',
    shortDesc: '시간이 갈수록 믿음과 애착이 단단해지는 사이',
    relationshipVibe: '화려한 밀당보다 서로 일상 깊숙이 스며드는 순애 흐름이에요.',
  },
  pyeongwan: {
    key: 'pyeongwan',
    name: '편관',
    hanja: '偏官',
    roleTitle: '위험해서 더 끌리는 상대',
    shortDesc: '강한 존재감과 긴장감으로 시선을 뺏는 사이',
    relationshipVibe: '휘말리면 피곤할 걸 알면서도 눈을 떼기 어려운 텐션이에요.',
  },
  jeonggwan: {
    key: 'jeonggwan',
    name: '정관',
    hanja: '正官',
    roleTitle: '선명한 기준의 리더',
    shortDesc: '예의 바른 거리감 속에서 은근한 설렘이 자라는 사이',
    relationshipVibe: '반듯하던 상대가 내 앞에서만 흐트러질 때 매력이 터져요.',
  },
  pyeonin: {
    key: 'pyeonin',
    name: '편인',
    hanja: '偏印',
    roleTitle: '속내를 꿰뚫는 공범',
    shortDesc: '남들은 모르는 내 이면까지 알아채는 미스터리한 사이',
    relationshipVibe: '둘만 아는 비밀이나 밤 대화가 쌓일수록 급격히 가까워져요.',
  },
  jeongin: {
    key: 'jeongin',
    name: '정인',
    hanja: '正印',
    roleTitle: '무조건 내 편인 안식처',
    shortDesc: '어떤 모습을 보여도 따뜻하게 받아주는 사이',
    relationshipVibe: '지쳤을 때 가장 먼저 생각나고 기대고 싶어지는 관계예요.',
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
  { ko: '갑', hanja: '甲', element: 'wood', yinYang: 'yang', title: '곧게 뻗은 큰 나무' },
  { ko: '을', hanja: '乙', element: 'wood', yinYang: 'yin', title: '유연하고 끈기 있는 풀꽃' },
  { ko: '병', hanja: '丙', element: 'fire', yinYang: 'yang', title: '숨김없이 밝은 태양' },
  { ko: '정', hanja: '丁', element: 'fire', yinYang: 'yin', title: '밤을 데우는 은은한 불빛' },
  { ko: '무', hanja: '戊', element: 'earth', yinYang: 'yang', title: '묵직하고 든든한 산' },
  { ko: '기', hanja: '己', element: 'earth', yinYang: 'yin', title: '다정하게 품어주는 대지' },
  { ko: '경', hanja: '庚', element: 'metal', yinYang: 'yang', title: '단단하고 선명한 강철' },
  { ko: '신', hanja: '辛', element: 'metal', yinYang: 'yin', title: '섬세하게 다듬어진 보석' },
  { ko: '임', hanja: '壬', element: 'water', yinYang: 'yang', title: '깊이를 알 수 없는 바다' },
  { ko: '계', hanja: '癸', element: 'water', yinYang: 'yin', title: '조용히 스며드는 단비' },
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

export function calculateTenGod(
  me: { stemElement: ElementKey; yinYang: YinYang },
  target: { stemElement: ElementKey; yinYang: YinYang }
): TenGodInfo {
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

export function getDayPillar(year: number, month: number, day: number): Pillar {
  const [y, m, d] = sanitizeDateArgs(year, month, day);
  const baseUtc = Date.UTC(1900, 0, 1);
  const targetUtc = Date.UTC(y, m - 1, d);
  const diffDays = Math.floor((targetUtc - baseUtc) / 86_400_000);
  return buildPillar(mod(0 + diffDays, 10), mod(10 + diffDays, 12));
}

export function getYearPillar(year: number, month: number, day: number): Pillar {
  const [y, m, d] = sanitizeDateArgs(year, month, day);
  const effectiveYear = m < 2 || (m === 2 && d < 4) ? y - 1 : y;
  return buildPillar(mod(effectiveYear - 4, 10), mod(effectiveYear - 4, 12));
}

export function getMonthPillar(year: number, month: number, day: number): Pillar {
  const [y, m, d] = sanitizeDateArgs(year, month, day);
  const yearPillar = getYearPillar(y, m, d);
  const yearStemIdx = STEMS.findIndex((s) => s.ko === yearPillar.stem);
  const solarTermDays = [6, 4, 6, 5, 6, 6, 7, 8, 8, 8, 7, 7];
  let lunarMonthOrder = m - 1;
  if (d < solarTermDays[m - 1]) lunarMonthOrder -= 1;
  if (lunarMonthOrder <= 0) lunarMonthOrder += 12;
  const branchIdx = mod(lunarMonthOrder + 1, 12);
  const firstMonthStem = mod((yearStemIdx % 5) * 2 + 2, 10);
  const stemIdx = mod(firstMonthStem + (lunarMonthOrder - 1), 10);
  return buildPillar(stemIdx, branchIdx);
}

export function getHourPillar(dayPillar: Pillar, hour: number): Pillar {
  const safeHour = Number.isFinite(hour) ? mod(Math.trunc(hour), 24) : 0;
  const dayStemIdx = STEMS.findIndex((s) => s.ko === dayPillar.stem);
  const branchIdx = mod(Math.floor((safeHour + 1) / 2), 12);
  const firstHourStem = mod((dayStemIdx % 5) * 2, 10);
  return buildPillar(mod(firstHourStem + branchIdx, 10), branchIdx);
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
  const dayMeta = ELEMENT_META[dayP.stemElement];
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
    summary: `${stemInfo.title} 성향을 타고났어요. ${domMeta.detailDesc}`,
    personalityTags: dayMeta.tags,
    bestMatchDesc: dayMeta.bestMatch,
    dopamineMatchDesc: dayMeta.dopamineMatch,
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
