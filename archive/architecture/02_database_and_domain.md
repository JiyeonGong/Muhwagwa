# SQLite 데이터베이스·도메인 구현 설계

## 설계 결정
- 저장소: Expo SQLite `~58.0.18`.
- 스키마: 관계형 13개 테이블, Progress 테이블 없음.
- ID: 앱에서 생성한 UUID TEXT.
- 시간: instant는 UTC ISO-8601 TEXT, local date는 `YYYY-MM-DD`, local time은 `HH:mm`, timezone은 IANA 문자열.
- boolean: SQLite INTEGER 0/1 + CHECK.
- enum: TEXT + CHECK.
- 사용자 입력 SQL은 parameter binding/prepared statement만 사용.
- DB open 시 `PRAGMA foreign_keys = ON`, `PRAGMA journal_mode = WAL`.
- schema version은 `PRAGMA user_version`과 코드 migration registry로 관리.

## ERD

```mermaid
erDiagram
    DIRECTIONS ||--o{ GOALS : groups
    GOALS ||--o{ ACTIONS : contains
    ACTIONS ||--o{ ACTION_SCHEDULES : schedules
    ACTION_SCHEDULES ||--o{ ACTION_OCCURRENCES : generates
    ACTIONS ||--o{ ACTION_OCCURRENCES : realizes
    GOALS ||--o{ ACTION_OCCURRENCES : owns
    ACTION_OCCURRENCES ||--o{ ACTION_LOG_VERSIONS : records
    GOALS ||--o{ GOAL_REVISIONS : revises
    GOALS ||--o{ RECOVERY_DECISIONS : decides
    GOALS ||--o{ GOAL_STATE_TRANSITIONS : transitions
    GOALS ||--o{ GOAL_RELATIONS : source
    GOALS ||--o{ GOAL_RELATIONS : target
    RECOVERY_DECISIONS o|--o| GOAL_REVISIONS : results_in
    EXPERIMENT_ASSIGNMENTS ||--o{ ANALYTICS_EVENTS : labels
```

Progress는 GOAL_REVISIONS, ACTION_OCCURRENCES, 최신 유효 ACTION_LOG_VERSIONS, GOAL_STATE_TRANSITIONS에서 계산한다.

## 테이블 1. `directions`

| 필드 | 타입 | 필수 | 규칙 |
|---|---|---:|---|
| id | TEXT | Y | PK, UUID |
| title | TEXT | Y | 빈 문자열 금지 |
| description | TEXT | N | 자유 입력, analytics 제외 |
| archived_at | TEXT | N | UTC instant |
| created_at | TEXT | Y | UTC instant |
| updated_at | TEXT | Y | UTC instant |

- FK: 없음.
- Index: `(archived_at, updated_at)`.
- 생성·수정: 사용자 command.
- 삭제: 연결 Goal의 direction_id를 NULL로 한 뒤 hard delete 또는 전체 reset.
- 관련: Direction, `REQ-001`.

## 테이블 2. `goals`

| 필드 | 타입 | 필수 | 규칙 |
|---|---|---:|---|
| id | TEXT | Y | PK, UUID |
| direction_id | TEXT | N | FK directions(id), ON DELETE SET NULL |
| title | TEXT | Y | 빈 문자열 금지 |
| kind | TEXT | Y | finite, ongoing |
| state | TEXT | Y | draft, active, paused, completed, ended |
| start_local_date | TEXT | Y | YYYY-MM-DD |
| end_local_date | TEXT | N | start 이상 |
| completion_policy | TEXT | Y | target_occurrence_count, target_measure, manual |
| target_value | REAL | N | 정책에 따라 양수 |
| target_unit | TEXT | N | target_measure일 때 필요 |
| timezone | TEXT | Y | IANA timezone |
| archived_at | TEXT | N | completed/ended만 허용은 domain guard |
| created_at | TEXT | Y | UTC instant |
| updated_at | TEXT | Y | UTC instant |

- PK: id.
- FK: direction_id.
- CHECK: kind/state/completion_policy enum; target_value >= 0; end>=start.
- Index: `(state, archived_at)`, `direction_id`, `updated_at`.
- 삭제: 단일 Goal 삭제는 관련 rows cascade transaction; 전체 삭제는 DB reset 후보.
- 관련: Goal, `REQ-002`, `REQ-006`.

## 테이블 3. `actions`

