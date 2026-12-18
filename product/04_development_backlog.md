# 검증용 MVP 개발 백로그

## 원칙
- TASK는 구현 언어·프레임워크와 무관한 제품 단위다.
- 각 Milestone 종료 시 실제 실행 가능한 수직 흐름을 확인한다.
- P1/P2 기반을 선행 구축하지 않는다.
- 구현 전 Architecture·UX/UI가 REQ와 SCREEN ID를 유지해 기술·화면 결정을 추가한다.
- 실험 상태는 개발 완료와 무관하게 `planned`다.

## Milestone 0 — 프로젝트 기반

목표: 앱이 실행되고 화면 이동·로컬 저장·도메인 테스트·동의 가능한 이벤트 큐의 최소 뼈대가 작동한다.

| TASK | 작업 | 관련 REQ/NFR | 의존성 | 완료 조건 |
|---|---|---|---|---|
| `TASK-001` | 앱 셸·최소 내비게이션 | `SCREEN-001`~`SCREEN-005`, `NFR-007` | 없음 | 온보딩·홈·목록·Goal 편집·상세 placeholder를 실행 환경에서 이동 가능 |
| `TASK-002` | 도메인 타입·상태 전이 계약 | `REQ-001`~`REQ-009`, `NFR-001` | `TASK-001` | 9개 도메인 개념과 Goal/Occurrence/Log 상태·금지 전이를 자동 테스트 가능 |
| `TASK-003` | 로컬 저장·Repository 경계 | `REQ-010`, `NFR-001`, `NFR-002`, `NFR-004` | `TASK-002` | 앱 재시작 뒤 seeded Goal·Action·Revision을 무결하게 조회·수정 가능 |
| `TASK-004` | 테스트 clock·timezone·fixture | `REQ-003`, `REQ-009`, `NFR-005`, `NFR-012` | `TASK-002` | 날짜·시간대·Revision·Log fixture로 계산을 결정적으로 재현 가능 |
| `TASK-005` | 연구 동의·이벤트 큐 기반 | `REQ-011`, `NFR-008`, `NFR-010` | `TASK-001`, `TASK-003` | 동의 상태에 따라 이벤트를 로컬 큐에 저장·중단하고 중복 event ID를 방지 |

### Milestone 0 작동 확인
- 앱 실행·내비게이션 가능.
- seeded Goal의 상태와 데이터가 앱 재시작 뒤 유지.
- 테스트 clock으로 오늘 날짜 변경 가능.
- 동의 on/off에 따른 이벤트 큐 동작 확인.

## Milestone 1 — 핵심 사용 루프

목표: 사용자가 Goal을 생성하고 오늘 Action을 확인·기록한 뒤 기본 누적 결과를 볼 수 있다.

| TASK | 작업 | 관련 REQ/NFR | 의존성 | 완료 조건 |
|---|---|---|---|---|
| `TASK-006` | 온보딩·동의·안전 안내 | `REQ-011`, `SCREEN-001`, `NFR-008`, `NFR-011` | `TASK-001`, `TASK-005` | 연구 동의 거부 후에도 핵심 흐름 진입 가능; 동의 철회 상태 저장 |
| `TASK-007` | Direction·Goal Draft 생성 | `REQ-001`, `REQ-002`, `SCREEN-004` | `TASK-002`, `TASK-003` | Direction 선택/건너뛰기, finite/ongoing, 완료 정책 Draft 저장 가능 |
| `TASK-008` | primary Action·Schedule·Occurrence 생성 | `REQ-003`, `SCREEN-004`, `NFR-005` | `TASK-004`, `TASK-007` | one-time/요일 반복 Action 활성화 시 future Occurrence가 중복 없이 생성 |
| `TASK-009` | 선택형 If-Then | `REQ-004`, `SCREEN-004` | `TASK-008` | 건너뛰기·추가·수정·비활성화 후 Goal 활성화 가능 |
| `TASK-010` | 홈·오늘 Action 조회 | `REQ-003`, `REQ-006`, `SCREEN-002` | `TASK-008` | 로컬 날짜·상태별 오늘 Action·예정 없음·Paused 상태를 오프라인 표시 |
| `TASK-011` | 최소 Action Log 생성 | `REQ-005`, `SCREEN-006`, `NFR-003` | `TASK-010` | 네 outcome과 선택 실제량 저장, 동일 요청 중복 방지, ad hoc 기록 가능 |
| `TASK-012` | Goal 목록·상세 기본 | `REQ-001`, `REQ-002`, `REQ-006`, `SCREEN-003`, `SCREEN-005` | `TASK-007`, `TASK-008` | Goal state·Action·Schedule·최근 Log를 조회 가능 |
| `TASK-013` | 기본 누적 실천 표시·수직 통합 테스트 | `REQ-009`, `SCREEN-005`, `NFR-012` | `TASK-011`, `TASK-012` | Goal 생성→오늘 Action→Positive Log→누적 count 갱신 흐름이 실제 앱에서 작동 |

