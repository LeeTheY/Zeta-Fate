# Worklog 007 — v6 동기화(새로고침) 자동 재주입 수정, 인터락 링 로고 복원, 3D 빛 반사 카드 부활 및 듀오톤 아이콘

- **일자**: 2026-12-22
- **사용자 피드백 반영**:
  1. 새로고침 버튼이 제대로 반응하지 않는 문제 수정
  2. 요약 카드에 마우스를 올렸을 때 상하좌우로 기울어지며 빛나던 인터랙션 복원
  3. 무채색 위주에서 부족해진 색감 보강
  4. 직전 인터락 링(샴페인 골드 × 제타 퍼플 링) 로고로 복원
  5. 허전해진 인앱 아이콘 보강

---

## 1. 새로고침(`동기화`) 버그 원인 분석 및 근본 해결
- **원인**:
  1. `chrome://extensions`에서 확장을 새로고침하면 기존에 열려 있던 `zeta-ai.io` 탭의 이전 `content.js` 연결이 끊겨(`Receiving end does not exist`) `chrome.tabs.sendMessage`가 조용히 실패함.
  2. 채팅방(`/ko/rooms/<uuid>`)에서는 `characters` 배열이 비어 있어 사이드 패널의 직접 호출에서 무시되었고, 로딩 스피너가 너무 짧아 시각 피드백이 없었음.
- **해결 (`public/manifest.json`, `src/background/serviceWorker.ts`, `src/ui/SidePanelApp.tsx`)**:
  - `scripting` 권한을 추가하고 `FORCE_REFRESH_ZETA_TAB` 핸들러에서 메시지 전송 실패 시 `chrome.scripting.executeScript`로 `content.js`를 즉시 라이브 재주입한 뒤 재추출하도록 구현 (탭을 F5 하지 않아도 즉시 인식).
  - `chrome.tabs.onActivated` 탭 전환 자동 동기화 및 상단 상태 알림 바(`‘OO’ 캐릭터를 불러왔어요`) 추가.

## 2. 비주얼 · 인터랙션 · 아이콘 개선
- **인터락 인연 링 로고 복원**: `public/icons/logo.svg` → `icon128/48/16.png`, 파비콘, `ZetaSajuLogo`, `cardRenderer.ts` 전 영역 복원.
- **3D 틸트 & 상하좌우 홀로그램 빛 반사 부활 (`InteractiveTiltCard.tsx`)**: 궁합 메인 요약 카드, 오늘의 케미 온도 카드, 내 성향 요약 카드에 마우스 추종 3D 기울기 + 스포트라이트 쉬머 + 캐릭터 오행별 상단 오로라 앰비언트 글로우 적용.
- **듀오톤 글래스 아이콘 세트 (`SajuIcons.tsx`)**: 5행 전용 2레이어 듀오톤 글래스 배지(`ElementEmblem`), 시뮬레이터 4종 태도 전용 듀오톤 배지(`ApproachEmblem`), 네비게이션 탭 아이콘 적용.
