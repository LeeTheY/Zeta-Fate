# Worklog 008 — 사전과제 종합 설명서: 주제 · 기획 의도 · AI 협업 과정 · 직무 면접 확장 가이드

- **일자**: 2026-12-22 (2026-12-23 갱신)
- **과제명**: 스캐터랩 `zeta Product Engineer 인턴(전환형)` 사전과제
- **프로젝트명**: **제타 인연록 (Zeta Fate)**
- **저장소**: `https://github.com/LeeTheY/Zeta-Fate`

---

## 1. 사전과제 요구사항과 프로젝트 주제 정의

### 과제 원문 요약
> **제타를 더 재밌게 만드는 기능 하나를 기획하고, AI와 함께 크롬 익스텐션으로 만들어 주세요.**  
> 제타 웹(`https://zeta-ai.io/ko`)에서 동작하는 크롬 익스텐션으로, 플레이 경험을 더 재밌게 만들거나 유저들의 편의를 위한 기능을 자유롭게 기획하고 구현해 주세요.  
> - **Tip 1**: AI 도구 사용에 제한은 없어요. 적극적으로 활용해 주세요.  
> - **Tip 2**: 화려한 완성도보다 **기획 의도와 만드는 과정**을 더 중요하게 봐요.  
> - **Tip 3**: 직무 면접에서는 제출한 코드를 함께 보며 이야기하고, **그 자리에서 간단한 기능을 추가하거나 수정**해볼 예정이에요.

### 프로젝트 한 줄 정의
**제타 인연록(Zeta Fate)**은 `zeta-ai.io` 캐릭터 상세 페이지와 채팅방에서 등장인물의 설정·생일·성격 키워드를 자동으로 읽어 **사용자와 캐릭터(및 캐릭터 간)의 사주·십신·오행 궁합**을 풀어주고, 그 결과를 **대화 태도 시뮬레이터 · 오늘의 3D 운명의 패 · 롤플레잉 상황 지시문(`*...*`) · PDF/PNG 인연 카드**로 연결해 실제 채팅 플레이를 더 깊고 다채롭게 만드는 **Chrome Side Panel 확장 프로그램**입니다.

---

## 2. 기획 의도 (Why Zeta Fate?)

### 2-1. 제타 유저의 플레이 맥락과 핵심 문제 정의
제타를 즐기는 유저들의 행동을 관찰하면 크게 세 가지 지점에서 재미가 증폭되거나 대화가 멈춥니다.

1. **과몰입 관계 해석 욕구 ("내 최애 캐릭터와 나는 실제로 잘 맞을까?")**
   - 서브컬처·웹소설·AI 캐릭터 챗 유저층은 캐릭터와 본인의 MBTI, 별자리, 사주 궁합을 대입해 관계 서사(애증, 구원, 짝사랑, 혐관)를 해석하는 문화를 적극적으로 즐깁니다.
   - 하지만 매번 외부 만세력 앱에 캐릭터 정보를 수동으로 입력하기 번거롭고, 무엇보다 **창작 캐릭터 대다수는 정확한 생년월일이 적혀 있지 않아** 기존 사주 서비스를 쓸 수 없었습니다.
2. **대화 중반부 정체(Cold Start & 루틴화) 문제**
   - 캐릭터와 몇 마디 나누다 보면 *"이제 무슨 상황을 던져야 캐릭터의 새로운 반응이 나올까?"* 막히는 순간이 찾아옵니다.
   - 단순 운세 텍스트만 보여주면 읽고 끝나버리므로, **사주·일진 해석 결과가 곧바로 제타 채팅창에 붙여넣을 수 있는 상황 지시문(`*...*`)과 첫 대사로 변환**되어야 실제 플레이 경험이 재미있어진다고 판단했습니다.
3. **다인 플롯(아카데미·로판·웹툰)에서의 인물 관계 탐색**
   - 제타 인기 플롯에는 등장인물이 2~7명씩 등장하는 다인 세계관이 많습니다.
   - *"이 세계관에서 나와 가장 잘 맞는 캐릭터는 누구인가?"*뿐 아니라 *"캐릭터 A와 캐릭터 B는 서로 어떤 텐션이고, 내가 그 사이에 어떻게 개입하면 재밌을까?"*를 풀어주면 다인 롤플레잉의 재미가 크게 확장됩니다.