### Milestone 1 작동 확인
- 신규 사용자가 계정 없이 Goal을 생성·활성화.
- 오늘 Action을 Completed·Partial로 기록.
- 앱 재시작 뒤 Log와 누적 실천 횟수 유지.
- 동일 기록 재전송 시 한 번만 집계.

## Milestone 2 — 핵심 차별화 후보

목표: Goal 변경·상태 전환·Unrecorded 확인·Recovery·성취 보존이 작동한다.

| TASK | 작업 | 관련 REQ/NFR | 의존성 | 완료 조건 |
|---|---|---|---|---|
| `TASK-014` | Goal lifecycle·보관 | `REQ-006`, `SCREEN-003`, `SCREEN-005`, `NFR-001` | `TASK-008`, `TASK-012` | Pause·Resume·Complete·End·Reopen·Archive 허용 전이와 금지 전이 테스트 통과 |
| `TASK-015` | Goal Revision·구조 편집 보존 | `REQ-002`, `REQ-003`, `REQ-009`, `NFR-002` | `TASK-008`, `TASK-013` | 기간·목표량·Schedule 변경 뒤 과거 Occurrence·Log·initial revision 보존 |
| `TASK-016` | Unrecorded 검토·분류 | `REQ-007`, `SCREEN-002`, `SCREEN-006` | `TASK-011`, `TASK-014` | past-due no-log를 Unrecorded로 표시하고 사용자 분류 전 Missed 생성 금지 |
| `TASK-017` | Recovery option·영향 미리보기 셸 | `REQ-008`, `SCREEN-007` | `TASK-014`, `TASK-016` | 여섯 옵션 또는 실험용 2단계 구조, 선택·취소·미리보기 이벤트 작동 |
| `TASK-018` | reduce·reschedule·replace | `REQ-008`, `REQ-003`, `REQ-009` | `TASK-015`, `TASK-017` | 각 선택이 Revision을 만들고 미래 계획만 변경하며 이전 Action 기록 보존 |
| `TASK-019` | maintain·pause·end·resume·retry anchor | `REQ-006`, `REQ-008`, `SCREEN-007` | `TASK-014`, `TASK-017` | 상태·Occurrence 변경이 정책과 일치하고 Resume만으로 Retry 생성 안 됨 |
| `TASK-020` | Revision·Recovery·상태·Log 이력 | `REQ-009`, `SCREEN-008`, `NFR-002` | `TASK-015`, `TASK-018`, `TASK-019` | 시간순 이력과 현재 유효 Log를 구분하고 Goal 종료 뒤에도 조회 가능 |

### Milestone 2 작동 확인
- 과거 Unrecorded를 Missed로 자동 처리하지 않고 사용자가 확인.
- Goal을 축소·일정변경·Pause·대체·End해도 과거 성취가 유지.
- Recovery 확정 전 데이터 불변, 취소 가능.
- Pause 후 Resume하고 실제 Positive Log가 생길 때만 Retry 조건 충족.

## Milestone 3 — MVP 완성

목표: 전체 Progress·정정·삭제·오프라인·시간대·접근성·실험 계측과 Edge Case가 통합된다.

