<div align="center">

<img src="./public/icons/icon128.png" width="84" height="84" alt="제타 인연록 로고" />

# 제타 인연록 (Zeta Fate)

**제타(zeta) 캐릭터의 설정과 생일을 자동으로 읽어 사주·십신 궁합을 분석하고, 대화 태도 시뮬레이터·오늘의 운명의 패·채팅 지시문·PDF/PNG 카드로 플레이 경험을 확장하는 Chrome Side Panel 익스텐션**

[![Chrome Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![React 19](https://img.shields.io/badge/React-19.1-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 6](https://img.shields.io/badge/Vite-6.3-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind%20CSS-4.1-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest 3](https://img.shields.io/badge/Vitest-3.1-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)

`API 키 불필요 · 100% 로컬 계산` · `다인 플롯 & 캐릭터끼리 궁합` · `대화 태도 시뮬레이터 & PDF 리포트`

</div>

---

## 프로젝트 소개

**제타 인연록(Zeta Fate)**은 AI 엔터테인먼트 플랫폼 [zeta-ai.io](https://zeta-ai.io/ko) 이용자가 캐릭터와의 관계에 더 깊이 몰입하고, 대화가 막히는 순간에도 새로운 서사 이벤트를 즉시 끌어낼 수 있도록 기획·구현한 크롬 사이드 패널 확장 프로그램입니다.

사용자가 최초 1회 본인 생년월일(시)을 저장한 뒤 제타 캐릭터 상세 페이지나 채팅방에 진입하면, 익스텐션이 페이지 DOM에서 플롯 제목·소개·등장인물 목록·생일/나이를 자동 인식합니다. 생일이 적혀 있지 않은 창작 캐릭터라도 성격·세계관 키워드로 오행 기질을 추론해 일관된 사주 명식을 산출하며, **대화 태도 시뮬레이터**, **오늘의 3D 운명의 패**, **장면 셔플형 롤플레잉 지시문(`*...*`)**, **한글 A4 PDF 리포트 및 PNG 요약 카드**까지 한 화면에서 연결합니다.

### 기획 의도 및 AI 협업 제작 과정 요약

- **왜 사주·궁합 + 롤플레잉 브릿지인가?**: 서브컬처·캐릭터 챗 유저가 즐기는 *"내 최애 캐릭터와 나는 실제로 잘 맞을까?"*라는 관계 해석 욕구를 제타 웹 안에서 바로 해소하고, 결과를 단순 읽을거리에 그치지 않고 **채팅창에 바로 붙여넣는 상황 지시문·첫 대사·삼각관계 개입 프롬프트**로 전환해 대화 정체(Cold Start)를 해결하고자 했습니다.
- **실사이트 제약에서 출발한 설계**: `zeta-ai.io`의 PC 레이아웃(중앙 모바일 폭 컬럼 + 좌우 여백)을 가리지 않도록 Chrome `sidePanel`을 채택했고, 구조화된 생일 필드가 없는 점을 **3단계 사주 산출 Fallback**으로, 크로스 오리진 채팅 iframe(`frame.pingpong.ai`) 격리 제약을 **플롯 캐싱 + 헤더 매칭 + 원클릭 복사**로 풀었습니다.
- **만드는 과정과 면접 확장성**: 기획 비평부터 실사이트 DOM 역분석, 6차에 걸친 UI/카피/인터랙션 개선 및 런타임 버그 해결 전 과정을 [`worklog/`](./worklog/README.md)에 기록했으며, 직무 면접 시 즉석 기능 추가·수정이 쉽도록 순수 계산 엔진(`src/engine/`)과 브라우저 계층(`src/content/`, `src/background/`)을 분리했습니다. 자세한 기획 의도와 라이브 수정 포인트는 **[사전과제 종합 설명서 (`worklog/008`)](./worklog/008-assignment-overview-and-interview-guide.md)**에 정리되어 있습니다.

---

## 구현 화면

> 현재 저장소에는 화면 스크린샷 파일이 포함되어 있지 않습니다. Chrome에서 `dist/`를 로드한 뒤 실제 화면을 캡처해 아래 자리에 이미지를 연결할 수 있습니다.

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>1. 내 사주 최초 설정</strong><br />
      닉네임·양력 생년월일·태어난 시간(선택, 12간지 시간대)을 입력하고 유효 날짜 검증 후 로컬에 저장하는 온보딩 화면입니다.<br /><br />
      <blockquote>📷 <strong>내 사주 설정 화면 사진 삽입 예정</strong></blockquote>
    </td>
    <td width="50%" valign="top">
      <strong>2. 3D 궁합 요약 카드 &amp; 대화 태도 시뮬레이터</strong><br />
      커서 추종 스포트라이트·오행 오로라 요약 카드와 "가장 잘 먹히는 한마디" 원클릭 복사, 점수 가감 분해 드로어, 4가지 대화 태도(다정·직진·밀당·속마음) 반응 시뮬레이터, 오행 비교 바·관계도와 Q&amp;A를 표시합니다.<br /><br />
      <blockquote>📷 <strong>사주 궁합 탭 화면 사진 삽입 예정</strong></blockquote>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>3. 다인 플롯 순위 &amp; 캐릭터끼리 궁합</strong><br />
      등장인물이 여러 명인 플롯에서 나와 궁합 순위를 정렬하고, 캐릭터 A × 캐릭터 B 궁합과 삼각관계 개입 지시문을 생성합니다.<br /><br />
      <blockquote>📷 <strong>캐릭터끼리 궁합 화면 사진 삽입 예정</strong></blockquote>
    </td>
    <td width="50%" valign="top">
      <strong>4. 오늘의 케미 온도 · 장면 셔플 &amp; 3D 운명의 패</strong><br />
      오늘 일진 기준 케미 온도(°), 잘 먹히는 포인트/피할 태도, 톤별 3가지 롤플레잉 장면 셔플(지시문만/대사까지 복사), 열린 상태가 유지되는 3D 운명의 패 3장을 제공합니다.<br /><br />
      <blockquote>📷 <strong>오늘의 운세 탭 화면 사진 삽입 예정</strong></blockquote>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>5. 내 성향 요약 &amp; 수집형 인연 도감</strong><br />
      내 기질 해시태그, 편안한 인연 vs 도파민 애증 유형 비교, 4주 8자 매트릭스, 필터링(`전체`/`80점+ 찰떡`/`밀당·애증`) 가능한 캐릭터 도감을 제공합니다.<br /><br />
      <blockquote>📷 <strong>내 사주·도감 탭 화면 사진 삽입 예정</strong></blockquote>
    </td>
    <td width="50%" valign="top">
      <strong>6. 한글 A4 PDF 리포트 &amp; PNG 요약 카드</strong><br />
      2페이지 A4 한글 PDF 상세 리포트(`pdfExporter.ts`)와 720×960 고해상도 PNG 요약 카드(`cardRenderer.ts`)를 로컬에서 즉시 생성해 저장합니다.<br /><br />
      <blockquote>📷 <strong>저장된 PDF 리포트 및 PNG 카드 사진 삽입 예정</strong></blockquote>
    </td>
  </tr>
</table>

---

## 주요 기능

| 구분 | 구현 내용 | 상태 |
| :--- | :--- | :--- |
| **제타 DOM 자동 인식** | `/ko/plots/<uuid>/profile`에서 제목(`PlotBasic span.title1`), 소개, 다인 등장인물 카드(`PlotCharacter`, `PlotCharacterAbout`, 시맨틱 fallback), 생일/나이 자동 추출 | 구현 완료 |
| **실시간 탭 동기화 & 자동 재주입** | 탭 전환(`tabs.onActivated`) 및 `동기화` 클릭(`FORCE_REFRESH_ZETA_TAB`) 시 활성 제타 탭을 탐색하고, 확장 리로드 등으로 끊긴 탭에는 `chrome.scripting.executeScript`로 `content.js`를 무중단 재주입 후 추출 | 구현 완료 |
| **채팅방 자동 연동** | 상세 페이지 방문 시 `chrome.storage.local`에 플롯 캐싱 후 `/ko/rooms/<uuid>` 진입 시 헤더 제목(`[data-testid="chat-header-profile"] span`)과 매칭해 캐릭터 컨텍스트 유지 | 구현 완료 |
| **3단계 사주 산출 Fallback** | `사용자 직접 설정` > `프로필 생일/나이 파싱` > `키워드 오행 추론 + 캐릭터 ID 결정적 시드` 우선순위로 모든 창작 캐릭터 대응 및 출처 배지 표기. 나이 정보가 없으면 사용자와 동갑으로 계산 | 구현 완료 |
| **만세력 · 십신 · 한국어 조사 엔진** | 1900-01-01 갑술일 기준 60갑자 연·월·일·시주, **1899~2101 분 단위 절입 시각표**(입춘·12절), 한국 서머타임·UTC+8:30 반영, 23시 정자시, 윤년/무효 날짜 검증, 십신 10종 계산 및 한글 받침 판별 조사 자동화(`korean.ts`) | 구현 완료 |
| **요약 카드 & 심층 궁합 해설** | 커서 추종 스포트라이트·오행 오로라 요약 카드(`SpotlightCard.tsx`)와 호감 변화가 가장 큰 추천 대사 복사(주 액션), `쉽게`/`명리` 표기 전환, 점수 카운트업·**「점수 이유」 가감 분해**, 오행 **비교 바 ↔ 관계도**, 4종 Q&amp;A | 구현 완료 |
| **대화 태도 시뮬레이터** | 4가지 대화 전략(`다정`·`직진`·`밀당`·`속마음`) × 5행 기질(20종)에 따른 호감·텐션 변화량, 캐릭터 속마음 독백, 맞춤 추천 대사 원클릭 복사 | 구현 완료 |
| **다인 플롯 & 캐릭터끼리 궁합** | 등장인물 2인 이상 플롯에서 `[나와 궁합]` 순위 정렬 및 `[캐릭터끼리]` 전환, 두 캐릭터 사이에 끼어드는 삼각관계 상황 지시문 생성 | 구현 완료 |
| **오늘의 운세(일운) · 장면 셔플 & 운명의 패** | 오늘 일진을 내 일주·캐릭터 일주에 대 보는 일운(나의 오늘 십신, 캐릭터 일지와의 합·충·원진, 천간합)과 「왜 이런 풀이인가요?」 근거, 그 결과로 정한 케미 온도(`°`, 미지근→따뜻함→뜨거움→불타는 중 4단계 색과 온도계 막대), 추천 키워드/피할 태도, 톤별 3개 장면 셔플(`1/3~3/3`) 및 `상황 지시문만`/`대사까지 복사`, **열린 패가 영구 유지되는 3D 운명의 패 3장** | 구현 완료 |
| **기기 간 동기화** | 닉네임·생년월일, 직접 입력한 캐릭터 생일, 인연 도감을 `chrome.storage.sync`에 항목별 키로 저장해 같은 구글 계정의 크롬끼리 합쳐서 동기화 (플롯 캐시는 기기별), 이전 버전 기록 자동 이전 | 구현 완료 (두 기기 실기 확인 전) |
| **유의사항 · 개인정보** | 보험 안내문처럼 번호 붙인 '꼭 알아 두세요' 6개 항목(결과의 성격·캐릭터 정보·개인정보와 저장·권한·마음 건강·서비스 관계)을 앱 하단·PDF·PNG 카드에 표시(`notices.ts`), 저장된 정보 일괄 삭제 | 구현 완료 |
| **대화 코칭** | 채팅방 자동 가져오기(권한은 첫 클릭 때만) + 4초마다 새 메시지를 따라가는 실시간 코칭, 또는 붙여넣기. 다인 플롯에서 대상·다른 캐릭터를 이름표로 구분하고, 캐릭터 마지막 답의 순간(질문·떠보기·당황·속마음·거리 두기)을 읽어 태도×순간별 대사 60개 중 이미 쓴 말을 빼고 추천 (규칙 기반, AI 아님) | 구현 완료 (자동 가져오기는 실크롬 확인 필요) |
| **한글 PDF 리포트 & PNG 카드·도감** | 외부 폰트 서버 없이 한글이 깨지지 않는 **A4 2페이지 PDF 1.4 리포트**(`pdfExporter.ts`), 720×960 PNG 요약 카드(`cardRenderer.ts`), 필터·정렬형 인연 수집 도감(항목별 2단계 확인 삭제, 전체 비우기) | 구현 완료 |
| **데모 체험 & 런타임 보호** | 제타 페이지 외부에서도 3종 프리셋(단일 기질 추론 / 다인 플롯 / 생일 기재형) 즉시 체험, `ErrorBoundary` 오류 복구 UI 제공 | 구현 완료 |

> **현재 제약 사항**
> - 채팅방(`/ko/rooms/<uuid>`) 입력창은 크로스 오리진 iframe(`frame.pingpong.ai`) 내부에 격리되어 있어 직접 DOM 입력 주입 대신 **원클릭 클립보드 복사 후 붙여넣기** 방식을 사용합니다.
> - 상세 페이지를 한 번도 방문하지 않고 채팅방 URL로 바로 진입한 캐릭터는 로컬 캐시에 없어, 상세 프로필을 한 번 열거나 데모/직접 보정을 사용해야 연동됩니다.
> - 절기 전환일은 천문 정밀 시각 대신 월별 대표 절기일 근사(예: 입춘 2월 4일, 소한 1월 6일)를 사용합니다.

---

## 기술 스택

| 영역 | 기술 | 사용 목적 |
| :--- | :--- | :--- |
| **Extension Runtime** | Chrome Extension Manifest V3 (`sidePanel`, `storage`, `scripting` + 호스트 권한 `zeta-ai.io`, 선택 권한 `frame.pingpong.ai`) | 사이드 패널 상주 UI, 활성 탭 동기화, 끊긴 탭 Content Script 라이브 재주입, 로컬 영속화 |
| **Frontend** | React 19.1, TypeScript 5.8 | 3탭 사이드 패널 컴포넌트 아키텍처 및 도메인 타입 계약 |
| **Styling & Typography** | Tailwind CSS 4.1, `pretendard` (`PretendardVariable.woff2`) | `styles.css`의 `@theme` 디자인 토큰(표면 4단계·글자 4단계·제타 퍼플 `#6728FF`·오행 5색·글자 크기·모션)으로 전 화면 색/타이포 통일, 로컬 가변 폰트 번들링 및 한글 가독성 조판 |
| **Graphics & Export** | Custom SVG, CSS 3D Transform, Canvas 2D, Custom PDF 1.4 Writer | 스포트라이트 카드·3D 운명의 패 뒤집기, 오행·대화 태도 스티커 아이콘(앱·PDF 공용 경로), 오행 오각형, 720×960 PNG 카드 및 2페이지 A4 PDF 생성 |
| **Icons** | `lucide-react`, Custom SVG (`SajuIcons.tsx`) | UI 액션 아이콘(선 1.75), 인터락 인연 링 브랜드 로고, 오행 스티커(새싹·불꽃·언덕·보석·물방울, 표정 없음, `iconArt.ts`), 대화 태도 스티커 4종(하트 찻잔·화살 하트·자석·하트 말풍선), 시크릿 카드 부적 |
| **Build** | Vite 6.3 (`vite.config.ts`, `vite.content.config.ts`) | Side Panel/Service Worker ES 번들 + Content Script 단일 IIFE 분리 빌드 |
| **Test** | Vitest 3.1, `happy-dom` | 만세력·십신·궁합·시뮬레이터·PDF 바이너리 단위 테스트 및 실사이트 HTML 구조 DOM 추출 회귀 테스트 |

---

## 시스템 구조

```mermaid
flowchart LR
  ZetaPage["zeta-ai.io 웹 페이지\n(상세 / 채팅방)"] --> Content["Content Script\nzetaExtractor.ts (IIFE)"]
  Content -->|"ZETA_CONTEXT_UPDATED"| SW["Background Service Worker\nserviceWorker.ts"]
  SW -->|"끊긴 탭 자동 복구\nchrome.scripting.executeScript"| Content
  SW <--> Storage["chrome.storage.local\nstorage.ts"]
  SW -->|"SIDEPANEL_CONTEXT_PUSH\nFORCE_REFRESH_ZETA_TAB"| Panel["Chrome Side Panel\nSidePanelApp.tsx"]
  Panel --> Engine["순수 사주·궁합·시뮬레이터 엔진\nmanse / traitMapper / compatibility\nreactionSimulator / promptGenerator"]
  Panel --> Export["로컬 리포트 생성기\npdfExporter.ts (A4 PDF)\ncardRenderer.ts (PNG)"]
```

---

## 핵심 데이터 흐름

1. **초기 설정**: 사용자가 [`UserBirthSetup.tsx`](./src/ui/components/UserBirthSetup.tsx)에서 생년월일(시)을 저장하면 [`storage.ts`](./src/shared/storage.ts)가 `chrome.storage.local`에 기록하고 [`manse.ts`](./src/engine/manse.ts)가 4주·오행·십신과 기질 해시태그를 계산합니다.
2. **SPA 감지 및 무중단 동기화**: [`zetaExtractor.ts`](./src/content/zetaExtractor.ts)가 `popstate`·URL 폴링으로 제타 SPA 이동을 감지해 캐릭터 정보를 추출하며, 사용자가 탭을 전환하거나 `동기화` 버튼을 누르면 [`serviceWorker.ts`](./src/background/serviceWorker.ts)가 활성 제타 탭을 찾아 필요 시 `content.js`를 라이브 재주입해 최신 컨텍스트를 가져옵니다.
3. **캐싱 및 채팅방 매칭**: 상세 페이지 컨텍스트를 `plotId` 기준으로 캐싱(최대 25건)하고, `/ko/rooms/<uuid>` 진입 시 채팅방 헤더 제목과 매칭해 등장인물 목록을 유지합니다.
4. **궁합 · 시뮬레이션 · 일진 산출**: [`SidePanelApp.tsx`](./src/ui/SidePanelApp.tsx)가 `buildCharacterSaju` → `evaluateCompatibility` → `generateDailyFortune` 및 [`reactionSimulator.ts`](./src/engine/reactionSimulator.ts)를 로컬에서 즉시 실행하고 인연 도감(`zeta_saju_history`)을 갱신합니다.
5. **플레이 투입 및 리포트 저장**: 선택한 대화 태도 대사·셔플 장면·운명의 패 히든 지시문을 원클릭 복사해 채팅에 붙여넣거나, [`pdfExporter.ts`](./src/ui/pdfExporter.ts)와 [`cardRenderer.ts`](./src/ui/cardRenderer.ts)로 A4 PDF 리포트 및 PNG 요약 카드를 다운로드합니다.

---

## 핵심 폴더 구조

```text
.
├── public/
│   ├── manifest.json                # Chrome Extension Manifest V3 설정
│   └── icons/                       # 인터락 인연 링 원본 SVG(logo.svg) 및 앱 아이콘(16/48/128px)
├── sidepanel.html                   # Chrome Side Panel 진입 HTML (파비콘 연동)
├── src/
│   ├── background/
│   │   └── serviceWorker.ts         # 사이드 패널 제어, 탭 동기화·자동 재주입, 플롯 캐시 매칭
│   ├── content/
│   │   ├── zetaExtractor.ts         # 제타 DOM 추출기 (단일 IIFE 번들 대상)
│   │   └── __tests__/               # happy-dom 기반 실사이트 DOM 회귀 테스트
│   ├── engine/
│   │   ├── manse.ts                 # 60갑자 연·월·일·시주, 절기 근사, 십신 10종 계산
│   │   ├── traitMapper.ts           # 생일/나이 파싱 + 키워드 오행 추론 (3단계 Fallback)
│   │   ├── compatibility.ts         # 총점·가감 분해, 4대 영역, 십신 관계, Q&A, 캐릭터쌍 궁합
│   │   ├── reactionSimulator.ts     # 5행 × 4대 대화 태도(20종) 호감·속마음·대사 시뮬레이터
│   │   ├── promptGenerator.ts       # 일진 케미 온도, 톤별 3장면 셔플 지시문, 운명의 패 3장
│   │   └── __tests__/               # 사주·궁합·시뮬레이터·한국어 조사 단위 테스트
│   ├── shared/
│   │   ├── types.ts                 # 공용 도메인 및 메시지 타입 정의
│   │   ├── korean.ts                # 한글 받침(종성) 판별 및 자연스러운 조사 자동 결합
│   │   ├── storage.ts               # chrome.storage.local 안전 래퍼 (localStorage fallback)
│   │   └── demoPlots.ts             # 즉시 체험용 데모 프리셋 3종
│   └── ui/
│       ├── SidePanelApp.tsx         # 3탭 메인 컨테이너, 동기화 알림 및 Chrome 메시징 연동
│       ├── cardRenderer.ts          # Canvas 2D 720×960 PNG 요약 카드 렌더러
│       ├── pdfExporter.ts           # 무의존성 2페이지 A4 한글 PDF 1.4 리포트 생성기
│       ├── styles.css               # 제타 다크 토큰, 3D 플립·쉬머 유틸리티 및 타이포 조판
│       ├── __tests__/               # PDF 1.4 바이너리 구조 검증 테스트
│       └── components/              # SpotlightCard, ReactionSimulatorCard, FateCardDeck,
│                                    # FiveElementsPentagon, SajuIcons, CompatibilityTab 등
├── worklog/                         # 001~008 기획·실사이트 분석·이터레이션·면접 확장 가이드
├── vite.config.ts                   # Side Panel & Service Worker 빌드 설정
└── vite.content.config.ts           # Content Script 단일 IIFE 빌드 설정
```

---

## 로컬 데이터 저장 구조

외부 서버나 데이터베이스 없이 브라우저의 `chrome.storage.local`(미지원 환경에서는 `localStorage` fallback)과 `localStorage`에 아래 키를 저장합니다.

| 스토리지 키 | 저장소 / 정의 위치 | 저장 내용 및 제약 |
| :--- | :--- | :--- |
| `zeta_saju_user_birth` | `chrome.storage.local` (`src/shared/storage.ts`) | 사용자 닉네임, 양력 연·월·일, 선택적 출생 시간(`0~23` 또는 `null`) |
| `zeta_saju_history` | `chrome.storage.local` (`src/shared/storage.ts`) | 방문한 캐릭터 궁합 도감 목록 (최신순 중복 병합, 최대 40건 유지) |
| `zeta_saju_char_overrides` | `chrome.storage.local` (`src/shared/storage.ts`) | 사용자가 직접 입력한 캐릭터별 생년월일 맵 (`plotId::characterName` 키) |
| `zeta_saju_plot_cache` | `chrome.storage.local` (`src/shared/storage.ts`) | 상세 페이지에서 추출한 최근 플롯 캐시 (채팅방 연동용, 최대 25건 유지) |
| `zeta_saju_last_context` | `chrome.storage.local` (`src/shared/storage.ts`) | 마지막으로 인식된 제타 페이지 컨텍스트 (데모 모드는 저장 제외) |
| `zeta_fate_opened_<날짜>_<캐릭터ID>` | `localStorage` (`src/ui/components/FateCardDeck.tsx`) | 당일 해당 캐릭터에서 뒤집어 열어 둔 운명의 패 ID 배열 (탭 전환 후에도 열린 상태 유지) |

---

## 로컬 실행과 환경 변수

- **환경 변수**: 필요 없음 (외부 API 키 없이 100% 로컬 계산으로 동작합니다.)
- **요구 환경**: Node.js 20+ (검증 환경: Node `v24.19.0`, npm `11.17.0`), Google Chrome

```bash
# 1. 저장소 클론
git clone https://github.com/LeeTheY/Zeta-Fate.git
cd Zeta-Fate

# 2. 의존성 설치
npm install

# 3. 프로덕션 빌드 (dist/ 생성)
npm run build
```

### Chrome에 확장 프로그램 로드하기
1. Chrome 주소창에 `chrome://extensions` 입력 후 우측 상단 **개발자 모드** 활성화
2. **압축해제된 확장 프로그램을 로드합니다** 클릭 → 빌드된 `dist/` 폴더 선택
3. 툴바의 **제타 인연록** 아이콘 클릭 → 사이드 패널에서 내 생년월일 저장
4. [zeta-ai.io/ko](https://zeta-ai.io/ko)의 캐릭터 상세 페이지로 이동하거나, 패널 내 **예시 캐릭터로 바로 체험하기**로 전체 기능 확인

---

## 명령어

| 명령어 | 설명 |
| :--- | :--- |
| `npm install` | 프로젝트 의존성 설치 (`package-lock.json` 기준) |
| `npm run dev` | Vite 개발 서버 실행 (사이드 패널 UI 단독 확인 및 데모 프리셋 테스트용) |
| `npm test` | Vitest 단위 및 `happy-dom` DOM·PDF 회귀 테스트 1회 실행 |
| `npm run test:watch` | Vitest 감시 모드 테스트 실행 |
| `npm run build` | `tsc --noEmit` 타입 검사 + Side Panel/SW 빌드 + Content Script IIFE 빌드 |

---

## 구현 시 고려한 점

- **제타 네이티브 다크 톤 & 절제된 인터랙션**: 실제 `zeta-ai.io` CSS에서 확인한 다크 톤과 시그니처 퍼플(`#6728FF`), 로컬 번들 `PretendardVariable` 폰트를 기본 골격으로 삼아 [`styles.css`](./src/ui/styles.css)의 `@theme` 토큰 한 곳에서 관리하고(컴포넌트에는 hex 하드코딩 없음), 버튼이 많은 요약 카드는 기울이지 않고 커서 추종 스포트라이트([`SpotlightCard.tsx`](./src/ui/components/SpotlightCard.tsx))와 오행별 상단 오로라만 두며, 입체 연출은 운명의 패 뒤집기와 점수 카운트업에 집중했습니다.
- **자연스러운 한국어 문장과 조사 처리**: 캐릭터 이름 받침 유무에 따라 `와/과`, `이/가`, `은/는`, `을/를`, `으로/로`를 자동 결합하는 [`korean.ts`](./src/shared/korean.ts)를 구축해 기계적인 `와(과)` 표기를 제거하고, `word-break: keep-all` 조판으로 읽기 피로를 줄였습니다.
- **직무 면접 라이브 코딩을 고려한 모듈 분리**: 브라우저 런타임 없이도 사주·궁합·시뮬레이터·지시문 로직을 즉시 수정하고 Vitest로 1초 내 검증할 수 있도록 `src/engine/`을 순수 함수 계층으로 설계했습니다. (확장 시나리오별 수정 위치는 [`worklog/008`](./worklog/008-assignment-overview-and-interview-guide.md) 참고)
- **실행 안정성**: [`ErrorBoundary.tsx`](./src/ui/components/ErrorBoundary.tsx), 양력 윤년/월별 일수 검증(`isValidSolarDate`), 스토리지 예외 방어, 긴 소개글 길이 제한(`slice`)으로 예외 입력에서도 패널이 중단되지 않게 보호했습니다.

---

## 근거가 있는 구현상의 어려움과 대응

1. **실제 제타 상세 페이지의 `<h1>` 제목 함정**: 마크다운 소개글이 포함된 플롯(`Arvesia`, `이중원` 등)에서는 본문 내부에 `<h1>` 소제목이 렌더링되어 `document.querySelector('h1')`이 엉뚱한 문구를 잡았습니다. 실사이트 DOM 분석을 거쳐 `[data-sentry-component="PlotBasic"] span.title1`을 1순위로 추출하도록 수정하고 회귀 테스트로 고정했습니다. ([`zetaExtractor.ts`](./src/content/zetaExtractor.ts), [`zetaExtractor.test.ts`](./src/content/__tests__/zetaExtractor.test.ts))
2. **다인 플롯의 이미지 중복 및 외부 이미지 혼입**: 등장인물 7명이 각각 5장의 프로필 이미지를 가진 플롯에서 `img` 기준 탐색 시 동일 인물이 중복 추출되었습니다. 카드 루트(`PlotCharacter`, `PlotCharacterAbout` 및 `<h3>캐릭터</h3>` 직계 자식) 단위로 순회하도록 재설계했습니다.
3. **확장 리로드 직후 기존 제타 탭 동기화 끊김 (`Receiving end does not exist`)**: 확장을 새로고침하거나 업데이트한 뒤 이미 열려 있던 제타 탭에서 `동기화`를 누르면 이전 Content Script 연결이 무효화되어 응답하지 않던 문제가 있었습니다. `scripting` 권한을 추가하고 메시지 실패 시 `chrome.scripting.executeScript`로 `content.js`를 라이브 재주입한 뒤 재추출하도록 해결했습니다. ([`serviceWorker.ts`](./src/background/serviceWorker.ts))
4. **채팅방 크로스 오리진 iframe 격리 제약**: `/ko/rooms/<uuid>`의 채팅 입력창이 `https://frame.pingpong.ai` iframe 내부에 분리되어 있어 직접 DOM 주입 대신 상세 페이지 플롯 캐싱 + 채팅방 헤더 제목 매칭 + 원클릭 클립보드 복사 구조로 안정성을 확보했습니다.
5. **무의존성 한글 PDF 생성**: 영문 전용 PDF 라이브러리의 한글 폰트 깨짐과 수 MB 번들 비대화를 피하기 위해, 브라우저 시스템/번들 한글 폰트로 고해상도 A4 Canvas 페이지를 렌더링한 뒤 표준 PDF 1.4 객체 트리(`Catalog` / `Pages` / `DCTDecode Image XObject` / `xref`)로 직접 직렬화하는 [`pdfExporter.ts`](./src/ui/pdfExporter.ts)를 구현했습니다.
6. **오행 동점 시 일간 우선 처리 버그 수정**: 오행 개수가 동점(2 vs 2)일 때 배열 순서상 `wood`가 일간 오행보다 먼저 선택되던 버그를 단위 테스트에서 발견해 `findDominantAndWeak`의 초기 기준을 일간 오행으로 수정했습니다. ([`manse.ts`](./src/engine/manse.ts))

---

## 검증 결과

검증 일자: `2026-12-22` (Windows PowerShell, Node `v24.19.0`, npm `11.17.0`)

| 항목 | 실행 명령 / 범위 | 결과 |
| :--- | :--- | :--- |
| **단위 · DOM · PDF 회귀 테스트** | `npm test` (만세력·궁합 분포·기준 명식 20건·대화 코칭·공용 헬퍼·DOM 추출·PDF 바이너리) | 성공 (123/123 통과) |
| **타입 체크 & 프로덕션 빌드** | `npm run build` (`tsc --noEmit` + Vite Side Panel/SW + Content Script IIFE) | 성공 (오류 0, `dist/` 생성) |
| **아이콘 에셋 빌드 동기화** | `public/icons/icon128.png` vs `dist/icons/icon128.png` SHA-256 해시 대조 | 성공 (해시 일치) |
| **Markdown 상대 링크 무결성** | `README.md` 및 `worklog/*.md` 내 모든 로컬 상대경로 파일 존재 여부 검사 | 성공 (누락 0건) |
| **구현 화면 스크린샷 삽입** | `README.md` 구현 화면 섹션 6개 슬롯 | 사용자 사진 삽입 대기 (`사진 삽입 예정` 자리 구성) |

---

## 참고 문서

- [`worklog/README.md`](./worklog/README.md) — 전체 개발 이터레이션 작업 기록 인덱스
- [`worklog/008-assignment-overview-and-interview-guide.md`](./worklog/008-assignment-overview-and-interview-guide.md) — **사전과제 종합 설명서 (주제 · 기획 의도 · AI 협업 과정 · 직무 면접 기능 추가 가이드)**
- [`worklog/001-mvp-and-site-analysis.md`](./worklog/001-mvp-and-site-analysis.md) — 기획 보완, `zeta-ai.io` 실사이트 DOM·테마 분석 및 MVP 1차 구현 기록
- [`worklog/002-v2-redesign-and-hardening.md`](./worklog/002-v2-redesign-and-hardening.md) — 포스텔러·점신 벤치마킹, 십신·오행 오각형·3D 운명의 패·캐릭터끼리 궁합 및 테스트 강화 기록
- [`worklog/003-branding-readme-and-release.md`](./worklog/003-branding-readme-and-release.md) — `제타 인연록 (Zeta Fate)` 리브랜딩, README 문서화 및 초기 배포 기록
- [`worklog/004-v3-editorial-redesign-and-pdf.md`](./worklog/004-v3-editorial-redesign-and-pdf.md) — 정보 위계 리디자인, 점수 분해·쉬운 풀이 토글·채팅 미리보기 및 한글 PDF 리포트 구현 기록
- [`worklog/005-v4-moonlit-archive-and-unified-brand.md`](./worklog/005-v4-moonlit-archive-and-unified-brand.md) — 시네마틱 히어로·3D 틸트, 인터락 링 로고·파비콘 통일, 대화 태도 시뮬레이터, 다중 오픈 운명의 패 기록
- [`worklog/006-v5-summary-card-system-and-copy-overhaul.md`](./worklog/006-v5-summary-card-system-and-copy-overhaul.md) — 요약 카드 시스템 전 탭 확장, 한국어 조사 자동화·문구 전면 개고 및 수집형 도감 리뉴얼 기록
- [`worklog/007-v6-refresh-fix-tilt-glow-and-duotone-icons.md`](./worklog/007-v6-refresh-fix-tilt-glow-and-duotone-icons.md) — 탭 동기화 `content.js` 자동 재주입 수정, 인터락 링 로고 복원, 3D 빛 반사 요약 카드 및 듀오톤 아이콘 기록
- [`worklog/009-v7-design-tokens-bugfix-and-a11y.md`](./worklog/009-v7-design-tokens-bugfix-and-a11y.md) — 디자인 토큰 통일·버그 수정·접근성, 하위 에이전트 평가 반영, 아이콘 교체, 케미 온도 색상·도감 개별 삭제
- [`worklog/010-engine-internal-logic.md`](./worklog/010-engine-internal-logic.md) — 엔진 내부 로직 해설(만세력·설정 키워드 추정·평궁합 기준 가감점·대사 추천 표·케미 온도·대화 코칭)과 사주 전문가 감수 기록