### 2-2. 핵심 기획 해법 4가지

| 문제 / 한계 | 기획적 해법 | 구현 위치 |
| :--- | :--- | :--- |
| 창작 캐릭터에 생년월일이 없는 경우가 많음 | **3단계 사주 산출 Fallback**: `① 유저 직접 보정` > `② 소개글 생일·나이 정규식 파싱` > `③ 성격·세계관 키워드(예: 냉혈·집착·다정·마법) 기반 오행 추론 + 캐릭터 고유 ID 결정적 시드` (출처 배지 투명 공개) | [`src/engine/traitMapper.ts`](../src/engine/traitMapper.ts) |
| 사주 용어(상관·편관·상극 등)가 어렵고 읽고 끝남 | **`쉬운 풀이 / 명리 한자` 토글** 제공 + **대화 태도 시뮬레이터**(다정·직진·밀당·속마음 4종 선택 시 예상 호감·텐션 변화 및 속마음 미리보기) | [`src/engine/reactionSimulator.ts`](../src/engine/reactionSimulator.ts), [`src/ui/features/compatibility/CompatibilityTab.tsx`](../src/ui/features/compatibility/CompatibilityTab.tsx) |
| 매일 같은 결과만 나오면 재방문 동기가 약함 | **일진(오늘의 60갑자) 연동 케미 온도(°)** + 톤별 3개 장면 셔플(`상황 지시문만` / `대사까지 복사`) + **다중 오픈 상태가 유지되는 3D 운명의 패 3장** | [`src/engine/promptGenerator.ts`](../src/engine/promptGenerator.ts), [`src/ui/features/daily/DailyFortuneTab.tsx`](../src/ui/features/daily/DailyFortuneTab.tsx) |
| 오버레이 UI는 제타 채팅 화면을 가림 | PC 웹 `zeta-ai.io`가 중앙 모바일 폭 컬럼이고 좌우 여백이 넓다는 실측에 맞춰 **Chrome `sidePanel` API** 채택 + 방문 캐릭터 자동 수집 **인연 도감** 및 **PDF/PNG 저장** 제공 | [`public/manifest.json`](../public/manifest.json), [`src/ui/pdfExporter.ts`](../src/ui/pdfExporter.ts), [`src/ui/cardRenderer.ts`](../src/ui/cardRenderer.ts) |

---

## 3. AI와 함께 만든 과정 (Iterative Process: v1 → v8+)

화려한 결과물을 한 번에 찍어내는 대신, **가설 수립 → 실제 사이트 역분석 → 프로토타입 검증 → 사주 전문가 감수·코드 리뷰 기반 개선**을 `Worklog 001`~`011`로 반복하며 완성도를 높였습니다.

### 단계별 진화 요약

1. **초기 아이디어 비평 및 구체화 ([`001`](./001-mvp-and-site-analysis.md))**
   - 초기 아이디어(*"제타 캐릭터와 사주 궁합을 보는 익스텐션"*)에서 발생할 수 있는 두 가지 치명적 구멍(① 생일 미기재 캐릭터 존재, ② 사주만 보고 제타 플레이로 이어지지 않는 단절)을 AI와 함께 먼저 진단하고 **3단계 Fallback**과 **롤플레잉 지시문 브릿지**를 핵심 기획으로 확정했습니다.
2. **실제 `zeta-ai.io` DOM · 디자인 토큰 · iframe 제약 실측 ([`001`](./001-mvp-and-site-analysis.md))**
   - 추측으로 셀렉터를 짜지 않고 브라우저 에이전트로 실제 제타 플롯 상세(`/ko/plots/<uuid>/profile`)와 채팅방(`/ko/rooms/<uuid>`)을 조사했습니다.
   - **발견 1**: 마크다운 소개글 내부에 `<h1>`이 쓰여 단순 `h1` 조회 시 제목 오인식이 발생함을 확인 → `[data-sentry-component="PlotBasic"] span.title1` 우선 추출로 해결.
   - **발견 2**: 다인 플롯(`Arvesia`, 7인 × 이미지 5장)에서 `img` 기준 탐색 시 중복 인물이 추출됨 → `PlotCharacter` / `PlotCharacterAbout` 카드 루트 단위 순회로 해결.
   - **발견 3**: 채팅방 본문이 `https://frame.pingpong.ai` 크로스 오리진 iframe으로 격리되어 있음 → 상세 페이지 방문 시 플롯 정보를 `chrome.storage.local`에 캐싱하고, 채팅방 헤더 제목(`[data-testid="chat-header-profile"] span`)으로 매칭한 뒤 클립보드 원클릭 복사로 연결하는 안전한 아키텍처로 전환.
