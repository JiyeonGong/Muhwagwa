# 목표·행동 상태 머신과 전이 규칙

## 설계 결정
- Goal의 행동 생명주기는 `Draft`, `Active`, `Paused`, `Completed`, `Ended` 다섯 상태로 제한한다.
- `Archived`는 상태가 아니라 `archived_at` 표시 속성이다.
- `Review Needed`는 기한 경과·미기록·제약 변화 때 나타나는 파생 플래그다.
- `Adjusted`는 Goal Revision, `Replaced`는 관계·Recovery Decision으로 표현한다.
- Action Occurrence 계획 상태와 Action Log 결과 상태를 분리한다.
- `Unrecorded`는 저장된 실패 상태가 아니라 유효 Log가 없는 파생 상태다.

## Goal 상태 정의

| 상태 | 의미 | 진입 조건 | 가능한 다음 상태 | 변경 주체 | 보존 데이터 | 사용자 표시 의미 |
|---|---|---|---|---|---|---|
| Draft | 설정 중이며 행동 계획이 시작되지 않음 | Goal 생성 | Active, 삭제 | 사용자 | 입력 중 정보 | “설정 중” |
| Active | 현재 계획에 따라 행동 기회를 운영 | 사용자가 시작 또는 재개 | Paused, Completed, Ended | 사용자; P1 제안은 승인 필요 | 모든 Revision·Occurrence·Log | “진행 중” |
| Paused | 사용자가 의도적으로 미래 행동 운영을 멈춤 | Active에서 휴식 확정 | Active, Completed, Ended | 사용자 | 과거 기록·원래 계획·Pause 구간 | “쉬는 중” |
| Completed | 사용자가 완료 조건 충족을 확인 | 완료 기준 충족 또는 manual 확인 | Active로 재개, 보관 | 사용자 | 완료 이벤트·모든 기록 | “완료” |
| Ended | 완료와 무관하게 사용자가 운영 종료 | Active/Paused에서 종료 확정 | Active로 재개, 보관 | 사용자 | 종료 이유·모든 기록 | “종료” |

### Archived 표시 정책
- Completed 또는 Ended Goal만 기본 보관 가능.
- 보관은 상태·Progress·기록을 바꾸지 않고 기본 목록에서 숨긴다.
- 보관 해제 시 이전 상태로 돌아온다.
- Active·Paused Goal을 숨기려면 먼저 Pause·Complete·End 중 하나를 선택하게 한다.

## Goal 상태 다이어그램

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Active: 사용자 시작
    Draft --> [*]: Draft 삭제
    Active --> Paused: 사용자 휴식
    Paused --> Active: 사용자 재개
    Active --> Completed: 완료 조건 확인
    Paused --> Completed: 완료 결과 확인
    Active --> Ended: 사용자 종료
    Paused --> Ended: 사용자 종료
    Completed --> Active: 완료 정정·재개
    Ended --> Active: 종료 정정·재개
    Completed --> Completed: 보관/보관 해제
    Ended --> Ended: 보관/보관 해제
