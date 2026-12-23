import type { ElementKey } from '../shared/types';
import { josa } from '../shared/korean';
import { ELEMENT_META } from './manse';
import { APPROACH_OPTIONS, simulateCharacterReaction, type ApproachKey } from './reactionSimulator';
import { CUE_LABEL, cueTip, detectCue, pickNextLines, type PartnerCue, type SpeechRegister } from './coachLines';

/**
 * 대화 코칭 (v7.5).
 *
 * 제타 채팅 본문은 다른 도메인(frame.pingpong.ai) iframe 안에 있어 익스텐션이 바로 읽지 못한다.
 * 그래서 사용자가 채팅을 복사해 붙여 넣으면, 이 기기 안에서만 나누고 분석한다 (저장·전송 없음).
 *
 * 1) splitChatLog : 붙여 넣은 글을 말 차례(턴)로 나누고 '나 / 캐릭터'를 추정한다. 틀리면 화면에서 바꾼다.
 * 2) coachChat    : 내 말의 태도·길이·질문·지문 비율과 캐릭터 반응의 온도를 보고,
 *                   캐릭터 사주 기운(시뮬레이터와 같은 표)에 맞춰 조언과 다음 대사를 고른다.
 */

/** me = 나, partner = 코칭 대상 캐릭터, other = 같은 방의 다른 캐릭터(다인 플롯) */
export type Speaker = 'me' | 'partner' | 'other';

export interface ChatTurn {
  id: number;
  speaker: Speaker;
  text: string;
  /** 이름표 없이 길이·문맥으로 추정했는지 */
  guessed: boolean;
  /** 이름표로 알아낸 캐릭터 이름 (다른 캐릭터 구분용) */
  name?: string;
}

export interface SplitOptions {
  partnerName: string;
  selfName?: string;
  /** 같은 플롯의 다른 캐릭터 이름 — 이름표로 나오면 코칭 대상에서 뺀다 */
  otherNames?: string[];
}

export const CHAT_LOG_MAX_CHARS = 12000;
const MAX_TURNS = 60;

/** 채팅 화면에서 같이 복사되는 버튼 글자·시각 */
const NOISE_LINE = /^(오전|오후)?\s*\d{1,2}:\d{2}$|^(복사|다시 생성|재생성|수정|삭제|좋아요|싫어요|더보기|공유|\d+\s*\/\s*\d+|\d+)$/;

