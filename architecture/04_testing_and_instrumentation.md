# 테스트·계측·개인정보 아키텍처

## 상태
- 테스트 계획만 작성, 테스트·앱 실행 미수행.
- Jest mock 통과를 SQLite 무결성 통과로 해석하지 않는다.
- 모든 `EXP-001`~`EXP-005` 상태는 `planned`.

## 테스트 계층

### 1. 순수 Domain 단위 테스트
도구:
- Jest 30.5.2.
- TypeScript pure functions.

대상:
- Goal transition allowlist.
- Recovery option result plan.
- Occurrence schedule projection.
- Log effective-version selection.
- original/current Progress 계산.
- local date·timezone policy.

특징:
- SQLite·React Native mock 불필요.
- fixed Clock·ID generator 주입.
- table-driven test와 property-like boundary cases 사용.

### 2. Application 단위 테스트
도구:
- Jest.
- in-memory fake repository는 use case 분기 검증에만 사용.

대상:
- command가 올바른 transaction port를 호출하는지.
- 승인 전 Recovery write가 없는지.
- consent에 따른 event enqueue.
- 실패 시 change bus publish 금지.

한계:
- FK·UNIQUE·transaction rollback을 검증하지 못함.

### 3. Component·Screen 테스트
도구:
- jest-expo 58.0.16.
- React Native Testing Library 14.1.1.

대상:
- SCREEN loading·empty·error.
- accessibility role·label·state.
- Recovery impact confirm/cancel.
- Unrecorded와 Missed 문구 구분.
- 연구 동의 거부 뒤 핵심 흐름 유지.

원칙:
- 구현 상세 snapshot보다 사용자 action·visible outcome assertion 우선.
- Router adapter는 최소 navigation contract 테스트.

### 4. 실제 SQLite Integration
도구:
- iOS Simulator의 Expo Go 또는 development build.
- expo-sqlite 실제 native database.
- 개발 전용 integration suite runner. production route에 포함하지 않음.

대상:
- migration·PRAGMA·table/index/FK.
- transaction commit·rollback.
- partial unique index와 idempotency.
- cascade/set null/delete.
- write queue 동시성.
- 앱 재시작 persistence.
- WAL과 offline event queue.

실행 방식 후보:
- `EXPO_PUBLIC_DB_TEST_MODE=1`일 때 dev-only suite를 앱 시작 후 실행.
- 결과를 화면·console·sanitized JSON으로 출력.
- Milestone 0에서 구체 script를 구현하고 CI 자동화는 후속 필요에 따라 결정.

Jest mock 결과만으로 위 항목 통과를 선언하지 않는다.

### 5. 핵심 Flow 통합·수동 E2E
대상:
- Flow A~I.
- 실제 iOS Simulator에서 앱 재시작·offline·timezone.
- SCREEN 9개 navigation·상태·오류.

도구:
- Milestone 0~2: scripted manual checklist+RNTL integration.
- Milestone 3 이후 반복 비용이 확인되면 Maestro 도입 검토. 현재 의존성에 추가하지 않음.

## 테스트 디렉터리

```text
mobile/tests/
├── domain/
│   ├── goal-transitions.test.ts
│   ├── occurrence-policy.test.ts
│   ├── progress.test.ts
│   ├── recovery-policy.test.ts
│   └── time-policy.test.ts
├── application/
│   ├── activate-goal.test.ts
│   ├── save-action-log.test.ts
│   └── confirm-recovery.test.ts
├── components/
│   ├── action-outcome-picker.test.tsx
│   └── recovery-flow.test.tsx
├── fixtures/
│   ├── clocks.ts
│   ├── goals.ts
│   └── revisions.ts
└── integration/
    ├── sqlite-migrations.ts
    ├── sqlite-constraints.ts
    ├── sqlite-transactions.ts
    └── core-flows.ts
```

## 우선 테스트 매트릭스

