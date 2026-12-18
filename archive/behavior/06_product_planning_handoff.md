# Product Planning Handoff

## 현재 상태
- Phase 03 Behavior Design / Batch 1 정책 정의 완료.
- 기준 권고: 검증용 프로토타입 `CONDITIONAL GO`; 상용 개발·출시 미승인.
- 실제 사용자 검증: 미실행.
- `HYP-001`~`HYP-008`, `EXP-001`~`EXP-005`: 기존 ID 유지, 모든 실험 `planned`.
- 이 문서의 “확정”은 프로토타입 구현 기준의 잠정 정책이며 효과 검증을 뜻하지 않는다.

## Product Planning이 바로 사용할 정책

### 도메인 구조
- Growth Direction: 선택형 장기 방향, 여러 Goal 연결 가능.
- Goal: finite 또는 ongoing, Direction 없이 생성 가능.
- P0 Goal: 하나의 primary Action 중심.
- Action Schedule → Action Occurrence → Action Log를 분리.
- Goal Revision은 구조 변경 이력.
- Recovery Decision은 누락·제약 변화 뒤 사용자 선택.
- Progress는 원자료에서 재계산하는 파생 결과.

참조: `behavior/01_goal_domain_model.md`.

### Goal 상태
- lifecycle: Draft, Active, Paused, Completed, Ended.
- Archived: 표시 속성.
- Review Needed: 파생 플래그.
- Adjusted: Revision.
- Replaced: 관계·Decision.

금지:
- 미기록·앱 미방문으로 자동 Missed·Pause·End.
- 종료일만으로 자동 Completed.
- 사용자 승인 없는 목표 변경.

참조: `behavior/02_state_machine_and_rules.md`.

### Action 결과
- Occurrence 계획 상태: Scheduled, Cancelled.
- Log outcome: Completed, Partial, Skipped, Missed.
- Unrecorded: 유효 Log 없음의 파생 결과.
- Scheduled는 결과가 아니고 Unrecorded는 Missed가 아니다.
- 하나의 Occurrence에는 최신 유효 Log 하나만 집계.

### 행동 개시
- Action은 동사 중심, 한 Occurrence에서 실행 가능, 측정 방식 명확.
- direct input과 수정 가능한 템플릿 사용.
- If-Then은 선택형이며 건너뛰기·수정·비활성화 가능.
- If-Then 미이행을 별도 실패로 중복 집계하지 않음.

참조: `behavior/03_action_and_recovery_design.md`.

### 실패 복구
P0 사용자 선택:
- maintain.
- reduce.
- reschedule.
- pause.
- replace.
- end.

공통:
- 변경 영향 미리보기.
- 확정 전 변경 없음.
- 과거 기록·원래 계획 보존.
- reduce·reschedule·replace는 Revision.
- pause·end는 Goal 상태 변경.
- Pause·재개 자체는 재도전이 아니며 Positive Log가 필요.

### Progress
- Original Plan Execution Rate.
- Current Plan Execution Rate.
- Recording Coverage.
- Plan Completion Rate.
- Cumulative Practice Count.
- Cumulative Action Amount by Action/unit.
- Goal Completion·Partial Progress.
- Retry와 App Retention 분리.

변경 뒤 하나의 왜곡된 평생 퍼센트로 합치지 않는다.

참조: `behavior/04_progress_and_edge_cases.md`.

## P0 기능 목록
1. 선택형 Growth Direction.
2. Goal 생성·수정·finite/ongoing·완료 조건.
3. primary Action·one-time/recurring Schedule·Occurrence.
4. 선택형 If-Then.
5. 최소 Action Log·정정·삭제.
6. Goal lifecycle·보관.
7. Unrecorded 검토.
8. Recovery Decision 6종.
9. 원래/현재 계획·누적 성취 Progress.
10. 기록 보존·오프라인 idempotency·기술오류 복구.
11. 실험 계측·가드레일.

상세 수용 조건: `behavior/05_mvp_rules_and_acceptance.md`.

## P1·P2 경계

### P1
- 다중 Action 운영 UI.
- 규칙 기반 복구·난이도·기간 제안 후 사용자 승인.
- 복잡 Schedule·동기화 충돌 UI.
- 선택형 보상·상세 기록.

### P2
- 생성형 AI 코칭·분해·회고.
- 자동 목표 변경.
- 복잡 개인화·커뮤니티·게임 경제.
- 전문 건강 조언.
- 외부 서비스 전체 연동·상용 결제.

P1/P2를 P0로 이동하려면 HYP·EXP·안전·실험 충실도 영향을 문서화한다.

## Product Planning이 작성할 PRD 단위

### Epic 1 Goal Setup
- Direction 선택.
- Goal type·기간·완료 조건.
- primary Action·Schedule.
- 선택형 If-Then.
- Draft→Active.

