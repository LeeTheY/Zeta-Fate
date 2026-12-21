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
  /** 예: "갑자(甲子)" */
  label: string;
  /** 예: "갑목" */
  dayMasterLabel: string;
  /** 일간 기준 천간 십신 */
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
  source: SajuSource;
  matchedKeywords?: string[];
  birthLabel?: string;
}

export interface UserBirthInput {
  name: string;
  year: number;
  month: number;
  day: number;
  /** 0~23시, 모르면 null */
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

export interface CompatibilityResult {
  score: number;
  grade: string;
  headline: string;
  relationType: string;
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
  chemistryPoints: string[];
  cautionPoints: string[];
  tips: string[];
  qaItems: CompatibilityQA[];
  /** 다인 플롯 캐릭터×캐릭터 비교 시 유저 개입 지시문 */
  trianglePrompt?: string;
}

export interface ChatPromptSuggestion {
  tone: 'sweet' | 'tension' | 'twist';
  label: string;
  tag: string;
  text: string;
}

export interface FateCard {
  id: string;
  title: string;
  subtitle: string;
  omen: string;
  element: ElementKey;
  hiddenPrompt: string;
}

export interface DailyFortuneResult {
  dateLabel: string;
  todayPillar: Pillar;
  relationKeyword: string;
  loveScore: number;
  talkScore: number;
  twistScore: number;
  summary: string;
  luckyColor: { name: string; hex: string };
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
