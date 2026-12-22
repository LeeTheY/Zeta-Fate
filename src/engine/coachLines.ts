import { josa, type JosaPair } from '../shared/korean';
import type { ApproachKey } from './reactionSimulator';

/**
 * 대화 코칭의 '다음 대사' 문장 창고 (규칙 기반, AI 아님).
 *
 * 캐릭터의 마지막 답이 어떤 순간인지(신호)를 먼저 읽고, 추천 태도 × 그 신호에 맞는 대사를 고른다.
 * - 신호: 질문 / 떠보기·장난 / 당황 / 속마음 / 거리 두기 / 평범
 * - 칸마다 2~3개를 두고, 마지막 답 글자에 따라 순서를 돌려 같은 상황에서도 매번 같은 대사만 나오지 않게 한다.
 * - 이미 내가 쓴 대사는 빼고 권한다.
 * 문장 규칙: *지문*은 현재형 3인칭(제타 사용자 입력 관례), 대사는 존댓말, 호칭은 '당신'만 쓴다
 * (캐릭터마다 호칭이 달라 이름+님/씨를 넣으면 어색해지므로). 이름은 지문 안에서만 조사를 맞춰 넣는다.
 */

export type PartnerCue = 'cold' | 'flustered' | 'open' | 'tease' | 'question' | 'neutral';

export const CUE_LABEL: Record<PartnerCue, string> = {
  cold: '거리를 두는 중',
  flustered: '당황한 순간',
  open: '속마음을 꺼낸 순간',
  tease: '떠보는 중',
  question: '질문을 던진 순간',
  neutral: '평범한 흐름',
};

