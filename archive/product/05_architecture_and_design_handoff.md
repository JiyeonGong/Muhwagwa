# Architecture·UX/UI Design Handoff

## 시작 조건
- Product Planning Phase 04 산출물은 검증용 MVP 구현 기준이다.
- 상용 개발·출시·확장성 투자는 승인되지 않았다.
- Architecture와 UX/UI는 REQ·SCREEN·TASK ID를 유지하면서 독립적으로 상세 결정을 추가한다.
- 기술·디자인 결정이 Behavior 정책과 충돌하면 변경 이유와 영향 REQ/HYP/EXP를 기록한다.

## Architecture Handoff

### 핵심 도메인 개념
| 개념 | 역할 | 핵심 관계 | 관련 REQ |
|---|---|---|---|
| Growth Direction | 선택형 장기 방향 | 0..N Goal | `REQ-001` |
| Goal | finite/ongoing 목표 | Direction 0..1, primary Action | `REQ-002`, `REQ-006` |
| Action | 실제 수행 정의 | Goal, Schedule, Occurrence | `REQ-003`, `REQ-004` |
| Action Schedule | 미래 수행 계획 | Action→Occurrence | `REQ-003` |
| Action Occurrence | 예정/ad hoc 수행 기회 | 0..1 current Log | `REQ-003`, `REQ-005`, `REQ-007` |
| Action Log | 자가보고 행동 결과 | versioned, effective one | `REQ-005`, `REQ-010` |
| Goal Revision | 구조 변경 이력 | Goal·Action·Schedule snapshot/diff | `REQ-002`, `REQ-008`, `REQ-009` |
| Recovery Decision | 누락 뒤 사용자 선택 | optional Revision/state transition | `REQ-008` |
| Progress | 재계산 가능한 파생값 | Revision·Occurrence·Log | `REQ-009` |

도메인 개념마다 별도 테이블·서비스를 강제하지 않는다. 아래 불변조건을 보장하는 단순한 구조를 선택한다.

### 반드시 보존할 불변조건
1. Goal 상태는 Draft·Active·Paused·Completed·Ended만 저장한다.
2. Archived는 별도 표시 속성, Review Needed·Unrecorded는 파생값이다.
3. 하나의 Occurrence에는 현재 유효 Action Log 하나만 집계한다.
4. Schedule·Goal 변경은 과거 Occurrence·Log를 소급 변경하지 않는다.
5. initial Revision과 Original Plan Occurrence Set을 보존한다.
6. 사용자 승인 전 Recovery 변화는 저장하지 않는다.
7. Pause·Resume·앱 방문은 실제 Action·Retry가 아니다.
8. 사용자 명시 삭제는 일반 보존 정책보다 우선한다.
9. idempotency key 재전송은 중복 행동·이벤트를 만들지 않는다.
10. technical_error Occurrence는 Missed·실행률 분모로 계산하지 않는다.

### 상태 전환 규칙
- 상세: `behavior/02_state_machine_and_rules.md`.
- 구현은 허용 전이를 allowlist로 두고 금지 전이를 기본 거부하는 후보를 검토한다.
- Completed·Ended→Active 재개는 새 Revision과 상태 이력을 남긴다.
- Pause는 future Occurrence만 취소하며 과거는 유지한다.
- 종료일 도달은 상태 변경이 아니라 Review Needed 파생 조건이다.

### 저장 요구사항
- Goal·Action·Schedule·Occurrence·Log·Revision·Decision·state history를 앱 재시작 뒤 복원.
- created_at, effective_at, action_at, recorded_at, synced_at의 의미를 구분.
- intended local date와 timezone을 Occurrence에 보존.
- Log 정정은 현재 유효 version과 이전 version 관계를 표현.
- 삭제 전파와 Progress 재계산 가능.
- 집계 캐시를 사용해도 원자료로 동일 결과 재현.

### 로컬·원격·동기화 경계
- 로컬 persistence: P0 필수.
- 계정: P0 필수 아님.
- 다기기 sync: P0 제외.
- 연구 이벤트: 동의가 있을 때 가명 ID로 로컬 큐→원격 전송 후보.
- Goal 핵심 데이터 원격 백업은 P0 필수 아님. 미지원 상태를 제품에 명시.
- 이벤트 전송 실패와 Goal 저장 실패를 분리.
- 오프라인 기록 재전송은 client-generated ID·idempotency key 사용.

