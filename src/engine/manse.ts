/**
 * @file 정통 만세력 4주 8자 · 십신 · 오행 계산 엔진
 * - 오행/십신 성향 문구 수정: ELEMENT_META / TEN_GOD_META
 * - 출생 시각(서머타임·UTC+8:30·진태양시) 및 1899~2101 절입 시각 계산: toBirthMoment / solarTermUtc
 * - 생년월일시 → 사주 프로필 메인 진입점: calculateSajuFromBirth
 */
import type {
  ElementKey,
  Pillar,
  SajuProfile,
  SajuSource,
  TenGodInfo,
  TenGodKey,
  YinYang,
} from '../shared/types';
import { SOLAR_TERM_MINUTES, SOLAR_TERM_NAMES, SOLAR_TERM_START_YEAR } from './solarTerms.generated';

// #region 오행 · 십신 · 천간 · 지지 메타데이터
export const ELEMENT_ORDER: ElementKey[] = ['wood', 'fire', 'earth', 'metal', 'water'];

export const ELEMENT_META: Record<
  ElementKey,
  {
    ko: string;
    hanja: string;
    plainName: string;
    color: string;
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

/** 12지지 지장간(地藏干: 여기·중기·본기 순, 마지막 글자가 본기) */
export const HIDDEN_STEMS: Record<string, string[]> = {
  자: ['임', '계'],
  축: ['계', '신', '기'],
  인: ['무', '병', '갑'],
  묘: ['갑', '을'],
  진: ['을', '계', '무'],
  사: ['무', '경', '병'],
  오: ['병', '기', '정'],
  미: ['정', '을', '기'],
  신: ['무', '임', '경'],
  유: ['경', '신'],
  술: ['신', '정', '무'],
  해: ['무', '갑', '임'],
};

const STEM_BY_KO = new Map(STEMS.map((s) => [s.ko, s]));
// #endregion

// #region 십신 · 지장간 · 신강/신약 계산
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
  const hidden = HIDDEN_STEMS[pillar.branch] ?? [];
  const mainHiddenStem = STEM_BY_KO.get(hidden[hidden.length - 1] ?? '');
  const branchTenGod = mainHiddenStem
    ? calculateTenGod(dayMaster, { stemElement: mainHiddenStem.element, yinYang: mainHiddenStem.yinYang })
    : undefined;
  return {
    ...pillar,
    tenGod: calculateTenGod(dayMaster, pillar),
    branchTenGod,
    hiddenStems: hidden,
  };
}

/**
 * 일간 신강·중화·신약 판정 (월지 득령 + 일지 득지 + 원국 비겁/인성 세력 합산).
 * - 비겁(나와 같은 오행)·인성(나를 생하는 오행)은 일간을 돕는 기운, 나머지는 설기/극하는 기운.
 * - 월지(계절) 본기에 가장 큰 비중(±3), 일지 본기(±2), 나머지 천간·지지(±1).
 */
export function evaluateStrength(
  dayMaster: Pillar,
  pillars: { year: Pillar; month: Pillar; day: Pillar; hour?: Pillar }
): NonNullable<SajuProfile['strength']> {
  const isSupport = (el: ElementKey): boolean => {
    const meIdx = ELEMENT_ORDER.indexOf(dayMaster.stemElement);
    const targetIdx = ELEMENT_ORDER.indexOf(el);
    const diff = mod(targetIdx - meIdx, 5);
    return diff === 0 || diff === 4; // 비겁(0) 또는 인성(4)
  };
  const mainEl = (branch: string): ElementKey => {
    const hidden = HIDDEN_STEMS[branch] ?? [];
    const stem = STEM_BY_KO.get(hidden[hidden.length - 1] ?? '');
    return stem?.element ?? dayMaster.stemElement;
  };

  let score = 0;
  const seasonSupport = isSupport(mainEl(pillars.month.branch));
  score += seasonSupport ? 3 : -3;
  score += isSupport(mainEl(pillars.day.branch)) ? 2 : -2;

  const others = [pillars.year, pillars.month, ...(pillars.hour ? [pillars.hour] : [])];
  for (const p of others) {
    score += isSupport(p.stemElement) ? 1 : -1;
  }
  score += isSupport(mainEl(pillars.year.branch)) ? 1 : -1;
  if (pillars.hour) {
    score += isSupport(mainEl(pillars.hour.branch)) ? 1 : -1;
  }

  const label: '신강' | '중화' | '신약' = score >= 2 ? '신강' : score <= -2 ? '신약' : '중화';
  const summary =
    label === '신강'
      ? seasonSupport
        ? '계절의 기운을 받아 주관과 추진력이 단단한 편이에요.'
        : '원국에 나를 돕는 기운이 많아 자기 페이스가 뚜렷해요.'
      : label === '신약'
        ? '주변 흐름에 섬세하게 반응하고, 나를 받쳐 주는 상대와 시너지가 커요.'
        : '밀어붙이는 힘과 받아들이는 여유가 균형 잡힌 편이에요.';

  return { label, score, seasonSupport, summary };
}