| 필드 | 타입 | 필수 | 규칙 |
|---|---|---:|---|
| id | TEXT | Y | PK |
| goal_id | TEXT | Y | FK goals(id), ON DELETE CASCADE |
| title | TEXT | Y | 동사 중심, 빈 문자열 금지 |
| measurement_type | TEXT | Y | completion, count, duration, quantity |
| planned_value | REAL | N | 0 이상 |
| unit | TEXT | N | count/duration/quantity에 필요 |
| is_primary | INTEGER | Y | 0/1 |
| status | TEXT | Y | active, retired |
| if_then_cue_type | TEXT | N | time, situation |
| if_then_cue_text | TEXT | N | 자유 입력, analytics 제외 |
| if_then_status | TEXT | N | active, disabled |
| replaces_action_id | TEXT | N | self FK, ON DELETE SET NULL |
| created_at | TEXT | Y | UTC instant |
| updated_at | TEXT | Y | UTC instant |
| retired_at | TEXT | N | UTC instant |

- Unique partial index: goal별 `is_primary=1 AND status='active'` 하나.
- Index: `goal_id`, `replaces_action_id`, `(goal_id, status)`.
- 삭제: Log가 있으면 retire가 기본; Goal hard delete 시 cascade.
- 관련: Action·If-Then, `REQ-003`, `REQ-004`, `REQ-008`.

## 테이블 4. `goal_revisions`

Schedule이 참조하므로 actions 다음에 정의하지만 논리적으로 Goal 변경 이력이다.

| 필드 | 타입 | 필수 | 규칙 |
|---|---|---:|---|
| id | TEXT | Y | PK |
| goal_id | TEXT | Y | FK goals(id), CASCADE |
| sequence_no | INTEGER | Y | goal별 1부터 증가 |
| revision_type | TEXT | Y | initial, goal_edit, action_reduced, schedule_changed, duration_changed, action_replaced, state_reopened |
| effective_at | TEXT | Y | UTC instant |
| actor | TEXT | Y | user, system_proposal_accepted |
| before_json | TEXT | N | 첫 revision은 NULL 가능 |
| after_json | TEXT | Y | Goal·Action·Schedule·completion snapshot |
| created_at | TEXT | Y | UTC instant |

- Unique: `(goal_id, sequence_no)`.
- Index: `(goal_id, effective_at)`, `(goal_id, revision_type)`.
- JSON에는 계산에 필요한 필드만 저장하고 analytics로 전송하지 않음.
- 수정·삭제: 일반 수정 금지; 사용자 Goal 삭제 시 cascade.
- original plan은 sequence_no=1 after_json으로 재현.
- 관련: Goal Revision, `REQ-002`, `REQ-008`, `REQ-009`, `REQ-010`.

## 테이블 5. `action_schedules`

| 필드 | 타입 | 필수 | 규칙 |
|---|---|---:|---|
| id | TEXT | Y | PK |
| action_id | TEXT | Y | FK actions(id), CASCADE |
| revision_id | TEXT | Y | FK goal_revisions(id), CASCADE |
| kind | TEXT | Y | one_time, recurring |
| start_local_date | TEXT | Y | YYYY-MM-DD |
| end_local_date | TEXT | N | start 이상 |
| weekdays_mask | INTEGER | N | recurring 요일 bitmask |
| local_time | TEXT | N | HH:mm |
| timezone | TEXT | Y | IANA timezone |
| effective_from | TEXT | Y | UTC instant |
| retired_at | TEXT | N | 미래 occurrence 생성 중단 |
| created_at | TEXT | Y | UTC instant |

- Index: `(action_id, retired_at)`, `revision_id`, `(timezone, start_local_date)`.
- one_time은 start_local_date가 수행일; recurring은 weekdays_mask 필요.
- 변경: 기존 schedule retire + 새 row insert.
- 관련: Schedule, `REQ-003`, `REQ-008`.

## 테이블 6. `action_occurrences`