### Progress 계산 요구
- 단일 계산 모듈 또는 도메인 서비스 후보를 사용해 화면·이벤트가 서로 다른 계산을 만들지 않게 한다.
- Original Plan Occurrence Set은 초기 Revision 기준으로 생성·재현 가능.
- Current rate는 현재 Revision 효력 구간만 사용.
- Recording Coverage, execution, completion, cumulative, retry를 별도 함수로 제공.
- 다른 단위 합산 거부·오류 반환.
- fixture 기반 계산 테스트를 Architecture 산출물에 포함.

### 이벤트·실험 계측
- 이벤트 사전: `strategy/06_concept_test.md`, `behavior/04_progress_and_edge_cases.md`.
- `goal_created` 등 기존 이름 재사용.
- 필수 공통 속성 후보: event_id, event_version, occurred_at, local_date, timezone, pseudonymous_participant_id, experiment_id, arm, consent_version.
- action 이벤트: occurrence_id, outcome, evidence_type, revision_id.
- recovery 이벤트: entry_reason, option, confirmed, revision_type.
- app_session은 행동 이벤트와 별도.
- 이벤트 전송·분석 기술은 Architecture에서 결정하되 동의·삭제 정책을 준수.

### 비기능 요구사항
- `NFR-001`~`NFR-012` 전체.
- 특별 우선: 무결성, Revision 보존, idempotency, timezone, offline queue, 삭제, 이벤트 정확성.
- 대규모 트래픽·복잡 분산 시스템·실시간 추천은 요구하지 않는다.

### 개발 순서
1. `TASK-001`~`TASK-005`: 셸·도메인·저장·clock·이벤트.
2. `TASK-006`~`TASK-013`: Goal→Action→Log 수직 루프.
3. `TASK-014`~`TASK-020`: 상태·Revision·Recovery·History.
4. `TASK-021`~`TASK-026`: Progress·삭제·오프라인·계측·E2E.

### 기술적으로 결정할 사항
- 클라이언트 플랫폼·프레임워크.
- 로컬 persistence·migration 전략.
- Revision 저장: snapshot, diff 또는 혼합.
- Occurrence 생성: 사전 생성 horizon 대 필요 시 lazy 생성.
- Progress 계산: 요청 시 계산 대 캐시.
- 오프라인 queue·retry·idempotency 구현.
- 실험 feature flag와 arm 고정 방식.
- 연구 이벤트 전송 endpoint·보관·삭제.
- 로컬 데이터 암호화·민감정보 보호 수준.
- 시간대·DST 라이브러리와 테스트 전략.
- 전체 데이터 삭제와 연구 데이터 철회 범위.

### 복잡도 축소 후보
- 단일 기기·계정 없음으로 시작.
- Goal당 primary Action 하나.
- one-time·요일 반복 Schedule만 지원.
- Occurrence를 제한된 미래 horizon 또는 lazy 생성.
- Recovery option은 같은 도메인 command 경계 사용.
- Progress는 저장값보다 순수 계산 함수 중심.
- 원격은 이벤트 수집 최소 endpoint만 검토.
- 다기기 충돌·클라우드 백업·외부 연동은 제외.

복잡도 축소가 Revision·삭제권·실험 조건 충실도를 훼손하면 적용하지 않는다.

## UX/UI Design Handoff

### 핵심 화면
| SCREEN | 목적 | 핵심 REQ |
|---|---|---|
| `SCREEN-001` | 온보딩·동의 | `REQ-010`, `REQ-011` |
| `SCREEN-002` | 홈·오늘 Action | `REQ-003`~`REQ-007` |
| `SCREEN-003` | Goal 목록·상태 | `REQ-001`, `REQ-002`, `REQ-006` |
| `SCREEN-004` | Goal·Action·Schedule·If-Then 편집 | `REQ-001`~`REQ-004`, `REQ-008` |
| `SCREEN-005` | Goal 상세·Progress·결정 허브 | `REQ-001`~`REQ-010` |
| `SCREEN-006` | Action 기록·정정 | `REQ-003`, `REQ-005`, `REQ-007`, `REQ-010` |
| `SCREEN-007` | Recovery·영향 미리보기 | `REQ-006`~`REQ-010` |
| `SCREEN-008` | 누적 성취·이력 | `REQ-005`, `REQ-006`, `REQ-008`~`REQ-010` |
| `SCREEN-009` | 설정·데이터·동의 | `REQ-006`, `REQ-009`~`REQ-011` |