3. **도메인 깊이 확장 및 회귀 테스트 구축 ([`002`](./002-v2-redesign-and-hardening.md) ~ [`003`](./003-branding-readme-and-release.md))**
   - 포스텔러·점신 등 국내 대표 운세 서비스의 UX를 벤치마킹해 **정통 십신(10종) 관계**, **오행 오각형 시각화**, **다인 플롯 캐릭터×캐릭터 궁합**, **3D 운명의 패 뽑기**, **720×960 PNG 카드 렌더러**를 추가했습니다.
   - 단위 테스트 작성 중 **오행 개수 동점(2 vs 2)일 때 일간 오행 대신 배열 첫 요소(`wood`)가 대표 기질로 선택되던 버그**를 발견해 `findDominantAndWeak` 초기 기준값을 일간 오행으로 수정했습니다.
4. **과한 네온 탈피 → 요약 카드 디자인 시스템 및 한글 PDF 엔진 구현 ([`004`](./004-v3-editorial-redesign-and-pdf.md) ~ [`005`](./005-v4-moonlit-archive-and-unified-brand.md))**
   - *"네온 느낌이 과하고 정보가 한눈에 안 들어온다"*는 피드백을 반영해 디자인 스킬(`ui-ux-pro-max`, `impeccable`)의 정보 위계 원칙을 적용했습니다.
   - **「점수 이유」 가감점 분해 드로어**, **대화 태도 시뮬레이터(20종 시나리오)**, **외부 무거운 라이브러리 없이 한글 깨짐이 없는 2페이지 A4 PDF 1.4 생성기(`pdfExporter.ts`)**, **운명의 패 다중 오픈 영구 유지(`localStorage`)**를 구현했습니다.
5. **한국어 문장 자연화(조사 자동화) 및 전 탭 요약 카드 DNA 통일 ([`006`](./006-v5-summary-card-system-and-copy-overhaul.md))**
   - AI 생성 문구 특유의 딱딱한 번역투와 `와(과)`, `이(가)` 같은 괄호 조사를 없애기 위해 유니코드 한글 받침 판별 유틸(`src/shared/korean.ts`: `hasBatchim`, `josa`)을 직접 작성하고 전 엔진 문구를 직관적인 관계 언어로 전면 개고했습니다.
   - `PretendardVariable.woff2` 로컬 번들링 및 `word-break: keep-all`, `text-wrap: balance/pretty`로 한국어 줄바꿈 가독성을 잡았습니다.
6. **실사용 동기화 버그 해결 및 인터랙티브 감성 완성 ([`007`](./007-v6-refresh-fix-tilt-glow-and-duotone-icons.md))**
   - 확장 프로그램을 리로드한 뒤 기존에 열려 있던 제타 탭에서 `동기화` 버튼을 누르면 `Receiving end does not exist`로 무반응이 되던 문제를 진단해, `scripting` 권한과 `chrome.scripting.executeScript` 기반 **라이브 `content.js` 자동 재주입** 및 `tabs.onActivated` 자동 동기화로 근본 해결했습니다.
   - 사용자 피드백에 맞춰 **샴페인 골드 × 제타 퍼플 인터락 링 로고**를 전 영역(툴바·파비콘·헤더·PNG 카드)에 복원하고, 요약 카드의 **마우스 추종 3D 틸트 + 상하좌우 스포트라이트 광택(`SpotlightCard.tsx`)**과 **공용 아이콘 패스(`iconArt.ts` · `SajuIcons.tsx`)**로 제타 다크 테마와 어울리는 완성도를 확보했습니다.
7. **만세력 정밀화 · 대화 코칭 · 기기 간 동기화 ([`009`](./009-v7-design-tokens-bugfix-and-a11y.md) ~ [`010`](./010-engine-internal-logic.md))**
   - 1899~2101년 분 단위 절입 시각표(`solarTerms.generated.ts`), 서머타임·UTC+8:30 보정, 평궁합 50점 재보정, `chrome.storage.sync` 항목별 분산 동기화, 규칙 기반 대화 코칭(`chatCoach.ts` · `coachLines.ts` · `chatFrameReader.ts`) 및 KST 자정 일운 자동 갱신을 추가했습니다.
