<div align="center">

<img src="./public/icons/icon128.png" width="84" height="84" alt="제타 인연록 로고" />

# 제타 인연록 (Zeta Fate)

**제타(zeta) 캐릭터의 설정과 생일을 자동으로 읽어 정통 만세력·십신 궁합을 분석하고, 대화 태도 시뮬레이터·규칙 기반 대화 코칭·오늘의 운명의 패·PDF/PNG 인연 카드로 플레이 경험을 확장하는 Chrome Side Panel 익스텐션**

[![Chrome Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![React 19](https://img.shields.io/badge/React-19.1-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 6](https://img.shields.io/badge/Vite-6.4-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind%20CSS-4.1-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest 3](https://img.shields.io/badge/Vitest-3.2-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)

`API 키 불필요 · 100% 로컬 계산` · `1899~2101 분 단위 절입 만세력` · `다인 플롯 & 캐릭터끼리 궁합` · `실시간 대화 코칭 & PDF/PNG 카드`

</div>

> 이 프로젝트는 개인이 만든 **비공식 팬메이드 확장 프로그램**이며, 제타(zeta)와 운영사 스캐터랩의 공식 서비스가 아닙니다. 캐릭터 이름·이미지·설정의 권리는 각 제작자와 제타에 있습니다.

**바로 가기**: [구현 화면](#구현-화면) · [설치와 실행](#설치와-실행) · [앱 사용법](#앱-사용법) · [주요 기능](#주요-기능) · [검증 결과](#검증-결과) · [작업 기록](./worklog/README.md)

---

## 프로젝트 소개 및 기획 의도

**제타 인연록(Zeta Fate)**은 AI 엔터테인먼트 플랫폼 [zeta-ai.io](https://zeta-ai.io/ko) 이용자가 캐릭터와의 관계에 더 깊이 몰입하고, 대화가 막히는 순간에도 새로운 서사 이벤트를 바로 끌어낼 수 있도록 기획·구현한 **Chrome Side Panel 확장 프로그램**입니다.

### 왜 '사주·궁합 + 롤플레잉 브릿지'인가?

제타 유저의 실제 플레이 흐름에서 재미가 커지거나 멈추는 세 가지 지점에 주목했습니다.

1. **"내 최애 캐릭터와 나는 실제로 잘 맞을까?" (과몰입 관계 해석 욕구)**
   - 캐릭터 챗·서브컬처 유저는 캐릭터와의 관계 서사(애증, 구원, 혐관, 순애)를 사주·MBTI로 해석하는 문화를 즐깁니다.
   - 하지만 창작 캐릭터 대부분은 정확한 생년월일이 없어 기존 만세력 서비스를 쓸 수 없고, 매번 외부 앱에 수동 입력해야 하는 번거로움이 있었습니다.
   - **해법**: 제타 페이지 DOM에서 등장인물 이름·설명·생일·나이를 자동 추출하고, 생일이 없는 캐릭터도 **3단계 사주 산출 Fallback**(직접 입력 → 프로필 생일/나이 파싱 → 성격·세계관 키워드 오행 추론)으로 일관된 사주를 산출합니다.
2. **"이제 무슨 말을 던져야 재밌어질까?" (대화 중반부 정체 해결)**
   - 운세 결과를 읽고 끝나면 플레이와 단절됩니다.
   - **해법**: 사주·일진 해석 결과를 곧바로 채팅창에 붙여넣을 수 있는 **대화 태도 시뮬레이터(20종)**, **규칙 기반 실시간 대화 코칭**, **롤플레잉 상황 지시문(`*...*`) 셔플**, **3D 시크릿 이벤트 카드(운명의 패)**로 연결했습니다.
3. **"다인 세계관에서는 누가 제일 잘 맞고, 캐릭터끼리는 어떨까?"**
   - 등장인물이 여러 명인 제타 인기 플롯에서 **나와 궁합 순위 정렬**은 물론 **캐릭터 A × 캐릭터 B 궁합**과 **둘 사이에 끼어드는 삼각관계 대사**까지 한 화면에서 제공합니다.
4. **실사이트 제약에서 출발한 UX 설계**
   - `zeta-ai.io`의 PC 웹 레이아웃(중앙 모바일 폭 컬럼 + 좌우 여백)을 가리지 않도록 **Chrome `sidePanel` API**를 채택했고, 크로스 오리진 채팅 iframe(`frame.pingpong.ai`) 격리 제약은 **플롯 캐시 + 선택 권한(`optional_host_permissions`) 기반 대화 가져오기 + 원클릭 복사**로 풀었습니다.

---

## 구현 화면

> 로컬 실행 화면을 Chrome Side Panel 폭으로 캡처한 PNG(584×937, 2배 해상도)입니다. 빌드한 확장에 예시 캐릭터를 넣어 2026-12-23에 찍었습니다.

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>1. 내 생년월일 최초 설정</strong><br />
      닉네임(필수)·양력 또는 음력 생년월일(윤달 선택, 바뀐 양력 날짜 표시, 키보드 직접 입력 및 휠 피커 양방향 연동, 기본값은 오늘 기준 성년 연도)·태어난 시·분/진태양시 보정(선택)을 설정해 Chrome 동기화 저장소에 보관합니다.<br /><br />
      <img src="./docs/screenshots/01-birth-setup.png" alt="내 생년월일 설정 화면" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>2. 다인 플롯 순위 &amp; 궁합 요약 카드</strong><br />
      등장인물별 궁합 순위 칩, 오행 오로라 스포트라이트 카드, 4대 세부 지표(설렘·대화 호흡·긴장·지속력)와 추천 한마디 원클릭 복사를 제공합니다.<br /><br />
      <img src="./docs/screenshots/02-compatibility-hero.png" alt="궁합 분석 메인 화면" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>3. 대화 태도 시뮬레이터 &amp; 1클릭 대화 코칭</strong><br />
      미니멀 듀오톤 아이콘의 4가지 대화 전략별 호감·텐션·속마음 시뮬레이터와, 1클릭 상황 칩·채팅방 자동 가져오기·존댓말/반말 전환을 지원하는 규칙 기반 대화 코칭을 제공합니다.<br /><br />
      <img src="./docs/screenshots/03-simulator-and-coach.png" alt="대화 태도 시뮬레이터 및 대화 코칭 화면" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>4. 캐릭터끼리 궁합 &amp; 삼각관계 개입 대사</strong><br />
      다인 플롯에서 캐릭터 A × 캐릭터 B의 사주 궁합과 두 인물 사이에 자연스럽게 개입하는 롤플레잉 지시문을 생성합니다.<br /><br />
      <img src="./docs/screenshots/04-character-pair.png" alt="캐릭터끼리 궁합 화면" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>5. 상황 이벤트 디렉터 · 3D 시크릿 카드 &amp; 인연 퀘스트</strong><br />
      배경 5종 × 분위기 3종으로 새 장면을 연출하는 상황 이벤트 디렉터, 3D 시크릿 이벤트 카드, 복사 액션으로 자동 달성되는 오늘의 인연 퀘스트(3/3 완료 시 히든 대사 해금)를 제공합니다.<br /><br />
      <img src="./docs/screenshots/05-daily-fortune.png" alt="오늘의 운세 및 시크릿 이벤트 카드 화면" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>6. 내 사주 성향 · 지장간 4기둥 원국 &amp; 인연 도감</strong><br />
      내 기질 해시태그, 오행 분포 바, 천간·지지 십신과 지장간·신강/신약(득령)이 포함된 4기둥 원국 및 수집한 인연 도감을 확인합니다.<br /><br />
      <img src="./docs/screenshots/06-my-saju-history.png" alt="내 사주 및 인연 도감 화면" width="100%" />
    </td>
  </tr>
</table>

---

## 주요 기능

| 구분 | 구현 내용 | 구현 위치 |
| :--- | :--- | :--- |
| **제타 DOM 자동 인식** | `/ko/plots/<uuid>/profile`에서 제목(`PlotBasic span.title1`), 소개, 다인 등장인물 카드(`PlotCharacter`, `PlotCharacterAbout`, 시맨틱 fallback), 생일·나이 자동 추출 | [`src/content/zetaExtractor.ts`](./src/content/zetaExtractor.ts) |
| **실시간 탭 동기화 & 무중단 재주입** | 탭 전환(`tabs.onActivated`) 및 `동기화` 클릭 시 호스트 검증(`isZetaUrl`)으로 제타 탭을 탐색하고, 확장 리로드로 끊긴 탭에는 `content.js`를 라이브 재주입(중복 리스너 방지 cleanup 포함) | [`src/background/serviceWorker.ts`](./src/background/serviceWorker.ts), [`tabHelpers.ts`](./src/background/tabHelpers.ts) |
| **채팅방 자동 연동** | 상세 페이지 방문 시 플롯 캐시 저장(최대 25건) 후 `/ko/rooms/<uuid>` 진입 시 헤더 제목과 일치하는 캐시만 병합(제목이 정확히 같은 캐시를 먼저 찾고, 미방문 방은 오연동 대신 안내 메시지 표시). 화면 이동 중에는 새 화면이 준비될 때까지 전송을 미룸 | [`src/shared/storage.ts`](./src/shared/storage.ts) |
| **정통 만세력 & 3단계 캐릭터 사주** | 1899~2101년 분 단위 절입 시각표, 한국 서머타임·UTC+8:30 반영, 23시 정자시, 십신 10종 + 캐릭터 생일 없을 때 설정 키워드 추론 Fallback | [`src/engine/manse.ts`](./src/engine/manse.ts), [`traitMapper.ts`](./src/engine/traitMapper.ts) |
| **궁합 분석 & 점수 이유 공개** | 평궁합 50점 기준 가감점 분해 드로어, `쉽게`/`명리` 표기 전환, 4대 세부 지표, 오행 비교 바·오각형 관계도, Q&A 4종, 캐릭터끼리 궁합(오행 흐름별 삼각관계 대사) | [`src/engine/compatibility.ts`](./src/engine/compatibility.ts), [`CompatibilityTab.tsx`](./src/ui/features/compatibility/CompatibilityTab.tsx) |
| **대화 태도 시뮬레이터 & 실시간 코칭** | 5행 × 4대 태도(20종) 반응 시뮬레이터 + `frame.pingpong.ai` 선택 권한 자동 가져오기(4초 실시간 따라가기) 및 붙여넣기 규칙 기반 대화 코칭 | [`src/engine/reactionSimulator.ts`](./src/engine/reactionSimulator.ts), [`chatCoach.ts`](./src/engine/chatCoach.ts), [`chatFrameReader.ts`](./src/content/chatFrameReader.ts) |
| **오늘의 운세(일운) · 장면 디렉터 · 시크릿 카드** | KST 자정 자동 갱신 일운, 케미 온도(`°`) 및 풀이 근거, 배경 5종 × 분위기 3종 장면 디렉터, 3D 시크릿 이벤트 카드 3장, 복사 자동 달성 퀘스트(3/3 완료 시 오행별 히든 대사 해금) | [`src/engine/dailyLuck.ts`](./src/engine/dailyLuck.ts), [`promptGenerator.ts`](./src/engine/promptGenerator.ts), [`DailyFortuneTab.tsx`](./src/ui/features/daily/DailyFortuneTab.tsx) |
| **한글 A4 PDF 리포트 & PNG 카드** | 외부 폰트 서버 없이 한글이 깨지지 않는 A4 PDF 1.4(내용에 따라 2~3쪽) 바이너리 직접 생성 및 720×960 PNG 요약 카드 다운로드 | [`src/ui/pdfExporter.ts`](./src/ui/pdfExporter.ts), [`cardRenderer.ts`](./src/ui/cardRenderer.ts) |
| **기기 간 동기화 & 안전 안내** | `chrome.storage.sync` 항목별 키 분산 저장(병합 충돌 방지), 유의사항 6개 항목 안내 및 저장 정보 일괄 삭제, 예시 플롯 3종 즉시 체험 | [`src/shared/storage.ts`](./src/shared/storage.ts), [`notices.ts`](./src/shared/notices.ts) |

---

## 내부 로직 및 사주·궁합·코칭 계산법

이 앱은 **외부 LLM API나 서버 호출 없이 100% 브라우저 로컬에서 결정적으로(같은 입력 → 항상 같은 결과)** 계산합니다. 상세 수식과 사주 전문가 역할을 맡긴 AI의 감수 이력은 [`worklog/010-engine-internal-logic.md`](./worklog/010-engine-internal-logic.md)에 정리되어 있습니다.

### 1. 정통 만세력 4주 8자 계산 (`src/engine/manse.ts`, `scripts/gen_solar_terms.py`)

| 기둥 | 계산 방식 | 세부 기준 |
| :--- | :--- | :--- |
| **년주 (年柱)** | 출생 시각이 해당 연도 **입춘(立春) 절입 시각** 이전이면 전년도 간지 적용 | `천간 = (연도 − 4) mod 10`, `지지 = (연도 − 4) mod 12` |
| **월주 (月柱)** | 출생 시각 직전의 **12절(소한~대설)**로 월지를 정하고, 년간 기준 **오호둔(갑기년 병인월)**으로 월간 산출 | 고정 근사일이 아닌 **분 단위 절입 시각표** 사용 |
| **일주 (日柱)** | `1900-01-01 = 갑술(甲戌)일` 기준 경과 일수로 60갑자 산출 | 서머타임을 제거한 한국 표준시 날짜 기준, **23시 이후는 다음 날 일주(정자시 통설)** |
| **시주 (時柱)** | 지지 = `⌊(시 + 1) / 2⌋ mod 12`, 천간 = 일간 기준 **오자둔(갑기일 갑자시)** | 시간 미입력 시 3기둥(년·월·일)으로 계산, 절입 당일 출생이면 시간 입력 안내 표시 |

- **1899~2101년 분 단위 절입 시각표 (`src/engine/solarTerms.generated.ts`)**: `scripts/gen_solar_terms.py`에서 VSOP87 절삭식과 장동·광행차 보정으로 태양 황경 285°(소한)부터 30° 간격 12절 시각을 이분법으로 계산해 내장했습니다(정밀도 ±1분, 예: 2024년 입춘 `02-04 17:27 KST` 한국천문연구원 공개값과 일치).
- **한국 역사 시간대 & 서울 진태양시 보정 (`toBirthMoment`)**: `Intl.DateTimeFormat('Asia/Seoul')`로 1948~1960년·1987~1988년 서머타임과 1954~1961년 UTC+8:30 시기를 자동 보정하며, 사용자가 **정확한 시·분 입력** 및 **서울 경도(동경 127°) 진태양시 보정** 옵션을 선택할 수 있습니다. 보정 폭은 보통 −32분이고, 표준시가 UTC+8:30이던 1954-03-21~1961-08-09 출생은 −2분입니다(균시차는 반영하지 않습니다).
- **음력 입력 (`src/engine/lunar.ts`)**: 브라우저에 내장된 한국 음력(`dangi`)으로 윤달까지 양력으로 바꿉니다. 1900~2100년 2,499개 달을 별도 천문 계산과 대조해 2,489개가 일치했습니다. 삭이 자정 20분 이내인 10개 달만 하루 달랐고, 그중 2017년 음력 2월은 바로잡았습니다. 나머지는 1903~1911년과 2051·2097년이라 캐릭터 생일에서만 하루 어긋날 수 있습니다.
- **천간·지지 십신, 지장간(地藏干) & 신강/신약(득령)**: 각 기둥의 천간 십신뿐 아니라 12지지 속 숨은 천간(**지장간**: 여기·중기·본기)과 본기 기준 **지지 십신**을 계산하고, 월지 득령·일지 득지·원국 세력을 합산해 **신강·중화·신약**을 판정합니다. 오행 동점 시 강한 기운은 일간 오행을 우선하고, 약한 기운은 `인성 → 일간 → 식상 → 재성 → 관성` 순으로 선택해 특정 오행 편향을 제거했습니다.

### 2. 생일 없는 창작 캐릭터 대응: 3단계 사주 산출 Fallback (`src/engine/traitMapper.ts`)

1. **1순위 — 사용자 직접 입력 (`user_override`)**: 오늘의 운세 탭에서 캐릭터 공식 생일을 입력하면 실제 만세력으로 계산합니다(1900~2100년 지원).
2. **2순위 — 프로필 텍스트 생일/나이 파싱 (`profile_birth`)**: `생일`·`생년월일` 표시가 붙은 날짜(`생일: YY.MM.DD`, `생일은 M월 D일`, `생일: MMDD`, `YYYYMMDD` 등)를 먼저 찾고, 그다음 `…출생`·`…생`이 뒤따르는 날짜를 봅니다. 표시 없는 `YYYY.MM.DD`는 `이름 / 1998.03.05 / 남자`처럼 칸이 나뉜 경우에만 생일로 봅니다. 나이는 `나이:` 표시를 우선하고, `12살 때`·`3살 연상`처럼 지금 나이가 아닌 표현과 10~99세 밖의 값은 제외합니다. `음력` 표시가 있으면 양력으로 바꿔 계산하고 라벨에 두 날짜를 모두 보여 줍니다. 연도가 없으면 `기준 연도 − 나이`, 나이도 없으면 **사용자와 동갑**으로 계산합니다.
3. **3순위 — 성격·세계관 키워드 추론 (`trait_inferred`)**: 생일이 전혀 없으면 캐릭터 개인 설명(+3 가중치)과 플롯 줄거리(+1 보조 맥락)를 분리해 오행별 키워드(목: 다정·순애·치유 / 화: 집착·직진·폭군 / 토: 듬직·기사·수호 / 금: 냉철·재벌·츤데레 / 수: 신비·마법사·계략 등)를 점수화하고(`다정하지 않은`처럼 부정된 단어와 `출판사` 속 `판사` 같은 다른 단어는 제외), 음양 키워드와 FNV-1a 해시(`plotId::name`)로 **60갑자 홀짝 규칙을 지키는 결정적 명식**을 조합합니다. 다인 플롯에서도 다른 인물의 생일·키워드가 섞이지 않도록 개인 설명을 최우선으로 보며, 화면에 출처 배지와 매칭 키워드를 투명하게 공개합니다.

### 3. 궁합 점수 공식 (`src/engine/compatibility.ts`)

명리 궁합은 원래 길(吉)·평(平)·흉(凶)으로 보므로, 생극·합충이 없는 **평궁합을 50점** 기준점으로 두고 실제 명리 관계마다 가감한 뒤 `30~99점`으로 보정합니다. 모든 항목은 UI의 **「점수 이유」** 드로어에 그대로 공개됩니다.

| 항목 | 조건 | 총점 | 비고 |
| :--- | :--- | ---: | :--- |
| **기준점** | 평(平) 궁합 출발 | `50` | 100점 만점의 중앙 기준 |
| **오행 흐름 (일간)** | 식상 상생(내가 생함) / 인성 상생(상대가 생함) / 비견(동일) | `+19` / `+21` / `+8` | 안정·소통 지표 상승 |
| **오행 상극 (일간)** | 재성(내가 극함) / 관성(상대가 극함) | `−6` / `−8` | 총점은 낮추되 **긴장·설렘 지표 대폭 상승** (애증·밀당 표현) |
| **천간 관계** | 천간합(갑기·을경·병신·정임·무계) / 천간충 | `+18` / `−8` | 첫인상 끌림 vs 초반 기싸움 |
| **속궁합 (일지)** | 육합 / 반합(왕지 포함) / 충 / 원진 | `+14` / `+9` / `−10` / `−5` | 사적 친밀도 및 갈등 변수 |
| **생활 궁합 (월지)** | 육합 / 충 | `+5` / `−4` | 일상 속도와 가치관의 조화 |
| **겉궁합 (띠·년지)** | 육합 / 반합 / 충 / 원진 | `+6` / `+5` / `−6` / `−4` | 한국 전통 띠 궁합 반영 |
| **보완 & 음양** | 내 약한 오행 보완 / 상대 약한 오행 보완 / 음양 균형 | `+6` / `+4` / `+3` | 상호 보완 시너지 |

- **등급 구분**: `90+` 천생연분 · `80~89` 찰떡 케미 · `70~79` 도파민 밀당 · `60~69` 애증 서사 · `60 미만`은 이유에 따라 잔잔한 평궁합(감점 없음)·닮은꼴 신경전(같은 오행인데 감점 있음)·강렬한 극과 극(그 외)

### 4. 오늘의 운세(일운) · 시뮬레이터 · 규칙 기반 대화 코칭

- **오늘의 운세 (`dailyLuck.ts`)**: 한국 날짜(KST) 기준 오늘 일진의 천간·지지를 내 일주와 캐릭터 일주에 대조(십신 + 일지 합·충·원진 + 천간합)해 **케미 온도(`°`)**, 잘 먹히는 포인트, 피할 태도, **「왜 이런 풀이인가요?」** 근거를 생성합니다.
- **대화 태도 시뮬레이터 (`reactionSimulator.ts`)**: 캐릭터의 강한 오행 5종 × 대화 태도 4종(`다정하게 챙기기`, `돌직구로 표현`, `한 발 빼고 밀당`, `속마음 물어보기`) = 20칸 매트릭스로 호감·텐션 변화량, 속마음 독백, 맞춤 추천 대사를 제공합니다.
- **대화 코칭 (`chatCoach.ts`, `coachLines.ts`, `chatFrameReader.ts`) — 100% 로컬 규칙 기반 (LLM API 미사용)**:
  - **동작 방식**: 외부 AI 모델을 호출하지 않고, 정규식·어미 가중치 규칙으로 대화를 분석한 뒤 미리 설계된 **태도(4종) × 순간(6종) × 말투(존댓말·반말 2종) + 오행 성향별 맞춤 대사 풀**에서 이미 쓴 대사를 제외하고 조건에 맞는 다음 대사를 조합·추천합니다. (AI 생성이 아닌 규칙 기반 가이드임을 UI 하단과 유의사항에 투명하게 안내합니다.)
  - **다양한 캐릭터·형식 대응**:
    - 제타 채팅 본문(`frame.pingpong.ai`)은 첫 클릭 시 선택 권한을 요청해 말풍선 모양 휴리스틱으로 읽어오며, 권한 없이도 붙여넣기(`이름`, `[이름]`, `**이름**: 내용`, 성을 뗀 이름, `이름 (역할): 내용`, 다인 플롯 등)나 **오행별 1클릭 예시 대화 체험**으로 바로 사용할 수 있습니다.
    - 내 말과 캐릭터 말에서 **존댓말 / 반말을 자동 감지**하고 UI에서 수동 전환할 수 있으며, 캐릭터의 첫 인사만 있는 1턴 상태에서도 첫 답장 코칭을 제공합니다.
    - 내 말의 태도(어미·지문 동사 가중치)·평균 길이·질문 비율·`*지문*` 비율, 최근 캐릭터 답 4턴의 분위기 온도, 마지막 답의 순간(질문·떠보기·당황·속마음·거리 두기)을 종합해 조언합니다.

#### 왜 대사 추천·대화 코칭에 외부 AI(LLM) API를 쓰지 않았나요?

1. **개인정보 및 사적인 대화 원문 보호 (No Chat Transmission)**
   - 제타 채팅방의 대화 로그와 사용자의 생년월일·출생 시각은 매우 사적인 정보입니다. 외부 LLM API를 호출하면 사용자의 채팅 원문이 제3자 AI 서버로 전송되거나 로깅될 우려가 있습니다.
   - 제타 인연록은 **100% 브라우저 로컬 규칙 엔진**으로 동작해 채팅 원문을 저장하거나 외부로 전송하지 않습니다. 닉네임·생년월일·캐릭터 생일·인연 도감은 Chrome 동기화 저장소에 보관하므로, Chrome 동기화를 켜 두면 사용자의 구글 계정을 통해 다른 기기로 전달됩니다. 이 앱의 제작자가 운영하는 서버는 없습니다.
2. **익스텐션 보안 및 사용자 진입장벽 제거**
   - 클라이언트(크롬 익스텐션)에 개발자 API 키를 내장하면 즉시 탈취 위험이 생기고, 사용자에게 직접 API 키 발급·결제를 요구하면 설치 후 바로 즐기기 어렵습니다.
   - 로컬 엔진 채택으로 별도 백엔드·로그인·과금·API 키 설정 없이 **설치 즉시 누구나 무료로 동작**합니다.
3. **지연 없는 플레이 몰입감과 결정적 품질 보장**
   - 캐릭터와 대화하는 흐름 속에서 몇 초씩 응답을 기다리거나, API 한도 초과·할루시네이션(캐릭터 설정과 무관한 대사)으로 몰입이 깨지는 문제를 원천 차단합니다.
   - 모든 분기와 출력이 결정적이라 자동화 테스트로 회귀 검증이 가능하며, 면접·운영 단계에서도 대사 풀과 규칙을 투명하게 확인하고 즉시 수정할 수 있습니다.

---

## AI 협업 개발 과정 및 직무 면접 확장성

화려한 UI를 한 번에 생성하기보다 **실사이트 DOM 역분석 → 가설 수립 → MVP 검증 → 10차례의 이터레이션과 AI 감수(사주 전문가 역할)·코드 리뷰** 과정을 모두 [`worklog/`](./worklog/README.md)에 기록했습니다.

1. **실사이트 분석 & MVP ([`001`](./worklog/001-mvp-and-site-analysis.md))**: 마크다운 소개글 내 `<h1>` 오인식, 다인 플롯 이미지 중복, `frame.pingpong.ai` iframe 격리를 실측해 셀렉터와 캐시 구조를 설계.
2. **도메인 확장 & 디자인 시스템 ([`002`](./worklog/002-v2-redesign-and-hardening.md) ~ [`007`](./worklog/007-v6-refresh-fix-tilt-glow-and-duotone-icons.md))**: 십신·오행 오각형·3D 운명의 패·한글 PDF 1.4 직렬화기·한국어 받침 조사 자동화(`korean.ts`)·끊긴 탭 `content.js` 라이브 재주입 구현.
3. **만세력 정밀화 & 대화 코칭 ([`009`](./worklog/009-v7-design-tokens-bugfix-and-a11y.md) ~ [`010`](./worklog/010-engine-internal-logic.md))**: 1899~2101 절입 시각표·서머타임·평궁합 50점 재보정·`chrome.storage.sync` 기기 간 동기화·규칙 기반 대화 코칭 및 실시간 따라가기 구현.
4. **안정성·성능 하드닝 (최신)**: 미방문 채팅방 오매칭 방지, URL 호스트 검증(`isZetaUrl`), `content.js` 재주입 cleanup, `chatFrameReader` $O(N \cdot \text{depth})$ 최적화, KST 자정 일운 자동 갱신 및 GitHub Actions CI 추가.

> **직무 면접 라이브 수정 가이드**: 순수 계산 계층(`src/engine/`)이 브라우저 API와 완전히 분리되어 있어 키워드 추가, 궁합 가중치 조정, 새 대화 전략 추가 등을 수정하고 `npm test`로 바로 검증할 수 있습니다. 궁합 가중치를 바꾸면 배점표 테스트가 실패하므로 README 표와 함께 고칩니다. 구체적인 수정 포인트 5선은 [`worklog/008-assignment-overview-and-interview-guide.md`](./worklog/008-assignment-overview-and-interview-guide.md)에 정리되어 있습니다.

---

## 시스템 구조 및 데이터 저장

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

### 로컬 데이터 저장 구조 (`src/shared/storage.ts`)

| 스토리지 키 | 저장소 | 저장 내용 및 정책 |
| :--- | :--- | :--- |
| `zeta_saju_user_birth` | `chrome.storage.sync` | 내 닉네임, 양력 연·월·일(음력으로 입력했으면 원래 음력도), 선택 출생 시 (같은 구글 계정 기기 간 동기화) |
| `zeta_saju_h:<plotId>::<이름>` | `chrome.storage.sync` | 인연 도감 항목별 분산 저장 (최대 40건, 데모 체험 제외, 기기 간 병합 충돌 방지) |
| `zeta_saju_ov:<plotId>::<이름>` | `chrome.storage.sync` | 사용자가 직접 입력한 캐릭터 생일 (최대 300건) |
| `zeta_saju_plot_cache` | `chrome.storage.local` | 상세 페이지에서 추출한 최근 플롯 캐시 (채팅방 제목 매칭용, 최대 25건) |
| `zeta_saju_last_context` | `chrome.storage.local` | 마지막으로 인식된 제타 페이지 컨텍스트 |
| `zeta_fate_opened_<날짜>_<ID>` | `localStorage` | 당일 열어 둔 시크릿 이벤트 카드 ID 배열 (이전 날짜 키는 자동 정리) |
| `zeta_fate_mission_<날짜>_<ID>` | `localStorage` | 당일 완료한 오늘의 인연 퀘스트 ID 배열 (이전 날짜 키는 자동 정리) |

> 확장 저장소가 없는 개발 미리보기(`npm run dev`)에서는 자동으로 `localStorage` fallback으로 동작합니다. 대화 코칭에 입력하거나 가져온 채팅 원문은 **어디에도 저장하거나 외부로 전송하지 않습니다.**

---

## 기술 스택 및 폴더 구조

- **Runtime**: Chrome Extension Manifest V3 (`sidePanel`, `storage`, `scripting`, `host_permissions: https://zeta-ai.io/*`, `optional_host_permissions: https://frame.pingpong.ai/*`)
- **Frontend**: React 19.1, TypeScript 5.8, Tailwind CSS 4.1 (`@theme` 디자인 토큰), `pretendard` 로컬 번들 폰트, `lucide-react`
- **Build & Test**: Vite 6.4 (Side Panel/SW ES 번들 + Content Script IIFE 분리 빌드), Vitest 3.2, `happy-dom`, GitHub Actions CI

```text
.
├── .github/workflows/ci.yml         # push / PR 자동 테스트·빌드 검증
├── docs/screenshots/                # 무압축 PNG 구현 화면 스크린샷 (01~06)
├── public/
│   ├── manifest.json                # Chrome Extension Manifest V3 설정
│   ├── licenses/                    # 번들 폰트(Pretendard) 라이선스 전문
│   └── icons/                       # 인터락 인연 링 SVG(logo.svg) 및 앱 아이콘(16/48/128px)
├── scripts/
│   └── gen_solar_terms.py           # 1899~2101년 분 단위 12절입 시각표 생성 스크립트
├── src/
│   ├── background/
│   │   ├── serviceWorker.ts         # 사이드 패널 제어, 탭 동기화·재주입, 채팅방 캐시 병합
│   │   ├── tabHelpers.ts            # URL 호스트 검증, 캐시 제목 매칭 순수 헬퍼
│   │   └── __tests__/               # 서비스 워커 헬퍼 단위 테스트
│   ├── content/
│   │   ├── zetaExtractor.ts         # 제타 DOM 추출기 (단일 IIFE 번들, 재주입 cleanup 포함)
│   │   ├── chatFrameReader.ts       # 채팅 iframe 말풍선 모양 기반 대화 읽기
│   │   └── __tests__/               # happy-dom 기반 DOM 추출·말풍선 회귀 테스트
│   ├── engine/
│   │   ├── manse.ts                 # 60갑자 4주, 절입·서머타임 보정, 십신 10종, 오행 강약
│   │   ├── lunar.ts                 # 음력·윤달 → 양력 변환 (브라우저 내장 한국 음력)
│   │   ├── solarTerms.generated.ts  # 1899~2101년 분 단위 절입 시각표
│   │   ├── traitMapper.ts           # 생일/나이 파싱 + 설정 키워드 오행 추론 (3단계 Fallback)
│   │   ├── compatibility.ts         # 평궁합 50점 기준 가감점·4대 지표·Q&A·삼각관계 지시문
│   │   ├── dailyLuck.ts             # KST 일운(십신·일지 합충원진·천간합) 계산
│   │   ├── reactionSimulator.ts     # 5행 × 4대 대화 태도(20종) 반응·속마음·대사 매트릭스
│   │   ├── promptGenerator.ts       # 톤별 3장면 셔플 지시문 및 시크릿 이벤트 카드 3장
│   │   ├── chatCoach.ts             # 규칙 기반 대화 화자 분리·태도 분석·코칭 엔진
│   │   ├── coachLines.ts            # 태도 × 캐릭터 순간별(60종) 추천 대사 선택기
│   │   └── __tests__/               # 만세력 기준 명식 20건·일운·궁합·대화 코칭 단위 테스트
│   ├── shared/                      # 공용 타입, sync/local 스토리지, 한글 조사, 유의사항, 데모 플롯
│   └── ui/
│       ├── SidePanelApp.tsx         # 최상위 앱 셸 (컨텍스트 수신 · 탭 전환 · 모달/토스트)
│       ├── styles.css               # Tailwind v4 + 모듈 CSS 진입점
│       ├── styles/                  # 디자인 토큰(tokens) · 타이포/리셋(base) · 3D/애니메이션(effects)
│       ├── components/              # 공용 UI 프리미티브 (ui, SpotlightCard, SajuIcons, WheelPicker 등)
│       ├── features/                # 기능 블록별 화면 폴더 (onboarding / compatibility / daily / my-saju)
│       └── pdfExporter.ts / cardRenderer.ts  # 로컬 PDF 1.4 생성기 · PNG 인연 카드 렌더러
└── worklog/                         # 001~011 기획·실사이트 분석·이터레이션·엔진 로직 문서
```

---

## 설치와 실행

- **준비물**: Node.js 22 또는 24, Google Chrome 114 이상(사이드 패널 지원 버전)
- **환경 변수**: 없음. API 키나 서버 없이 브라우저 안에서만 동작합니다.

### 1. 빌드하기

```bash
git clone https://github.com/LeeTheY/Zeta-Fate.git
cd Zeta-Fate
npm install
npm run build
```

빌드가 끝나면 프로젝트 폴더에 `dist/`가 생깁니다.

### 2. Chrome에 설치하기

1. 주소창에 `chrome://extensions`를 입력하고 오른쪽 위 **개발자 모드**를 켭니다.
2. **압축해제된 확장 프로그램을 로드합니다**를 눌러 `dist/` 폴더를 고릅니다.
3. 툴바의 퍼즐 모양 버튼에서 **제타 인연록**을 고정하고, 아이콘을 눌러 사이드 패널을 엽니다.

코드를 고쳤다면 `npm run build`를 다시 실행한 뒤 `chrome://extensions`에서 제타 인연록의 새로고침 버튼을 누릅니다.

### 명령어

| 명령어 | 설명 |
| :--- | :--- |
| `npm install` | 의존성 설치 |
| `npm run build` | 타입 검사 후 확장 프로그램을 `dist/`에 빌드 |
| `npm test` | 전체 테스트 1회 실행 |
| `npm run test:watch` | 파일을 고칠 때마다 관련 테스트 다시 실행 |
| `npm run dev` | 개발 서버 실행. `http://localhost:5173/sidepanel.html`에서 화면만 확인(제타 페이지 연동은 확장으로 설치해야 동작) |

테스트 파일 하나만 실행하려면 경로를 붙입니다.

```bash
npx vitest run src/engine/__tests__/lunar.test.ts
```

---

## 앱 사용법

### 처음 한 번: 내 생일 저장

1. 사이드 패널에서 닉네임을 적고 **양력** 또는 **음력**을 고른 뒤 생년월일을 입력합니다. 음력이면 바뀐 양력 날짜가 바로 보이고, 윤달이 있는 달에서는 윤달도 고를 수 있습니다.
2. 태어난 시간은 선택입니다. 12간지로 고르거나 **정확한 시·분 입력**을 누릅니다.
3. **저장하고 시작하기**를 누릅니다. 나중에 **내 사주·도감 → 정보 수정**에서 바꿀 수 있습니다.

제타에 로그인하지 않아도 **예시 캐릭터로 먼저 체험하기**에서 주요 기능을 볼 수 있습니다. 다만 채팅방에서 대화를 가져오려면 실제 제타 채팅방이 필요하고, 예시 결과는 도감에 저장되지 않습니다.

### 제타와 연결하기

1. [zeta-ai.io](https://zeta-ai.io/ko)에서 **캐릭터 상세 페이지**를 엽니다. 패널이 캐릭터를 자동으로 읽습니다.
2. 그 캐릭터의 채팅방으로 들어가면 같은 캐릭터로 이어집니다. 상세 페이지를 연 적이 없는 방은 연결되지 않으니, 상세 페이지를 한 번 열어 주세요.
3. 캐릭터가 바뀌지 않으면 오른쪽 위 **동기화**를 누릅니다.

### 탭별 기능

| 탭 | 할 수 있는 일 |
| :--- | :--- |
| **궁합 분석** | 등장인물별 궁합 순위와 점수 보기, **점수 이유** 펼치기, **캐릭터끼리** 궁합 비교, 대화 태도별 반응 보기, 대화 코칭, **PDF 리포트**·**요약 카드** 저장 |
| **오늘의 운세** | 오늘의 케미 온도, 상황 이벤트 디렉터, 시크릿 이벤트 카드, 인연 퀘스트, **캐릭터 생일 직접 입력** |
| **내 사주·도감** | 내 성향과 사주 4기둥, 지금까지 본 캐릭터 도감(정렬·필터·삭제) |

오른쪽 위 **쉽게 / 명리**로 풀이 용어를 바꿀 수 있습니다. 대사와 상황 지시문은 복사 버튼을 누른 뒤 제타 채팅창에 붙여넣어 씁니다. 앱이 대신 전송하지는 않습니다.

### 대화 코칭 쓰기

아래 세 방법 중 하나를 고릅니다.

- **상황 고르기**: `질문 받았어요`처럼 방금 캐릭터가 보인 반응을 누릅니다.
- **채팅방에서 가져오기**: 제타 채팅방을 앞에 띄우고 **지금 채팅방에서 가져오기**를 누릅니다. 처음 한 번 채팅창 읽기 권한을 묻고, 허용하면 새 메시지를 따라 읽습니다. **따라가기 멈추기**로 끌 수 있습니다.
- **직접 붙여넣기**: 대화를 붙여넣고 **코칭 받기**를 누릅니다.

추천 대사는 존댓말과 반말로 바꿀 수 있습니다. 말한 사람이 잘못 나뉘었으면 해당 말을 눌러 바꿉니다. 대화 원문은 저장하지 않으며 패널을 닫으면 사라집니다.

### 문제가 생겼을 때

| 상황 | 해결 방법 |
| :--- | :--- |
| 캐릭터를 읽지 못함 | 제타 페이지가 다 열린 뒤 **동기화**를 누릅니다. 그래도 안 되면 제타 탭을 새로고침합니다. |
| `연결 안 된 채팅방`으로 표시됨 | 그 캐릭터의 상세 페이지를 한 번 연 뒤 채팅방으로 돌아옵니다. |
| 대화를 가져오지 못함 | 제타 채팅방 탭을 앞에 띄우고 다시 누릅니다. 권한 창에서 거절했다면 다시 눌러 허용합니다. |
| 캐릭터 생일이 실제와 다름 | **오늘의 운세 → 캐릭터 생일 직접 입력**에서 고칩니다. |
| 저장한 정보를 지우고 싶음 | 화면 아래 **유의사항 전체 보기 → 저장된 정보 모두 지우기**를 누릅니다. 동기화된 다른 기기에서도 함께 지워집니다. |

---

## 검증 결과

검증 일자: `2026-12-23` (Windows, Node.js 24)

| 항목 | 실행 명령 / 범위 | 결과 |
| :--- | :--- | :--- |
| **단위 · DOM · 스토리지 · PDF 테스트** | `npm test` (25개 테스트 파일: 만세력 기준 명식·지장간·진태양시·일운·궁합·대화 코칭·음력 변환·웹툰 DOM 추출·탭 헬퍼·sync 스토리지·PDF) | 성공 (294/294 통과) |
| **타입 체크 & 프로덕션 빌드** | `npm run build` (`tsc --noEmit` + Vite Side Panel/SW + Content Script IIFE, 코드 스플리팅 적용) | 성공 (경고 0, 오류 0, `dist/` 생성) |
| **확장 동작 확인** | 빌드한 확장을 별도 Chromium에 올리고 모의 제타 페이지로 화면 이동·배경 탭·다른 창·미방문 방·삭제 실패 확인 | 성공 |
| **실제 제타 확인** | 실제 Chrome과 제타 계정에서 캐릭터 전환, 대화 가져오기(권한 창 포함), 음력 생일 저장 후 다시 열기를 작성자가 직접 확인 | 성공 (기기 간 동기화는 미확인) |
| **CI** | GitHub Actions에서 Node.js 22·24로 테스트와 빌드 실행 | 성공 |
| **화면 확인** | 로컬 미리보기 360px 도감 화면, PDF·PNG 출력 확인 | 성공 |

---

## 권리와 라이선스 고지

- **서비스와 캐릭터**: 제타(zeta)의 상표와 캐릭터 콘텐츠는 각 권리자의 것입니다. 이 확장은 사용자가 연 페이지의 정보를 사용자 브라우저에서만 읽습니다.
- **글꼴**: [Pretendard](https://github.com/orioncactus/pretendard)는 SIL Open Font License 1.1을 따르며, 전문은 [`public/licenses/Pretendard-OFL.txt`](./public/licenses/Pretendard-OFL.txt)에 있고 빌드 결과에도 포함됩니다.
- **이 저장소의 코드**: 사전과제 제출용이라 별도의 오픈소스 라이선스를 두지 않았습니다.

---

## 참고 문서

- [`worklog/README.md`](./worklog/README.md) — 전체 개발 이터레이션 작업 기록 인덱스 (001~011)
- [`worklog/011-context-sync-and-input-accuracy.md`](./worklog/011-context-sync-and-input-accuracy.md) — 캐릭터 연동·음력 생일·글꼴·PDF 수정 기록과 검증 결과
- [`worklog/008-assignment-overview-and-interview-guide.md`](./worklog/008-assignment-overview-and-interview-guide.md) — **사전과제 종합 설명서 (기획 의도 · AI 협업 과정 · 직무 면접 라이브 수정 가이드)**
- [`worklog/010-engine-internal-logic.md`](./worklog/010-engine-internal-logic.md) — **엔진 내부 로직 해설 (만세력·키워드 추정·평궁합 50점 가감점·대화 코칭·사주 전문가 역할 AI 감수)**
- [`worklog/001-mvp-and-site-analysis.md`](./worklog/001-mvp-and-site-analysis.md) ~ [`worklog/009-v7-design-tokens-bugfix-and-a11y.md`](./worklog/009-v7-design-tokens-bugfix-and-a11y.md) — 버전별 실사이트 분석, 리디자인, 접근성·버그 수정 이력