화면 통합은 가능하지만 SCREEN ID의 목적·상태·REQ 추적을 유지한다.

### 핵심 플로우
- Flow A: 최초 이용·Goal 생성.
- Flow B: 오늘 Action 확인.
- Flow C: 완료·부분 실행 기록.
- Flow D: 기록 취소·수정.
- Flow E: Goal 상세·Progress.
- Flow F: Unrecorded 확인.
- Flow G: Recovery 여섯 선택.
- Flow H: Pause 후 Resume.
- Flow I: 누적 성취·변경 이력.

상세: `product/03_user_flows_and_screens.md`.

### 상호작용 원칙
- 주요 상태 변경 전 결과·기록 보존·미래 일정 영향을 보여준다.
- 취소·뒤로가기·수정·삭제를 숨기지 않는다.
- 기록 탭 수 감소보다 오기록 방지·되돌리기를 우선한다.
- Unrecorded를 실패 색상·경고로 단정하지 않는다.
- Missed·Skipped·Paused·Ended를 다른 의미로 설명한다.
- Retry는 앱 재개가 아니라 실제 Action Log 뒤에 나타난다.
- 여섯 Recovery option 직접 노출과 2단계 구조를 저충실도에서 비교한다.

### 콘텐츠 원칙
- 사실: “예정된 기록이 아직 없어요.”
- 선택: “기록하거나 앞으로의 계획을 바꿀 수 있어요.”
- 보존: “지금까지의 기록은 유지돼요.”
- 금지: 의지 부족·실패 낙인·streak 손실·타인 비교·근거 없는 성공 보장.
- 기간 프리셋을 최적 기간으로 표현하지 않는다.

### 접근성
- 색상 외 텍스트·아이콘으로 상태 구분.
- 스크린리더에 Action·state·Progress 기준을 설명.
- 터치 영역·키보드·동적 글자 크기를 고려.
- 오류는 필드와 원인을 연결하고 입력을 보존.
- 모달·바텀시트 통합 시 포커스 이동·복귀를 명확히 한다.

### UX/UI가 결정할 사항
- 내비게이션 구조와 화면 통합.
- Goal 생성 단계 수와 입력 순서.
- Recovery 직접 6개 대 2단계 실험 자극물.
- original/current Progress 정보 구조.
- Unrecorded·Missed·Paused 사용자 문구.
- 이력의 Revision·Log 정정 표현.
- 오프라인·동기화·이벤트 업로드 상태 노출 수준.
- 삭제·종료 확인과 다크패턴 방지.

### UX/UI가 결정하지 않을 사항
- Goal 상태·금지 전이.
- Progress 계산 공식.
- P1/P2의 P0 승격.
- AI·자동 변경·게임화 추가.
- 사용자 데이터 없이 효과·성공 문구 확정.

## 공통 추적 규칙
- Architecture 산출물은 REQ/NFR/TASK ID를 참조한다.
- UX/UI 산출물은 SCREEN/FLOW/REQ ID를 참조한다.
- 새 요구사항이 필요하면 기존 ID 의미를 바꾸지 않고 변경 제안으로 기록한다.
- Behavior 정책 변경은 관련 HYP·EXP와 실험 조건 영향을 함께 검토한다.

## 다음 시작점
- Architecture: `product/05_architecture_and_design_handoff.md`의 Architecture 절과 `product/04_development_backlog.md`부터 시작.
- UX/UI: 같은 문서의 UX/UI 절과 `product/03_user_flows_and_screens.md`부터 시작.
- 실제 코드 구현은 사용자 승인 뒤 Architecture·UX/UI 결정이 반영된 후 별도 수행한다.