| 필드 | 타입 | 필수 | 규칙 |
|---|---|---:|---|
| id | TEXT | Y | PK |
| goal_id | TEXT | Y | FK goals(id), CASCADE |
| action_id | TEXT | Y | FK actions(id), CASCADE |
| schedule_id | TEXT | N | FK action_schedules(id), SET NULL |
| revision_id | TEXT | Y | FK goal_revisions(id), CASCADE |
| occurrence_type | TEXT | Y | scheduled, ad_hoc |
| planned_local_date | TEXT | Y | YYYY-MM-DD |
| planned_local_time | TEXT | N | HH:mm |
| timezone | TEXT | Y | 생성 당시 IANA zone |
| due_at_utc | TEXT | N | 계산된 due instant |
| planned_value | REAL | N | 생성 당시 snapshot |
| unit | TEXT | N | 생성 당시 snapshot |
| status | TEXT | Y | scheduled, cancelled |
| cancel_reason | TEXT | N | pause, schedule_changed, goal_completed, goal_ended, user_cancelled, technical_error |
| is_original_plan | INTEGER | Y | 0/1 |
| idempotency_key | TEXT | Y | Unique |
| created_at | TEXT | Y | UTC instant |
| updated_at | TEXT | Y | UTC instant |

- Unique: idempotency_key.
- Unique expression index 후보: `(schedule_id, planned_local_date, IFNULL(planned_local_time,''), revision_id)` WHERE schedule_id IS NOT NULL.
- Index: `(goal_id, planned_local_date, status)`, `(action_id, planned_local_date)`, `revision_id`, `due_at_utc`.
- status를 cancelled로 바꿀 때 reason 필수.
- 미기록은 row status가 아니라 Log 부재로 파생.
- 관련: Occurrence, `REQ-003`, `REQ-005`, `REQ-007`, `REQ-009`.

## 테이블 7. `action_log_versions`

| 필드 | 타입 | 필수 | 규칙 |
|---|---|---:|---|
| id | TEXT | Y | PK |
| occurrence_id | TEXT | Y | FK action_occurrences(id), CASCADE |
| version_no | INTEGER | Y | occurrence별 1부터 증가 |
| version_status | TEXT | Y | active, superseded, deleted |
| outcome | TEXT | N | completed, partial, skipped, missed; deleted는 NULL 가능 |
| actual_value | REAL | N | 0 이상 |
| unit | TEXT | N | actual_value가 있으면 필요 |
| action_at_utc | TEXT | N | 실제 행동 instant |
| action_local_date | TEXT | N | 사용자가 확인한 행동일 |
| timezone | TEXT | N | 기록 당시 IANA zone |
| evidence_type | TEXT | N | self_reported, sample_verified, device_observed |
| note | TEXT | N | 자유 입력, analytics 제외 |
| supersedes_log_id | TEXT | N | self FK, SET NULL |
| idempotency_key | TEXT | Y | Unique |
| created_at | TEXT | Y | UTC instant |
| deleted_at | TEXT | N | 삭제 version일 때 |

- Unique: `(occurrence_id, version_no)`, idempotency_key.
- Unique partial index: occurrence별 `version_status='active'` 하나.
- Index: `(occurrence_id, version_status)`, `action_local_date`, `created_at`.
- 정정 transaction: 이전 active→superseded, 새 active insert.
- 삭제 transaction: 이전 active→superseded, deleted tombstone insert; 개인 note/value/outcome은 tombstone에 복사하지 않음.
- 관련: Action Log, `REQ-005`, `REQ-010`.

## 테이블 8. `goal_state_transitions`

| 필드 | 타입 | 필수 | 규칙 |
|---|---|---:|---|
| id | TEXT | Y | PK |
| goal_id | TEXT | Y | FK goals(id), CASCADE |
| from_state | TEXT | N | 최초 Draft는 NULL 가능 |
| to_state | TEXT | Y | Goal state enum |
| reason_code | TEXT | N | pause, complete, end, reopen, correction |
| revision_id | TEXT | N | FK goal_revisions(id), SET NULL |
| actor | TEXT | Y | user, system_proposal_accepted |
| occurred_at | TEXT | Y | UTC instant |
| idempotency_key | TEXT | Y | Unique |

- Index: `(goal_id, occurred_at)`.
- goals.state와 같은 transaction에서 갱신.
- 상태 이력 row 일반 수정 금지.
- 관련: Goal lifecycle, `REQ-006`, `REQ-010`.

## 테이블 9. `recovery_decisions`

| 필드 | 타입 | 필수 | 규칙 |
|---|---|---:|---|
| id | TEXT | Y | PK |
| goal_id | TEXT | Y | FK goals(id), CASCADE |
| occurrence_id | TEXT | N | FK action_occurrences(id), SET NULL |
| option | TEXT | Y | maintain, reduce, reschedule, pause, replace, end |
| reason_code | TEXT | N | 최소 범주 |
| reason_note | TEXT | N | 자유 입력, analytics 제외 |
| resulting_revision_id | TEXT | N | FK goal_revisions(id), SET NULL |
| next_action_id | TEXT | N | FK actions(id), SET NULL |
| confirmed_at | TEXT | Y | UTC instant |
| idempotency_key | TEXT | Y | Unique |