| 영역 | 순수 단위 | SQLite integration | Component/Flow | 관련 REQ/NFR |
|---|---|---|---|---|
| Goal 전이 | allowlist·금지 전이 | state+history atomic | 상태별 action | `REQ-006`, `NFR-001` |
| Log 전이 | effective version | partial unique·rollback | 정정·삭제 | `REQ-005`, `NFR-003`, `NFR-004` |
| Revision | snapshot·효력 구간 | 과거 FK 보존 | 변경 영향 표시 | `REQ-002`, `REQ-008`, `NFR-002` |
| Progress | fixture 공식 | 실제 query rows | original/current UI | `REQ-009`, `NFR-012` |
| Occurrence | recurrence·idempotency | unique index | today/ad hoc | `REQ-003`, `NFR-003` |
| Unrecorded | derived policy | no auto log | 확인 흐름 | `REQ-007`, `NFR-009` |
| Recovery | option result | multi-write rollback | preview/confirm | `REQ-008`, `NFR-001` |
| Timezone | local/UTC/DST fixture | persisted snapshot | timezone change | `REQ-003`, `REQ-010`, `NFR-005` |
| Offline | queue policy | persistence/retry | banner·no data loss | `REQ-010`, `NFR-006` |
| Migration | version ordering | old DB upgrade | recovery state | `NFR-001`, `NFR-009` |
| Events | schema·dedupe | outbox transaction | consent UI | `REQ-011`, `NFR-010`, `NFR-011` |

## 18 Edge Case 기술 테스트 연결

| Edge | 핵심 테스트 | 계층 | 관련 Task |
|---|---|---|---|
| EC-01 하루 기록 누락 | due+no log→Unrecorded, no state change | domain+SQLite | `TASK-016`, `TASK-026` |
| EC-02 뒤늦은 기록 | action_at·recorded_at 분리, Progress 재계산 | domain+SQLite | `TASK-022`, `TASK-026` |
| EC-03 연속 미실천 | no auto End/reset, Recovery entry only | domain+component | `TASK-017`, `TASK-026` |
| EC-04 목표량 변경 | Revision, original/current 분리 | domain+SQLite | `TASK-015`, `TASK-021` |
| EC-05 종료일 연장 | future 생성, 과거 결과 유지 | domain+SQLite | `TASK-015`, `TASK-023` |
| EC-06 종료일 단축 | future cancel, completion 별도 | domain+SQLite | `TASK-015`, `TASK-023` |
| EC-07 완료 Log 정정 | version+recalculate+review flag | SQLite+component | `TASK-022` |
| EC-08 중복 기록 | idempotency 한 번 집계 | SQLite | `TASK-011`, `TASK-023` |
| EC-09 Pause 후 Resume | pause denominator, resume not retry | domain+SQLite+flow | `TASK-019`, `TASK-021` |
| EC-10 하루 복수 행동 | ad hoc 별도, plan rate 불변 | domain+SQLite | `TASK-011`, `TASK-021` |
| EC-11 자정 기록 | intended date 선택·집계 | domain+flow | `TASK-023` |
| EC-12 timezone 변경 | past fixed, future regenerated | domain+SQLite | `TASK-004`, `TASK-023` |
| EC-13 offline 기록 | local persist, one-time replay | SQLite+flow | `TASK-023` |
| EC-14 offline 충돌 | no silent overwrite | application+flow | `TASK-023`, `TASK-026` |
| EC-15 종료 후 새 Goal | independent Progress+relation | domain+SQLite | `TASK-020`, `TASK-026` |
| EC-16 예정 외 행동 | ad hoc cumulative only | domain+SQLite | `TASK-011`, `TASK-021` |
| EC-17 Pause 전 Unrecorded | no retroactive cancel | domain+SQLite | `TASK-019`, `TASK-021` |
| EC-18 technical occurrence | cancelled, denominator excluded | domain+SQLite | `TASK-023`, `TASK-026` |

## Migration 테스트
- Empty DB→latest.
- version N-1 seeded DB→latest.
- migration 중 강제 error→rollback, user_version 불변.
- FK·index·CHECK·partial unique 존재 검사.
- historical revisions/log versions 보존.
- migration 재실행 idempotency.
- destructive reset이 자동 실행되지 않음.

## Transaction 테스트
- Goal activation 전체 commit 또는 전체 rollback.
- Revision+future cancel+new occurrence atomic.
- Log supersede+new version atomic.
- Recovery decision+revision+state/schedule atomic.
- Goal delete+events cleanup atomic.
- event insert 실패 정책: domain commit과 outbox 동작을 설계대로 확인.
- write queue 밖 DB write를 lint로 강제하지는 않되 repository boundary review에서 금지.

