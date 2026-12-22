export type ElementKey = 'wood' | 'fire' | 'earth' | 'metal' | 'water';
export type YinYang = 'yang' | 'yin';

export type TenGodKey =
  | 'bigyeon'
  | 'geopjae'
  | 'siksin'
  | 'sanggwan'
  | 'pyeonjae'
  | 'jeongjae'
  | 'pyeongwan'
  | 'jeonggwan'
  | 'pyeonin'
  | 'jeongin';

export interface TenGodInfo {
  key: TenGodKey;
  name: string;
  hanja: string;
  roleTitle: string;
  shortDesc: string;
  relationshipVibe: string;
}

export interface Pillar {
  stem: string;
  branch: string;
  stemHanja: string;
  branchHanja: string;
  stemElement: ElementKey;
  branchElement: ElementKey;
  yinYang: YinYang;
  animal: string;
  label: string;
  dayMasterLabel: string;
  tenGod?: TenGodInfo;
}

export type SajuSource = 'user_birth' | 'profile_birth' | 'trait_inferred' | 'user_override';

export interface SajuProfile {
  year: Pillar;
  month: Pillar;
  day: Pillar;
  hour?: Pillar;
  dayMaster: Pillar;
  elementCounts: Record<ElementKey, number>;
  dominantElement: ElementKey;
  weakElement: ElementKey;
  archetypeTitle: string;
  summary: string;
  personalityTags: string[];
  bestMatchDesc: string;
  dopamineMatchDesc: string;
  source: SajuSource;
  matchedKeywords?: string[];
  birthLabel?: string;
  /** 시간 없이 절입 당일 출생: 시간에 따라 기둥이 바뀔 수 있다는 안내 */
  solarTermNotice?: string;
}

export interface UserBirthInput {
  name: string;
  year: number;
  month: number;
  day: number;
  hour: number | null;
}

export interface ParsedBirth {
  year?: number;
  month: number;
  day: number;
}

export interface ExtractedCharacter {
  id: string;
  name: string;
  description: string;
  imageUrl?: string;
  parsedBirth?: ParsedBirth;
  parsedAge?: number;
}

export interface ZetaPlotContext {
  plotId: string;
  title: string;
  summary: string;
  imageUrl?: string;
  url: string;
  pageType: 'plot' | 'room' | 'other';
  characters: ExtractedCharacter[];
  extractedAt: number;
  isDemo?: boolean;
  /** 데모 전환 칩에 쓰는 짧은 이름 */
  shortLabel?: string;
}

export type ElementFlowType =
  | 'a_generates_b'
  | 'b_generates_a'
  | 'a_controls_b'
  | 'b_controls_a'
  | 'same_element';

export interface CompatibilityQA {
  id: string;
  question: string;
  answer: string;
}

export interface ScoreBreakdownItem {
  label: string;
  delta: number;
  reason: string;
}

export interface CompatibilityResult {
  score: number;
  grade: string;
  headline: string;
  relationType: string;
  plainRelationType: string;
  elementSynergy: string;
  flowType: ElementFlowType;
  tenGodToPartner: TenGodInfo;
  tenGodToSelf: TenGodInfo;
  subScores: {
    romance: number;
    communication: number;
    tension: number;
    longevity: number;
  };
  scoreBreakdown: ScoreBreakdownItem[];
  chemistryPoints: string[];
  cautionPoints: string[];
  tips: string[];
  qaItems: CompatibilityQA[];
  trianglePrompt?: string;
}

export interface ScenarioScene {
  narration: string;
  speech: string;
}

export interface ChatPromptSuggestion {
  tone: 'sweet' | 'tension' | 'twist';
  label: string;
  tag: string;
  text: string;
  scenes: ScenarioScene[];
}

export interface FateCard {
  id: string;
  title: string;
  subtitle: string;
  omen: string;
  element: ElementKey;
  hiddenPrompt: string;
}

export interface DailyReason {
  text: string;
  tone: 'plus' | 'minus' | 'neutral';
}

/** 오늘의 운세(일운): 오늘 일진을 내 일주·캐릭터 일주에 대 본 결과 */
export interface DailyLuck {
  /** 오늘 일간이 내 일간에게 무슨 십신인지 (예: 식신) */
  myTenGod: string;
  myTitle: string;
  myDesc: string;
  /** 오늘 일간이 캐릭터 일간에게 무슨 십신인지 */
  charTenGod: string;
  charMood: string;
  relationTitle: string;
  relationDesc: string;
  reasons: DailyReason[];
  scores: { love: number; talk: number; twist: number; temp: number };
  luckyElement: ElementKey;
  good: [string, string];
  avoid: string;
  /** 캐릭터 일주가 생일이 아닌 설정 기반 추정이면 true */
  estimated: boolean;
}

export interface DailyFortuneResult {
  luck: DailyLuck;
  dateLabel: string;
  todayPillar: Pillar;
  relationKeyword: string;
  conditionTemp: number;
  loveScore: number;
  talkScore: number;
  twistScore: number;
  summary: string;
  luckyColor: { name: string; hex: string };
  goodKeywords: string[];
  luckyKeyword: string;
  avoidAction: string;
  prompts: ChatPromptSuggestion[];
  fateCards: FateCard[];
}

export interface HistoryEntry {
  key: string;
  plotId: string;
  plotTitle: string;
  characterId: string;
  characterName: string;
  imageUrl?: string;
  url: string;
  score: number;
  grade: string;
  characterElement: ElementKey;
  characterDayLabel: string;
  source: SajuSource;
  updatedAt: number;
}

export interface CharacterBirthOverride {
  year: number;
  month: number;
  day: number;
}