- Index: `(goal_id, confirmed_at)`, `occurrence_id`.
- preview·취소는 DB Decision row를 만들지 않고 이벤트만 기록.
- 확정은 관련 revision/state/occurrence 변경과 한 transaction.
- 관련: Recovery, `REQ-008`, `REQ-010`.

## 테이블 10. `goal_relations`

| 필드 | 타입 | 필수 | 규칙 |
|---|---|---:|---|
| source_goal_id | TEXT | Y | FK goals(id), CASCADE |
| target_goal_id | TEXT | Y | FK goals(id), CASCADE |
| relation_type | TEXT | Y | continue, advance, replace, repeat |
| created_at | TEXT | Y | UTC instant |

- PK: `(source_goal_id, target_goal_id, relation_type)`.
- CHECK: source != target.
- Index: `target_goal_id`.
- 관련: 후속 Goal, `REQ-002`, `REQ-008`, `REQ-009`.

## 테이블 11. `experiment_assignments`

| 필드 | 타입 | 필수 | 규칙 |
|---|---|---:|---|
| experiment_id | TEXT | Y | EXP-001~005 |
| participant_id | TEXT | Y | 가명 ID |
| arm | TEXT | Y | 실험별 arm |
| assignment_version | INTEGER | Y | 1 이상 |
| stratum_json | TEXT | N | 원문 목표·민감정보 금지 |
| assigned_at | TEXT | Y | UTC instant |

- PK: `(experiment_id, participant_id)`.
- Index: `(experiment_id, arm)`.
- 실험 변경 전에는 기존 assignment를 덮어쓰지 않고 version 정책을 명시.
- 관련: `REQ-011`.

## 테이블 12. `analytics_events`

| 필드 | 타입 | 필수 | 규칙 |
|---|---|---:|---|
| event_id | TEXT | Y | PK, idempotent UUID |
| event_name | TEXT | Y | 사전 등록 이름 |
| event_version | INTEGER | Y | 1 이상 |
| occurred_at | TEXT | Y | UTC instant |
| local_date | TEXT | N | YYYY-MM-DD |
| timezone | TEXT | N | IANA zone |
| participant_id | TEXT | N | 동의 시 가명 ID |
| experiment_id | TEXT | N | assignment 참조 값 |
| arm | TEXT | N | assignment arm |
| consent_version | TEXT | N | 동의 버전 |
| subject_type | TEXT | N | goal, occurrence, log 등 |
| subject_id | TEXT | N | 로컬 opaque ID; export 시 재가명화 |
| properties_json | TEXT | Y | allowlist만, 자유문·note·title 금지 |
| status | TEXT | Y | queued, sent, failed, discarded |
| attempt_count | INTEGER | Y | 기본 0 |
| next_retry_at | TEXT | N | UTC instant |
| created_at | TEXT | Y | UTC instant |
| sent_at | TEXT | N | UTC instant |

- Index: `(status, next_retry_at)`, `(experiment_id, arm, event_name)`, `occurred_at`, `(subject_type, subject_id)`.
- Goal 핵심 write와 이벤트는 같은 transaction에서 outbox insert 가능. 동의 없으면 연구 이벤트 row를 만들지 않거나 local operational event만 별도 정책 적용.
- 사용자 entity 삭제 시 연결 event를 삭제·discard하고 export에서 제외.
- 관련: `REQ-011`, `NFR-010`, `NFR-011`.

## 테이블 13. `app_settings`

| 필드 | 타입 | 필수 | 규칙 |
|---|---|---:|---|
| key | TEXT | Y | PK |
| value_json | TEXT | Y | schema-validated value |
| updated_at | TEXT | Y | UTC instant |

키 후보:
- app_timezone.
- onboarding_completed.
- research_consent_state/version.
- pseudonymous_participant_id.
- event_schema_version.
- last_migration_success.

- 자유 목표·건강정보 저장 금지.
- 관련: `REQ-010`, `REQ-011`, `SCREEN-001`, `SCREEN-009`.

## 테이블 수
- 총 13개.
- 별도 Progress table 없음.
- 별도 users/account table 없음.
- 별도 event_outbox table 없음; analytics_events.status가 outbox 역할.

## 스키마 제약·생명주기 요약

