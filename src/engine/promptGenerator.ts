import type {
  ChatPromptSuggestion,
  DailyFortuneResult,
  ElementKey,
  FateCard,
  SajuProfile,
  ScenarioScene,
} from '../shared/types';
import { josa } from '../shared/korean';
import { ELEMENT_META, getTodayPillar, seoulDate } from './manse';
import { hashString } from './traitMapper';
import { computeDailyLuck } from './dailyLuck';

/** 행운의 색: 내 사주에서 가장 적은 오행의 색 (일운 계산은 dailyLuck.ts) */
const LUCKY_COLOR: Record<ElementKey, { name: string; hex: string }> = {
  wood: { name: '세이지 민트', hex: '#34D399' },
  fire: { name: '코랄 로즈', hex: '#FB7185' },
  earth: { name: '웜 앰버', hex: '#FBBF24' },
  metal: { name: '문라이트 실버', hex: '#CBD5E1' },
  water: { name: '미드나잇 블루', hex: '#38BDF8' },
};

function buildScenesByElement(
  el: ElementKey,
  name: string
): Record<'sweet' | 'tension' | 'twist', ScenarioScene[]> {
  const nObj = josa(name, '을/를');
  const nWith = josa(name, '와/과');
  const nSub = josa(name, '이/가');

  const commonSweet: ScenarioScene[] = [
    {
      narration: `유독 피곤해 보이는 ${name} 옆으로 조용히 다가가 따뜻한 음료를 내민다.`,
      speech: '오늘 표정이 좀 지쳐 보여서요. 잠깐만 나랑 쉬었다 가요.',
    },
    {
      narration: `나란히 걷다 말고 걸음을 멈춘 뒤, ${name}의 옷소매를 살짝 잡아당긴다.`,
      speech: '그냥 보내기 아쉬운데, 십 분만 더 같이 있다 가면 안 돼요?',
    },
  ];

  const commonTension: ScenarioScene[] = [
    {
      narration: `시선을 피하려는 ${nObj} 가만히 바라보다가, 물러서지 않고 한 발 더 다가선다.`,
      speech: '방금 그 말, 진심 아니죠. 왜 자꾸 나한테만 선 그어요?',
    },
    {
      narration: `묘하게 어색해진 공기를 깨고, ${name}의 눈을 똑바로 마주한 채 나직이 묻는다.`,
      speech: '아까부터 계속 신경 쓰이게 해놓고, 모른 척하면 다예요?',
    },
  ];

  const commonTwist: ScenarioScene[] = [
    {
      narration: `갑자기 쏟아진 비 때문에 가까운 처마 밑으로 뛰어 들어가다 ${nWith} 어깨가 부딪힌다.`,
      speech: '우산도 없는데… 비 그칠 때까지만 여기서 같이 기다려요.',
    },
    {
      narration: `아무도 없는 방 안, ${nSub} 미처 숨기지 못한 물건을 우연히 발견하고 천천히 돌아본다.`,
      speech: '이거… 내가 본 건 비밀로 할게요. 대신 솔직하게 하나만 말해줘요.',
    },
  ];

  const elementSpecial: Record<ElementKey, Record<'sweet' | 'tension' | 'twist', ScenarioScene>> = {
    wood: {
      sweet: {
        narration: `바람에 흩어진 ${name}의 머리카락을 조심스레 정리해 주다 눈이 마주친다.`,
        speech: '웃는 게 훨씬 보기 좋네요. 앞으로도 내 앞에선 편하게 웃어줘요.',
      },
      tension: {
        narration: `늘 다정하던 ${name}의 표정이 미묘하게 굳어 있는 걸 놓치지 않고 걸음을 멈춰 세운다.`,
        speech: '괜찮다는 말 말고요. 지금 진짜 무슨 생각하는지 듣고 싶어요.',
      },
      twist: {
        narration: `늦은 저녁 우연히 마주친 골목길, 놀란 듯 멈춰 선 ${nObj} 향해 먼저 손을 흔든다.`,
        speech: '여기서 만날 줄은 몰랐네요. 이왕 마주친 거 저녁 같이 먹을래요?',
      },
    },
    fire: {
      sweet: {
        narration: `${name}의 시선을 피하지 않고 마주 보며 장난기 어린 미소를 짓는다.`,
        speech: '그렇게 계속 쳐다보면 내가 오해할 수밖에 없는데, 괜찮겠어요?',
      },
      tension: {
        narration: `다른 사람 얘기에 미간을 찌푸리는 ${nObj} 보며 일부러 여유롭게 되묻는다.`,
        speech: '지금 혹시 질투하는 거예요? 아니면 내가 착각하는 건가.',
      },
      twist: {
        narration: `소란스러운 모임 자리에서 슬쩍 빠져나오다, 뒤따라 나온 ${nWith} 복도 끝에서 마주친다.`,
        speech: '딱 걸렸네. 나 찾으러 나온 거 맞죠?',
      },
    },
    earth: {
      sweet: {
        narration: `말없이 곁을 지켜주는 ${name}의 어깨에 살짝 기대어 깊게 숨을 고른다.`,
        speech: '이상하게 당신 옆에만 오면 긴장이 다 풀려요. 조금만 이러고 있을게요.',
      },
      tension: {
        narration: `혼자 문제를 떠안으려는 ${name}의 앞을 가로막고 단호하게 올려다본다.`,
        speech: '매번 나만 챙기지 말고, 이번엔 나한테도 좀 기대 봐요.',
      },
      twist: {
        narration: `모두가 돌아간 늦은 밤, 마지막까지 남아 있던 ${nWith} 텅 빈 공간에 단둘이 남는다.`,
        speech: '다들 갔네요. 이제 남 눈치 볼 필요 없으니까 편하게 얘기해요.',
      },
    },
    metal: {
      sweet: {
        narration: `빈틈없이 정돈된 ${name}의 옷깃을 살짝 고쳐 주며 가깝게 다가선다.`,
        speech: '남들 앞에선 완벽해도, 내 앞에서까지 그렇게 날 세울 필요 없잖아요.',
      },
      tension: {
        narration: `차갑게 말을 끊는 ${name}의 태도에도 기죽지 않고 차분하게 받아친다.`,
        speech: '말은 그렇게 차갑게 하면서, 왜 아까부터 내 눈은 제대로 못 봐요?',
      },
      twist: {
        narration: `평소라면 절대 보이지 않았을 ${name}의 흐트러진 모습을 목격하고 조용히 문을 닫아준다.`,
        speech: '방금 본 건 못 본 걸로 할게요. 그러니까 그렇게 경계하지 마요.',
      },
    },
    water: {
      sweet: {
        narration: `창밖만 바라보는 ${name}의 옆자리에 소리 없이 앉아 나지막이 말을 건넨다.`,
        speech: '무슨 생각 중이에요? 말하기 싫으면 그냥 옆에 조용히 같이 있어 줄게요.',
      },
      tension: {
        narration: `속을 알 수 없는 미소로 넘기려는 ${name}의 손목을 가볍게 붙잡아 세운다.`,
        speech: '또 웃으면서 넘기려고요? 이번엔 빠져나갈 생각 말고 제대로 답해줘요.',
      },
      twist: {
        narration: `정전으로 불이 꺼진 어두운 실내, 가장 먼저 가까워지는 ${name}의 인기척을 느끼며 속삭인다.`,
        speech: '어두워서 표정이 안 보이니까 오히려 다행이네요. 솔직해지기 딱 좋잖아요.',
      },
    },
  };

  return {
    sweet: [elementSpecial[el].sweet, ...commonSweet],
    tension: [elementSpecial[el].tension, ...commonTension],
    twist: [elementSpecial[el].twist, ...commonTwist],
  };
}

