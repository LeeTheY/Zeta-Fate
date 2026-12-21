# Worklog 005 — v4 「월하 인연 아카이브」 컨셉 확립, 브랜드 로고·파비콘 전 영역 통일 및 대화 시뮬레이터

- **일자**: 2026-12-22
- **사용자 피드백 반영**:
  1. 운명의 패에서 열린 패가 닫히지 않고 계속 열려 있도록 개선
  2. 로고 디자인 재제작 및 확장 아이콘·파비콘·인앱 로고·카드 전 영역 통일
  3. 네온 과다(v2)와 회색 대시보드 밋밋함(v3) 사이에서 제타 톤에 맞는 확실한 컨셉과 인터랙션 강화

---

## 1. 브랜드 로고 & 파비콘 100% 통일
- **단일 원본 심볼 (`public/icons/logo.svg`)**: 샴페인 실버 링(나)과 제타 퍼플 링(캐릭터)이 `<clipPath>` + 미세 드롭 섀도우로 심리스하게 얽힌 **인터락 인연 링(Interlocked Fate Rings)** 심볼 제작
- **전 영역 동기화**: Edge Headless로 `logo.svg`를 직접 `icon128.png` / `icon48.png` / `icon16.png`로 렌더링하고, `sidepanel.html` 파비콘(`<link rel="icon">`), `public/manifest.json`, `SajuIcons.tsx`(`ZetaSajuLogo`), `cardRenderer.ts`까지 동일 브랜드 심볼로 통일

## 2. 「월하 인연 아카이브 (Moonlit Fate Archive)」 컨셉 & 인터랙션
- **시네마틱 캐릭터 히어로 배너 (`CompatibilityTab.tsx`)**: 제타 플롯 카드 감성의 와이드 캐릭터 커버 배너 + 하단 다크 페이드 + 마우스 추종 **3D 미세 틸트 & 달빛 스포트라이트 쉬머**
- **신규 킬러 인터랙션 — 대화 태도 시뮬레이터 (`src/engine/reactionSimulator.ts`, `ReactionSimulatorCard.tsx`)**: 4가지 대화 태도(`다정하게` / `직진` / `도도하게 밀당` / `속마음 파고들기`) × 5행 기질 = 20종 예상 호감·텐션 변화, 웹소설 스타일 캐릭터 속마음, 실전 지시문 원클릭 복사
- **운명의 패 다중 오픈 & 영구 유지 (`FateCardDeck.tsx`)**: 열린 패 ID를 `localStorage`에 날짜·캐릭터별로 저장해 다른 패를 열거나 탭을 이동해도 열었던 패가 유지되며, 클릭 시 해당 패의 히든 지시문으로 전환

## 3. 타이포그래피 · 한글 줄바꿈 · UX 카피 다이어트 (`impeccable typeset` & `clarify`)
- **Pretendard Variable 로컬 번들링**: `pretendard` npm 패키지의 단일 가변 폰트(`PretendardVariable.woff2`)를 확장 프로그램에 직접 번들링해 Windows/macOS 어디서나 오프라인·CSP 제약 없이 선명한 한글 폰트 적용
- **한글 어절 줄바꿈 & 다크 모드 행간 보정**: `word-break: keep-all`, `overflow-wrap: break-word`, 제목 `text-wrap: balance`, 본문 `text-wrap: pretty`, 본문 `13~14px` · 행간 `1.65` · 자간 `-0.012em` 적용
- **카피 다이어트**: 중복 부연 설명 제거 및 오행 설명·Q&A·운세 요약을 핵심 1문장 중심으로 압축
