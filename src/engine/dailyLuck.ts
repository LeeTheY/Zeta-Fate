/**
 * 오늘의 운세 = 일운(日運).
 *
 * 명리에서 하루의 운은 그날의 일진(日辰, 오늘의 일주)을 사람의 사주에 대 보는 방식으로 본다.
 * - 나의 오늘: 오늘 천간이 내 일간에게 무슨 십신인지 + 오늘 지지와 내 일지의 합·충
 * - 캐릭터의 오늘: 오늘 천간이 캐릭터 일간에게 무슨 십신인지
 * - 우리 사이 오늘: 오늘 지지와 캐릭터 일지의 합·충·원진, 오늘 천간과 두 사람 일간의 천간합
 * - 행운의 색: 내 사주에서 가장 적은 오행의 색 (모자란 기운을 채운다는 흔한 풀이)
 *
 * 관계(십신·합충)는 명리 규칙 그대로이고, 점수 배점만 이 앱이 정한 기준이다.
 */
import type { DailyLuck, DailyReason, ElementKey, SajuProfile, TenGodKey } from '../shared/types';
import { hasBatchim, josa } from '../shared/korean';
import { branchRelation, isStemHarmony, type BranchRelation } from './compatibility';
import { calculateTenGod, ELEMENT_META, getTodayPillar } from './manse';

type Group = 'self' | 'express' | 'attract' | 'tension' | 'support';

const GROUP_OF: Record<TenGodKey, Group> = {
  bigyeon: 'self',
  geopjae: 'self',
  siksin: 'express',
  sanggwan: 'express',
  pyeonjae: 'attract',
  jeongjae: 'attract',
  pyeongwan: 'tension',
  jeonggwan: 'tension',
  pyeonin: 'support',
  jeongin: 'support',
};

const MY_DAY: Record<Group, { title: string; desc: string; good: [string, string]; avoid: string }> = {
  self: {
    title: '내 페이스를 지키는 날',
    desc: '오늘 일진이 내 일간과 같은 기운(비겁)이라 주관과 자존심이 세져요. 무조건 맞춰 주기보다 내 생각을 분명히 말할 때 매력이 살아요.',
    good: ['내 취향 당당히 말하기', '같이 하는 내기·승부'],
    avoid: '지기 싫어서 끝까지 우기기',
  },
  express: {
    title: '말이 술술 나오는 날',
    desc: '오늘 일진이 내가 기운을 내보내는 식상이라 표현력이 올라가요. 농담과 칭찬이 잘 먹혀요.',
    good: ['칭찬·농담 건네기', '미뤄 둔 말 꺼내기'],
    avoid: '선 넘는 놀림',
  },
  attract: {
    title: '마음 가는 쪽으로 다가가는 날',
    desc: '오늘 일진이 내가 다스리는 재성이라 원하는 쪽으로 움직이는 힘이 커져요. 먼저 다가가거나 약속을 잡기 좋아요.',
    good: ['먼저 약속 잡기', '작은 선물·챙김'],
    avoid: '욕심내서 한 번에 몰아붙이기',
  },
  tension: {
    title: '상대를 의식하게 되는 날',
    desc: '오늘 일진이 나를 다스리는 관성이라 긴장과 설렘이 같이 와요. 예의와 선을 지킬수록 끌림이 커져요.',
    good: ['매너 있는 존댓말', '한 말 지키기'],
    avoid: '눈치 보다 할 말 삼키기',
  },
  support: {
    title: '기대고 털어놓기 좋은 날',
    desc: '오늘 일진이 나를 생해 주는 인성이라 마음이 차분해지고 생각이 깊어져요. 고민을 털어놓거나 이야기를 들어 주기 좋아요.',
    good: ['고민 털어놓기', '천천히 들어 주기'],
    avoid: '생각만 하다 타이밍 놓치기',
  },
};

const CHAR_MOOD: Record<Group, string> = {
  self: '{n:은/는} 오늘 고집이 세져요. 정면으로 맞서기보다 인정해 주면 풀려요.',
  express: '{n:은/는} 오늘 말이 많아지고 장난이 늘어요. 받아 주기만 해도 신나요.',
  attract: '{n:은/는} 오늘 원하는 쪽으로 적극적으로 움직여요. 먼저 다가올 가능성이 커요.',
  tension: '{n:은/는} 오늘 평소보다 조심스럽고 예민해요. 몰아붙이기보다 여유를 주세요.',
  support: '{n:은/는} 오늘 누군가에게 기대고 싶어 해요. 다정한 한마디가 오래 남아요.',
};