## 테스트 명령 계획
Milestone 0에서 package scripts로 확정한다.

```sh
npm run typecheck
npm run test -- --runInBand
npm run test:domain -- --runInBand
npm run test:components -- --runInBand
npm run ios
```

실제 SQLite suite는 iOS Simulator 앱 안에서 실행하며 별도 `test:sqlite:ios` launch script 후보를 만든다. 스크립트가 결과를 자동 판정하기 전에는 수동 실행을 “자동 통과”로 보고하지 않는다.

## 계측 아키텍처

### 원칙
- domain write와 analytics export를 분리하되 동의된 outbox event 생성은 transaction에 포함 가능.
- 이벤트 전송 실패가 Goal·Log 저장을 실패시키지 않는다.
- event schema는 versioned allowlist.
- event name은 기존 사전을 재사용하고 같은 의미의 중복 이름을 만들지 않는다.

### 공통 이벤트 필드
- event_id.
- event_name, event_version.
- occurred_at UTC, local_date, timezone.
- pseudonymous participant ID.
- consent_version.
- experiment_id, arm.
- subject_type, export-scoped subject key.
- allowlisted properties.

### 금지 이벤트 데이터
- Goal title·Action title.
- If-Then 자유문.
- Log note·Recovery reason note.
- 위치·연락처·실명.
- 건강·식단·정신건강 자유 입력.

### 행동·앱 지표 분리
- app_session_started: 앱 리텐션.
- action_logged with positive outcome: 자가보고 실제 행동.
- retry_action_logged: 기준 사건 뒤 Positive Log 파생.
- goal_resumed: 상태 변화, 행동 아님.
- recovery_decision_confirmed: 선택, 행동 결과 아님.

### 이벤트 검증
- event_id unique.
- required property schema.
- consent absent/withdrawn 시 export 금지.
- arm assignment immutable within experiment version.
- duplicate replay 한 번 집계.
- export row count·checksum·schema version manifest.

## Pilot 데이터 수집·내보내기
- 기본: analytics_events local outbox.
- 동의된 파일럿: Expo FileSystem으로 sanitized JSON 생성 후 Sharing으로 연구자에게 전달 후보.
- 실제 export 전에 사용자가 범위·이벤트 수·민감정보 미포함을 확인.
- subject_id는 export-scoped opaque ID로 치환.
- 임시 파일은 share 완료·취소 후 삭제.
- 자동 backend upload는 P0가 아니며 필요 시 EventExporter adapter를 추가.

## 개인정보·로컬 데이터
- 앱 sandbox 외부에서 DB에 직접 접근하지 않음.
- Expo SQLite DevTools inspector는 개발 빌드에서만 사용.
- SQLCipher 미사용: 자유문·민감정보 최소화, 기기 OS 보호에 의존. 파일럿 위험 검토 후 재평가.
- 앱 삭제·기기 분실 시 DB 복구 불가를 명시.
- 다기기 sync·서버 백업 없음.
- 사용자 전체 삭제: DB reset+export/outbox 임시 파일 삭제.
- 연구 동의 철회: 신규 export 중단, queued event discard; 이미 전달된 데이터 처리 절차는 파일럿 동의문에서 확정.

## 품질 게이트

### Milestone 0
- TypeScript strict compile.
- domain transition smoke tests.
- actual SQLite open/migration/FK/index/persistence suite on iOS Simulator.
- Router SCREEN placeholder navigation.

### Milestone 1
- Goal→Occurrence→Log vertical flow domain+SQLite+component tests.
- 앱 재시작 persistence.
- duplicate log test.

### Milestone 2
- Recovery transactions rollback/commit.
- revision preservation and state transition matrix.
- Unrecorded no-auto-Missed.

### Milestone 3
- 18 Edge Cases.
- Flow A~I.
- experiment arm/event schema.
- accessibility baseline.
- deletion/export/privacy checklist.

## 미해결 테스트 위험
- Android native SQLite와 timezone test는 Android SDK 설치 전 blocked.
- iOS Expo Go와 development build 차이는 native customization이 생기면 재검증.
- no-server export는 연구 운영 절차에 수동 단계가 있음.
- E2E framework 부재로 초기 반복 수동 비용이 생길 수 있음; 실제 비용 확인 후 도입.
