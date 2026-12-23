<div align="center">

<img src="./public/icons/icon128.png" width="84" height="84" alt="제타 인연록 로고" />

# 제타 인연록 (Zeta Fate)

**제타(zeta) 캐릭터의 설정과 생일을 자동으로 읽어 나와 사주 궁합을 보고, 바로 채팅에 붙여넣을 대사·상황 지시문·운세 카드로 이어주는 Chrome 사이드 패널 확장 프로그램**

[![Chrome Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 6](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest 3](https://img.shields.io/badge/Vitest-3-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)

`API 키·서버 불필요 (100% 브라우저 로컬 계산)` · `생일 없는 캐릭터도 설정으로 분석` · `다인 궁합 & 실시간 대화 코칭` · `PDF 리포트 & PNG 카드 저장`

</div>

> 이 프로젝트는 개인이 만든 **비공식 팬메이드 확장 프로그램**이며, 제타(zeta)와 운영사 스캐터랩의 공식 서비스가 아닙니다. 캐릭터 이름·이미지·설정의 권리는 각 제작자와 제타에 있습니다.

**바로 가기**: [구현 화면](#구현-화면) · [빠른 시작](#빠른-시작) · [앱 사용법](#앱-사용법) · [기획 의도 및 주요 기능](#기획-의도-및-주요-기능) · [만든 과정과 코드 가이드](#만든-과정과-코드-가이드) · [검증 결과](#검증-결과)

---

**제타 인연록**은 [zeta-ai.io](https://zeta-ai.io/ko) 웹 화면 옆 사이드 패널에 열리는 플레이 보조 도구입니다. 캐릭터 상세 페이지를 열면 등장인물의 이름·성격·생일을 자동으로 읽고, 사주 궁합 해석부터 **"지금 채팅창에 무슨 말을 던지면 재밌을지"**까지 한 번에 연결해 줍니다.

---

## 구현 화면

> 빌드한 확장을 Chrome 사이드 패널 폭으로 실행해 캡처한 화면(584×937, 2배 해상도)입니다.

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>1. 내 생년월일 처음 설정</strong><br />
      닉네임과 양력·음력 생년월일(윤달 지원), 태어난 시간(선택)을 한 번 저장해 두면 다음부터 자동으로 궁합을 계산합니다.<br /><br />
      <img src="./docs/screenshots/01-birth-setup.png" alt="내 생년월일 설정 화면" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>2. 다인 플롯 순위 &amp; 궁합 요약 카드</strong><br />
      등장인물이 여러 명이어도 나와 잘 맞는 순서로 보여주고, 점수 이유와 지금 가장 잘 먹히는 첫마디를 바로 복사할 수 있습니다.<br /><br />
      <img src="./docs/screenshots/02-compatibility-hero.png" alt="궁합 분석 메인 화면" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>3. 대화 태도 시뮬레이터 &amp; 대화 코칭</strong><br />
      다정·돌직구·밀당·속마음 4가지 태도별 예상 반응을 미리 보고, 지금 채팅방 대화를 가져와 다음 대사를 추천받습니다.<br /><br />
      <img src="./docs/screenshots/03-simulator-and-coach.png" alt="대화 태도 시뮬레이터 및 대화 코칭 화면" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>4. 캐릭터끼리 궁합 &amp; 삼각관계 개입 대사</strong><br />
      다인 세계관에서 캐릭터 A × 캐릭터 B의 관계 텐션과, 두 사람 사이에 자연스럽게 끼어드는 대사를 만들어 줍니다.<br /><br />
      <img src="./docs/screenshots/04-character-pair.png" alt="캐릭터끼리 궁합 화면" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>5. 오늘의 운세 · 장면 디렉터 &amp; 시크릿 카드</strong><br />
      오늘의 케미 온도를 확인하고, 배경×분위기를 조합한 새 상황 지시문과 3D 시크릿 카드·일일 퀘스트를 즐깁니다.<br /><br />
      <img src="./docs/screenshots/05-daily-fortune.png" alt="오늘의 운세 및 시크릿 이벤트 카드 화면" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>6. 내 사주 성향 &amp; 수집한 인연 도감</strong><br />
      내 기질 키워드·사주 4기둥을 쉬운 말로 풀어서 보고, 그동안 만난 제타 캐릭터 기록을 도감에서 모아 봅니다.<br /><br />
      <img src="./docs/screenshots/06-my-saju-history.png" alt="내 사주 및 인연 도감 화면" width="100%" />
    </td>
  </tr>
</table>

---

## 빠른 시작

- **준비물**: Node.js 22 또는 24, Google Chrome 114 이상 (사이드 패널 지원 버전)
- **환경 변수**: 없음 (별도 API 키나 백엔드 서버 없이 설치 즉시 동작합니다)

### 1. 빌드하기

```bash
git clone https://github.com/LeeTheY/Zeta-Fate.git
cd Zeta-Fate
npm install
npm run build
```

빌드가 끝나면 프로젝트 폴더 안에 `dist/` 폴더가 만들어집니다.

### 2. Chrome에 설치하고 열기

1. Chrome 주소창에 `chrome://extensions`를 입력하고 오른쪽 위 **개발자 모드**를 켭니다.
2. 왼쪽 위 **압축해제된 확장 프로그램을 로드합니다**를 눌러 방금 생성된 **`dist/` 폴더**를 선택합니다.
3. 브라우저 오른쪽 위 퍼즐 아이콘에서 **제타 인연록**을 고정하고, 아이콘을 눌러 사이드 패널을 엽니다.

> 코드를 수정했다면 `npm run build`를 다시 실행한 뒤, `chrome://extensions`에서 제타 인연록 카드의 **새로고침** 아이콘만 누르면 바로 반영됩니다.

### 개발 명령어

| 명령어 | 설명 |
| :--- | :--- |
| `npm install` | 의존성 패키지 설치 |
| `npm run build` | 타입 검사 후 크롬 확장용 번들을 `dist/`에 생성 |
| `npm test` | 전체 자동화 테스트 1회 실행 |
| `npm run test:watch` | 파일 저장 시 관련 테스트 자동 재실행 |
| `npm run dev` | UI 미리보기 서버 실행 (`http://localhost:5173/sidepanel.html`, 제타 탭 연동은 확장 설치 필요) |

---

## 앱 사용법

### 1단계. 내 생일 입력 (또는 바로 예시 체험)

1. 사이드 패널에서 닉네임과 **양력 / 음력(윤달 지원)** 생년월일을 입력합니다. 태어난 시간은 선택 사항입니다.
2. **저장하고 시작하기**를 누릅니다. (나중에 **내 사주·도감 → 정보 수정**에서 언제든 바꿀 수 있습니다.)
3. 제타 계정에 로그인하지 않은 상태라도 **예시 캐릭터로 먼저 체험하기** 또는 **캐릭터 직접 입력**(이름 + 성격 한 줄)으로 모든 주요 화면을 바로 써볼 수 있습니다.

### 2단계. 제타 캐릭터와 연결하기

1. [zeta-ai.io](https://zeta-ai.io/ko)에서 원하는 **캐릭터 상세 페이지**를 엽니다. 사이드 패널이 캐릭터 정보를 자동으로 읽습니다.
2. 이어서 그 캐릭터의 **채팅방**으로 들어가면 방금 본 캐릭터 정보가 그대로 연결됩니다.
   - *참고*: 상세 페이지를 거치지 않고 **채팅방으로 바로 들어간 경우**에도 방 제목·헤더 이미지로 **즉시 간편 연결**되어 궁합·운세·대화 코칭이 동작합니다(상세 페이지를 한 번 열거나 `설정 직접 입력`을 누르면 다인 캐릭터와 세부 설정까지 반영됩니다).
3. 캐릭터가 바뀌지 않았다면 패널 오른쪽 위 **동기화** 버튼을 누릅니다.

### 탭별 할 수 있는 일

| 탭 | 주요 기능 |
| :--- | :--- |
| **궁합 분석** | 등장인물별 궁합 순위·점수 보기, **점수 이유** 펼쳐보기, **캐릭터끼리** 궁합 비교, 대화 태도 시뮬레이터, 실시간 대화 코칭, **PDF 리포트 · PNG 요약 카드** 저장 |
| **오늘의 운세** | 오늘의 케미 온도, 상황 이벤트 디렉터(장면·대사 셔플), 3D 시크릿 이벤트 카드, 오늘의 인연 퀘스트, **캐릭터 생일 직접 입력** |
| **내 사주·도감** | 내 기질 해시태그와 사주 4기둥 보기, 지금까지 만난 캐릭터 인연 도감(점수순/최근순 정렬·필터·삭제) |

- 오른쪽 위 **`쉽게 / 명리`** 버튼으로 사주 한자 용어와 쉬운 일상어 풀이를 언제든 전환할 수 있습니다.
- 추천 대사와 상황 지시문(`*...*`)은 **복사 버튼**을 누른 뒤 제타 채팅창에 붙여넣어 사용합니다(확장이 채팅을 대신 전송하지는 않습니다).

### 대화 코칭 쓰는 3가지 방법

- **상황 고르기**: `질문 받았어요`, `당황했어요`처럼 방금 캐릭터가 보인 반응 버튼 하나만 눌러 바로 추천 대사를 받습니다.
- **채팅방에서 가져오기**: 제타 채팅방을 띄운 상태에서 **지금 채팅방에서 가져오기**를 누릅니다. 처음 한 번만 읽기 권한을 물으며, 허용하면 새 대화를 자동으로 따라 읽습니다(**따라가기 멈추기** 가능).
- **직접 붙여넣기**: 복사한 대화 내용을 붙여넣고 **코칭 받기**를 누릅니다.

추천 대사는 **존댓말 / 반말** 전환이 가능하고, 화자가 잘못 분류된 줄은 클릭해 바꿀 수 있습니다. 가져오거나 입력한 채팅 원문은 어디에도 저장·전송되지 않으며 패널을 닫으면 사라집니다.

### 문제가 생겼을 때

| 증상 | 해결 방법 |
| :--- | :--- |
| 캐릭터를 읽지 못함 | 제타 페이지가 다 열린 뒤 오른쪽 위 **동기화**를 누르거나, 대기 화면의 **캐릭터 직접 입력**으로 이름·성격을 넣어 바로 분석합니다. |
| `간편 연결` 또는 `연결 안 된 채팅방`이라고 뜸 | 지금도 기본 분석과 대화 코칭은 가능하며, 캐릭터 **상세 페이지**를 한 번 열거나 배너의 **직접 입력**을 누르면 세부 설정까지 반영됩니다. |
| 채팅방 대화를 가져오지 못함 | 제타 채팅방 탭을 앞쪽에 띄우고 다시 누릅니다. 권한 창을 닫았다면 다시 눌러 허용해 주세요. |
| 캐릭터 생일이 공식 설정과 다름 | **오늘의 운세 → 캐릭터 생일 직접 입력**에서 공식 생일을 저장합니다. |
| 저장한 내 정보를 모두 지우고 싶음 | 패널 맨 아래 **유의사항 전체 보기 → 저장된 정보 모두 지우기**를 누릅니다. |

---

## 기획 의도 및 주요 기능

### 왜 '사주 궁합 + 채팅 플레이 브릿지'인가요?

제타를 플레이할 때 재미가 커지거나 대화가 멈추는 세 가지 순간을 해결하는 데 집중했습니다.

1. **"내 최애 캐릭터와 나는 실제로 잘 맞을까?" (생일 없는 캐릭터도 과몰입 해석)**
   - 캐릭터 챗 유저들은 캐릭터와 나의 관계를 사주·MBTI로 해석하는 문화를 즐기지만, 창작 캐릭터 대부분은 생년월일이 없어 기존 만세력 앱을 쓸 수 없었습니다.
   - 제타 페이지에서 이름·소개·생일·나이를 자동으로 읽고, 생일이 없어도 **직접 입력 → 프로필 생일 파싱 → 성격·세계관 키워드 추론** 3단계로 일관된 사주를 만들어 줍니다.
2. **"이제 무슨 말을 던져야 재밌어질까?" (읽고 끝나지 않는 실전 대사 연결)**
   - 운세 풀이만 보여주면 플레이와 단절됩니다. 분석 결과를 곧바로 채팅창에 붙여넣을 수 있는 **대화 태도 시뮬레이터**, **실시간 대화 코칭**, **상황 이벤트 디렉터(`*...*` 지시문)**, **3D 시크릿 카드**로 이어 주었습니다.
3. **"등장인물이 여러 명인 세계관에서는 누가 제일 잘 맞을까?"**
   - 다인 플롯에서 **나와의 궁합 순위**는 물론 **캐릭터 A × 캐릭터 B 궁합**과 **둘 사이에 끼어드는 삼각관계 대사**까지 함께 즐길 수 있습니다.
4. **제타 화면을 가리지 않고, 사적인 대화를 외부로 보내지 않는 구조**
   - PC 웹 제타 화면을 가리지 않도록 **Chrome 사이드 패널**을 채택했고, 민감한 채팅 원문과 생년월일 보호 및 API 키 없는 즉시 실행을 위해 외부 LLM 서버 호출 없이 **100% 브라우저 로컬 규칙·만세력 엔진**으로 구현했습니다.

### 주요 기능 요약

| 기능 | 무엇을 할 수 있나요? | 핵심 코드 |
| :--- | :--- | :--- |
| **제타 페이지 자동 인식 & 3중 연결 안전망** | 상세 페이지 자동 추출은 물론, 미방문 채팅방 **즉시 간편 연결**과 비로그인·DOM 변경 시 **캐릭터 직접 입력**까지 지원합니다. | [`zetaExtractor.ts`](./src/content/zetaExtractor.ts), [`serviceWorker.ts`](./src/background/serviceWorker.ts), [`CustomCharacterForm.tsx`](./src/ui/features/onboarding/CustomCharacterForm.tsx) |
| **정통 만세력 & 3단계 캐릭터 사주** | 양력·음력(윤달)·절입 시각·진태양시를 반영해 사주를 계산하고, 생일 없는 캐릭터는 설정 키워드로 추론합니다. | [`manse.ts`](./src/engine/manse.ts), [`lunar.ts`](./src/engine/lunar.ts), [`traitMapper.ts`](./src/engine/traitMapper.ts) |
| **궁합 분석 & 점수 이유 공개** | 평궁합 50점 기준 가감점 이유를 투명하게 보여주고, `쉽게/명리` 전환·오행 비교·관계 Q&A·캐릭터끼리 궁합을 제공합니다. | [`compatibility.ts`](./src/engine/compatibility.ts), [`CompatibilityTab.tsx`](./src/ui/features/compatibility/CompatibilityTab.tsx) |
| **태도 시뮬레이터 & 실시간 대화 코칭** | 4가지 대화 태도별 호감·속마음을 미리 보고, 현재 채팅 흐름에 맞는 다음 대사(존댓말/반말)를 추천받습니다. | [`reactionSimulator.ts`](./src/engine/reactionSimulator.ts), [`chatCoach.ts`](./src/engine/chatCoach.ts), [`ChatCoachCard.tsx`](./src/ui/features/compatibility/ChatCoachCard.tsx) |
| **오늘의 운세 · 장면 디렉터 · 퀘스트** | 한국 시간 자정마다 갱신되는 케미 온도, 배경×분위기 장면 셔플, 3D 시크릿 카드 3장, 히든 대사 퀘스트를 제공합니다. | [`dailyLuck.ts`](./src/engine/dailyLuck.ts), [`promptGenerator.ts`](./src/engine/promptGenerator.ts), [`DailyFortuneTab.tsx`](./src/ui/features/daily/DailyFortuneTab.tsx) |
| **PDF 리포트 · PNG 카드 · 인연 도감** | 한글이 깨지지 않는 A4 PDF 리포트(2~3쪽)와 PNG 요약 카드를 저장하고, 만난 캐릭터를 도감으로 수집·동기화합니다. | [`pdfExporter.ts`](./src/ui/pdfExporter.ts), [`cardRenderer.ts`](./src/ui/cardRenderer.ts), [`MySajuHistoryTab.tsx`](./src/ui/features/my-saju/MySajuHistoryTab.tsx) |

---

## 만든 과정과 코드 가이드

### AI와 함께 만든 과정

화려한 화면을 한 번에 생성하기보다 **실제 제타 웹 DOM 분석 → 가설 수립 → MVP 검증 → 사주 명리 감수 및 반증 테스트**를 거치며 단계적으로 발전시켰습니다. 전체 이터레이션 기록은 [`worklog/`](./worklog/README.md)에 남아 있습니다.

1. **실사이트 분석 & MVP ([`001`](./worklog/001-mvp-and-site-analysis.md))**: 제타 소개글 내부 `<h1>` 제목 오인식, 다인 플롯 이미지 중복, 채팅 iframe(`frame.pingpong.ai`) 도메인 분리 구조를 실측해 추출기와 플롯 캐시 구조를 설계했습니다.
2. **도메인 확장 & UI 다듬기 ([`002`](./worklog/002-v2-redesign-and-hardening.md) ~ [`007`](./worklog/007-v6-refresh-fix-tilt-glow-and-duotone-icons.md))**: 십신·오행 시각화, 한글 조사 자동 처리(`korean.ts`), 한글 PDF 생성기, 끊긴 탭 `content.js` 자동 재주입, 3D 스포트라이트 카드를 구현했습니다.
3. **만세력 정밀화 & 대화 코칭 ([`009`](./worklog/009-v7-design-tokens-bugfix-and-a11y.md) ~ [`010`](./worklog/010-engine-internal-logic.md))**: 1899~2101년 분 단위 절입 시각표, 평궁합 50점 기준 재보정, 기기 간 Chrome 동기화, 로컬 규칙 기반 대화 코칭을 완성했습니다.
4. **반증 점검 & 음력 지원 ([`011`](./worklog/011-context-sync-and-input-accuracy.md))**: 페이지 이동 시 이전 캐릭터 잔존 문제, 일반 날짜 오인식, 음력·윤달 변환 등을 실패 테스트부터 작성해 수정하고 실제 제타 계정에서 검증했습니다.

> 기획 의도, AI 협업 상세 과정, 직무 면접 라이브 기능 추가 시나리오 5선은 **[`worklog/008-assignment-overview-and-interview-guide.md`](./worklog/008-assignment-overview-and-interview-guide.md)**에 한 문서로 정리되어 있습니다.

### VS Code에서 코드 빠르게 찾는 법

브라우저 API 계층(`background/`, `content/`), 순수 계산 엔진(`engine/`), 공용 상태·유틸(`shared/`), 화면(`ui/`)이 분리되어 있으며, 주요 파일 상단에는 `@file` 요약 주석과 VS Code 코드 접기/미니맵 책갈피(`// #region 섹션명`)가 달려 있습니다.

- **단축키 팁**: VS Code에서 `Ctrl+Shift+O`(심볼 이동) 또는 파일 내 `#region` 검색, `Ctrl+K Ctrl+0`(영역 접기)을 쓰면 긴 파일도 섹션 단위로 바로 이동할 수 있습니다.

| 수정하고 싶은 내용 | 바로 열어볼 파일 |
| :--- | :--- |
| 제타 페이지 제목·캐릭터 DOM 추출 셀렉터 | [`src/content/zetaExtractor.ts`](./src/content/zetaExtractor.ts) · [`src/content/chatFrameReader.ts`](./src/content/chatFrameReader.ts) |
| 탭 동기화 · 채팅방 캐시 연결 · 재주입 | [`src/background/serviceWorker.ts`](./src/background/serviceWorker.ts) · [`src/background/tabHelpers.ts`](./src/background/tabHelpers.ts) |
| 캐릭터 성격 키워드 추가 · 생일/나이 파싱 규칙 | [`src/engine/traitMapper.ts`](./src/engine/traitMapper.ts) (`TRAIT_KEYWORDS`, `BIRTH_PATTERNS`) |
| 궁합 점수 가중치 · 등급 문구 · 삼각관계 대사 | [`src/engine/compatibility.ts`](./src/engine/compatibility.ts) (`COMPAT_WEIGHTS`, `evaluateCompatibility`) |
| 만세력 4기둥 · 오행/십신 설명 문구 | [`src/engine/manse.ts`](./src/engine/manse.ts) (`ELEMENT_META`, `TEN_GOD_META`, `calculateSajuFromBirth`) |
| 대화 태도 시뮬레이터 · 대화 코칭 대사 풀 | [`src/engine/reactionSimulator.ts`](./src/engine/reactionSimulator.ts) · [`src/engine/chatCoach.ts`](./src/engine/chatCoach.ts) · [`src/engine/coachLines.ts`](./src/engine/coachLines.ts) |
| 오늘의 운세 · 장면 디렉터 · 시크릿 카드 문구 | [`src/engine/dailyLuck.ts`](./src/engine/dailyLuck.ts) · [`src/engine/promptGenerator.ts`](./src/engine/promptGenerator.ts) |
| 사이드 패널 상단 헤더 · 탭 전환 · 상태 연결 | [`src/ui/SidePanelApp.tsx`](./src/ui/SidePanelApp.tsx) |
| 탭별 화면 UI (`궁합 분석` / `오늘의 운세` / `내 사주·도감`) | [`CompatibilityTab.tsx`](./src/ui/features/compatibility/CompatibilityTab.tsx) · [`DailyFortuneTab.tsx`](./src/ui/features/daily/DailyFortuneTab.tsx) · [`MySajuHistoryTab.tsx`](./src/ui/features/my-saju/MySajuHistoryTab.tsx) |
| 초기 설정 · 예시 체험 · 캐릭터 직접 입력 폼 | [`UserBirthSetup.tsx`](./src/ui/features/onboarding/UserBirthSetup.tsx) · [`EmptyState.tsx`](./src/ui/features/onboarding/EmptyState.tsx) · [`CustomCharacterForm.tsx`](./src/ui/features/onboarding/CustomCharacterForm.tsx) |
| 저장소(`chrome.storage.sync`/`local`) · 한글 조사 유틸 | [`src/shared/storage.ts`](./src/shared/storage.ts) · [`src/shared/korean.ts`](./src/shared/korean.ts) |

---

## 기술 상세 (펼쳐보기)

<details>
<summary><strong>1. 사주 · 궁합 · 대화 코칭 내부 계산 원리 펼쳐보기</strong> (만세력 · 3단계 추론 · 평궁합 50점 배점표 · 로컬 엔진 채택 이유)</summary>

<br />

이 앱은 외부 서버 호출 없이 브라우저 안에서 결정적으로(같은 입력 → 항상 같은 결과) 계산합니다. 더 자세한 수식과 검증 기록은 [`worklog/010-engine-internal-logic.md`](./worklog/010-engine-internal-logic.md)에 있습니다.

### 만세력 4주 8자 계산 (`src/engine/manse.ts`, `scripts/gen_solar_terms.py`)

| 기둥 | 계산 기준 |
| :--- | :--- |
| **년주 (年柱)** | 출생 시각이 해당 연도 **입춘(立春) 절입 시각** 이전이면 전년도 간지 적용 (`(연도 − 4) mod 10, 12`) |
| **월주 (月柱)** | 1899~2101년 **분 단위 12절입 시각표(`solarTerms.generated.ts`)** 기준 월지 산출 + 오호둔(갑기년 병인월) 월간 산출 |
| **일주 (日柱)** | `1900-01-01 = 갑술일` 기준 경과 일수로 60갑자 계산 (서머타임 제거 표준시 기준, 23시 이후는 다음 날 일주 적용) |
| **시주 (時柱)** | 지지 = `⌊(시 + 1) / 2⌋ mod 12`, 천간 = 오자둔(갑기일 갑자시). 시간 미입력 시 3기둥으로 계산하며 절입 당일이면 안내 표시 |

- **시간대·진태양시·음력**: 한국 역사 서머타임과 UTC+8:30 시기를 `Intl.DateTimeFormat('Asia/Seoul')`로 자동 보정하며, 서울 경도(동경 127°) 진태양시 보정 옵션과 브라우저 내장 한국 음력(`dangi`) 기반 음력·윤달 변환(`lunar.ts`)을 지원합니다.
- **십신·지장간·신강/신약**: 천간 십신과 12지지 지장간(본기 지지 십신), 월지 득령·일지 득지·원국 세력 기반 신강/중화/신약 판정을 함께 제공합니다.

### 생일 없는 캐릭터 3단계 Fallback (`src/engine/traitMapper.ts`)

1. **1순위 — 직접 입력 (`user_override`)**: 오늘의 운세 탭에서 사용자가 지정한 생일(1900~2100년)로 정통 만세력 계산.
2. **2순위 — 프로필 생일·나이 파싱 (`profile_birth`)**: 소개글의 양력·음력 생일과 나이를 정규식으로 추출(과거 나이·나이 차 표현 제외). 연도가 없으면 나이 기준, 나이도 없으면 사용자와 동갑으로 계산.
3. **3순위 — 성격·세계관 키워드 추론 (`trait_inferred`)**: 캐릭터 개인 설명(+3 가중치)과 플롯 줄거리(+1 보조)에서 부정어를 제외한 오행·음양 키워드를 점수화하고, 고유 해시(`plotId::name`)로 60갑자 홀짝 규칙에 맞는 결정적 명식을 생성(화면에 추정 키워드와 출처 배지 공개).

### 궁합 점수 공식 (`src/engine/compatibility.ts`)

생극·합충이 없는 **평(平) 궁합을 50점** 기준점으로 두고 명리 관계마다 가감한 뒤 `30~99점`으로 보정합니다. 모든 가감 내역은 화면의 **「점수 이유」**에 그대로 공개됩니다.

| 항목 | 조건 | 점수 | 비고 |
| :--- | :--- | ---: | :--- |
| **기준점** | 평(平) 궁합 출발 | `50` | 100점 만점의 중앙 기준 |
| **오행 상생·비화 (일간)** | 내가 생함(식상) / 상대가 생함(인성) / 같은 오행(비견) | `+19` / `+21` / `+8` | 소통·안정 지표 상승 |
| **오행 상극 (일간)** | 내가 극함(재성) / 상대가 극함(관성) | `-6` / `-8` | 총점은 낮추되 긴장·설렘 지표 상승 (밀당·애증) |
| **천간 관계** | 천간합 / 천간충 | `+18` / `-8` | 첫인상 끌림 vs 초반 신경전 |
| **속궁합 (일지)** | 육합 / 반합(왕지 포함) / 충 / 원진 | `+14` / `+9` / `-10` / `-5` | 단둘이 있을 때의 친밀도와 갈등 변수 |
| **생활 궁합 (월지)** | 육합 / 충 | `+5` / `-4` | 일상 리듬과 가치관 조화 |
| **겉궁합 (띠·년지)** | 육합 / 반합 / 충 / 원진 | `+6` / `+5` / `-6` / `-4` | 전통 띠 궁합 반영 |
| **보완 & 음양** | 내 약한 오행 보완 / 상대 약한 오행 보완 / 음양 균형 | `+6` / `+4` / `+3` | 상호 보완 시너지 |

### 왜 외부 AI(LLM) API를 쓰지 않았나요?

1. **사적인 대화와 생년월일 보호**: 사용자의 제타 채팅 원문과 생년월일을 외부 서버나 제3자 LLM API로 전송·저장하지 않습니다.
2. **API 키 없는 즉시 실행**: 확장 프로그램에 API 키를 내장할 때의 탈취 위험이나 사용자 개인 키 발급 부담 없이 설치 즉시 무료로 동작합니다.
3. **지연 없는 몰입과 결정적 테스트**: 응답 대기나 설정 붕괴(할루시네이션) 없이 즉시 반응하며, 모든 분기를 단위 테스트로 검증하고 면접·운영 중 바로 수정할 수 있습니다.

</details>

<details>
<summary><strong>2. 시스템 구조 · 데이터 저장 · 폴더 구조 펼쳐보기</strong> (Mermaid 구조도 · Chrome 저장소 키 · 기술 스택)</summary>

<br />

### 시스템 구조도

```mermaid
flowchart LR
  ZetaPage["zeta-ai.io 웹 페이지\n(상세 / 채팅방)"] --> Content["Content Script\nzetaExtractor.ts (IIFE)"]
  ChatFrame["frame.pingpong.ai\n(선택 권한 시 채팅 iframe)"] -.->|"readChatInFrame()"| Panel
  Content -->|"ZETA_CONTEXT_UPDATED"| SW["Background Service Worker\nserviceWorker.ts"]
  SW -->|"끊긴 탭 라이브 재주입\nchrome.scripting.executeScript"| Content
  SW <--> LocalStore["chrome.storage.local\n플롯 캐시 · 최근 컨텍스트"]
  SW -->|"SIDEPANEL_CONTEXT_PUSH\nFORCE_REFRESH_ZETA_TAB"| Panel["Chrome Side Panel\nSidePanelApp.tsx"]
  Panel <--> SyncStore["chrome.storage.sync\n내 생일 · 캐릭터 생일 · 도감"]
  Panel --> Engine["순수 사주·궁합·코칭 엔진\nmanse / traitMapper / compatibility\ndailyLuck / reactionSimulator / chatCoach"]
  Panel --> Export["로컬 리포트 생성기\npdfExporter.ts (A4 PDF)\ncardRenderer.ts (PNG)"]
```

### 기술 스택

| 영역 | 기술 | 사용 목적 |
| :--- | :--- | :--- |
| **Extension Runtime** | Chrome Extension Manifest V3 | `sidePanel`, `storage`, `scripting`, `zeta-ai.io` 추출 및 `frame.pingpong.ai` 선택 권한 읽기 |
| **UI & Styling** | React 19, TypeScript 5, Tailwind CSS 4 | 사이드 패널 탭 UI, 디자인 토큰(`@theme`), 로컬 번들 Pretendard 글꼴, `lucide-react` 아이콘 |
| **Build & CI** | Vite 6, Vitest 3, `happy-dom`, GitHub Actions | Side Panel/SW 번들과 Content Script(IIFE) 분리 빌드 및 25개 테스트 스위트 자동 검증 |

### 로컬 데이터 저장 구조 (`src/shared/storage.ts`)

| 스토리지 키 | 저장 위치 | 저장 내용 |
| :--- | :--- | :--- |
| `zeta_saju_user_birth` | `chrome.storage.sync` | 내 닉네임, 양력·음력 생년월일, 출생 시간 (크롬 동기화 시 기기 간 공유) |
| `zeta_saju_h:<plotId>::<이름>` | `chrome.storage.sync` | 수집한 인연 도감 항목별 분산 저장 (최대 40건, 데모 제외) |
| `zeta_saju_ov:<plotId>::<이름>` | `chrome.storage.sync` | 직접 입력한 캐릭터 생일 (최대 300건) |
| `zeta_saju_plot_cache` / `zeta_saju_last_context` | `chrome.storage.local` | 상세 페이지 플롯 캐시(최대 25건, 채팅방 제목 매칭용) 및 최근 인식 컨텍스트 |
| `zeta_fate_opened_*` / `zeta_fate_mission_*` | `localStorage` | 당일 열어 본 시크릿 카드 및 완료한 일일 퀘스트 기록 (이전 날짜 자동 정리) |

### 핵심 폴더 구조

```text
.
├── .github/workflows/ci.yml         # push / PR 자동 테스트·빌드 CI
├── docs/screenshots/                # 사이드 패널 구현 화면 스크린샷 (01~06)
├── public/
│   ├── manifest.json                # Chrome Extension Manifest V3 설정
│   ├── icons/                       # 앱 아이콘(16/48/128px) 및 로고 SVG
│   └── licenses/                    # 번들 폰트(Pretendard) 라이선스 전문
├── scripts/gen_solar_terms.py       # 1899~2101년 분 단위 12절입 시각표 생성 스크립트
├── src/
│   ├── background/                  # Service Worker (탭 동기화, 캐시 병합, content.js 재주입)
│   ├── content/                     # 제타 DOM 추출기(zetaExtractor) & 채팅 말풍선 리더(chatFrameReader)
│   ├── engine/                      # 순수 사주·음력·추론·궁합·일운·시뮬레이터·대화 코칭 엔진
│   ├── shared/                      # 공용 타입, sync/local 스토리지, 한글 조사(korean.ts), 데모 플롯
│   └── ui/
│       ├── SidePanelApp.tsx         # 최상위 앱 셸 (헤더 · 탭 전환 · 컨텍스트 상태)
│       ├── components/              # 공용 UI 프리미티브 (SpotlightCard, WheelPicker, SajuIcons 등)
│       ├── features/                # 화면별 기능 모듈 (onboarding / compatibility / daily / my-saju)
│       └── pdfExporter.ts / cardRenderer.ts  # 로컬 A4 PDF 생성기 · PNG 요약 카드 렌더러
└── worklog/                         # 001~011 기획·실사이트 분석·이터레이션·면접 가이드 문서
```

</details>

---

## 검증 결과

검증 일자: `2026-12-23` (Windows, Node.js 24)

| 항목 | 실행 명령 / 확인 범위 | 결과 |
| :--- | :--- | :--- |
| **자동화 테스트** | `npm test` (25개 테스트 파일: 만세력·음력·프로필 파싱·궁합 배점·일운·대화 코칭·DOM 추출·간편 연결·직접 입력·스토리지·UI·PDF) | 성공 (301/301 통과) |
| **타입 검사 & 프로덕션 빌드** | `npm run build` (`tsc --noEmit` + Vite Side Panel/SW 빌드 + Content Script IIFE 빌드) | 성공 (오류 0, `dist/` 생성) |
| **수동 브라우저 검증** | 기존 기능은 실제 Chrome 제타 계정에서 확인 완료 ([`worklog/011`](./worklog/011-context-sync-and-input-accuracy.md)); 추가된 간편 연결·직접 입력은 `happy-dom` 통합 테스트로 검증 완료(실브라우저 수동 확인은 미실행) | 확인 범위 구분 |

---

## 권리와 라이선스 고지

- **서비스와 캐릭터**: 제타(zeta)의 상표와 캐릭터 콘텐츠는 각 권리자의 것입니다. 이 확장은 사용자가 연 페이지의 정보를 사용자 브라우저 안에서만 읽습니다.
- **글꼴**: [Pretendard](https://github.com/orioncactus/pretendard)는 SIL Open Font License 1.1을 따르며, 전문은 [`public/licenses/Pretendard-OFL.txt`](./public/licenses/Pretendard-OFL.txt)와 빌드 결과물에 포함됩니다.
- **저장소 코드**: 사전과제 제출용 프로젝트로 별도의 오픈소스 라이선스를 두지 않았습니다.

---

## 참고 문서

- [`worklog/008-assignment-overview-and-interview-guide.md`](./worklog/008-assignment-overview-and-interview-guide.md) — **사전과제 종합 설명서 (기획 의도 · AI 협업 과정 · 직무 면접 라이브 수정 시나리오 5선)**
- [`worklog/010-engine-internal-logic.md`](./worklog/010-engine-internal-logic.md) — 사주·궁합·대화 코칭 엔진 내부 수식 및 명리 감수 해설
- [`worklog/011-context-sync-and-input-accuracy.md`](./worklog/011-context-sync-and-input-accuracy.md) — 제출 전 반증 점검, 캐릭터 동기화·음력 생일·PDF 개선 및 검증 기록
- [`worklog/README.md`](./worklog/README.md) — 전체 개발 이터레이션(`001`~`011`) 작업 기록 목차