function sanitizeDateArgs(year: number, month: number, day: number): [number, number, number] {
  const safeYear = Number.isFinite(year) ? Math.max(1900, Math.min(2100, Math.trunc(year))) : 2000;
  const safeMonth = Number.isFinite(month) ? Math.max(1, Math.min(12, Math.trunc(month))) : 1;
  const safeDay = Number.isFinite(day) ? Math.max(1, Math.min(31, Math.trunc(day))) : 1;
  return [safeYear, safeMonth, safeDay];
}
// #endregion

// #region 출생 시각 보정 (서머타임 · UTC+8:30 · 진태양시) & 절입 시각
/* ───────── 출생 시각 → 기준 시각 ─────────
 * 입력은 한국 시계 시각(KST)이다. 서머타임(1948–51·1955–60·1987–88)과 UTC+8:30 시기(1954–61)를
 * 브라우저 내장 시간대 데이터(Intl, Asia/Seoul)로 풀어 실제 UTC 순간을 구한다.
 * - 년·월 경계(절입)는 UTC 순간으로 비교한다.
 * - 일·시 기둥은 그날의 '표준시'(서머타임만 제거) 시계로 본다. 서울 경도 보정은 사용자가 고를 때만 한다.
 */
const MINUTE = 60_000;
const SEOUL_OFFSET_CACHE = new Map<number, number>();

/** 주어진 UTC 순간의 서울 UTC 오프셋(분). Intl이 없거나 실패하면 +9:00 */
function seoulOffsetMinutes(utcMs: number): number {
  const key = Math.floor(utcMs / (30 * MINUTE));
  const hit = SEOUL_OFFSET_CACHE.get(key);
  if (hit !== undefined) return hit;
  let offset = 540;
  try {
    const part = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', timeZoneName: 'longOffset' })
      .formatToParts(new Date(utcMs))
      .find((p) => p.type === 'timeZoneName')?.value;
    const m = part?.match(/GMT([+-])(\d{1,2})(?::?(\d{2}))?/);
    if (m) offset = (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0));
  } catch {
    /* Intl 시간대 미지원 환경: KST 고정 */
  }
  SEOUL_OFFSET_CACHE.set(key, offset);
  return offset;
}

export interface BirthMoment {
  /** 실제 출생 순간 (UTC ms) */
  utcMs: number;
  /** 서머타임을 뺀 표준시 기준 날짜·시각 (일주·시주 계산용) */
  std: { year: number; month: number; day: number; hour: number; minute: number };
}

/** 한국 표준시가 +8:30이던 기간 (1954-03-21 0시 ~ 1961-08-10 0시) */
const KST_830_START = Date.UTC(1954, 2, 20, 15, 0);
const KST_830_END = Date.UTC(1961, 7, 9, 15, 30);
/** 서울 경도(동경 127°)의 지방평균태양시 오프셋(분). +9:00 시기에는 표준시보다 32분, +8:30 시기에는 2분 느리다 */
const SEOUL_SOLAR_OFFSET = 127 * 4;

