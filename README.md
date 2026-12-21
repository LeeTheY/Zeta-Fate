<div align="center">

<img src="./public/icons/icon128.png" width="84" height="84" alt="제타 인연록 로고" />

# 제타 인연록 (Zeta Fate)

**제타(zeta) 캐릭터의 설정과 생일을 자동으로 읽어 사주·십신 궁합을 분석하고, 오늘의 운명의 패와 채팅 지시문·부적 카드로 플레이 경험을 확장하는 Chrome Side Panel 익스텐션**

[![Chrome Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![React 19](https://img.shields.io/badge/React-19.1-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 6](https://img.shields.io/badge/Vite-6.3-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind%20CSS-4.1-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest 3](https://img.shields.io/badge/Vitest-3.1-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)

`API 키 불필요 · 100% 로컬 계산` · `다인 플롯 & 캐릭터끼리 궁합` · `제타 다크 디자인 시스템 일치`

</div>

---

## 프로젝트 소개

**제타 인연록(Zeta Fate)**은 AI 엔터테인먼트 플랫폼 [zeta-ai.io](https://zeta-ai.io/ko) 이용자가 캐릭터와 더 깊이 몰입하고, 대화가 막히는 순간에도 새로운 서사 이벤트를 쉽게 끌어낼 수 있도록 만든 크롬 사이드 패널 확장 프로그램입니다.

사용자가 최초 1회 본인 생년월일(시)을 저장한 뒤 제타 캐릭터 상세 페이지에 들어가면, 익스텐션이 페이지 DOM에서 플롯 제목·소개·등장인물 목록·생일/나이를 자동 인식합니다. 생일이 적혀 있지 않은 판타지·창작 캐릭터라도 성격·세계관 키워드로 오행 기질을 추론해 일관된 사주 명식을 산출하며, 매일 바뀌는 일진(오늘의 운세)과 3D 운명의 패 뽑기를 통해 제타 채팅방에 바로 붙여넣을 수 있는 상황 지시문과 PNG 부적 카드를 제공합니다.

---

## 구현 화면

> 현재 저장소에는 화면 스크린샷 파일이 포함되어 있지 않습니다. Chrome에서 `dist/`를 로드한 뒤 실제 화면을 캡처해 아래 자리에 이미지를 연결할 수 있습니다.

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>1. 내 사주 최초 설정</strong><br />
      닉네임·양력 생년월일·태어난 시간(선택)을 입력하고 유효 날짜 검증 후 로컬에 저장하는 온보딩 화면입니다.<br /><br />
      <blockquote>📷 <strong>내 사주 설정 화면 사진 삽입 예정</strong></blockquote>
    </td>
    <td width="50%" valign="top">
      <strong>2. 사주 궁합 &amp; 오행 관계도</strong><br />
      원형 점수 게이지, 4대 영역 점수(설렘·대화·텐션·지속력), 십신 상호 관계, 인터랙티브 오행 오각형, 질문별 Q&amp;A 아코디언을 표시합니다.<br /><br />
      <blockquote>📷 <strong>사주 궁합 탭 화면 사진 삽입 예정</strong></blockquote>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>3. 다인 플롯 &amp; 캐릭터끼리 궁합</strong><br />
      등장인물이 여러 명인 플롯에서 나와 궁합 순위를 정렬하고, 캐릭터 A × 캐릭터 B 궁합과 삼각관계 개입 지시문을 생성합니다.<br /><br />
      <blockquote>📷 <strong>캐릭터끼리 궁합 화면 사진 삽입 예정</strong></blockquote>
    </td>
    <td width="50%" valign="top">
      <strong>4. 오늘의 운명의 패 &amp; 채팅 지시문</strong><br />
      3장의 부적 패 중 1장을 3D 플립으로 뽑아 히든 지시문을 열고, 행운 컬러·주의 행동·오행 맞춤 지시문 3종을 원클릭 복사합니다.<br /><br />
      <blockquote>📷 <strong>오늘의 운세 탭 화면 사진 삽입 예정</strong></blockquote>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>5. 내 4주 8자 &amp; 궁합 도감</strong><br />
      연·월·일·시주 한자·십신 매트릭스 클릭 해설, 오행 분포 바, 방문한 캐릭터 궁합 도감과 취향 오행 통계를 제공합니다.<br /><br />
      <blockquote>📷 <strong>내 사주·도감 탭 화면 사진 삽입 예정</strong></blockquote>
    </td>
    <td width="50%" valign="top">
      <strong>6. 인연 궁합 부적 카드 (PNG)</strong><br />
      Canvas 2D로 720×960 고해상도 부적 카드(점수·십신·4대 영역 바·캐릭터 썸네일 합성)를 생성해 다운로드합니다.<br /><br />
      <blockquote>📷 <strong>저장된 PNG 부적 카드 사진 삽입 예정</strong></blockquote>
    </td>
  </tr>
</table>

---

## 주요 기능

| 구분 | 구현 내용 | 상태 |
| :--- | :--- | :--- |
| **제타 DOM 자동 인식** | `/ko/plots/<uuid>/profile`에서 제목(`PlotBasic span.title1`), 소개, 다인 등장인물 카드(`PlotCharacter`, `PlotCharacterAbout`, 시맨틱 fallback), 생일/나이 자동 추출 | 구현 완료 |
| **채팅방 자동 연동** | 상세 페이지 방문 시 `chrome.storage.local`에 플롯 캐싱 후 `/ko/rooms/<uuid>` 진입 시 헤더 제목(`[data-testid="chat-header-profile"] span`)과 매칭해 유지 | 구현 완료 |
| **3단계 사주 산출 Fallback** | `사용자 직접 설정` > `프로필 생일/나이 파싱` > `키워드 오행 추론 + 캐릭터 ID 결정적 시드` 우선순위로 모든 캐릭터 대응 및 출처 배지 표기 | 구현 완료 |
| **만세력 & 정통 십신 엔진** | 1900-01-01 갑술일 기준 60갑자 연·월·일·시주, 절기(소한·입춘 근사), 윤년/무효 날짜 검증, 십신 10종(비견~정인) 계산 | 구현 완료 |
| **심층 궁합 & 오행 오각형** | 상생·상극, 천간합/충, 지지 육합/삼합/충, 부족 오행 보완 기반 4대 영역 점수, 인터랙티브 오행 오각형 SVG, 4종 Q&amp;A 아코디언 | 구현 완료 |
| **다인 플롯 캐릭터끼리 궁합** | 등장인물 2인 이상 플롯에서 `[나와 궁합 순위]`와 `[캐릭터끼리 궁합]` 전환 및 삼각관계 개입 지시문 생성 | 구현 완료 |
| **오늘의 운명의 패 & 지시문** | 3D 카드 뒤집기(3장) 히든 지시문, 오늘의 행운 컬러·추천 액션·주의 행동, 오행별 맞춤 제타 지시문 15종 원클릭 복사 | 구현 완료 |
| **부적 카드 저장 & 도감** | Canvas 2D PNG(720×960) 부적 카드 다운로드, 내 4주 8자 클릭 해설, 궁합 도감(최대 40건) 및 취향 오행 분석 | 구현 완료 |
| **데모 체험 & 오류 복구** | 제타 페이지 외부에서도 3종 프리셋(단일 기질 추론 / 다인 플롯 / 생일 기재형) 즉시 체험, `ErrorBoundary` 런타임 복구 | 구현 완료 |

> **현재 제약 사항**
> - 채팅방(`/ko/rooms/<uuid>`) 입력창은 크로스 오리진 iframe(`frame.pingpong.ai`) 내부에 있어 직접 입력 주입 대신 **원클릭 복사 후 붙여넣기** 방식을 사용합니다.
> - 상세 페이지를 한 번도 거치지 않고 채팅방 URL로 직접 진입한 캐릭터는 캐시에 없어, 채팅방 상단 프로필을 열어 한 번 인식시켜야 연동됩니다.
> - 절기 전환일은 천문 정밀 시각 대신 월별 대표 절기일 근사(예: 입춘 2월 4일, 소한 1월 6일)를 사용합니다.

---

## 기술 스택

| 영역 | 기술 | 사용 목적 |
| :--- | :--- | :--- |
| **Extension Runtime** | Chrome Extension Manifest V3 (`sidePanel`, `storage`, `tabs`) | 사이드 패널 상주 UI, 탭 감지, 로컬 데이터 영속화 |
| **Frontend** | React 19, TypeScript 5.8 | 3탭 사이드 패널 컴포넌트 및 엄격한 타입 계약 |
| **Styling & Graphics** | Tailwind CSS 4.1, Custom SVG, Canvas 2D | 제타 다크 토큰(`#151516`/`#212122`/`#6728FF`) 일치 UI, 오행 오각형, 3D 플립, PNG 부적 카드 |
| **Icons** | `lucide-react`, Custom SVG (`SajuIcons.tsx`) | UI 제어 아이콘 및 5행·로고·부적 전용 기하학 문양 |
| **Build** | Vite 6.3 (`vite.config.ts`, `vite.content.config.ts`) | Side Panel/Service Worker ES 번들 + Content Script IIFE 분리 빌드 |
| **Test** | Vitest 3.1, `happy-dom` | 만세력·십신·궁합·지시문 단위 테스트 및 실제 제타 HTML 구조 DOM 추출 회귀 테스트 |

---

## 시스템 구조

```mermaid
flowchart LR
  ZetaPage["zeta-ai.io 웹 페이지\n(상세 / 채팅방)"] --> Content["Content Script\nzetaExtractor.ts (IIFE)"]
  Content -->|"ZETA_CONTEXT_UPDATED"| SW["Background Service Worker\nserviceWorker.ts"]
  SW <--> Storage["chrome.storage.local\nstorage.ts"]
  SW -->|"SIDEPANEL_CONTEXT_PUSH"| Panel["Chrome Side Panel\nSidePanelApp.tsx"]
  Panel -->|"REQUEST_ZETA_CONTEXT"| Content
  Panel --> Engine["로컬 사주·궁합 엔진\nmanse / traitMapper / compatibility / promptGenerator"]
  Panel --> Card["PNG 부적 렌더러\ncardRenderer.ts (Canvas 2D)"]
```

---

## 핵심 데이터 흐름

1. **초기 설정**: 사용자가 [UserBirthSetup.tsx](./src/ui/components/UserBirthSetup.tsx)에서 생년월일(시)을 저장하면 `storage.ts`가 `chrome.storage.local`에 기록하고 `manse.ts`가 4주·오행·십신을 계산합니다.
2. **SPA 페이지 감지**: [zetaExtractor.ts](./src/content/zetaExtractor.ts)가 `popstate`와 URL 폴링으로 제타 SPA 이동을 감지해 캐릭터 카드·소개·생일/나이를 추출합니다.
3. **캐싱 및 채팅방 매칭**: [serviceWorker.ts](./src/background/serviceWorker.ts)가 상세 페이지 컨텍스트를 `plotId` 기준으로 캐싱(최근 25개)하고, 채팅방 진입 시 헤더 제목과 매칭해 사이드 패널에 푸시합니다.
4. **사주·궁합 산출**: [SidePanelApp.tsx](./src/ui/SidePanelApp.tsx)가 `buildCharacterSaju` → `evaluateCompatibility` → `generateDailyFortune`을 로컬에서 즉시 계산하고 도감(`zeta_saju_history`)을 갱신합니다.
5. **플레이 연결 및 공유**: 사용자가 3D 운명의 패나 오행 맞춤 지시문을 클립보드로 복사해 채팅에 투입하거나, [cardRenderer.ts](./src/ui/cardRenderer.ts)로 PNG 부적 카드를 저장합니다.

---

## 핵심 폴더 구조

```text
.
├── public/
│   ├── manifest.json                # Chrome Extension Manifest V3 설정
│   └── icons/                       # 4x 슈퍼샘플링 앱 아이콘 (16 / 48 / 128px)
├── sidepanel.html                   # Chrome Side Panel 진입 HTML
├── src/
│   ├── background/
│   │   └── serviceWorker.ts         # 사이드 패널 제어, 플롯 캐시 및 채팅방 매칭
│   ├── content/
│   │   ├── zetaExtractor.ts         # 제타 DOM 추출기 (IIFE 번들 대상)
│   │   └── __tests__/               # happy-dom 기반 실사이트 DOM 회귀 테스트
│   ├── engine/
│   │   ├── manse.ts                 # 60갑자 연·월·일·시주, 절기, 십신 10종 계산
│   │   ├── traitMapper.ts           # 생일/나이 파싱 + 키워드 오행 추론(3단계 Fallback)
│   │   ├── compatibility.ts         # 4대 영역 궁합, 십신 관계, Q&A, 캐릭터쌍 궁합
│   │   ├── promptGenerator.ts       # 오행별 지시문 15종, 오늘의 운명의 패 3장
│   │   └── __tests__/               # 엔진 단위·전수 테스트
│   ├── shared/
│   │   ├── types.ts                 # 공용 도메인 타입 정의
│   │   ├── storage.ts               # chrome.storage.local 안전 래퍼
│   │   └── demoPlots.ts             # 즉시 체험용 데모 프리셋 3종
│   └── ui/
│       ├── SidePanelApp.tsx         # 3탭 메인 컨테이너 및 Chrome 메시징 연동
│       ├── cardRenderer.ts          # Canvas 2D 720×960 PNG 부적 카드 생성기
│       └── components/              # FiveElementsPentagon, FateCardDeck, SajuIcons, ErrorBoundary 등
├── worklog/                         # 기획·실사이트 분석·v2 리디자인 작업 기록
├── vite.config.ts                   # Side Panel & Service Worker 빌드 설정
└── vite.content.config.ts           # Content Script 단일 IIFE 빌드 설정
```

---

## 로컬 데이터 저장 구조

외부 서버나 데이터베이스 없이 브라우저의 `chrome.storage.local`(미지원 환경에서는 `localStorage` fallback)에 아래 키를 저장합니다.

| 스토리지 키 | 정의 위치 | 저장 내용 및 제약 |
| :--- | :--- | :--- |
| `zeta_saju_user_birth` | `src/shared/storage.ts` | 사용자 닉네임, 양력 연·월·일, 선택적 출생 시간(`0~23` 또는 `null`) |
| `zeta_saju_history` | `src/shared/storage.ts` | 방문한 캐릭터 궁합 도감 목록 (최신순 중복 병합, 최대 40건 유지) |
| `zeta_saju_char_overrides` | `src/shared/storage.ts` | 사용자가 직접 입력한 캐릭터별 생년월일 맵 (`plotId::characterName` 키) |
| `zeta_saju_plot_cache` | `src/shared/storage.ts` | 상세 페이지에서 추출한 최근 플롯 캐시 (채팅방 연동용, 최대 25건 유지) |
| `zeta_saju_last_context` | `src/shared/storage.ts` | 마지막으로 인식된 제타 페이지 컨텍스트 (데모 모드는 저장 제외) |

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
4. [zeta-ai.io/ko](https://zeta-ai.io/ko)의 캐릭터 상세 페이지로 이동하거나, 패널 내 **예시 캐릭터로 바로 체험하기**로 기능 확인

---

## 명령어

| 명령어 | 설명 |
| :--- | :--- |
| `npm install` | 프로젝트 의존성 설치 (`package-lock.json` 기준) |
| `npm run dev` | Vite 개발 서버 실행 (UI 단독 확인용) |
| `npm test` | Vitest 단위 및 `happy-dom` DOM 회귀 테스트 1회 실행 |
| `npm run test:watch` | Vitest 감시 모드 테스트 실행 |
| `npm run build` | `tsc --noEmit` 타입 검사 + Side Panel/SW 빌드 + Content Script IIFE 빌드 |

---

## 구현 시 고려한 점

- **제타 네이티브 디자인 일치**: 실제 `zeta-ai.io` CSS 청크에서 확인한 표면 컬러(`#151516`, `#212122`), 시그니처 퍼플(`#6728FF`), 라운딩(`12px`/`6px`), `Pretendard` 폰트를 그대로 적용하고, 사주 점수·인장에만 절제된 골드(`#E5C158`)와 오행 컬러를 조합했습니다. ([src/ui/styles.css](./src/ui/styles.css))
- **면접·확장 친화적 모듈 경계**: DOM 추출(`content/`), 순수 만세력·십신·궁합·지시문 계산(`engine/`), 저장소(`shared/storage.ts`), UI/Canvas 렌더러(`ui/`)를 분리해 외부 브라우저 API 없이도 핵심 엔진을 독립 테스트·수정할 수 있게 설계했습니다.
- **실행 안정성**: `ErrorBoundary`([src/ui/components/ErrorBoundary.tsx](./src/ui/components/ErrorBoundary.tsx)), 날짜 유효성 검사(`isValidSolarDate`), 스토리지 예외 무시, 초대형 텍스트 길이 제한(`slice`)으로 비정상 입력에도 UI가 중단되지 않게 방어했습니다.

---

## 근거가 있는 구현상의 어려움과 대응

1. **실제 제타 상세 페이지의 `<h1>` 제목 함정**: `Arvesia`, `이중원` 등 마크다운 소개글이 포함된 플롯에서는 본문 내부에 `<h1>` 소제목이 렌더링되어 `document.querySelector('h1')`이 엉뚱한 텍스트를 잡는 문제가 있었습니다. 실제 DOM 분석을 거쳐 `[data-sentry-component="PlotBasic"] span.title1`을 1순위로 추출하도록 수정하고 회귀 테스트로 고정했습니다. ([src/content/zetaExtractor.ts](./src/content/zetaExtractor.ts), [src/content/__tests__/zetaExtractor.test.ts](./src/content/__tests__/zetaExtractor.test.ts))
2. **다인 플롯의 이미지 중복 및 외부 이미지 혼입**: `Arvesia`의 경우 등장인물 7명 각각이 5장의 프로필 이미지를 가져 `img` 기준 탐색 시 동일 인물이 중복되거나 소개·설정집 이미지가 섞였습니다. 카드 루트(`[data-sentry-component="PlotCharacter"]`, `[data-sentry-component="PlotCharacterAbout"]` 및 `<h3>캐릭터</h3>` 직계 자식) 단위로 순회하도록 재설계했습니다.
3. **채팅방 크로스 오리진 iframe 제약**: `/ko/rooms/<uuid>`의 채팅 본문이 `https://frame.pingpong.ai` iframe 내부에 격리되어 있어 DOM 직접 주입이 깨지기 쉬웠습니다. 상세 페이지 방문 시 캐싱한 캐릭터 데이터를 채팅방 헤더 제목으로 매칭하고, 지시문을 원클릭 복사로 연결하는 구조로 안정성을 확보했습니다. ([src/background/serviceWorker.ts](./src/background/serviceWorker.ts))
4. **MV3 Content Script ES 모듈 호환성**: Vite 기본 번들의 청크 import가 Chrome `content_scripts`에서 오류를 일으킬 수 있어, [vite.content.config.ts](./vite.content.config.ts)에서 `content.js`만 별도 단일 IIFE로 번들링하도록 분리했습니다.
5. **오행 동점 시 일간 우선 처리 버그 수정**: 오행 개수가 동점(2 vs 2)일 때 배열 순서상 `wood`가 일간 오행보다 우선 선정되던 버그를 단위 테스트에서 발견해 `findDominantAndWeak`의 기준값을 일간 오행으로 수정했습니다. ([src/engine/manse.ts](./src/engine/manse.ts))

---

## 검증 결과

| 항목 | 실행 명령 / 범위 | 결과 |
| :--- | :--- | :--- |
| **엔진 & DOM 테스트** | `npm test` (`sajuEngine.test.ts` 10건 + `zetaExtractor.test.ts` 5건) | 성공 (15/15 통과) |
| **타입 체크 & 빌드** | `npm run build` (`tsc --noEmit` + Vite + Content IIFE) | 성공 (오류 0, `dist/` 생성) |
| **아이콘 동기화** | `public/icons/icon128.png` vs `dist/icons/icon128.png` SHA-256 비교 | 성공 (해시 일치) |
| **실제 Chrome 확장 E2E** | `chrome://extensions` 로드 후 `zeta-ai.io` 실사용 (1차 캐릭터 자동 인식 확인, v2 리디자인 화면 전체 캡처/확인) | 확인 필요 (v2 UI 수동 재확인 대기) |

---

## 참고 문서

- [worklog/README.md](./worklog/README.md) — 개발 전 과정의 작업 기록 인덱스
- [worklog/001-mvp-and-site-analysis.md](./worklog/001-mvp-and-site-analysis.md) — 기획 보완, `zeta-ai.io` 실사이트 DOM·테마 분석 및 MVP 1차 구현 기록
- [worklog/002-v2-redesign-and-hardening.md](./worklog/002-v2-redesign-and-hardening.md) — 포스텔러·점신 벤치마킹, 십신·오행 오각형·3D 운명의 패·캐릭터끼리 궁합 및 테스트 강화 기록
- [worklog/003-branding-readme-and-release.md](./worklog/003-branding-readme-and-release.md) — `제타 인연록 (Zeta Fate)` 리브랜딩, README 문서화 및 초기 배포 기록