8. **제출 전 점검과 음력 생일 지원 ([`011`](./011-context-sync-and-input-accuracy.md))**
   - AI 하위 에이전트에게 역할을 나눠 평가를 맡긴 뒤, 지적을 그대로 받아들이지 않고 코드와 재현 절차로 다시 확인해 사실인 것만 고쳤습니다.
   - 페이지를 옮길 때 이전 캐릭터가 남는 문제, 다른 날짜를 생일로 읽는 문제, 반말을 존댓말로 읽는 문제 등을 실패하는 테스트부터 만들어 수정했습니다.
   - 생일을 음력·윤달로도 받게 했습니다. Chrome에 들어 있는 한국 음력을 쓰고, 1900~2100년 결과를 별도 천문 계산과 비교했습니다.
   - 빌드한 확장에서 사진을 찍다가 개발 화면에서는 보이지 않던 글꼴 문제를 찾아 고쳤고, 마지막으로 실제 제타 계정에서 동작을 확인했습니다.

---

## 4. 직무 면접 대비 — 코드 구조 및 라이브 기능 추가·수정 가이드

직무 면접에서 제출 코드를 함께 리뷰하고 즉석에서 기능을 추가·수정할 수 있도록, **브라우저 API 의존 계층(`content/`, `background/`)**, **순수 도메인 계산 엔진(`engine/`)**, **상태·스토리지(`shared/`)**, **프레젠테이션(`ui/`)**을 엄격히 분리해 두었습니다.

### 4-1. 계층별 단일 책임 지도 (현행 코드 기준)

- `src/content/zetaExtractor.ts`: 순수 DOM → `ZetaPlotContext` 변환기 (`extractZetaContextFromDoc(doc, href, pathname)`가 `Document`를 인자로 받아 `happy-dom`에서 즉시 테스트 가능, 재주입 cleanup 포함)
- `src/content/chatFrameReader.ts`: `frame.pingpong.ai` iframe 내 말풍선 모양 휴리스틱 대화 추출기 (`readChatInFrame()`)
- `src/background/serviceWorker.ts` · `src/background/tabHelpers.ts`: 탭 메시지 중계, 호스트 검증(`isZetaUrl`), 채팅방 캐시 매칭(`matchCachedPlotByTitle`), 끊긴 탭 `content.js` 라이브 재주입
- `src/engine/manse.ts` · `src/engine/solarTerms.generated.ts`: 1899~2101년 분 단위 절입 시각표 기반 60갑자 4주 8자, 서머타임 보정, 오행 분포, 십신 10종 계산
- `src/engine/lunar.ts`: 음력·윤달 → 양력 변환 (`lunarToSolar`, `hasLeapMonth`)
- `src/engine/traitMapper.ts`: 생일/나이 정규식 파서 + 성격 키워드 사전(`TRAIT_KEYWORDS`) 기반 3단계 캐릭터 사주 생성
- `src/engine/compatibility.ts`: 평궁합 50점 기준 총점, `scoreBreakdown`, 4대 세부 점수, 십신 상호 해석, Q&A 4종, 삼각관계 지시문 계산
- `src/engine/dailyLuck.ts` · `src/engine/promptGenerator.ts`: 오늘 일진 기반 일운(`computeDailyLuck`) + 케미 온도 + 톤별 3장면 셔플 + 운명의 패 3장 (`generateDailyFortune({ user, character, characterName, date? })`)
- `src/engine/reactionSimulator.ts`: 5행 × 4가지 대화 태도(`ApproachKey = 'warm' | 'direct' | 'pushpull' | 'deep'`, `APPROACH_OPTIONS`, `MATRIX`) 반응·호감도·추천 대사 시뮬레이션
- `src/engine/chatCoach.ts` · `src/engine/coachLines.ts`: 규칙 기반 화자 분리(`splitChatLog`), 말투·분위기·순간 분석(`coachChat`), 태도×순간별 다음 대사 60종 선택
- `src/shared/storage.ts` · `src/shared/korean.ts`: `chrome.storage.sync`/`local` 분산 저장·마이그레이션, 한글·숫자·영문 받침 판별 조사 자동 결합(`hasBatchim`, `josa`)

