# Behavior Design 진행 상태

## 현재 상태
- Phase/Batch: Phase 03 / Batch 1.
- 상태: `complete`.
- 저장 시각: `2026-12-02T06:04:36Z`.
- 선행 단계: Product Strategy Phase 02 `complete`.
- 권고 범위: 검증용 프로토타입 `CONDITIONAL GO`; 상용 개발·출시 미승인.
- 신규 검색·Source·Claim: 0건.
- 기존 `research/`, `strategy/` 수정: 없음.
- 실제 사용자 실험 결과: 없음.
- `EXP-001`~`EXP-005`: 모두 `planned` 유지.
- 자동 다음 단계: 금지.

## 잠정 확정된 프로토타입 정책
- 도메인: 선택형 Growth Direction → Goal → primary Action → Schedule → Occurrence → Log.
- 이력: Goal Revision, Recovery Decision.
- 계산: Progress는 원자료에서 파생하며 원래·현재 계획을 분리.
- Goal lifecycle: Draft, Active, Paused, Completed, Ended.
- Archived는 표시 속성, Review Needed는 파생 플래그.
- Occurrence 계획 상태: Scheduled, Cancelled.
- Log outcome: Completed, Partial, Skipped, Missed; Unrecorded는 파생.
- 미기록·앱 미방문은 Missed 또는 Goal 실패가 아님.
- Recovery P0: 유지·축소·일정 변경·휴식·대체·종료를 사용자가 직접 선택.
- 과거 성취·Revision·기록을 구조 변경으로 삭제하지 않음.
- 사용자 명시 삭제권은 보존 기본값보다 우선.

## 목표 구조·기간 결정
- Growth Direction 없이 Goal 생성 가능.
- 하나의 Direction에 여러 Goal 연결 가능.
- 도메인상 Goal에 여러 Action 가능, P0 검증 흐름은 primary Action 하나.
- finite·ongoing Goal 지원.
- 종료일 없는 Goal 허용.
- 종료일 도달만으로 자동 완료하지 않음.
- 3·7·14·30일 같은 기간은 편의 후보이며 최적 기간으로 표시하지 않음.
- 완료 정책: target occurrence count, target measure, manual completion.

## Progress 결정
- 원래 계획 실행률과 현재 Revision 실행률 분리.
- Recording Coverage와 행동 실행률 분리.
- 누적 실천 횟수와 동일 단위 행동량 분리.
- Pause 미래 Occurrence는 분모 제외, 과거는 소급 제외하지 않음.
- ad hoc 행동은 누적 행동에 포함, 계획 실행률에는 제외.
- Revision별 비율을 하나의 수정된 평생 퍼센트로 합치지 않음.
- 재도전은 기준 사건 뒤 첫 Positive Action Log.
- 앱 방문·재개 버튼은 재도전이 아님.

## P0 범위
1. 선택형 Growth Direction.
2. Goal 생성·수정·finite/ongoing·완료 조건.
3. primary Action·Schedule·Occurrence.
4. 선택형 If-Then.
5. 최소 Log·정정·삭제.
6. Goal lifecycle·보관.
7. Unrecorded 검토.
8. Recovery Decision 6종.
9. 원래·현재 계획·누적 성취 Progress.
10. 기록 보존·오프라인 idempotency·기술오류 복구.
11. 실험 계측·안전 가드레일.

## P1·P2
- P1: 다중 Action UI, 규칙 기반 제안+사용자 승인, 복잡 Schedule, 충돌 해결, 선택형 보상·상세 기록.
- P2: 생성형 AI, 자동 목표 변경, 복잡 개인화, 커뮤니티·게임 경제, 전문 건강 조언, 외부 전체 연동·상용 결제.

## 완료 산출물
- `behavior/01_goal_domain_model.md`
- `behavior/02_state_machine_and_rules.md`
- `behavior/03_action_and_recovery_design.md`
- `behavior/04_progress_and_edge_cases.md`
- `behavior/05_mvp_rules_and_acceptance.md`
- `behavior/06_product_planning_handoff.md`
- `behavior/progress.md`

## 완료 확인
- 도메인 개념 9개와 관계·필드·변경·삭제·P0 범위: 완료.
- Goal·Occurrence·Log 상태와 Mermaid 전이도: 완료.
- Action·If-Then·Recovery A~F 정책: 완료.
- Progress·분모·Revision·중복 정책: 완료.
- Given-When-Then Edge Case 18개: 완료.
- 행동 이벤트·EXP 연결: 완료.
- 기능별 P0/P1/P2·수용 조건·의존성: 완료.
- Product Planning·Architecture·UX/UI 경계와 Handoff: 완료.

## 미검증·남은 의사결정
- `HYP-002`~`HYP-006`, `HYP-008`의 실제 사용자 효과.
- Recovery 여섯 선택 직접 노출 대 2단계 구조.
- 최소 기록 상태의 이해·오류·행동 일치.
- finite Goal 완료 정책의 실제 우선 지원 조합.
- 다중 Action 필요성.
- 오프라인 충돌의 P0 처리 수준.
- 상세 문구·화면·브랜드·기술 구조.
- MDE·표본 수·실험 기간·중단 기준.

## 다음 실행
Behavior Design Phase 03을 종료한다. 사용자 요청 후 `behavior/06_product_planning_handoff.md`를 시작점으로 Product Planning에서 검증용 MVP PRD를 작성할 수 있다. Architecture, UX/UI, 실제 코드 구현은 자동 실행하지 않는다.