| Table | Primary Key | Foreign Key | Unique Constraint | 주요 Index | 생성·수정·삭제 정책 | Domain·REQ |
|---|---|---|---|---|---|---|
| directions | id | 없음 | id | archived_at+updated_at | 사용자 생성·수정; Goal 연결 해제 후 hard delete | Direction, `REQ-001` |
| goals | id | direction_id | id | state+archived_at, direction_id | command만 수정; Goal 삭제 transaction cascade | Goal, `REQ-002`, `REQ-006` |
| actions | id | goal_id, replaces_action_id | active primary/goal partial unique | goal_id+status | Log 있으면 retire; Goal 삭제 때 cascade | Action, `REQ-003`, `REQ-004`, `REQ-008` |
| goal_revisions | id | goal_id | goal_id+sequence_no | goal_id+effective_at | append-only; Goal 삭제 때 cascade | Revision, `REQ-002`, `REQ-008`~`REQ-010` |
| action_schedules | id | action_id, revision_id | id | action_id+retired_at | 변경 시 기존 retire+신규 insert | Schedule, `REQ-003`, `REQ-008` |
| action_occurrences | id | goal_id, action_id, schedule_id, revision_id | idempotency_key, schedule slot expression | goal/date/status, action/date | future cancel; 과거 소급 수정 금지 | Occurrence, `REQ-003`, `REQ-005`, `REQ-007`, `REQ-009` |
| action_log_versions | id | occurrence_id, supersedes_log_id | occurrence+version, idempotency, active/occurrence partial unique | occurrence+status, action_local_date | append version; delete tombstone+content 제거 | Log, `REQ-005`, `REQ-010` |
| goal_state_transitions | id | goal_id, revision_id | idempotency_key | goal_id+occurred_at | state update와 atomic append; 일반 수정 금지 | Lifecycle, `REQ-006`, `REQ-010` |
| recovery_decisions | id | goal_id, occurrence_id, resulting_revision_id, next_action_id | idempotency_key | goal_id+confirmed_at | 확정 시에만 insert; Goal 삭제 때 cascade | Recovery, `REQ-008`, `REQ-010` |
| goal_relations | source+target+type | source_goal_id, target_goal_id | composite PK | target_goal_id | 후속 Goal 생성 때 insert; Goal 삭제 때 cascade | Goal relation, `REQ-002`, `REQ-008`, `REQ-009` |
| experiment_assignments | experiment+participant | 없음 | composite PK | experiment_id+arm | assignment version 정책; 개인정보 초기화 시 delete | Experiment, `REQ-011` |
| analytics_events | event_id | 논리적 assignment 참조 | event_id | status+retry, experiment+arm+name | append/outbox status update; 동의 철회·entity 삭제 시 discard/delete | Instrumentation, `REQ-011` |
| app_settings | key | 없음 | key | PK lookup | key별 upsert; 전체 초기화 시 delete | Settings/Consent, `REQ-010`, `REQ-011` |

## 과거 계획·현재 계획 구현
- `goal_revisions.sequence_no=1`의 after_json이 original plan snapshot.
- finite Goal은 현재 일정에서 필요한 Occurrence를 생성하며 original-plan slot은 초기 Revision snapshot으로 재현 가능해야 한다.
- `action_occurrences.revision_id`로 각 계획 구간을 구분.
- `is_original_plan`은 initial Revision에서 실제 생성된 Occurrence를 빠르게 조회하는 보조값이며 snapshot을 대체하지 않는다.
- Current Progress는 최신 Revision의 effective_at 이후 Occurrence를 사용.
- Original Progress는 initial snapshot으로 계획 slot을 투영하고 initial Revision-linked positive logs만 결합.
- Revision 뒤 수행을 original plan에 소급 매핑하지 않는다.

## 미기록·미실천·부분·휴식 처리
- 미기록: Scheduled Occurrence에 active Log row 없음.
- Completed/Partial/Skipped/Missed: action_log_versions active row outcome.
- Pause: goal state+state transition, 미래 occurrences cancelled(pause).
- Pause는 Log outcome이 아니며 행동량·완료로 계산하지 않음.
- 기술오류: occurrence cancelled(technical_error), 분모 제외.

## 트랜잭션 경계

Expo SQLite의 `withTransactionAsync`를 사용하되 application write queue로 DB write를 직렬화한다. foreign_keys를 DB connection에 활성화하고 사용자 입력은 bound parameter로 처리한다.