```

## Goal 전이 규칙

### Draft → Active
- 필수 정보와 primary Action이 있어야 한다.
- 사용자가 시작을 명시적으로 확정한다.
- 첫 Goal Revision과 future Occurrence를 생성한다.
- 앱이 자동으로 시작하지 않는다.

### Active → Paused
- 사용자가 즉시 또는 미래 Pause 시작일을 선택할 수 있다.
- Pause 기간의 미래 Occurrence는 `Cancelled(reason=pause)`로 분모에서 제외한다.
- Pause 전에 기한이 지난 Occurrence는 소급 취소하지 않는다.
- Pause는 Action 완료로 계산하지 않는다.

### Paused → Active
- 사용자가 재개일·다음 Action을 확인한다.
- 재개일 이후 Occurrence를 생성한다.
- Pause 전 기록과 누적 성취를 유지한다.
- 재개 자체를 재도전으로 계산하지 않고 실제 positive Action Log가 생길 때 재도전으로 계산한다.

### Active/Paused → Completed
- 완료 조건을 충족하거나 manual completion을 사용자가 확인한다.
- 미래 Occurrence는 `Cancelled(reason=goal_completed)`.
- 완료일·기준 Revision을 기록한다.
- 앱 사용 감소는 자연스러운 졸업일 수 있다.

### Active/Paused → Ended
- 완료 조건 충족 여부와 무관하게 사용자가 종료한다.
- 미래 Occurrence를 취소한다.
- 종료 이유는 선택 입력이며 강제하지 않는다.
- 과거 성취·Progress·Revision은 보존한다.

### Completed/Ended → Active
- 실수 정정 또는 같은 Goal 재개를 사용자가 명시적으로 선택한다.
- 재개 Revision과 이유를 기록한다.
- 이전 완료·종료 이벤트는 이력으로 유지하되 현재 상태는 Active.
- 의미가 크게 달라진 목표는 새 Goal 생성과 successor 링크를 권장한다.

## 허용하지 않는 Goal 전이
- 종료일 도달만으로 Active → Completed 자동 전이.
- 앱 미방문·미기록만으로 Active → Paused/Ended 자동 전이.
- 시스템 제안만으로 Active → Paused/Ended/Completed 전이.
- Active 상태에서 보관해 미래 Occurrence를 숨김 처리.
- Completed → Paused 직접 전이. 먼저 Active로 재개해야 한다.
- Ended → Completed 직접 전이. 잘못 종료했다면 Active 재개 후 완료 확인.
- Goal Revision으로 과거 상태·기록을 소급 변경.

## Review Needed 파생 플래그

### 발생 후보
- 종료 예정일이 지났지만 Goal이 Active.
- 지난 Occurrence에 유효 Log가 없음.
- 연속 미기록·확인된 Missed가 있으나 횟수 기준은 실험 전 운영 가정으로 확정.
- Schedule이 더 이상 유효하지 않거나 시간대 변화로 충돌.

### 정책
- 상태를 바꾸지 않는다.
- “실패”라고 단정하지 않고 확인 요청만 제공한다.
- 사용자는 기록, 그대로 유지, 수정, 휴식, 대체, 종료를 선택할 수 있다.
- 사용자가 무시해도 자동 처벌·기록 삭제가 없다.

## Action 정의 상태
Action 자체는 다음 운영 속성만 가진다.

| 상태 | 의미 | 다음 상태 |
|---|---|---|
| Active | 미래 Occurrence를 만들 수 있음 | Retired |
| Retired | 더 이상 미래 Occurrence를 만들지 않음 | Active로 복원 가능 |

- Action 변경은 기존 Action을 소급 수정하기보다 Revision 또는 새 Action으로 처리한다.
- replacement 시 이전 Action은 Retired, 새 Action은 Active.

## Action Occurrence 계획 상태

| 상태 | 의미 | 진입 조건 | 다음 상태 | Progress 처리 |
|---|---|---|---|---|
| Scheduled | 수행 기회가 계획됨 | Schedule 또는 ad hoc 생성 | Cancelled; Log 연결 가능 | 적격 분모 후보 |
| Cancelled | 수행 기회가 계획에서 제외됨 | Pause·Schedule 변경·Goal 완료/종료·사용자 취소·기술오류 | terminal | 분모 제외, 이유 표시 |

- 기한이 지났어도 Scheduled 상태는 유지한다.
- 기한 경과+Log 없음은 `Unrecorded` 파생 결과다.
- Log outcome은 Occurrence 상태를 바꾸지 않는다.

## Action Log 결과 상태

| 결과 | 의미 | 생성 조건 | 실행 집계 | 완료 집계 | 사용자 표시 |
|---|---|---|---|---|---|
| Completed | 계획한 행동을 완료했다고 기록 | 사용자 확인 | 포함 | 포함 | “완료” |
| Partial | 일부 실제 행동을 했다고 기록 | 사용자 확인 | 포함 | 제외 | “일부 실행” |
| Skipped | 의도적으로 이번 기회를 실행하지 않음 | 사용자 선택 | 제외 | 제외 | “이번에는 건너뜀” |
| Missed | 실행하려 했으나 수행하지 못했다고 확인 | 기한 후 사용자 확인 | 제외 | 제외 | “실행하지 못함” |
| Unrecorded | 유효 Log 없음 | 파생 | Unknown | Unknown | “기록 없음” |

### 용어 원칙
- `Scheduled`는 Log 결과가 아니라 Occurrence 계획 상태다.
- `Unrecorded`는 `Missed`가 아니다.
- `Skipped`는 사용자의 의도적 선택이며 죄책감 문구를 사용하지 않는다.
- `Missed`도 사용자 성격이나 전체 Goal 실패를 뜻하지 않는다.

## Action Log 전이 다이어그램

```mermaid
stateDiagram-v2
    [*] --> Unrecorded
    Unrecorded --> Completed: 사용자 기록
    Unrecorded --> Partial: 사용자 기록
    Unrecorded --> Skipped: 사용자 선택
    Unrecorded --> Missed: 기한 후 사용자 확인
    Completed --> Partial: 사용자 정정
    Completed --> Skipped: 사용자 정정
    Completed --> Missed: 사용자 정정
    Partial --> Completed: 사용자 정정
    Partial --> Skipped: 사용자 정정
    Partial --> Missed: 사용자 정정
    Skipped --> Completed: 사용자 정정
    Skipped --> Partial: 사용자 정정
    Skipped --> Missed: 사용자 정정
    Missed --> Completed: 뒤늦은 기록 정정
    Missed --> Partial: 뒤늦은 기록 정정
    Missed --> Skipped: 의도 정정
    Completed --> Unrecorded: 기록 삭제
    Partial --> Unrecorded: 기록 삭제
    Skipped --> Unrecorded: 기록 삭제
    Missed --> Unrecorded: 기록 삭제
