import type {
  ChatPromptSuggestion,
  DailyFortuneResult,
  ElementKey,
  FateCard,
  SajuProfile,
} from '../shared/types';
import { ELEMENT_META, getTodayPillar } from './manse';
import { hashString } from './traitMapper';

const DAILY_RELATIONS: Record<
  ElementKey,
  {
    keyword: string;
    desc: string;
    luckyColor: { name: string; hex: string };
    luckyKeyword: string;
    avoidAction: string;
  }
> = {
  wood: {
    keyword: '청풍 생기(生氣) · 새로운 전개운',
    desc: '어색함이 풀리고 새로운 에피소드가 자연스럽게 시작되는 날입니다.',
    luckyColor: { name: '에메랄드 민트', hex: '#34D399' },
    luckyKeyword: '먼저 건네는 작은 호의',
    avoidAction: '속마음을 숨긴 채 지나치게 거리 두기',
  },
  fire: {
    keyword: '홍염 도화(桃花) · 설렘 폭발운',
    desc: '감정 표현이 과감해지고 사소한 눈맞춤에도 텐션이 급상승하는 날입니다.',
    luckyColor: { name: '크림슨 로즈', hex: '#F87171' },
    luckyKeyword: '눈맞춤과 직설적인 칭찬',
    avoidAction: '괜한 자존심으로 무관심한 척하기',
  },
  earth: {
    keyword: '안정 신뢰(信賴) · 속마음 공유운',
    desc: '가벼운 농담보다 진솔한 비밀 이야기가 관계를 깊게 만드는 날입니다.',
    luckyColor: { name: '앤티크 골드', hex: '#E5C158' },
    luckyKeyword: '조용한 공간에서의 진심 토크',
    avoidAction: '상대의 진지한 말을 장난으로 넘기기',
  },
  metal: {
    keyword: '서늘한 긴장(緊張) · 밀당 승부운',
    desc: '묘한 신경전과 자존심 대결 속에서 오히려 끌림이 커지는 날입니다.',
    luckyColor: { name: '실버 문라이트', hex: '#CBD5E1' },
    luckyKeyword: '예상 밖의 단호한 반격 대사',
    avoidAction: '무조건 상대 의견에 순순히 수긍하기',
  },
  water: {
    keyword: '심연 공명(共鳴) · 반전 서사운',
    desc: '숨겨진 과거나 의외의 약점이 드러나며 관계가 급변하는 날입니다.',
    luckyColor: { name: '미드나잇 블루', hex: '#60A5FA' },
    luckyKeyword: '비밀 질문과 은밀한 약속',
    avoidAction: '대화를 너무 가볍게만 흘려보내기',
  },
};

const ELEMENT_PROMPTS: Record<
  ElementKey,
  {
    sweet: (name: string) => string;
    tension: (name: string) => string;
    twist: (name: string, todayLabel: string) => string;
  }