### Goal 활성화
한 transaction:
1. Goal Draft 검증·Active update.
2. initial Goal Revision insert.
3. Action·Schedule 활성화.
4. 필요한 future Occurrence insert.
5. state transition insert.
6. consent가 있으면 analytics event outbox insert.

### Goal Revision
한 transaction:
1. 현재 snapshot 조회·검증.
2. new Revision sequence insert.
3. Goal/Action/Schedule update 또는 새 row.
4. 미래 Occurrence cancel.
5. 새 future Occurrence insert.
6. event outbox insert.

### Log 생성·정정·삭제
한 transaction:
1. occurrence·current active log 조회.
2. 기존 active를 superseded.
3. 새 active 또는 deleted version insert.
4. Goal 완료 재검토 flag는 query로 파생.
5. event outbox insert.

### Recovery 확정
한 transaction:
1. Decision idempotency 검증.
2. Recovery Decision insert.
3. 필요 Revision insert.
4. Goal·Action·Schedule·Occurrence 변경.
5. 필요 state transition insert.
6. next Action/Occurrence 확인.
7. event outbox insert.

### Pause·Resume·Complete·End
한 transaction:
1. transition allowlist 검증.
2. goals.state update.
3. future occurrences cancel 또는 resume occurrences 생성.
4. Goal Revision이 필요한 reopen/resume 변경 저장.
5. state transition+event insert.

### Goal hard delete
한 transaction:
1. Goal-linked analytics events 삭제·discard.
2. Goal delete로 FK cascade.
3. Direction orphan 정책 적용.
4. event는 개인정보 정책상 남길 수 있는 aggregate만 별도 검토; P0에서는 삭제 우선.

### 전체 데이터 초기화
- DB 파일 삭제·재생성 또는 모든 사용자 테이블 transaction 삭제 중 Architecture 구현 시 단순·안전한 방식을 선택.
- 성공 후 migrations 재실행, pseudonymous ID·consent도 초기화.
- 실패 시 부분 삭제 성공으로 표시하지 않음.

## 앱 종료·오류 무결성
- 모든 복수 write는 transaction commit 전 UI 성공을 표시하지 않는다.
- transaction 실패 시 rollback하고 입력 draft를 UI state에 유지.
- event export 실패는 domain transaction 실패로 취급하지 않는다. outbox queue에 남김.
- app process 종료 중 transaction은 SQLite rollback 보장에 의존하고 재시작 시 consistency check를 수행.
- WAL 사용으로 read/write 안정성을 높이되 실제 simulator/device integration test가 필요.

## 마이그레이션
- 코드에 `Migration { version, up(db) }[]` 순차 registry.
- `PRAGMA user_version`을 현재 version으로 사용.
- DB open 시 version 순서대로 transaction 실행.
- migration 성공 후에만 user_version 갱신.
- migration 실패 시 앱은 쓰기를 차단하고 재시도·데이터 export 가능한 recovery state를 제공.
- destructive reset을 자동 fallback으로 사용하지 않음.
- migration fixture: empty DB, 직전 version DB, seeded historical data DB.
- schema·index·FK 검사는 native SQLite integration harness에서 수행.

## Index·query 원칙
- 화면별 query는 필요한 rows만 조회하고 N+1 반복을 피한다.
- 오늘 Action: `(goal_id/state, planned_local_date, status)` 인덱스 사용.
- Goal history: goal_id+time indexes.
- Progress: report window로 Occurrence·effective Log를 제한.
- analytics queue: status+retry index.
- 데이터량이 작은 MVP이므로 premature materialized Progress cache는 만들지 않는다.

## 개인정보·삭제권
- Goal title, Action title, note, reason_note는 로컬 DB에만 저장.
- analytics properties에 자유 입력을 넣지 않는다.
- export 시 subject_id를 export-scoped opaque ID로 치환하고 raw local ID mapping은 export하지 않는다.
- export 임시 파일은 공유 완료·취소 뒤 삭제하는 정책을 구현한다.
- 앱 삭제·기기 분실 시 복구 불가를 명시한다.
- 사용자 데이터 삭제는 Revision·achievement 보존보다 우선한다.

## 관련 요구사항
- 13개 테이블로 `REQ-001`~`REQ-011`을 모두 지원.
- `NFR-001`~`NFR-006`, `NFR-008`~`NFR-012`의 data 요구를 직접 지원.
- 접근성 `NFR-007`은 UI contract에서 지원.
- 구현 Task: `TASK-002`~`TASK-005`, `TASK-007`~`TASK-024`.