/** 서머타임을 뺀 그 순간의 표준시 오프셋(분) */
function standardOffsetMinutes(utcMs: number, year: number): number {
  if (utcMs >= KST_830_START && utcMs < KST_830_END) return 510;
  // 그해 1월에는 서머타임이 없으므로 1월 오프셋이 표준시다. 연중에 표준시가 돌아온 1961년만 예외
  return year === 1961 ? 540 : seoulOffsetMinutes(Date.UTC(year, 0, 15, 3));
}

/** 한국 시계 시각 → 출생 순간. 시간을 모르면 정오로 가정한다. solarTimeCorrection=true이면 일주·시주를 서울 지방평균태양시로 본다. */
export function toBirthMoment(
  year: number,
  month: number,
  day: number,
  hour = 12,
  minute = 0,
  solarTimeCorrection = false
): BirthMoment {
  const [y, m, d] = sanitizeDateArgs(year, month, day);
  const h = Number.isFinite(hour) ? Math.max(0, Math.min(23, Math.trunc(hour))) : 12;
  const mi = Number.isFinite(minute) ? Math.max(0, Math.min(59, Math.trunc(minute))) : 0;
  const wallMs = Date.UTC(y, m - 1, d, h, mi);
  // 오프셋은 순간에 따라 달라지므로 두 번 맞춘다 (서머타임 전환 시각 대응)
  let utcMs = wallMs - 540 * MINUTE;
  for (let i = 0; i < 2; i++) utcMs = wallMs - seoulOffsetMinutes(utcMs) * MINUTE;
  const offset = solarTimeCorrection ? SEOUL_SOLAR_OFFSET : standardOffsetMinutes(utcMs, y);
  const std = new Date(utcMs + offset * MINUTE);
  return {
    utcMs,
    std: {
      year: std.getUTCFullYear(),
      month: std.getUTCMonth() + 1,
      day: std.getUTCDate(),
      hour: std.getUTCHours(),
      minute: std.getUTCMinutes(),
    },
  };
}

/* ───────── 절입(節入) ───────── */

/** 해당 연도 i번째 절(0=소한 … 11=대설)의 절입 순간 (UTC ms). 표 범위 밖이면 고정일 근사 */
export function solarTermUtc(year: number, index: number): number {
  const row = SOLAR_TERM_MINUTES[year - SOLAR_TERM_START_YEAR];
  if (row) return Date.UTC(year, 0, 1) + row[index] * MINUTE;
  const fallbackDays = [6, 4, 6, 5, 6, 6, 7, 8, 8, 8, 7, 7];
  return Date.UTC(year, index, fallbackDays[index]) - 540 * MINUTE;
}

/** 출생 순간 직전의 절: 그 절의 연도·인덱스 */
function lastTermBefore(utcMs: number, year: number): { year: number; index: number } {
  for (let yy = year; yy >= year - 1; yy--) {
    for (let i = 11; i >= 0; i--) {
      if (solarTermUtc(yy, i) <= utcMs) return { year: yy, index: i };
    }
  }
  return { year: year - 1, index: 11 };
}

/** 절입 당일인데 시간을 모르면, 시간에 따라 월주(입춘이면 년주까지)가 바뀔 수 있다 */
export function solarTermOnDate(year: number, month: number, day: number): string | null {
  const [y, m, d] = sanitizeDateArgs(year, month, day);
  for (let i = 0; i < 12; i++) {
    const utc = solarTermUtc(y, i);
    const t = new Date(utc + seoulOffsetMinutes(utc) * MINUTE);
    if (t.getUTCMonth() + 1 === m && t.getUTCDate() === d) return SOLAR_TERM_NAMES[i];
  }
  return null;
}
// #endregion

// #region 4주 8자 산출 & KST 오늘의 일진
/* ───────── 네 기둥 ───────── */

function dayIndexFromDate(y: number, m: number, d: number): number {
  return Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(1900, 0, 1)) / 86_400_000);
}

