# 제타 인연록 (Zeta Fate) — Worklog 인덱스

스캐터랩 `zeta Product Engineer 인턴(전환형)` 사전과제 개발 전 과정의 **기획 의도, 실사이트 DOM·테마 분석, AI 협업 이터레이션, 트러블슈팅, 테스트 검증 및 직무 면접 확장 가이드**를 기록합니다.

> **과제 평가자 빠른 안내**: 프로젝트의 주제, 기획 의도, AI 협업 과정 요약, 직무 면접 라이브 기능 추가·수정 포인트는 **[008-assignment-overview-and-interview-guide.md](./008-assignment-overview-and-interview-guide.md)**에서 한눈에 확인하실 수 있습니다.

| 번호 | 날짜 | 문서 | 핵심 내용 |
| :--- | :--- | :--- | :--- |
| 001 | 2026-12-21 | [001-mvp-and-site-analysis.md](./001-mvp-and-site-analysis.md) | 초기 아이디어 보강(3단계 사주 Fallback·지시문 브릿지), `zeta-ai.io` DOM·테마·iframe 실측, MVP 구현 및 1차 검증 |
| 002 | 2026-12-22 | [002-v2-redesign-and-hardening.md](./002-v2-redesign-and-hardening.md) | 포스텔러/점신 벤치마킹, 커스텀 로고·SVG 문양, 십신·오행 오각형·3D 패 뽑기·캐릭터×캐릭터 궁합, Error Boundary 및 회귀 테스트 |
| 003 | 2026-12-22 | [003-branding-readme-and-release.md](./003-branding-readme-and-release.md) | **제타 인연록 (Zeta Fate)** 최종 네이밍 통일, 포트폴리오형 README 문서화, 최종 검증 및 GitHub 초기 푸시 |
| 004 | 2026-12-22 | [004-v3-editorial-redesign-and-pdf.md](./004-v3-editorial-redesign-and-pdf.md) | 네온 제거 정보 위계 리디자인, 점수 가감 분해(`scoreBreakdown`), 쉬운 풀이/한자 토글, 제타 채팅 미리보기, 한글 2페이지 PDF 리포트 저장 |
| 005 | 2026-12-22 | [005-v4-moonlit-archive-and-unified-brand.md](./005-v4-moonlit-archive-and-unified-brand.md) | 시네마틱 히어로·3D 틸트, 심리스 인터락 링 로고·파비콘 전 영역 통일, 대화 태도 시뮬레이터(20종), 운명의 패 다중 오픈 유지 |
| 006 | 2026-12-22 | [006-v5-summary-card-system-and-copy-overhaul.md](./006-v5-summary-card-system-and-copy-overhaul.md) | 요약 카드 디자인 DNA 전 화면 이식, 한국어 받침 조사 자동화(`korean.ts`)·문구 전면 개고, 오늘의 운세 장면 셔플 & 수집형 도감 리뉴얼 |
| 007 | 2026-12-22 | [007-v6-refresh-fix-tilt-glow-and-duotone-icons.md](./007-v6-refresh-fix-tilt-glow-and-duotone-icons.md) | 동기화 시 끊긴 탭 `content.js` 라이브 자동 재주입, **인터락 링 로고 복원**, 3D 마우스 틸트·홀로그램 광택 카드 및 듀오톤 아이콘 세트 |
| 008 | 2026-12-22 | [008-assignment-overview-and-interview-guide.md](./008-assignment-overview-and-interview-guide.md) | **사전과제 종합 설명서**: 프로젝트 주제·기획 의도, v1~v6 AI 협업 의사결정 과정, 직무 면접 라이브 기능 추가·수정 가이드 |
| 009 | 2026-12-22 | [009-v7-design-tokens-bugfix-and-a11y.md](./009-v7-design-tokens-bugfix-and-a11y.md) | 데모 도감 오염·연도 상한 등 버그 수정, `@theme` 디자인 토큰 통일, 틸트 rAF 최적화·모션 줄이기 대응, 접근성(라벨·탭·라이브 영역) 보강, v7.4 스티커 아이콘·PDF 리포트 재디자인, v7.5 대표 카드 기울기 복원, v7.6 아이콘 표정 제거, v7.7 유의사항(안전 안내문)·저장 정보 일괄 삭제, v7.8 생년월일 다이얼·닉네임 기본값 주인공, v7.9 기기 간 동기화(chrome.storage.sync) |
| 010 | 2026-12-22 | [010-engine-internal-logic.md](./010-engine-internal-logic.md) | **엔진 내부 로직 해설**: 제타 페이지 수집 범위, 만세력 4기둥·십신·오행 계산, 생일 없는 캐릭터의 설정 키워드 추정, 궁합 가감점 표, 대화 추천 20칸 표, 케미 온도·운세 해시, 알려진 한계, 사주 전문가 감수(절입 시각표·서머타임·23시·60갑자·반합·원진)와 궁합 점수 재보정(중앙값 82→65, 기준점 = 평궁합 50점 + 겉궁합), **대화 코칭**(붙여넣기 + 채팅방 자동 가져오기, AI 없는 규칙 기반), v8.0 다인 플롯 화자 구분·순간 읽기·실시간 따라가기, v8.1 오늘의 운세 일운(십신·합충)·나이 없는 캐릭터 동갑 계산, v8.2 하위 에이전트 리뷰 29건 반영 |
| 011 | 2026-12-23 | [011-context-sync-and-input-accuracy.md](./011-context-sync-and-input-accuracy.md) | 페이지와 패널의 캐릭터 불일치, 생일·나이 인식, 오행 쏠림, 1954~1961년 표준시, 말투·화자 구분, PDF 잘림 수정과 배점표 고정 테스트, **음력·윤달 생일 지원**, 확장에서 글꼴이 적용되지 않던 문제 수정, README 사진 교체와 사용법 정리, 실제 제타 확인 |