/** 신호 단어. 차가움은 항상 우선, 나머지는 마지막에 나온 신호를 쓰고, 신호가 없을 때 끝이 물음표면 질문 */
const CUE_WORDS: Record<Exclude<PartnerCue, 'question' | 'neutral'>, RegExp> = {
  // '잘됐어요'·'한숨 돌리다'·'무시무시한'처럼 기쁘거나 무관한 말은 빼고, '됐어요'는 대사 끝에 홀로 올 때만
  cold: /차갑|싸늘|냉랭|한숨(?! ?돌)|외면|(?<!무시)무시(?!무시)|돌아서|돌아섰|짜증|노려|혀를 차|귀찮|밀어내|거리를 두|상관없|(?<![가-힣])됐어요?[.!…]*["”]?\s*$|(?<![가-힣])됐(어|거든)요?[.!…]+|그만해|나가요|나가 줘|안 된다니까/m,
  flustered: /당황|붉어|빨개|빨갛|더듬|움찔|허둥|어쩔 줄|시선을 피|얼굴을 돌|귀가 빨|귀 끝|말끝을 흐|(^|[\s"'])([가-힣ㄱ-ㅎ])[,.]{1,2}\s?\2/,
  open: /털어놓|사실은|사실 나|진심으로|아무한테도|처음으로 말|말 못 한|못 한 얘기|조용히 고백|눈을 내리깔|목소리가 떨|떨리는 목소리|외로웠|무서웠|힘들었/,
  tease: /능글|장난스럽|장난기|짓궂|도발|놀리|놀려|입꼬리|피식|씩 웃|속삭이|떠보|약 올|질투|모른 척|능청/,
};

/** 마지막 답의 끝부분(가장 최근 장면)으로 신호를 고른다 */
export function detectCue(lastPartnerText: string | undefined): PartnerCue {
  if (!lastPartnerText) return 'neutral';
  const tail = lastPartnerText.slice(-220);
  // 차가운 신호는 어디에 있든 먼저 (가장 조심해야 하는 순간). 나머지는 가장 마지막에 나온 신호 = 지금 순간
  if (CUE_WORDS.cold.test(tail)) return 'cold';
  let latest: { cue: PartnerCue; at: number } | null = null;
  for (const cue of ['flustered', 'open', 'tease'] as const) {
    const g = new RegExp(CUE_WORDS[cue].source, 'g');
    for (const m of tail.matchAll(g)) {
      if (!latest || m.index! >= latest.at) latest = { cue, at: m.index! };
    }
  }
  if (latest) return latest.cue;
  if (/[?？]/.test(tail.slice(-90))) return 'question';
  return 'neutral';
}

/** {n}, {n:을/를} 같은 자리에 이름과 조사를 채운다 */
function fill(template: string, name: string): string {
  return template.replace(/\{n(?::([^}]+))?\}/g, (_, pair?: string) => (pair ? josa(name, pair as JosaPair) : name));
}

const BANK: Record<ApproachKey, Record<PartnerCue, string[]>> = {
  warm: {
    neutral: [
      '*{n}의 옆으로 조용히 다가가 앉는다.* "오늘 하루는 어땠어요? 무리한 건 아니죠?"',
      '*따뜻한 음료를 {n}의 손에 쥐여 준다.* "식기 전에 마셔요. 얼굴이 좀 피곤해 보여서요."',
      '*{n}의 어깨에 묻은 먼지를 털어 준다.* "오늘은 제가 챙길게요. 당신은 좀 쉬어요."',
    ],
    question: [
      '*잠깐 생각하다가 부드럽게 웃는다.* "그건 천천히 말해 줄게요. 그보다 당신은 괜찮아요?"',
      '*질문에 답하기 전에 {n:을/를} 가만히 바라본다.* "대답해 줄게요. 대신 오늘은 당신 얘기도 하나 들려줘요."',
      '*고개를 끄덕이며 목소리를 낮춘다.* "네, 맞아요. 당신이 걱정돼서 그랬어요."',
    ],
    tease: [
      '*장난에 넘어가지 않고 피식 웃는다.* "놀리는 건 나중에 해요. 그전에 밥은 먹었어요?"',
      '*능청스러운 말에 고개를 저으면서도 {n}의 옷깃을 바로잡아 준다.* "말은 그렇게 해도, 오늘 많이 지쳐 보여요."',
      '*{n}의 머리를 가볍게 쓰다듬는다.* "네, 네. 그렇게 웃으니까 보기 좋네요."',
    ],
    flustered: [
      '*당황한 {n}에게서 시선을 살짝 거둬 준다.* "괜찮아요, 천천히 말해도 돼요. 재촉 안 할게요."',
      '*{n}의 붉어진 얼굴을 못 본 척하며 웃는다.* "놀라게 했다면 미안해요. 숨 한번 고르고 얘기해요."',
    ],
    open: [
      '*{n}의 말을 끊지 않고 끝까지 듣는다.* "말해 줘서 고마워요. 그 얘기, 혼자 오래 품고 있었죠?"',
      '*조용히 {n}의 손등 위에 손을 얹는다.* "여기서는 괜찮아요. 하고 싶은 만큼만 말해요."',
    ],
    cold: [
      '*한 걸음 물러서서 목소리를 낮춘다.* "알겠어요, 오늘은 더 묻지 않을게요. 필요하면 불러요."',
      '*말없이 담요를 {n}의 곁에 두고 돌아선다.* "추우면 덮어요. 그거면 돼요."',
    ],
  },
  direct: {
    neutral: [
      '*{n:을/를} 똑바로 바라보며 숨을 고른다.* "돌려 말하지 않을게요. 당신이랑 있는 시간이 좋아요."',
      '*한 걸음 더 다가선다.* "솔직히 말하면, 오늘 여기 온 것도 당신 보고 싶어서예요."',
      '*{n}의 눈을 피하지 않는다.* "다른 사람 말고, 당신한테 제일 먼저 말하고 싶었어요."',
    ],
    question: [
      '*망설임 없이 고개를 끄덕인다.* "맞아요. 당신이니까 온 거예요."',
      '*웃음기 없이 또박또박 답한다.* "네, 일부러 그랬어요. 당신 반응이 궁금해서요."',
      '*{n:을/를} 마주 보며 짧게 답한다.* "할 말 있어서 왔어요. 당신이 좋아서요."',
    ],
    tease: [
      '*능글맞은 말을 그대로 받아 한 걸음 더 다가간다.* "농담으로 넘기지 마요. 저는 진심이니까."',
      '*{n}의 장난에 웃지 않고 눈을 맞춘다.* "그렇게 웃어넘겨도 제 마음은 안 바뀌어요."',
      '*{n}의 말이 끝나기 무섭게 답한다.* "네, 신경 쓰여서 봤어요. 이제 됐어요?"',
    ],
    flustered: [
      '*당황한 {n:을/를} 보며 작게 웃는다.* "그 표정, 저 때문이라고 생각해도 돼요?"',
      '*흔들리는 {n}의 눈을 피하지 않는다.* "놀랐어요? 그래도 한 말은 안 물릴게요."',
    ],
    open: [
      '*{n}의 말에 바로 답한다.* "저도 같은 마음이에요. 그러니까 혼자 숨기지 마요."',
      '*{n}의 손을 꼭 잡는다.* "말해 줘서 기뻐요. 이제 제 얘기도 들어 줄래요?"',
    ],
    cold: [
      '*차가운 말에도 물러서지 않고 담담하게 말한다.* "지금은 아니어도 괜찮아요. 제 마음만은 말해 두고 싶었어요."',
      '*짧게 숨을 고르고 고개를 숙인다.* "부담을 줬다면 미안해요. 그래도 거짓말은 하기 싫었어요."',
    ],
  },
  pushpull: {
    neutral: [
      '*{n:을/를} 힐끗 보고는 일부러 다른 곳으로 시선을 돌린다.* "뭐, 오늘은 그냥 지나가던 길이었어요."',
      '*팔짱을 끼고 한 발 물러선다.* "궁금하면 먼저 물어보든가요. 저는 급할 거 없으니까."',
      '*대답 대신 어깨를 으쓱한다.* "글쎄요, 오늘은 기분이 좀 좋아서요. 이유는 비밀이고요."',
    ],
    question: [
      '*피식 웃으며 한 발 물러선다.* "글쎄요. 그건 당신이 맞혀 봐요."',
      '*대답 대신 고개를 살짝 기울인다.* "왜 그렇게 궁금한데요? 이유부터 들어 보고요."',
      '*{n}의 질문을 못 들은 척 딴청을 피운다.* "할 말이요? 있었는데, 당신 표정 보니까 잊어버렸네요."',
    ],
    tease: [
      '*도발에 넘어가지 않고 여유 있게 받아친다.* "그렇게 말하면 제가 넘어갈 줄 알았어요? 아쉽네요."',
      '*{n}의 능청을 그대로 되돌려 준다.* "그 말, 다른 사람한테도 똑같이 하죠? 다 알아요."',
      '*한 발 다가섰다가 일부러 다시 물러선다.* "궁금하면 당신이 먼저 말해 봐요. 그럼 생각해 볼게요."',
    ],
    flustered: [
      '*당황한 {n:을/를} 보고 일부러 모른 척한다.* "왜 그래요? 제가 뭐 이상한 말이라도 했나."',
      '*{n}의 붉어진 귀를 보고 입꼬리만 살짝 올린다.* "얼굴 빨개진 거, 못 본 걸로 해 줄게요. 이번만요."',
    ],
    open: [
      '*진지해진 분위기에 장난기를 거두고 고개를 끄덕인다.* "...그건 놀리지 않을게요. 계속 말해요."',
      '*잠시 말을 고르다 시선을 맞춘다.* "그런 얘기는 반칙이에요. 그럼 저도 진지해질 수밖에 없잖아요."',
    ],
    cold: [
      '*어깨를 으쓱하며 돌아선다.* "그래요, 오늘은 여기까지. 대신 다음엔 당신이 먼저 불러요."',
      '*차가운 말에 웃으며 손을 흔든다.* "알았어요, 귀찮게 안 할게요. 아쉬운 건 당신 쪽일걸요."',
    ],
  },
  deep: {
    neutral: [
      '*{n}의 옆에 나란히 앉아 조용히 묻는다.* "요즘 제일 마음에 걸리는 게 뭐예요?"',
      '*장난기를 거두고 {n:을/를} 바라본다.* "다른 사람들 앞에서 웃는 거 말고, 진짜 기분은 어때요?"',
      '*잠시 말없이 창밖을 보다가 묻는다.* "당신은 어떤 순간에 제일 혼자라고 느껴요?"',
    ],
    question: [
      '*잠시 생각하고 솔직하게 답한다.* "사실은... 당신한테만 하고 싶은 말이 있어서요."',
      '*눈을 피하지 않고 천천히 말한다.* "맞아요. 그런데 그 전에, 당신은 왜 그게 궁금했어요?"',
      '*숨을 한 번 고른다.* "할 말이요? 오늘 하루 종일 당신 생각이 나서요. 이유는 저도 몰라요."',
    ],
    tease: [
      '*장난스러운 말 뒤에 숨은 표정을 가만히 본다.* "농담처럼 말해도, 진짜 하고 싶은 말은 따로 있죠?"',
      '*웃음을 거두고 목소리를 낮춘다.* "그렇게 웃는 거, 가끔은 좀 쉬어도 돼요. 저한테는요."',
      '*{n}의 장난을 받아 주는 대신 조용히 묻는다.* "그런데 당신은요? 당신은 왜 아직 안 자고 있었어요?"',
    ],
    flustered: [
      '*당황한 {n}에게 재촉하지 않고 기다린다.* "놀라게 하려던 건 아니에요. 그냥 당신 진짜 마음이 궁금했어요."',
      '*목소리를 한층 낮춘다.* "대답 안 해도 돼요. 그 표정으로 조금은 알 것 같으니까."',
    ],
    open: [
      '*{n}의 말을 곱씹으며 조용히 묻는다.* "그때 많이 힘들었겠네요. 그 뒤로는 어떻게 버텼어요?"',
      '*{n} 쪽으로 몸을 돌려 앉는다.* "말해 줘서 고마워요. 저도 아무한테도 안 한 얘기 하나 해도 돼요?"',
    ],
    cold: [
      '*한 걸음 떨어진 채로 조용히 말한다.* "오늘 무슨 일 있었어요? 말하기 싫으면 안 해도 돼요."',
      '*잠시 침묵하다 부드럽게 묻는다.* "제가 뭔가 서운하게 했다면, 그것만 알려 줄래요?"',
    ],
  },
};

/** 대사에서 지문·문장부호·공백을 뺀 비교용 글자 */
const core = (s: string) => s.replace(/\*[^*]*\*/g, '').replace(/[\s"'“”‘’.,!?…~·-]/g, '');

/** 내가 이미 쓴 말과 겹치는 대사인지 (대사 앞 12자가 내 말에 있으면 같은 대사로 본다) */
export function alreadyUsed(line: string, myTexts: string[]): boolean {
  const key = core(line).slice(0, 12);
  if (key.length < 6) return false;
  return myTexts.some((t) => core(t).includes(key));
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * 추천 대사 후보: 추천 태도 × 신호 칸을 먼저, 모자라면 같은 태도의 평범한 칸, 그다음 기운별 시뮬레이터 대사.
 * 같은 입력이면 항상 같은 결과 (마지막 답 글자로 순서를 돌린다).
 */
export function pickNextLines(params: {
  approach: ApproachKey;
  cue: PartnerCue;
  name: string;
  lastPartnerText: string;
  myTexts: string[];
  elementLine: string;
  max?: number;
}): string[] {
  const { approach, cue, name, lastPartnerText, myTexts, elementLine, max = 3 } = params;
  const rotate = (list: string[]) => {
    const k = list.length ? hash(lastPartnerText) % list.length : 0;
    return [...list.slice(k), ...list.slice(0, k)];
  };
  const pool = [
    ...rotate(BANK[approach][cue]),
    ...(cue === 'neutral' ? [elementLine] : []),
    ...rotate(BANK[approach].neutral),
    elementLine,
  ].map((t) => (t === elementLine ? t : fill(t, name)));
  const out: string[] = [];
  for (const line of pool) {
    if (out.includes(line) || alreadyUsed(line, myTexts)) continue;
    out.push(line);
    if (out.length >= max) break;
  }
  return out;
}

/** 신호별 한 줄 조언 */
export function cueTip(cue: PartnerCue, name: string): { title: string; body: string } | null {
  const subj = josa(name, '이/가');
  switch (cue) {
    case 'question':
      return {
        title: `방금 ${subj} 물었어요`,
        body: '대답부터 하고 질문 하나를 되돌려 주면 대화가 끊기지 않아요. 대답을 미루는 것도 밀당이 될 수 있지만, 두 번 연속은 피하세요.',
      };
    case 'tease':
      return {
        title: `${subj} 떠보고 있어요`,
        body: '바로 넘어가거나 정색하기보다 여유 있게 받아치면 주도권이 이쪽으로 와요. 같은 장난으로 되돌려 주는 것도 좋아요.',
      };
    case 'flustered':
      return {
        title: `${subj} 당황했어요`,
        body: '여기서 더 몰아붙이면 장면이 꼬이기 쉬워요. 숨 돌릴 틈을 주거나 모른 척해 주면 호감으로 남아요.',
      };
    case 'open':
      return {
        title: `${subj} 속마음을 꺼냈어요`,
        body: '농담으로 넘기지 말고 끝까지 들어 주세요. 비슷한 내 얘기를 하나 꺼내면 관계가 한 단계 깊어져요.',
      };
    case 'cold':
      return {
        title: `${subj} 거리를 두고 있어요`,
        body: '질문을 몰아치거나 밀당하기보다 한 발 물러서서 기다려 주세요. 짧고 부드러운 말이 가장 안전해요.',
      };
    default:
      return null;
  }
}