/** 일주: 1900-01-01 = 갑술일 기준 (JDN 공식으로 독립 검증). 날짜만 받는다 */
export function getDayPillar(year: number, month: number, day: number): Pillar {
  const [y, m, d] = sanitizeDateArgs(year, month, day);
  const n = dayIndexFromDate(y, m, d);
  return buildPillar(mod(n, 10), mod(10 + n, 12));
}

/** 년주: 입춘 절입 순간 이전이면 전년도 */
export function getYearPillar(year: number, month: number, day: number, hour = 12, minute = 0): Pillar {
  const { utcMs } = toBirthMoment(year, month, day, hour, minute);
  const [y] = sanitizeDateArgs(year, month, day);
  const effectiveYear = utcMs >= solarTermUtc(y, 1) ? y : y - 1;
  return buildPillar(mod(effectiveYear - 4, 10), mod(effectiveYear - 4, 12));
}

/** 월주: 직전 절로 월지를 정하고(소한=축 … 대설=자), 월간은 년간 기준 월두법(갑기년 병인월) */
export function getMonthPillar(year: number, month: number, day: number, hour = 12, minute = 0): Pillar {
  const { utcMs } = toBirthMoment(year, month, day, hour, minute);
  const [y] = sanitizeDateArgs(year, month, day);
  const term = lastTermBefore(utcMs, y);
  const branchIdx = (term.index + 1) % 12;
  const yearPillar = getYearPillar(year, month, day, hour, minute);
  const yearStemIdx = STEMS.findIndex((s) => s.ko === yearPillar.stem);
  const monthOrder = mod(branchIdx - 2, 12); // 인월 = 0
  const stemIdx = mod((yearStemIdx % 5) * 2 + 2 + monthOrder, 10);
  return buildPillar(stemIdx, branchIdx);
}

/**
 * 시주: 지지 = ⌊(시+1)/2⌋ (23시·0시 = 자시). 시간은 그 시각이 속한 날의 일간 기준 시두법(갑기일 갑자시).
 * 23시대는 다음 날로 넘어간 일주를 넘겨야 한다(정자시 통설) — calculateSajuFromBirth가 처리한다.
 */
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

/**
 * 가장 강한·약한 오행. 강한 쪽 동점은 일간 오행 우선.
 * 약한 쪽 동점(3기둥에선 0개 오행이 여럿인 경우가 흔함)은 일간을 생해주는 오행(인성)을 먼저,
 * 그다음 일간에서 가까운 상생 순서로 고른다 — 예전엔 늘 '목'이 뽑히는 편향이 있었다.
 */
export function findDominantAndWeak(
  counts: Record<ElementKey, number>,
  fallbackMain: ElementKey
): { dominant: ElementKey; weak: ElementKey } {
  let dominant = fallbackMain;
  let maxVal = counts[fallbackMain];
  for (const k of ELEMENT_ORDER) {
    if (counts[k] > maxVal) {
      maxVal = counts[k];
      dominant = k;
    }
  }
  const minVal = Math.min(...ELEMENT_ORDER.map((k) => counts[k]));
  const mainIdx = ELEMENT_ORDER.indexOf(fallbackMain);
  // 인성(일간을 생함) → 일간 → 식상 → 재성 → 관성 순서
  const preference = [4, 0, 1, 2, 3].map((off) => ELEMENT_ORDER[mod(mainIdx + off, 5)]);
  const weak = preference.find((k) => counts[k] === minVal) ?? ELEMENT_ORDER[0];
  return { dominant, weak };
}