### 4-2. 면접 현장 예상 라이브 수정 시나리오 5선

#### 시나리오 A. 새로운 캐릭터 속성 키워드나 생일 표기 형식 추가
- **수정 위치**: [`src/engine/traitMapper.ts`](../src/engine/traitMapper.ts)
  - 키워드 추가: `TRAIT_KEYWORDS` 객체의 `wood | fire | earth | metal | water` 배열에 키워드 문자열 추가
  - 생일 패턴 추가: `BIRTH_PATTERNS`에 정규식 추가 (`parseBirthFromText`가 순서대로 확인)
- **즉시 검증**: `npx vitest run src/engine/__tests__/profileParsing.test.ts src/engine/__tests__/lunar.test.ts`

#### 시나리오 B. 새로운 궁합 보너스/페널티 규칙 추가 (예: 월지 궁합·특수 살 등)
- **수정 위치**: [`src/engine/compatibility.ts`](../src/engine/compatibility.ts)의 `COMPAT_WEIGHTS` 및 `evaluateCompatibility(self, partner, partnerName, options)`
  - 가중치 추가 후 `scoreBreakdown.push({ label: '...', delta: +5, reason: '...' })` 한 줄만 추가하면 UI의 **「점수 이유」 드로어**(`CompatibilityTab.tsx`)와 총점에 자동 반영됩니다.
  - 기존 배점을 바꾸면 README 배점표와 `compatibilityWeights.test.ts`도 함께 고칩니다.
- **즉시 검증**: `npx vitest run src/engine/__tests__/sajuEngine.test.ts src/engine/__tests__/compatibilityWeights.test.ts`

#### 시나리오 C. 대화 태도 시뮬레이터에 5번째 전략(예: `'jealousy'`) 추가
- **수정 위치**:
  1. [`src/engine/reactionSimulator.ts`](../src/engine/reactionSimulator.ts): `ApproachKey` 유니온에 `'jealousy'` 추가 → `APPROACH_OPTIONS`에 메타 추가 → `MATRIX` 내 5행별 반응 정의
  2. [`src/ui/iconArt.ts`](../src/ui/iconArt.ts): `APPROACH_ART`와 `APPROACH_COLOR`에 아이콘 패스·색상 추가 (`SajuIcons.tsx`의 `ApproachEmblem`과 `pdfExporter.ts`에 동시 반영)
  3. [`src/engine/chatCoach.ts`](../src/engine/chatCoach.ts) · [`src/engine/coachLines.ts`](../src/engine/coachLines.ts): `APPROACH_SIGNALS`, `APPROACH_TIE_ORDER`, `BANK`에 새 전략 분기 추가
- **결과**: [`ReactionSimulatorCard.tsx`](../src/ui/features/compatibility/ReactionSimulatorCard.tsx)가 `APPROACH_OPTIONS`를 순회 렌더링하므로 UI 버튼·게이지·복사 기능이 즉시 동작합니다.

#### 시나리오 D. 인연 도감에 '즐겨찾기(하트 핀)' 고정 기능 추가
- **수정 위치**:
  1. [`src/shared/types.ts`](../src/shared/types.ts): `HistoryEntry`에 `pinned?: boolean` 필드 추가
  2. [`src/shared/storage.ts`](../src/shared/storage.ts): `togglePinHistoryEntry(key)` 헬퍼 추가 (`upsertHistoryEntry`에서 기존 `pinned` 보존)
  3. [`src/shared/history.ts`](../src/shared/history.ts) · [`src/ui/features/my-saju/MySajuHistoryTab.tsx`](../src/ui/features/my-saju/MySajuHistoryTab.tsx): `sortHistory`에서 `pinned` 항목을 최상단 정렬하고 카드 우측에 핀 토글 버튼 연결

#### 시나리오 E. 채팅 지시문에 사용자 닉네임(`userInput.name`) 페르소나 반영
- **수정 위치**: [`src/engine/promptGenerator.ts`](../src/engine/promptGenerator.ts)의 `generateDailyFortune({ user, character, characterName, date?, userName? })` 파라미터에 `userName`을 추가하고 `josa(userName, '이/가')`로 상황 지시문에 사용자 호칭을 자연스럽게 삽입.