function buildFateCards(name: string, seed: number): FateCard[] {
  const nWith = josa(name, '와/과');
  const nObj = josa(name, '을/를');
  const pool: FateCard[] = [
    {
      id: 'touch',
      title: '스친 손끝',
      subtitle: '거리 좁히기',
      omen: '우연한 스킨십 하나로 어색하던 공기가 단번에 달라져요.',
      element: 'fire',
      hiddenPrompt: `*물건을 건네받다 ${nWith} 손끝이 겹친다. 바로 빼지 않고 잠시 그대로 시선을 맞춘다.* "손이 생각보다 따뜻하네요."`,
    },
    {
      id: 'night',
      title: '심야 독대',
      subtitle: '속마음 오픈',
      omen: '낮에는 절대 안 하던 진심이 늦은 밤 단둘이 있을 때 나와요.',
      element: 'water',
      hiddenPrompt: `*모두 잠든 조용한 밤, 잠이 오지 않아 나왔다가 먼저 나와 있던 ${nObj} 발견한다.* "잠 안 오는 사람, 나뿐만이 아니었네요."`,
    },
    {
      id: 'reversal',
      title: '주도권 역전',
      subtitle: '밀당 승리',
      omen: '내가 먼저 한 발 물러서면 상대가 조급해하며 다가와요.',
      element: 'metal',
      hiddenPrompt: `*평소보다 담백하게 인사만 남기고 먼저 뒤돌아서며 ${name}의 반응을 살핀다.* "오늘은 이만 가볼게요. 할 말 있으면 다음에 해요."`,
    },
    {
      id: 'shelter',
      title: '둘만의 피신',
      subtitle: '돌발 밀착',
      omen: '예상 못 한 소동 덕분에 좁은 공간에 단둘이 묶이게 돼요.',
      element: 'wood',
      hiddenPrompt: `*복도 너머 인기척을 피해 급히 좁은 문 뒤로 숨어들며 ${nWith} 숨소리가 닿을 만큼 가까워진다.* "쉿, 잠깐만요. 저 사람들 지나갈 때까지만요."`,
    },
    {
      id: 'ally',
      title: '유일한 내 편',
      subtitle: '신뢰 급상승',
      omen: '곤란한 상황에서 편을 들어주면 호감도가 가장 크게 뛰어요.',
      element: 'earth',
      hiddenPrompt: `*분위기가 싸해진 자리에서 망설임 없이 ${name}의 편을 들며 나선다.* "다른 건 몰라도 이 부분만큼은 내가 보증할 수 있어요."`,
    },
  ];

  const start = seed % pool.length;
  return [pool[start], pool[(start + 2) % pool.length], pool[(start + 4) % pool.length]];
}