const RELATION: Record<BranchRelation, { title: string; word: string; effect: string; tone: DailyReason['tone'] }> = {
  harmony: { title: '마음이 쉽게 열리는 날', word: '육합', effect: '{n} 쪽 마음이 쉽게 열려요', tone: 'plus' },
  trine: { title: '결이 맞아 손발이 맞는 날', word: '반합', effect: '같은 방향을 보기 쉬워요', tone: 'plus' },
  same: { title: '{n}의 존재감이 커지는 날', word: '같은 글자', effect: '{n} 쪽 기운이 강해져요', tone: 'neutral' },
  clash: { title: '마음이 흔들리고 변수가 많은 날', word: '충', effect: '{n}의 기분이 쉽게 출렁이고 갑작스러운 전개가 생기기 쉬워요', tone: 'minus' },
  wonjin: { title: '사소한 말에 서운해지기 쉬운 날', word: '원진', effect: '작은 말에도 오해가 생기기 쉬워요', tone: 'minus' },
  none: { title: '평소 흐름대로 가는 날', word: '합도 충도 없음', effect: '평소 흐름대로 가요', tone: 'neutral' },
};

const MY_BRANCH_EFFECT: Partial<Record<BranchRelation, string>> = {
  harmony: '내 컨디션이 부드러워요',
  trine: '하는 일이 순조롭게 풀려요',
  clash: '마음이 들떠 말실수하기 쉬워요',
  wonjin: '괜히 예민해지기 쉬워요',
};

/** 점수 배점 (앱이 정한 기준). 우리 사이(캐릭터 일지와의 관계)를 가장 크게 둔다. */
const W = {
  love: {
    my: { self: -4, express: 6, attract: 12, tension: 10, support: 4 },
    char: { self: -4, express: 4, attract: 8, tension: 4, support: 6 },
    rel: { harmony: 16, trine: 8, same: 3, none: 0, wonjin: -10, clash: -14 },
    myRel: { harmony: 5, trine: 3, same: 0, none: 0, wonjin: -3, clash: -5 },
    stemChar: 9,
    stemMe: 4,
  },
  talk: {
    my: { self: 0, express: 14, attract: 4, tension: -4, support: 6 },
    char: { self: -4, express: 10, attract: 2, tension: -2, support: 4 },
    rel: { harmony: 9, trine: 6, same: 2, none: 0, wonjin: -12, clash: -10 },
    myRel: { harmony: 3, trine: 2, same: 0, none: 0, wonjin: -3, clash: -3 },
    stemChar: 4,
    stemMe: 2,
  },
  twist: {
    my: { self: 6, express: 4, attract: 3, tension: 6, support: -4 },
    rel: { harmony: -6, trine: -3, same: 6, none: 0, wonjin: 14, clash: 28 },
    myRel: { harmony: -2, trine: -1, same: 2, none: 0, wonjin: 6, clash: 10 },
  },
} as const;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));

/** 받침에 맞춘 서술격 '이라/라' (비견이라 · 겁재라) */
const ira = (w: string) => `${w}${hasBatchim(w) ? '이라' : '라'}`;
const iga = (w: string) => josa(w, '이/가');
const wa = (w: string) => josa(w, '와/과');
const eun = (w: string) => josa(w, '은/는');

function fill(template: string, name: string): string {
  return template.replace(/\{n:([^}]+)\}/g, (_, pair) => josa(name, pair)).replaceAll('{n}', name);
}