export function calculateSajuFromBirth(params: {
  year: number;
  month: number;
  day: number;
  hour?: number | null;
  /** 분 (선택, 절입·자시 경계 정밀도용) */
  minute?: number;
  /** 서울 경도(동경 127°) 진태양시 보정(−32분) 적용 여부 */
  solarTimeCorrection?: boolean;
  source?: SajuSource;
  birthLabel?: string;
}): SajuProfile {
  const {
    year,
    month,
    day,
    hour = null,
    minute = 0,
    solarTimeCorrection = false,
    source = 'user_birth',
    birthLabel,
  } = params;
  const [y, m, d] = sanitizeDateArgs(year, month, day);
  const hasHour = hour !== null && hour !== undefined && Number.isFinite(hour);
  const moment = toBirthMoment(
    y,
    m,
    d,
    hasHour ? (hour as number) : 12,
    hasHour ? minute : 0,
    hasHour && solarTimeCorrection
  );
  const { std } = moment;
  // 일주: 표준시 날짜 기준, 23시대는 다음 날 일주 (자시부터 새 날 — 국내 만세력 기본값)
  const dayDate = new Date(Date.UTC(std.year, std.month - 1, std.day + (hasHour && std.hour >= 23 ? 1 : 0)));
  const dayRaw = getDayPillar(dayDate.getUTCFullYear(), dayDate.getUTCMonth() + 1, dayDate.getUTCDate());
  const clockHour = hasHour ? (hour as number) : 12;
  const clockMinute = hasHour ? minute : 0;
  const yearP = attachTenGods(dayRaw, getYearPillar(y, m, d, clockHour, clockMinute));
  const monthP = attachTenGods(dayRaw, getMonthPillar(y, m, d, clockHour, clockMinute));
  const dayWithHidden = attachTenGods(dayRaw, dayRaw);
  const dayP: Pillar = { ...dayWithHidden, tenGod: TEN_GOD_META.bigyeon };
  const hourP = hasHour ? attachTenGods(dayRaw, getHourPillar(dayRaw, std.hour)) : undefined;
  const termDay = hasHour ? null : solarTermOnDate(y, m, d);

  const pillars = hourP ? [yearP, monthP, dayP, hourP] : [yearP, monthP, dayP];
  const elementCounts = countElements(pillars);
  const { dominant, weak } = findDominantAndWeak(elementCounts, dayP.stemElement);
  const strength = evaluateStrength(dayP, { year: yearP, month: monthP, day: dayP, hour: hourP });
  const stemInfo = STEMS.find((s) => s.ko === dayP.stem) ?? STEMS[0];
  const dayMeta = ELEMENT_META[dayP.stemElement];
  const domMeta = ELEMENT_META[dominant];
  const timeSuffix =
    hourP && hour !== null
      ? ` ${String(mod(Math.trunc(hour), 24)).padStart(2, '0')}:${String(Math.max(0, Math.min(59, Math.trunc(minute)))).padStart(2, '0')}${solarTimeCorrection ? ' (진태양시)' : ''}`
      : '';

  return {
    year: yearP,
    month: monthP,
    day: dayP,
    hour: hourP,
    dayMaster: dayP,
    elementCounts,
    dominantElement: dominant,
    weakElement: weak,
    strength,
    archetypeTitle: `${stemInfo.title} · ${domMeta.archetype}`,
    summary: `${stemInfo.title} 성향을 타고났어요. ${domMeta.detailDesc}`,
    personalityTags: dayMeta.tags,
    bestMatchDesc: dayMeta.bestMatch,
    dopamineMatchDesc: dayMeta.dopamineMatch,
    source,
    solarTermNotice: termDay
      ? `${termDay} 당일 출생이라 태어난 시간에 따라 ${termDay === '입춘' ? '년주·월주' : '월주'}가 달라질 수 있어요. 시간을 입력하면 정확해져요.`
      : undefined,
    birthLabel: birthLabel ?? `${y}.${String(m).padStart(2, '0')}.${String(d).padStart(2, '0')}${timeSuffix}`,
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

/** 오늘의 일진: 기기 시간대와 무관하게 한국 날짜 기준 */
/** 한국(서울) 기준 날짜. 기기 시간대와 상관없이 일진·날짜 표시를 맞춘다 */
export function seoulDate(date: Date = new Date()): { year: number; month: number; day: number } {
  const seoul = new Date(date.getTime() + seoulOffsetMinutes(date.getTime()) * MINUTE);
  return { year: seoul.getUTCFullYear(), month: seoul.getUTCMonth() + 1, day: seoul.getUTCDate() };
}

export function getTodayPillar(date: Date = new Date()): Pillar {
  const { year, month, day } = seoulDate(date);
  return getDayPillar(year, month, day);
}
// #endregion