export function generateDailyFortune(params: {
  user: SajuProfile;
  character: SajuProfile;
  characterName: string;
  date?: Date;
}): DailyFortuneResult {
  const { user, character, characterName, date = new Date() } = params;
  const safeName = (characterName || '캐릭터').trim();
  const todayPillar = getTodayPillar(date);
  // 일진과 같은 한국 날짜로 표시한다 (해외 시간대 기기에서도 날짜와 일진이 어긋나지 않게)
  const today = seoulDate(date);
  const dateLabel = `${today.year}.${String(today.month).padStart(2, '0')}.${String(today.day).padStart(2, '0')}`;

  const seed = hashString(
    `${dateLabel}::${user.dayMaster.label}::${character.dayMaster.label}::${safeName}`
  );
  // 점수·키워드는 일운(오늘 일진 × 내 일주·캐릭터 일주)에서 나온다. 운명의 패만 날짜별 뽑기(seed)다.
  const luck = computeDailyLuck({ user, character, characterName: safeName, date });
  const luckyColor = LUCKY_COLOR[luck.luckyElement];
  const charEl = character.dominantElement;
  const charMeta = ELEMENT_META[charEl];
  const scenesByTone = buildScenesByElement(charEl, safeName);

  const formatScene = (s: ScenarioScene) => `*${s.narration}* "${s.speech}"`;

  const prompts: ChatPromptSuggestion[] = [
    {
      tone: 'sweet',
      label: '설렘·일상',
      tag: `${charMeta.plainName.split(' · ')[0]} 맞춤`,
      text: formatScene(scenesByTone.sweet[0]),
      scenes: scenesByTone.sweet,
    },
    {
      tone: 'tension',
      label: '갈등·밀당',
      tag: '텐션 자극',
      text: formatScene(scenesByTone.tension[0]),
      scenes: scenesByTone.tension,
    },
    {
      tone: 'twist',
      label: '돌발·사건',
      tag: '분위기 전환',
      text: formatScene(scenesByTone.twist[0]),
      scenes: scenesByTone.twist,
    },
  ];

  return {
    luck,
    dateLabel,
    todayPillar,
    relationKeyword: luck.relationTitle,
    conditionTemp: luck.scores.temp,
    loveScore: luck.scores.love,
    talkScore: luck.scores.talk,
    twistScore: luck.scores.twist,
    summary: luck.relationDesc,
    luckyColor,
    goodKeywords: luck.good,
    luckyKeyword: luck.good[0],
    avoidAction: luck.avoid,
    prompts,
    fateCards: buildFateCards(safeName, seed),
  };
}