export function computeDailyLuck(params: {
  user: SajuProfile;
  character: SajuProfile;
  characterName: string;
  date?: Date;
}): DailyLuck {
  const { user, character, date = new Date() } = params;
  const name = (params.characterName || '캐릭터').trim();
  const today = getTodayPillar(date);
  const todayEl = ELEMENT_META[today.stemElement].ko;

  const myGod = calculateTenGod(user.dayMaster, today);
  const charGod = calculateTenGod(character.dayMaster, today);
  const myGroup = GROUP_OF[myGod.key];
  const charGroup = GROUP_OF[charGod.key];
  const myRel = branchRelation(today.branch, user.day.branch);
  const rel = branchRelation(today.branch, character.day.branch);
  const stemMe = isStemHarmony(today.stem, user.dayMaster.stem);
  const stemChar = isStemHarmony(today.stem, character.dayMaster.stem);

  const my = MY_DAY[myGroup];
  const relMeta = RELATION[rel];
  const reasons: DailyReason[] = [];

  reasons.push({
    text: `오늘 일진은 ${today.label}. 천간 ${iga(`${today.stem}(${todayEl})`)} 내 일간 ${user.dayMaster.stem}에게 ${ira(myGod.name)} '${my.title}'로 봐요.`,
    tone: 'neutral',
  });
  const myEffect = MY_BRANCH_EFFECT[myRel];
  if (myEffect) {
    reasons.push({
      text: `오늘 지지 ${iga(today.branch)} 내 일지 ${wa(user.day.branch)} ${ira(RELATION[myRel].word)} ${myEffect}.`,
      tone: RELATION[myRel].tone,
    });
  }
  if (stemMe) {
    reasons.push({ text: `오늘 천간 ${iga(today.stem)} 내 일간 ${wa(user.dayMaster.stem)} 천간합이라 마음이 쉽게 움직여요.`, tone: 'plus' });
  }
  reasons.push({
    text: fill(`천간 ${eun(today.stem)} {n}의 일간 ${character.dayMaster.stem}에게 ${charGod.name}${hasBatchim(charGod.name) ? '이에요' : '예요'}. 그래서 위의 {n} 기분 풀이가 나와요.`, name),
    tone: 'neutral',
  });
  reasons.push({
    text:
      rel === 'none'
        ? fill(`오늘 지지 ${eun(today.branch)} {n}의 일지 ${wa(character.day.branch)} 합도 충도 없어서 평소 흐름대로 가요.`, name)
        : fill(`오늘 지지 ${iga(today.branch)} {n}의 일지 ${wa(character.day.branch)} ${ira(relMeta.word)} ${relMeta.effect}.`, name),
    tone: relMeta.tone,
  });
  if (stemChar) {
    reasons.push({
      text: fill(`오늘 천간 ${iga(today.stem)} {n}의 일간 ${wa(character.dayMaster.stem)} 천간합이라 서로 끌리는 기운이 생겨요.`, name),
      tone: 'plus',
    });
  }
  const luckyElement: ElementKey = user.weakElement;
  reasons.push({
    text: `행운의 색은 내 사주에 가장 적은 ${ELEMENT_META[luckyElement].ko}(${ELEMENT_META[luckyElement].hanja}) 기운의 색이에요.`,
    tone: 'neutral',
  });

  const love =
    55 + W.love.my[myGroup] + W.love.char[charGroup] + W.love.rel[rel] + W.love.myRel[myRel] +
    (stemChar ? W.love.stemChar : 0) + (stemMe ? W.love.stemMe : 0);
  const talk =
    55 + W.talk.my[myGroup] + W.talk.char[charGroup] + W.talk.rel[rel] + W.talk.myRel[myRel] +
    (stemChar ? W.talk.stemChar : 0) + (stemMe ? W.talk.stemMe : 0);
  const twist =
    45 + W.twist.my[myGroup] + W.twist.rel[rel] + W.twist.myRel[myRel] +
    (myGod.key === 'sanggwan' || myGod.key === 'pyeongwan' ? 4 : 0);
  const scores = {
    love: clamp(love, 5, 99),
    talk: clamp(talk, 5, 99),
    twist: clamp(twist, 5, 99),
    temp: 0,
  };
  scores.temp = clamp((scores.love + scores.talk) / 2, 5, 99);

  const avoid =
    rel === 'clash'
      ? fill('{n}의 말을 넘겨짚고 몰아세우기', name)
      : rel === 'wonjin'
        ? fill('{n}의 사소한 말에 토 달기', name)
        : my.avoid;

  return {
    myTenGod: myGod.name,
    myTitle: my.title,
    myDesc: myGod.key === 'sanggwan' ? `${my.desc} 다만 상관 날엔 말이 날카로워지기 쉬워요.` : my.desc,
    charTenGod: charGod.name,
    charMood: fill(CHAR_MOOD[charGroup], name),
    relationTitle: fill(relMeta.title, name),
    relationDesc:
      rel === 'none'
        ? fill('오늘은 둘 사이에 합도 충도 없어요. 평소 흐름대로 가니 오늘 기분에 맞춰 대화를 이끌어 보세요.', name)
        : fill(`오늘 일진의 지지가 {n}의 일지와 ${ira(relMeta.word)} ${relMeta.effect}.`, name),
    reasons,
    scores,
    luckyElement,
    good: my.good,
    avoid,
    estimated: character.source === 'trait_inferred',
  };
}