```

## Action Log 정정 규칙
- 하나의 Occurrence에는 현재 유효 Log 하나만 집계한다.
- 정정은 새 버전을 만들고 이전 버전을 집계에서 제외한다.
- 동일 결과 재전송은 idempotency key로 중복 생성하지 않는다.
- 삭제 뒤 `Unrecorded`로 돌아가며 Progress를 재계산한다.
- 사용자에게 최근 정정 취소 기능을 제공할 수 있으나 구체적 시간 제한은 상세 UX에서 결정.

## 누락·미실천·휴식 구분

| 상황 | 저장·파생 결과 | Goal 상태 | 분모 |
|---|---|---|---|
| 기한 지남, 기록 없음 | Unrecorded | Active 유지 | 적격 분모에 남음, 결과 Unknown |
| 사용자 “못 했다” 확인 | Missed | Active 유지 | 적격 분모, 미실행 |
| 사용자 “이번에는 안 하기로 했다” | Skipped | Active 유지 | 적격 분모, 미실행 |
| Pause 시작 전 미래 일정 | Occurrence Cancelled(pause) | Paused | 분모 제외 |
| 기술오류로 잘못 생성 | Occurrence Cancelled(technical_error) | 변화 없음 | 분모 제외 |
| 앱 미방문 | 별도 app event 부재 | 변화 없음 | 행동 결과 추정 금지 |

## 상태 변경 시 공통 보존
- Goal·Action·Schedule Revision.
- 과거 Occurrence와 최신 유효 Log.
- 로그 정정 이력은 개인정보 정책 범위에서 보존.
- Recovery Decision.
- 완료·종료·재개 이벤트.
- 원래 계획과 현재 계획 기준선.
- 사용자 명시 영구 삭제는 예외이며 삭제 후 계산을 갱신한다.

## 사용자 표시 원칙
- 내부 상태명과 사용자 문구를 동일하게 강제하지 않는다.
- Missed 대신 “실행하지 못함”, Paused 대신 “쉬는 중”처럼 비판 없는 표현 후보를 검증한다.
- “실패한 목표”를 영구 배지·분류로 사용하지 않는다.
- 상태 변경의 영향: 미래 일정, 완료 기준, 누적 성취 보존 여부를 확정 전에 보여준다.