### Epic 2 Today & Logging
- 오늘 Occurrence 확인.
- Completed·Partial·Skipped·Missed 기록.
- Unrecorded 확인.
- 정정·삭제·ad hoc 행동.

### Epic 3 Progress & History
- 원래·현재 계획 실행률.
- 기록 커버리지·누적 행동.
- Revision·상태 이력.
- 성취 보존·보관.

### Epic 4 Recovery
- Recovery 진입.
- 여섯 선택 또는 2단계 대안.
- 영향 미리보기.
- Revision·Goal state 반영.
- 다음 Action·실제 재도전.

### Epic 5 Safety & Data Rights
- 위험 목표 범위 제한.
- 수정·삭제·철회.
- 기술오류 복구.
- 자율성·죄책감·부담 가드레일.

### Epic 6 Experiment Instrumentation
- `EXP-002`~`EXP-004` 조건 플래그.
- 행동·기록·앱 세션 이벤트.
- evidence_type.
- 결측·분모·중복 방지.

## PRD별 필수 항목
- 사용자 문제와 검증할 HYP·EXP.
- 포함·제외 범위.
- 상태·전이·금지 전이.
- Given-When-Then 수용 조건.
- 이벤트·속성·분모.
- 기록 보존·정정·삭제.
- 안전·자율성 가드레일.
- 실험 조건 충실도.
- 알려진 미검증 가설.

## 남은 Product Planning 결정
- P0 화면·Epic 분할과 개발 순서.
- Goal 완료 정책 세 가지 중 프로토타입에서 우선 지원할 조합.
- one-time·요일 반복 Schedule의 구체적 입력 흐름.
- Recovery 여섯 선택 직접 노출 대 2단계 흐름의 프로토타입 조건.
- Goal 종료·새 Goal 연결의 최소 UI 범위.
- 오프라인 충돌의 P0 축소 처리.
- 이벤트 속성 이름·버전 관리.
- 데이터 삭제 후 집계·실험 데이터 처리 정책을 개인정보 담당과 확정.

## 미검증 제품 가설
- 계층형 Goal이 행동을 개선한다(`HYP-002`).
- If-Then을 낮은 부담으로 활용한다(`HYP-003`).
- 최소 기록이 오류·부담을 낮추고 행동 일치를 유지한다(`HYP-004`).
- 비처벌 Recovery가 재도전을 높인다(`HYP-005`).
- 사용자 승인 조정이 고정 Goal보다 재도전을 높인다(`HYP-006`).
- AI가 규칙 기반보다 증분 가치를 준다(`HYP-008`).

설계 정책을 위 가설의 검증 결과로 표현하지 않는다.

## 실험 상태·준비
- `EXP-001`: Product Strategy 이벤트 계획 완료, planned.
- `EXP-002`: Goal 구조 조건·Progress·행동 이벤트 필요, planned.
- `EXP-003`: 실패 분모·Recovery 조건·Retry 이벤트 필요, planned.
- `EXP-004`: 상세 대 최소 기록·행동 일치 필요, planned.
- `EXP-005`: P0/P1 안정화 후, planned.

실제 MDE·표본 수·실험 기간·중단 기준은 실험 실행 계획에서 사전 확정한다.

## Architecture 전달 경계
Architecture는 다음을 보장할 구조를 제안하되 기술은 별도 단계에서 결정한다.
- Revision·Occurrence·Log의 시간적 무결성.
- 하나의 유효 Log와 정정 이력.
- idempotency·오프라인 기록·시간대.
- 원래·현재 계획 Progress 재현성.
- 사용자 삭제권과 성취 보존 기본값의 양립.
- 실험 조건·이벤트 버전.

Behavior Design은 DB 스키마·API·프레임워크를 결정하지 않았다.

## UX/UI 전달 경계
- 사용자 문구·상태명은 저충실도 테스트 대상.
- 실패 낙인·죄책감·강제 streak 금지.
- 상세 시각 스타일·브랜드·디자인 시스템은 미결정.
- 여섯 Recovery 옵션 대 2단계 구조를 비교한다.
- 기록 정확성과 되돌리기를 탭 수 감소보다 우선한다.

## 참조 파일 순서
1. `behavior/05_mvp_rules_and_acceptance.md`
2. `behavior/01_goal_domain_model.md`
3. `behavior/02_state_machine_and_rules.md`
4. `behavior/03_action_and_recovery_design.md`
5. `behavior/04_progress_and_edge_cases.md`
6. `strategy/07_prototype_scope.md`
7. `strategy/06_concept_test.md`
8. 필요한 경우 `research/hypotheses.json`, `research/experiments.json`

## 다음 단계 요청
사용자 요청 후 Product Planning은 위 Epic과 수용 조건으로 검증용 MVP PRD를 작성할 수 있다. Architecture, UX/UI, 실제 코드 구현은 자동 시작하지 않는다.