> = {
  wood: {
    sweet: (name) =>
      `(햇살이 스며드는 창가에서 ${name}의 다정한 기운이 유독 가깝게 느껴진다. 나는 슬쩍 소매를 잡으며 웃어 보인다.) "오늘따라 같이 걷고 싶은 기분이에요. 잠깐만 나랑 시간 보내줄래요?"`,
    tension: (name) =>
      `(늘 웃어주던 ${name}의 눈빛이 잠깐 흔들리는 것을 놓치지 않는다. 나는 장난기를 거두고 조용히 한 발 다가선다.) "계속 착한 척만 할 거예요? 진짜 속마음이 뭔지 말해줘요."`,
    twist: (name, today) =>
      `(${today}의 생기처럼 예상치 못한 우연이 겹친다. 아무도 없는 복도에서 ${name}가 숨겨두었던 쪽지를 내가 우연히 발견하고 만다.) "이거… 혹시 나한테 주려고 쓴 거예요?"`,
  },
  fire: {
    sweet: (name) =>
      `(숨이 닿을 듯 가까운 거리에서 ${name}의 뜨거운 시선이 느껴진다. 나는 피하지 않고 시선을 맞추며 낮게 속삭인다.) "그렇게 빤히 쳐다보면, 내가 먼저 반칙해 버릴지도 몰라요."`,
    tension: (name) =>
      `(사소한 질투 한 마디에 공기 사이에 불꽃이 튄다. ${name}의 시선이 날카로워지는 순간, 나는 턱을 살짝 들고 또박또박 되묻는다.) "지금 화난 거예요, 아니면 내가 다른 사람 보는 게 싫은 거예요?"`,
    twist: (name, today) =>
      `(화려한 조명이 갑자기 꺼지고 둘만의 정적이 찾아온다. ${today}의 열기가 감도는 어둠 속, 나는 ${name}의 손목에 자연스럽게 손을 얹는다.) "지금 여기서 도망치면, 오늘 밤은 끝까지 따라갈게요."`,
  },
  earth: {
    sweet: (name) =>
      `(묵직하게 곁을 지켜주는 ${name}에게 오늘은 기대고 싶어진다. 나는 조용히 어깨에 이마를 기대며 숨을 고른다.) "다른 사람 앞에서는 괜찮은 척했는데… ${name} 앞에서는 조금 약해져도 되죠?"`,
    tension: (name) =>
      `(언제나 흔들리지 않던 ${name}의 표정이 굳어지는 찰나, 나는 평소와 달리 먼저 선을 넘어선다.) "매번 나만 지켜준다고 말하면서, 정작 본인 상처는 왜 나한테 안 보여줘요?"`,
    twist: (name, today) =>
      `(${today}의 무거운 구름 아래 갑작스러운 소나기가 쏟아진다. 단둘이 비를 피한 좁은 처마 밑에서 나는 ${name}에게 진지한 눈빛을 건넨다.) "사실 처음 만났을 때부터 묻고 싶었던 게 있어요."`,
  },
  metal: {
    sweet: (name) =>
      `(늘 완벽하고 서늘하던 ${name}의 빈틈이 살짝 보인다. 나는 조심스레 옷깃을 정리해 주며 작게 웃는다.) "오늘은 차가운 척 그만해도 돼요. 내 앞에서는 그냥 편하게 있어요."`,
    tension: (name) =>
      `(단호하고 차가운 말투에 공기가 얼어붙는다. 나는 물러서지 않고 ${name}의 눈을 똑바로 바라보며 반격한다.) "원칙대로만 할 거면, 왜 아까부터 계속 내 눈치를 보고 있는 건데요?"`,
    twist: (name, today) =>
      `(철벽같던 ${name}가 처음으로 계획에 없던 실수를 저지른다. ${today}의 예리한 기운 속, 나는 그 약점을 쥔 채 오히려 부드럽게 손을 내민다.) "이 비밀, 나만 알고 있을게요. 대신 조건이 하나 있어요."`,
  },
  water: {
    sweet: (name) =>
      `(깊은 밤, 아무도 모르는 ${name}의 고요한 공간에 내가 들어선다. 나는 조용히 옆자리에 앉아 낮은 목소리로 말을 건넨다.) "혼자 숨겨둔 생각, 오늘은 나한테 조금만 나눠줘도 괜찮아요."`,
    tension: (name) =>
      `(속마음을 읽을 수 없는 미소 뒤에 숨겨진 의도가 느껴진다. 나는 ${name}의 앞을 가로막고 나직이 묻는다.) "어디까지가 진심이고 어디부터가 계산이에요? 이번엔 거짓말 없이 대답해 봐요."`,
    twist: (name, today) =>
      `(${today}의 깊은 밤기운처럼 묘한 정적이 흐른다. ${name}가 감춰왔던 과거의 단서가 내 손에 들어온 순간, 나는 망설임 없이 정면으로 마주 선다.) "이제 숨기지 마요. 내가 당신 편이 되어줄 수 있는지 확인해 봐요."`,
  },
};