| TASK | 작업 | 관련 REQ/NFR | 의존성 | 완료 조건 |
|---|---|---|---|---|
| `TASK-021` | 전체 Progress 계산·표시 | `REQ-009`, `SCREEN-005`, `NFR-012` | `TASK-013`, `TASK-015`, `TASK-020` | original/current rate, coverage, completion, cumulative, partial progress를 fixture와 동일 계산 |
| `TASK-022` | Log 정정·삭제·데이터 관리 | `REQ-005`, `REQ-010`, `SCREEN-006`, `SCREEN-009`, `NFR-004`, `NFR-011` | `TASK-011`, `TASK-021` | 정정·삭제 후 중복 없이 재계산; 전체 삭제 요청 성공·실패 처리 |
| `TASK-023` | 오프라인·idempotency·timezone·기술오류 | `REQ-003`, `REQ-010`, `NFR-003`, `NFR-005`, `NFR-006`, `NFR-009` | `TASK-003`, `TASK-004`, `TASK-022` | offline queue 재전송, timezone future-only 변경, technical_error 분모 제외 테스트 통과 |
| `TASK-024` | EXP 조건 플래그·이벤트 사전 완성 | `REQ-011`, `NFR-010` | `TASK-005`, `TASK-021`, `TASK-023` | EXP-002~004 arm, evidence_type, event version, consent, 중복·누락 자동 검증 가능 |
| `TASK-025` | 접근성·안전·오류·빈 상태 | 모든 REQ, `NFR-007`~`NFR-009` | `TASK-006`~`TASK-024` | SCREEN-001~009의 빈·오류 상태, 보조기술 기본 점검, 위험 목표·죄책감 문구 점검 통과 |
| `TASK-026` | Edge Case·E2E·실험 충실도 릴리스 후보 검증 | 모든 REQ/NFR | `TASK-021`~`TASK-025` | Flow A~I, 18개 Edge Case, 금지 전이, EXP-002~004 조건 체크리스트 통과 |

### Milestone 3 작동 확인
- Flow A~I를 하나의 앱에서 완료 가능.
- Goal 변경 전후 original/current Progress가 왜곡 없이 표시.
- 정정·삭제·오프라인·시간대 변경 뒤 데이터 무결성 유지.
- 실험 arm·이벤트·동의 상태가 검증 가능.
- P1/P2 기능 없이 검증 MVP 릴리스 후보가 작동.

## 의존성 요약

```mermaid
flowchart TD
    T001[TASK-001] --> T002[TASK-002]
    T002 --> T003[TASK-003]
    T002 --> T004[TASK-004]
    T001 --> T005[TASK-005]
    T003 --> T005
    T001 --> T006[TASK-006]
    T005 --> T006
    T002 --> T007[TASK-007]
    T003 --> T007
    T004 --> T008[TASK-008]
    T007 --> T008
    T008 --> T009[TASK-009]
    T008 --> T010[TASK-010]
    T010 --> T011[TASK-011]
    T007 --> T012[TASK-012]
    T008 --> T012
    T011 --> T013[TASK-013]
    T012 --> T013
    T008 --> T014[TASK-014]
    T012 --> T014
    T008 --> T015[TASK-015]
    T013 --> T015
    T011 --> T016[TASK-016]
    T014 --> T016
    T014 --> T017[TASK-017]
    T016 --> T017
    T015 --> T018[TASK-018]
    T017 --> T018
    T014 --> T019[TASK-019]
    T017 --> T019
    T015 --> T020[TASK-020]
    T018 --> T020
    T019 --> T020
    T013 --> T021[TASK-021]
    T015 --> T021
    T020 --> T021
    T011 --> T022[TASK-022]
    T021 --> T022
    T003 --> T023[TASK-023]
    T004 --> T023
    T022 --> T023
    T005 --> T024[TASK-024]
    T021 --> T024
    T023 --> T024
    T024 --> T025[TASK-025]
    T025 --> T026[TASK-026]
```

## 범위 변경 규칙
- P1/P2 요청은 별도 backlog로 보관하고 P0 Task에 숨겨 넣지 않는다.
- TASK 완료 조건을 줄이면 영향을 받는 REQ/NFR/HYP/EXP를 기록한다.
- Architecture가 복잡도를 줄이기 위해 도메인 개념을 통합해도 상태·Revision·Progress·삭제권 불변조건은 유지한다.
- 상세 UX가 화면을 통합해도 SCREEN·REQ 이벤트 추적은 유지한다.
