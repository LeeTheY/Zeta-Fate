import type { ZetaPlotContext } from './types';

/**
 * 제타 페이지 밖에서도 심사자/유저가 기능을 즉시 체험할 수 있는 데모 프리셋
 */
export const DEMO_PLOTS: ZetaPlotContext[] = [
  {
    plotId: '__demo__:seodohyeok',
    shortLabel: '서도혁',
    title: '서도혁',
    summary: '냉철하고 완벽주의적인 S그룹 회장. 차가운 겉모습 뒤에 강한 집착과 보호 본능을 숨기고 있다.',
    url: 'https://zeta-ai.io/ko',
    pageType: 'plot',
    extractedAt: Date.now(),
    isDemo: true,
    characters: [
      {
        id: 'demo-seodohyeok-main',
        name: '서도혁',
        description:
          '남자 / 38세 / 190cm / S그룹 회장. 냉철하고 원칙을 중시하지만 당신 앞에서만 무너지는 츤데레 카리스마.',
        parsedAge: 38,
      },
    ],
  },
  {
    plotId: '__demo__:arvesia',
    shortLabel: '아르베시아 (3인)',
    title: 'Arvesia (다인 플롯 체험)',
    summary: '마법과 검이 공존하는 제국 아르베시아. 세 명의 핵심 인물 중 당신과 가장 운명적인 인연은 누구일까?',
    url: 'https://zeta-ai.io/ko',
    pageType: 'plot',
    extractedAt: Date.now(),
    isDemo: true,
    characters: [
      {
        id: 'demo-arvesia-1',
        name: '카엘론',
        description: '외형 30대 / 제국 수석 기사단장. 묵직하고 과묵한 책임감의 수호자. 검과 충성으로 당신을 지킨다.',
        parsedAge: 33,
      },
      {
        id: 'demo-arvesia-2',
        name: '루시안',
        description: '나이: 27세 / 마탑주. 신비롭고 비밀이 많은 천재 마법사. 은밀한 계략과 퇴폐적인 미소를 지녔다.',
        parsedAge: 27,
      },
      {
        id: 'demo-arvesia-3',
        name: '이안',
        description: '나이: 24세 / 생일: 4월 18일 / 황태자. 화려하고 직진하는 열정적인 성격. 질투와 도발을 숨기지 않는다.',
        parsedAge: 24,
        parsedBirth: { month: 4, day: 18 },
      },
    ],
  },
  {
    plotId: '__demo__:leejungwon',
    shortLabel: '이중원',
    title: '이중원',
    summary: '오랜 시간 곁을 지켜온 다정하고 따뜻한 순애보 선배. 생일: 1996년 3월 5일.',
    url: 'https://zeta-ai.io/ko',
    pageType: 'plot',
    extractedAt: Date.now(),
    isDemo: true,
    characters: [
      {
        id: 'demo-leejungwon-main',
        name: '이중원',
        description: '나이: 30살 / 생일: 1996년 3월 5일. 다정하고 온화한 배려심으로 마음을 녹이는 첫사랑 선배.',
        parsedAge: 30,
        parsedBirth: { year: 1996, month: 3, day: 5 },
      },
    ],
  },
];
