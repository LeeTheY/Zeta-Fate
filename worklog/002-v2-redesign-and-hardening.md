# Worklog 002 — v2 비주얼·인터랙션 리디자인, 기능 확장 및 안정성 강화 (완료)

- **일자**: 2026-12-22
- **사용자 피드백 반영**:
  1. 캐릭터 자동 추출은 즉시 동작하나, UI가 다소 밋밋하고 인터랙션이 부족함
  2. 확장 프로그램 로고와 인앱 이모지(`✦`, `★`, `◆` 등)를 커스텀 아트워크·SVG 문양으로 전면 교체 필요
  3. 포스텔러·점신 등 유명 사주 풀이 서비스를 벤치마킹해 “사주 보는 맛” 강화
  4. 모든 예외 상황에서도 깨지지 않도록 방어 코드 및 방대한 테스트 케이스 구축
  5. 추가하면 좋을 킬러 기능 부착

---

## 1. 유명 사주 서비스 벤치마킹 (포스텔러 · 점신) 적용 결과
| 벤치마킹 요소 | 적용 컴포넌트 / 파일 | 구현 내용 |
| :--- | :--- | :--- |
| **오행 시각화** | `src/ui/components/FiveElementsPentagon.tsx` | 인터랙티브 오행 상생·상극 정오각형 SVG + 에너지 흐름 애니메이션 + 각 오행 클릭 시 상세 해설·보유 개수 표시 |
| **4주 8자 & 십신 매트릭스** | `src/engine/manse.ts`, `MySajuHistoryTab.tsx` | 정통 십신(비견~정인 10종) 계산 + 한자/한글/십신 병기 4기둥 클릭 해설 |
| **영역별 세부 궁합 & Q&A** | `src/engine/compatibility.ts`, `CompatibilityTab.tsx` | 4대 영역(설렘·대화·텐션·지속력) 게이지 + SVG 원형 점수 링 + 4종 질문 아코디언 |
| **체험형 운세 인터랙션** | `src/ui/components/FateCardDeck.tsx` | CSS 3D `rotateY(180deg)` 운명의 패 3장 뒤집기 + 히든 제타 지시문 + 오늘의 행운 색·추천 액션·주의 행동 |

## 2. 신규 킬러 기능 & 브랜드 아트워크
- **다인 플롯 “캐릭터 × 캐릭터” 궁합 비교**: `Arvesia` 등 다인 플롯에서 등장인물 2명을 골라 둘 사이의 사주 궁합·십신 관계·오행 오각형·**삼각관계 개입 지시문**을 즉시 생성
- **커스텀 벡터 로고 & SVG 문양 팩 (`SajuIcons.tsx`)**: 모든 raw 이모지·유니코드 기호를 제거하고 통일된 1.75px 스트로크의 `ZetaSajuLogo`, `ElementEmblem(목·화·토·금·수)`, `TalismanEmblem`, `YinYangEmblem` 적용
- **4x 슈퍼샘플링 앱 아이콘**: `public/icons/icon16/48/128.png`를 제타 퍼플×골드 초승달 아스트롤라베 엠블럼으로 4x 안티앨리어싱 렌더링

## 3. 예외 방어(Hardening) & 테스트 검증
- `ErrorBoundary.tsx`로 React 런타임 오류 시 안전한 복구 화면 제공
- `manse.ts`, `traitMapper.ts`, `storage.ts`에 `NaN`·무효 날짜·10만자 초대형 텍스트·이모지 이름·스토리지 접근 오류 방어 추가
- `happy-dom` 기반 `src/content/__tests__/zetaExtractor.test.ts` 신설 — 실사이트 `PlotBasic`/`PlotCharacter`/`PlotCharacterAbout`/마크다운 `<h1>` 함정/이미지 중복/채팅방 헤더/12명 상한/빈 문서 회귀 검증
- **최종 검증**: Vitest 단위/DOM 테스트 전수 통과 + `tsc --noEmit` 0 errors + Vite/IIFE 프로덕션 빌드 완료