function buildFateCards(name: string, todayLabel: string, seed: number): FateCard[] {
  const pool: FateCard[] = [
    {
      id: 'red-thread',
      title: '홍연의 패',
      subtitle: '대길 · 도화 폭발',
      omen: '스친 손끝 하나로 관계의 온도가 단번에 바뀝니다.',
      element: 'fire',
      hiddenPrompt: `(물건을 건네다 ${name}와(과) 손끝이 닿는다. ${name}가 손을 빼기 전에 내가 먼저 손가락을 살짝 걸어 잡는다.) "오늘따라 유독 놓치기 싫은 기분인데, 이상하죠?"`,
    },
    {
      id: 'moon-secret',
      title: '월하의 패',
      subtitle: '심연 · 비밀 공유',
      omen: '아무에게도 말하지 못한 진심이 밤공기 속에 흘러나옵니다.',
      element: 'water',
      hiddenPrompt: `(창밖으로 달빛이 스며드는 늦은 밤, 나는 ${name}에게 작은 잔을 건네며 나직이 묻는다.) "지금 여기엔 우리 둘뿐이니까… 진짜로 원했던 게 뭔지 말해줄래요?"`,
    },
    {
      id: 'blade-vow',
      title: '청검의 패',
      subtitle: '반전 · 주도권 역전',
      omen: '예상 밖의 단호한 한 마디가 상대의 철벽을 단숨에 무너뜨립니다.',
      element: 'metal',
      hiddenPrompt: `(${todayLabel}의 서늘한 기운을 빌려, 나는 평소와 달리 먼저 돌아서며 ${name}를 향해 시선만 남긴다.) "계속 그렇게 애매하게 굴 거면, 다음엔 내가 먼저 안 기다려요."`,
    },
    {
      id: 'emerald-spring',
      title: '청풍의 패',
      subtitle: '상생 · 마음 열기',
      omen: '사소한 배려가 상대의 기억 속에 오래 남는 결정적 장면이 됩니다.',
      element: 'wood',
      hiddenPrompt: `(지쳐 보이는 ${name}의 곁에 조용히 따뜻한 음료를 내려놓고, 나는 말없이 맞은편에 앉는다.) "아무 말 안 해도 괜찮아요. 오늘은 그냥 내가 옆에 있어 줄게요."`,
    },
    {
      id: 'gold-anchor',
      title: '황금의 패',
      subtitle: '신뢰 · 유일한 편',
      omen: '흔들리는 상황 속에서 내가 상대의 유일한 버팀목이 됩니다.',
      element: 'earth',
      hiddenPrompt: `(주변이 모두 ${name}를 의심하는 상황, 나는 망설임 없이 ${name}의 앞에 서며 단호히 말한다.) "다른 사람들이 뭐라고 하든 상관없어요. 나는 끝까지 당신 편이에요."`,
    },
  ];

  // 날짜+캐릭터 시드로 결정적 3장 선택
  const start = seed % pool.length;
  return [
    pool[start],
    pool[(start + 2) % pool.length],
    pool[(start + 4) % pool.length],
  ];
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
  const dateLabel = `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;

  const seed = hashString(
    `${dateLabel}::${user.dayMaster.label}::${character.dayMaster.label}::${safeName}`
  );
  const loveScore = 62 + (seed % 37);
  const talkScore = 60 + ((seed >> 4) % 39);
  const twistScore = 55 + ((seed >> 8) % 44);

  const todayEl = todayPillar.stemElement;
  const rel = DAILY_RELATIONS[todayEl];
  const charEl = character.dominantElement;
  const charMeta = ELEMENT_META[charEl];
  const tpl = ELEMENT_PROMPTS[charEl];

  const prompts: ChatPromptSuggestion[] = [
    {
      tone: 'sweet',
      label: '설렘 지시문',
      tag: `${charMeta.ko}(${charMeta.hanja}) 맞춤 · 호감 상승`,
      text: tpl.sweet(safeName),
    },
    {
      tone: 'tension',
      label: '긴장 지시문',
      tag: '밀당 · 텐션 폭발',
      text: tpl.tension(safeName),
    },
    {
      tone: 'twist',
      label: '반전 지시문',
      tag: `${todayPillar.stem}${todayPillar.branch}일진 · 서사 전환`,
      text: tpl.twist(safeName, todayPillar.label),
    },
  ];

  return {
    dateLabel,
    todayPillar,
    relationKeyword: rel.keyword,
    loveScore,
    talkScore,
    twistScore,
    summary: `오늘은 ${todayPillar.label} 일진의 날입니다. ${rel.desc} ${safeName}의 ${charMeta.ko}(${charMeta.hanja}) 기운과 맞물려 ${
      loveScore >= 85
        ? '과감한 호감 표현이 크게 통합니다.'
        : '예상 밖의 상황 지시문이 대화를 재밌게 이끕니다.'
    }`,
    luckyColor: rel.luckyColor,
    luckyKeyword: rel.luckyKeyword,
    avoidAction: rel.avoidAction,
    prompts,
    fateCards: buildFateCards(safeName, todayPillar.label, seed),
  };
}