function cleanLines(raw: string): string[] {
  return raw
    .replace(/\r\n?/g, '\n')
    // 코칭은 맨 끝 대화를 기준으로 하므로, 너무 길면 앞(오래된 장면)을 버리고 최근 부분을 남긴다
    .slice(-CHAT_LOG_MAX_CHARS)
    .split('\n')
    .map((l) => l.trim());
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface Header {
  speaker: Speaker;
  name?: string;
  rest: string;
}

/** 세 글자 한글 이름에서 성을 뗀 이름 (서도혁 → 도혁) */
const givenName = (name: string) => (/^[가-힣]{3}$/.test(name) ? name.slice(1) : '');

function nameHeader(rawLine: string, roster: Array<{ speaker: Speaker; name: string; label?: string }>): Header | null {
  const line = rawLine.replace(/^\*\*(.+?)\*\*/, '$1'); // **이름**: 또는 **이름:**
  for (const { speaker, name, label = name } of roster) {
    if (!label) continue;
    const esc = escapeRegExp(label);
    if (line === label || line === `[${label}]`) return { speaker, name, rest: '' };
    const m = line.match(new RegExp(`^(?:\\[${esc}\\]|${esc}(?:\\s*\\([^)]{1,16}\\))?)\\s*[:：]\\s*(.*)$`));
    if (m) return { speaker, name, rest: m[1] };
  }
  return null;
}

/** 대화 속 대사 어미로 존댓말/반말을 추정한다 (내 말 우선, 내 말이 없으면 캐릭터 말 기준) */
export function detectRegister(myTexts: string[], partnerTexts: string[] = []): SpeechRegister {
  const source = (myTexts.length ? myTexts : partnerTexts).join('\n');
  // 지문(*...*)을 빼고 실제 대사 위주로 판단
  const speech = source.replace(/\*[^*]*\*/g, ' ');
  // 문장 끝 낱말의 어미만 센다. '필요·중요'는 요로 끝나도 높임말이 아니다
  let polite = 0;
  let casual = 0;
  for (const [word] of speech.matchAll(/[가-힣]+(?=\s*(?:[.!?…~"”'\n]|$))/g)) {
    if (/^(?:네|예)$/.test(word) || (/(?:요|니다|니까|시죠|죠)$/.test(word) && !/(?:필요|중요|주요)$/.test(word))) polite += 1;
    else if (/[해어아지냐자야네래까걸게데라봐줘돼니군나든서다와가워려셔여때쳐켜커써]$/.test(word)) casual += 1;
  }
  return casual > polite ? 'casual' : 'polite';
}

/** 문장 끝 '-다'의 시제를 센다: 제타 사용자 입력 지문은 현재형(받아친다·꺼낸다), 캐릭터 지문은 과거형(웃었다·말했다) */
function narrationTense(text: string): { present: number; past: number } {
  let present = 0;
  let past = 0;
  for (const m of text.matchAll(/([가-힣])다(?=[.!…"”'\s]|$)/g)) {
    const ch = m[1];
    const code = ch.charCodeAt(0) - 0xac00;
    const jong = code % 28;
    if (jong === 20 && ch !== '있' && ch !== '없') past += 1; // ㅆ 받침: 했다·웃었다 (있다·없다는 현재형 상태)
    else if (ch === '있' || ch === '없') present += 1;
    else if (jong === 4 || ch === '는') present += 1; // ㄴ 받침·는: 한다·받아친다·웃는다
  }
  return { present, past };
}

/** 이름표 없는 덩어리가 '내 입력'처럼 보이는지: 현재형 지문 + 같은 줄의 따옴표 대사.
 *  캐릭터 이름이 주어(○○은/는/이/가)로 나오면 캐릭터 쪽 지문으로 본다 */
function looksLikeMine(text: string, characterNames: string[] = []): boolean {
  const { present, past } = narrationTense(text);
  let score = 0;
  if (characterNames.some((n) => n && new RegExp(`${escapeRegExp(n)}이?(은|는|이|가|의)\\s`).test(text))) score -= 3;
  if (present > 0 && present >= past) score += 2;
  if (past > present) score -= 2;
  if (/[가-힣][^"\n]*["“][^"”\n]+["”]/.test(text)) score += 1;
  return score >= 2;
}

/** 이름표가 전혀 없을 때: 제타 캐릭터 답은 대개 길고 3인칭 지문(○○은/는/이/가)을 담는다 */
function guessSpeaker(text: string, partnerName: string, prev: Speaker | null, characterNames: string[]): Speaker {
  if (looksLikeMine(text, characterNames)) return 'me';
  let score = 0;
  if (text.length >= 90) score += 2;
  else if (text.length < 40) score -= 1;
  if (partnerName && new RegExp(`${escapeRegExp(partnerName)}이?(은|는|이|가|의)\\s`).test(text)) score += 1;
  if (narrationTense(text).past > 0) score += 1;
  if (score >= 2) return 'partner';
  if (score <= -1) return 'me';
  return prev === 'partner' ? 'me' : 'partner';
}

/**
 * 붙여 넣은 채팅을 말 차례로 나눈다.
 * 1) 이름표(이름만 있는 줄, '이름: 내용')로 나·대상 캐릭터·다른 캐릭터를 구분한다.
 * 2) 이름표 없는 덩어리는
 *    - 내 이름표가 따로 있는 기록이면 바로 앞 이름표를 따른다.
 *    - 아니면(제타 복사본: 캐릭터 이름만 붙음) 현재형 지문+대사면 '나', 아니면 앞 캐릭터 답의 이어지는 문단으로 본다.
 *    - 캐릭터 답 밖에 있는 과거형 장면 묘사는 바로 뒤에 오는 캐릭터 답에 붙인다.
 * 3) 같은 사람의 연속 덩어리는 하나로 합친다.
 */
export function splitChatLog(raw: string, opts: SplitOptions): ChatTurn[] {
  const partnerName = opts.partnerName.trim();
  const others = (opts.otherNames ?? []).map((n) => n.trim()).filter((n) => n && n !== partnerName);
  const cast = [
    { speaker: 'partner' as Speaker, name: partnerName },
    ...others.map((name) => ({ speaker: 'other' as const, name })),
  ];
  const selfName = opts.selfName?.trim() ?? '';
  // 성을 뗀 이름은 등장인물과 나 가운데 한 명만 가리킬 때만 이름표로 쓴다
  const taken = [...cast.map((c) => c.name), selfName].flatMap((n) => [n, givenName(n)]);
  const shortLabels = cast
    .map((c) => ({ ...c, label: givenName(c.name) }))
    .filter((c) => c.label && taken.filter((n) => n === c.label).length === 1);
  const roster: Array<{ speaker: Speaker; name: string; label?: string }> = [
    ...cast,
    ...shortLabels,
    ...[selfName, '나', '주인공', '유저', 'user', 'User'].map((name) => ({ speaker: 'me' as const, name })),
  ].sort((a, b) => b.name.length - a.name.length); // 긴 이름부터 (예: '유기사'와 '유기' 겹침 방지)

  const lines = cleanLines(raw);
  const hasBlankLines = lines.some((l, i) => l === '' && i > 0 && i < lines.length - 1);

  // 블록 = 빈 줄로 나뉜 덩어리 (빈 줄이 없으면 줄 하나가 블록)
  const blocks: { header: Header | null; text: string }[] = [];
  let current: { header: Header | null; parts: string[] } = { header: null, parts: [] };
  const flush = () => {
    const text = current.parts.join('\n').trim();
    if (text || current.header) blocks.push({ header: current.header, text });
    current = { header: null, parts: [] };
  };
  for (const line of lines) {
    if (line === '') {
      if (hasBlankLines) flush();
      continue;
    }
    if (NOISE_LINE.test(line)) continue;
    const header = nameHeader(line, roster);
    if (header) {
      flush();
      current.header = header;
      if (header.rest) current.parts.push(header.rest);
      continue;
    }
    current.parts.push(line);
    if (!hasBlankLines) flush();
  }
  flush();

  // 이름표도 지문도 없는 짧은 말만 있으면 길이로 가릴 수 없다. 다음 말을 고민하며 붙여 넣는 글이므로 마지막을 캐릭터 말로 두고 번갈아 나눈다
  const shortTalkOnly =
    blocks.length > 1 && blocks.every((b) => !b.header && b.text.length < 40 && !/[*"“”]/.test(b.text));

  const hasMeHeader = blocks.some((b) => b.header?.speaker === 'me');
  const characterNames = [partnerName, ...others];
  const mine = (text: string) => looksLikeMine(text, characterNames);
  const quoted = (text: string) => /["“][^"”\n]+["”]/.test(text);
  const narrated = (text: string) => /\*[^*]+\*/.test(text) || narrationTense(text).past + narrationTense(text).present > 0;
  let contextQuoted = false; // 지금 캐릭터 답이 대사를 따옴표로 쓰는지
  type Owner = { speaker: Speaker; name?: string; guessed: boolean };
  const owners: Array<Owner | null> = blocks.map(() => null);
  let context: Header | null = null; // 지금 이어지고 있는 캐릭터 답
  let prev: Speaker | null = null;
  blocks.forEach((block, i) => {
    if (shortTalkOnly) {
      const partnerTurn = (blocks.length - 1 - i) % 2 === 0;
      owners[i] = partnerTurn ? { speaker: 'partner', name: partnerName, guessed: true } : { speaker: 'me', guessed: true };
    } else if (block.header) {
      context = block.header.speaker === 'me' ? (hasMeHeader ? block.header : null) : block.header;
      contextQuoted = quoted(block.text);
      owners[i] = { speaker: block.header.speaker, name: block.header.name, guessed: false };
    } else if (hasMeHeader && context) {
      owners[i] = { speaker: context.speaker, name: context.name, guessed: false };
    } else if (mine(block.text)) {
      owners[i] = { speaker: 'me', guessed: true };
      context = null;
    } else if (context && contextQuoted && !quoted(block.text) && !narrated(block.text)) {
      // 캐릭터는 대사를 따옴표로 쓰는데, 따옴표도 지문도 없는 짧은 말 → 내가 친 말
      owners[i] = { speaker: 'me', guessed: true };
      context = null;
    } else if (context) {
      contextQuoted ||= quoted(block.text);
      owners[i] = { speaker: context.speaker, name: context.name, guessed: true };
    } else {
      const next = blocks.slice(i + 1).find((b) => b.header || b.text);
      const pastScene = narrationTense(block.text).past > 0 && !mine(block.text);
      if (next?.header && next.header.speaker !== 'me' && pastScene) {
        owners[i] = { speaker: next.header.speaker, name: next.header.name, guessed: true };
      } else {
        owners[i] = { speaker: guessSpeaker(block.text, partnerName, prev, characterNames), guessed: true };
        if (owners[i]!.speaker === 'partner') owners[i]!.name = partnerName;
      }
    }
    prev = owners[i]!.speaker;
  });

  const turns: ChatTurn[] = [];
  blocks.forEach((block, i) => {
    const owner = owners[i]!;
    if (!block.text) {
      // 이름만 있는 줄: 같은 사람이 이어 말하면 합치도록 아무것도 만들지 않는다
      return;
    }
    const last = turns[turns.length - 1];
    if (last && last.speaker === owner.speaker && (last.name ?? '') === (owner.name ?? '')) {
      last.text += `\n${block.text}`;
      last.guessed = last.guessed && owner.guessed;
    } else {
      turns.push({ id: turns.length, speaker: owner.speaker, text: block.text, guessed: owner.guessed, name: owner.name });
    }
  });
  return turns.slice(-MAX_TURNS).map((t, i) => ({ ...t, id: i }));
}

/* ───────── 분석 ───────── */

/**
 * 말투 신호 (가중치). 단순 포함 검사 대신 정규식으로 어미·지문 동사까지 본다.
 * 지문 동사(받아친다·털어놓는다)는 말투를 가장 잘 드러내서 2점, 대사 속 단어는 1점.
 */
const APPROACH_SIGNALS: Record<ApproachKey, Array<[RegExp, number]>> = {
  warm: [
    [/괜찮(아|아요|으세요|은 거)|다치|아프(지|진|면|다)|밥(은|을|이)?\s?(먹|챙)|먹었(어|어요|냐)|고마(워|워요|웠)|수고|쉬어|조심(해|하세요)|감기|약은|챙겨/, 1],
    [/걱정(돼|되|했|이)|힘들(었|지|면)|토닥|위로|담요|겉옷을 (덮|걸)|따뜻한 (차|물|음료)|이마를 짚|머리를 쓰다듬/, 1],
    [/(챙겨 준다|건넨다|덮어 준다|쥐여 준다|다독인다|살핀다|부축한다)/, 2],
  ],
  direct: [
    [/좋아(해|한다고|하는 것 같)|사랑(해|한다)|보고\s?싶(었|어)|반했|예뻐|예쁘|멋있|멋져|데이트|사귀|내 거|키스|안아 줘|남친|여친|고백/, 1],
    [/솔직히 말하면|돌려 말하지|진짜 좋/, 1],
    [/(고백한다|손을 잡는다|끌어안는다|안는다|입을 맞춘다|다가선다)/, 2],
  ],
  pushpull: [
    [/글쎄|별로|됐거든|그런가|흥[,.!\s]|모르겠는데|마음대로|아닌데|설마|착각|어쩌라고|관심 없|그래서요|맞혀 봐|비밀이(에요|야)|(신|셨|는) 건데요\?|하실 거면|아쉽네/, 1],
    [/피식|여유 있게|여유롭게|능글|장난스럽게|짓궂게|놀리듯|모른 척|시치미|딴청|한 발 (빼|물러)|팔짱을 끼|코웃음|도발/, 2],
    [/(받아친다|되받아친다|비꼰다|떠본다|물러선다|외면한다)/, 2],
  ],
  deep: [
    [/속마음|속내|진심|사실은|비밀 (얘기|이야기)|어떤 사람|무슨 생각|외로|무서(워|웠)|어땠(어|어요)|기억(해|나)|상처|왜 그렇게|이유가 뭐|말해 줘|말해줘|못 한 얘기|아무한테도/, 1],
    [/털어놓|솔직한 (마음|속)|진지하게|조용히 묻|눈을 들여다/, 2],
    [/(털어놓는다|꺼낸다|묻는다|고백하듯)/, 1],
  ],
};

/** 이름 속 글자가 단어로 잡히지 않도록(예: '밥풀'의 '밥') 이름을 지우고 본다 */
function stripNames(text: string, names: string[]): string {
  return names.filter(Boolean).reduce((t, n) => t.split(n).join(' '), text);
}

function scoreApproaches(text: string, names: string[] = []): Record<ApproachKey, number> {
  const clean = stripNames(text, names);
  const scores: Record<ApproachKey, number> = { warm: 0, direct: 0, pushpull: 0, deep: 0 };
  (Object.keys(APPROACH_SIGNALS) as ApproachKey[]).forEach((key) => {
    for (const [re, w] of APPROACH_SIGNALS[key]) {
      const g = new RegExp(re.source, 'g');
      scores[key] += (clean.match(g)?.length ?? 0) * w;
    }
  });
  return scores;
}

/** 내 말 한 덩어리의 태도. 신호가 없으면 null. 동점이면 밀당 > 속마음 > 직진 > 다정 순 (더 드문 쪽이 의도일 가능성이 큼) */
export function classifyApproach(text: string, names: string[] = []): ApproachKey | null {
  const scores = scoreApproaches(text, names);
  let best: ApproachKey | null = null;
  let bestScore = 0;
  for (const key of ['pushpull', 'deep', 'direct', 'warm'] as const) {
    if (scores[key] > bestScore) {
      best = key;
      bestScore = scores[key];
    }
  }
  return best;
}

const APPROACH_TIE_ORDER: ApproachKey[] = ['pushpull', 'deep', 'direct', 'warm'];

const WARM_SIGNALS = /(?<!비|코|헛|쓴)웃(었|는|으며|음)|미소|붉어|빨개|다가(왔|온|가)|부드럽|쑥스|설레|손을 잡|안아|따뜻하게|고개를 끄덕|반짝|기대감|꼬리가 (살랑|흔들)|진심이 섞인/g;
const COLD_SIGNALS = /차갑|한숨(?! ?돌)|외면|(?<!무시)무시(?!무시)|굳은|굳어|돌아서|돌아섰|짜증|싸늘|노려|날카|거리를 두|밀어내|혀를 차|귀찮|냉랭/g;
const countHits = (text: string, re: RegExp) => text.match(re)?.length ?? 0;

export interface CoachTip {
  title: string;
  body: string;
}

export interface ChatCoachReport {
  myTurns: number;
  partnerTurns: number;
  myAvgLen: number;
  questionRate: number;
  actionRate: number;
  approachCounts: Record<ApproachKey, number>;
  myMainApproach: ApproachKey | null;
  bestApproach: ApproachKey;
  mood: { label: '훈훈해요' | '무난해요' | '식었어요'; score: number };
  headline: string;
  strengths: string[];
  tips: CoachTip[];
  /** 첫 번째 추천 대사 (nextLines[0]) */
  nextLine: string;
  /** 추천 대사 후보 (이미 쓴 말 제외, 최대 3개) */
  nextLines: string[];
  nextLineApproach: ApproachKey;
  /** 캐릭터 마지막 답에서 읽은 순간 */
  lastPartnerCue: PartnerCue;
  lastPartnerCueLabel: string;
  /** 같은 방의 다른 캐릭터 말 수와, 마지막으로 말한 캐릭터가 다른 캐릭터일 때 그 이름 */
  otherTurns: number;
  lastSpeakerOther?: string;
  /** 감지된 말투(존댓말/반말)와 현재 적용된 말투 */
  detectedRegister: SpeechRegister;
  register: SpeechRegister;
  tooShort: boolean;
}

const labelOf = (key: ApproachKey) => APPROACH_OPTIONS.find((o) => o.key === key)!.label;
/** '돌직구로 표현'이/가·으로/로처럼 따옴표 친 태도 이름 뒤 조사를 받침에 맞춘다 */
const labelWith = (key: ApproachKey, pair: '이/가' | '으로/로' | '은/는') => {
  const label = labelOf(key);
  return `'${label}'${josa(label, pair).slice(label.length)}`;
};
const pct = (n: number) => Math.round(n * 100);

export function coachChat(
  turns: ChatTurn[],
  ctx: { partnerName: string; partnerElement: ElementKey; otherNames?: string[]; register?: SpeechRegister }
): ChatCoachReport {
  const name = ctx.partnerName.trim() || '상대';
  const names = [name, ...(ctx.otherNames ?? [])];
  const mine = turns.filter((t) => t.speaker === 'me');
  const theirs = turns.filter((t) => t.speaker === 'partner');
  const others = turns.filter((t) => t.speaker === 'other');

  const myAvgLen = mine.length ? Math.round(mine.reduce((n, t) => n + t.text.length, 0) / mine.length) : 0;
  const questionRate = mine.length ? mine.filter((t) => /[?？]/.test(t.text)).length / mine.length : 0;
  // 지문: *기울임* 또는 (복사하면 기울임이 사라지므로) 따옴표 밖의 현재형 서술(받아친다·앉는다)
  const hasAction = (text: string) =>
    /\*[^*]+\*/.test(text) || narrationTense(text.replace(/["“][^"”]*["”]/g, ' ')).present > 0;
  const actionRate = mine.length ? mine.filter((t) => hasAction(t.text)).length / mine.length : 0;

  const approachCounts: Record<ApproachKey, number> = { warm: 0, direct: 0, pushpull: 0, deep: 0 };
  for (const t of mine) {
    const a = classifyApproach(t.text, names);
    if (a) approachCounts[a] += 1;
  }
  const classified = Object.values(approachCounts).reduce((a, b) => a + b, 0);
  const myMainApproach = classified
    ? // 동점이면 classifyApproach와 같은 순서(밀당 > 속마음 > 직진 > 다정)
      APPROACH_TIE_ORDER.reduce((a, b) => (approachCounts[b] > approachCounts[a] ? b : a))
    : null;

  // 캐릭터 사주 기운별 반응표(시뮬레이터)에서 호감이 가장 크게 오르는 순서
  const ranked = APPROACH_OPTIONS.map((o) => simulateCharacterReaction(ctx.partnerElement, name, o.key)).sort(
    (a, b) => b.affinityDelta - a.affinityDelta
  );
  const bestApproach = ranked[0].approach;
  const outcomeOf = (key: ApproachKey) => ranked.find((r) => r.approach === key)!;

  // 최근 캐릭터 답 4개로 분위기 온도
  const recent = theirs.slice(-4);
  const moodScore = recent.reduce((n, t) => n + countHits(t.text, WARM_SIGNALS) - countHits(t.text, COLD_SIGNALS), 0);
  const mood: ChatCoachReport['mood'] =
    moodScore >= 2 ? { label: '훈훈해요', score: moodScore } : moodScore <= -2 ? { label: '식었어요', score: moodScore } : { label: '무난해요', score: moodScore };

  const strengths: string[] = [];
  const tips: CoachTip[] = [];
  const elName = ELEMENT_META[ctx.partnerElement].plainName.split(' · ')[0];
  const nameTopic = josa(name, '은/는');

  // 추천 태도는 하나로: 평소엔 기운별 최고 반응, 분위기가 식었으면 부드러운 두 태도(속마음·다정) 중 더 잘 먹히는 쪽
  const soft = (['deep', 'warm'] as const).map(outcomeOf).sort((a, b) => b.affinityDelta - a.affinityDelta)[0];
  const target: ApproachKey = mood.label === '식었어요' ? soft.approach : bestApproach;
  const targetDelta = outcomeOf(target).affinityDelta;

  // 1. 태도가 추천 태도와 맞는지
  if (myMainApproach && myMainApproach === target) {
    strengths.push(`지금 주로 쓰는 ${labelWith(target, '이/가')} ${name}에게 잘 먹히는 태도예요 (호감 +${targetDelta}).`);
  } else if (myMainApproach) {
    const mineOutcome = outcomeOf(myMainApproach);
    tips.push({
      title: `'${labelOf(target)}' 쪽으로 살짝 틀어 보세요`,
      body:
        `지금은 주로 ${labelWith(myMainApproach, '으로/로')} 말하고 있어요` +
        (mineOutcome.verdict === '역효과 주의' ? ' — 이 태도는 역효과가 나기 쉬워요. ' : '. ') +
        (target === bestApproach
          ? `${nameTopic} ${elName} 기운이 강해서 '${labelOf(target)}'에 호감이 가장 크게 움직여요 (+${targetDelta}).`
          : `분위기가 식었을 땐 ${elName} 기운의 ${name}에게 ${labelWith(target, '이/가')} 가장 안전해요 (호감 +${targetDelta}).`),
    });
  }

  // 2. 같은 태도 반복
  if (myMainApproach && mine.length >= 4 && classified >= 4 && approachCounts[myMainApproach] / classified >= 0.75) {
    const alt = ranked.find((r) => r.approach !== myMainApproach)!.approach;
    tips.push({
      title: '패턴이 읽히기 시작했어요',
      body: `${labelWith(myMainApproach, '이/가')} ${approachCounts[myMainApproach]}번 이어졌어요. 한 번쯤 ${labelWith(alt, '으로/로')} 리듬을 바꾸면 ${name}의 반응이 새로워져요.`,
    });
  }

  // 3. 분위기
  if (mood.label === '식었어요') {
    tips.push({
      title: '차가운 신호가 보여요',
      body: `최근 ${name}의 답에 한숨·외면 같은 묘사가 많아요. 질문을 몰아치거나 밀당하기보다 한 박자 쉬어 가세요.`,
    });
  } else if (mood.label === '훈훈해요') {
    strengths.push(`최근 ${name}의 답에 웃음·다가옴 같은 따뜻한 신호가 많아요. 흐름이 좋아요.`);
  }

  // 4. 길이
  if (mine.length >= 2 && myAvgLen < 15) {
    tips.push({
      title: '한 줄만 더 길게',
      body: `내 답이 평균 ${myAvgLen}자로 짧아서 ${josa(name, '이/가')} 받아칠 거리가 적어요. *행동* 한 줄을 붙여 장면을 넘겨 주세요.`,
    });
  } else if (myAvgLen >= 25) {
    strengths.push(`답 길이(평균 ${myAvgLen}자)가 넉넉해서 ${josa(name, '이/가')} 받아칠 재료가 충분해요.`);
  }

  // 5. 지문
  if (mine.length >= 3 && actionRate < 0.2) {
    tips.push({
      title: '*지문*으로 장면을 만들어 보세요',
      body: `대사만 오가면 장면이 멈춰 있어요. *${name}의 소매를 살짝 잡는다*처럼 행동을 한 줄 넣으면 전개가 빨라져요.`,
    });
  } else if (actionRate >= 0.5) {
    strengths.push(`*지문*을 ${pct(actionRate)}% 섞어서 장면이 살아 있어요.`);
  }

  // 6. 질문 비율
  if (mine.length >= 3 && questionRate > 0.6) {
    tips.push({
      title: '질문이 이어지면 인터뷰 같아요',
      body: `내 말의 ${pct(questionRate)}%가 질문이에요. 내 이야기 한 줄 + 질문 하나로 섞으면 ${josa(name, '이/가')} 마음을 열기 쉬워요.`,
    });
  } else if (mine.length >= 3 && questionRate === 0) {
    tips.push({
      title: '질문 하나로 틈을 주세요',
      body: `아직 질문이 없어요. "당신은 어땠어요?"처럼 짧게 물으면 ${josa(name, '이/가')} 속마음을 꺼낼 틈이 생겨요.`,
    });
  } else if (questionRate >= 0.2 && questionRate <= 0.5 && mine.length >= 3) {
    strengths.push('질문과 내 이야기의 균형이 좋아요.');
  }

  const tooShort = mine.length < 2 || theirs.length < 1;
  const detectedRegister = detectRegister(
    mine.map((t) => t.text),
    theirs.map((t) => t.text)
  );
  const register: SpeechRegister = ctx.register ?? detectedRegister;

  // 7. 캐릭터의 마지막 답이 어떤 순간인지 → 조언 맨 앞에, 다음 대사도 그 순간에 맞춘다
  // 첫 인사만 있는 경우(mine 0턴, partner 1턴 이상)에도 첫 답장 가이드를 제공한다
  const lastPartner = theirs[theirs.length - 1];
  const lastPartnerCue = detectCue(lastPartner?.text);
  const cueAdvice = cueTip(lastPartnerCue, name);
  // 식은 분위기 조언과 같은 말이면 겹쳐 싣지 않는다
  const duplicateOfMood = lastPartnerCue === 'cold' && mood.label === '식었어요';
  if (cueAdvice && !duplicateOfMood && theirs.length >= 1) tips.unshift(cueAdvice);

  const nextLineApproach = target;
  const nextLines = pickNextLines({
    approach: target,
    cue: lastPartnerCue,
    name,
    lastPartnerText: lastPartner?.text ?? '',
    myTexts: mine.map((t) => t.text),
    elementLine: outcomeOf(target).suggestedLine,
    partnerElement: ctx.partnerElement,
    register,
  });
  const nextLine = nextLines[0] ?? outcomeOf(target).suggestedLine;
  const lastNonMe = [...turns].reverse().find((t) => t.speaker !== 'me');

  const headline =
    mine.length === 0 && theirs.length >= 1
      ? `${name}의 첫 마디에 '${labelOf(target)}' 톤으로 답해 보세요`
      : tooShort
        ? '대화가 짧아서 대략적으로만 봤어요'
        : mood.label === '식었어요'
          ? `${name}의 반응이 식었어요, 한 박자 쉬어 갈 때예요`
          : myMainApproach === target
            ? '흐름 좋아요! 지금 태도 그대로 밀고 가세요'
            : `'${labelOf(target)}' 쪽으로 틀면 반응이 커져요`;

  return {
    myTurns: mine.length,
    partnerTurns: theirs.length,
    myAvgLen,
    questionRate,
    actionRate,
    approachCounts,
    myMainApproach,
    bestApproach,
    mood,
    headline,
    strengths: strengths.slice(0, 3),
    tips: tips.slice(0, 4),
    nextLine,
    nextLines: nextLines.length ? nextLines : [nextLine],
    nextLineApproach,
    lastPartnerCue,
    lastPartnerCueLabel: CUE_LABEL[lastPartnerCue],
    otherTurns: others.length,
    lastSpeakerOther: lastNonMe?.speaker === 'other' ? lastNonMe.name : undefined,
    detectedRegister,
    register,
    tooShort,
  };
}
