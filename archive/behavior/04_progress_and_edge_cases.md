# 진행률·성취·예외·계측 정책

## 계산 원칙
- Progress는 저장된 사용자 평가가 아니라 Occurrence·최신 유효 Log·Revision·Goal 상태에서 재계산한다.
- 계획 준수, 실제 행동, 목표 달성, 앱 기록·방문을 분리한다.
- Goal Revision은 원래 계획 분모를 소급 변경하지 않는다.
- Pause·목표 변경·종료를 행동 완료로 계산하지 않는다.
- Partial에 임의 가중치를 부여하지 않는다.
- 동일 Occurrence의 중복 Log는 하나의 최신 유효 결과만 집계한다.
- 서로 다른 행동·단위는 무리하게 하나의 행동량으로 합산하지 않는다.

## 기본 집합 정의

### Eligible Planned Occurrence
다음 조건을 모두 만족하는 예정 행동:
- Scheduled로 생성됨.
- 선택 보고 기간 안에 의도된 수행 시점이 있음.
- Pause·Goal 완료/종료·Schedule 변경·기술오류로 사전 취소되지 않음.

Skipped·Missed·Unrecorded도 계획 분모에는 남는다. 취소된 미래 Occurrence만 제외한다.

### Original Plan Occurrence Set
- Goal을 처음 Active로 만든 Revision의 Schedule·기간·계획량으로 고정한 계획 집합.
- 이후 Pause·Schedule 변경·기간 변경으로 취소됐더라도 원래 계획 분모에서는 제거하지 않는다.
- 기술오류·중복으로 애초에 잘못 생성된 항목만 원래 계획 집합에서 제외한다.
- 초기 종료일 없는 Goal은 선택한 보고 기간에 초기 Schedule을 투영해 계산하고 기간을 명시한다.

### Positive Action Log
- outcome이 Completed 또는 Partial.
- 최신 유효 Log.
- 행동이 실제로 발생했다는 사용자 보고 또는 실험상 확인.
- 앱 방문·계획 작성·Recovery Decision은 포함하지 않음.

### Confirmed Nonexecution
- Skipped 또는 Missed.
- Unrecorded는 포함하지 않음.

## 지표 정의

### 1. 최초 계획 대비 실행률

```text
Original Plan Execution Rate =
Original Plan Occurrence Set 중 Positive Log가 연결된 수
÷ Original Plan Occurrence Set 수
```

정책:
- finite Goal은 초기 시작일부터 원래 종료 예정일 또는 초기 완료 범위까지 계산.
- 종료일 없는 Goal은 사용자가 선택한 보고 기간에서 초기 Schedule을 기준으로 계산.
- Revision 뒤 새 Action·Schedule의 수행은 원래 계획 Occurrence에 소급 매핑하지 않는다.
- Pause·기간 변경으로 현재 계획에서 제외된 Occurrence도 원래 계획 분모에는 남는다.
- 원래 계획률은 과거 기준선 충실도를 보여줄 뿐 현재 Goal 성공을 단독 판단하지 않는다.

### 2. 현재 목표 기준 실행률

```text
Current Plan Execution Rate =
현재 Revision 효력 구간의 Positive Log Occurrence 수
÷ 같은 구간의 Eligible Planned Occurrence 수
```

정책:
- Goal Revision이 생기면 현재 계획률의 기준 구간을 새로 시작한다.
- 이전 구간 결과와 합쳐 하나의 수정된 퍼센트로 만들지 않는다.
- 사용자에게 “최근 조정 이후”처럼 기준 구간을 표시한다.

### 3. 기록 커버리지

```text
Recording Coverage =
Completed·Partial·Skipped·Missed 중 하나가 기록된 Occurrence 수
÷ Eligible Planned Occurrence 수
```

- Unrecorded가 많으면 실행률 해석이 불확실하다는 표시를 제공한다.
- 기록 커버리지를 행동 실행률로 사용하지 않는다.

### 4. 완료 준수율

```text
Plan Completion Rate =
Completed Log Occurrence 수
÷ Eligible Planned Occurrence 수
```

- Partial은 실행률 분자에는 포함되지만 완료 준수율 분자에는 포함하지 않는다.
- `EXP-002`의 행동 실행률과 완료율을 별도 분석할 수 있다.

### 5. 누적 실천 횟수

```text
Cumulative Practice Count =
고유 Occurrence 중 최신 유효 Log가 Completed 또는 Partial인 수
```

- scheduled와 ad hoc을 모두 포함하되 유형을 구분 가능해야 한다.
- 같은 Occurrence의 수정·재전송을 중복 집계하지 않는다.

### 6. 누적 행동량
- 실제 수량이 알려진 Completed·Partial Log만 합산.
- 같은 Action·같은 단위 안에서 합산.
- 실제량 없는 Partial은 횟수에는 포함하지만 행동량에는 포함하지 않음.
- 여러 Action·단위를 한 숫자로 합치지 않음.

### 7. 목표 달성 여부
- `target_occurrence_count`: Completed 수가 목표 이상.
- `target_measure`: 같은 단위 누적 실제량이 목표 이상.
- `manual_completion`: 사용자가 결과 달성을 확인.
- 기준 충족 시 완료 후보를 보여주되 Goal을 자동 Completed로 바꾸지 않고 사용자 확인을 받는다.

### 8. 부분 달성

```text
Partial Goal Progress = achieved_measure ÷ current_target_measure
```

- count·duration·quantity처럼 목표량이 있을 때만 계산.
- 표시 퍼센트는 100%에서 캡할 수 있지만 실제 누적값은 별도 유지.
- 목표량이 Revision으로 바뀌면 원래 목표 기준과 현재 목표 기준을 모두 보존.
- completion·manual Goal은 수치 부분 달성을 임의 생성하지 않는다.

### 9. 휴식·일시정지
- Pause 기간 future Occurrence는 계획 분모에서 제외.
- Pause 자체는 실행·완료·재도전이 아님.
- Pause 시작 전 지난 Occurrence는 소급 제외하지 않음.
- Pause 기간과 재개일을 상태 이력으로 표시.

### 10. 재도전

제품 공통 정의:
```text
Retry = 확인된 Missed 또는 Recovery Decision 이후 발생한 첫 Positive Action Log
```

- 단순 Goal 재개·앱 방문·다음 Action 설정은 재도전이 아님.
- `EXP-003`에서는 사전 정의 실패 사용자 중 7일 내 Positive Log를 Primary로 사용.
- Skipped 뒤 행동을 재도전으로 볼지는 실험 프로토콜에서 별도 사전 정의. 기본 제품 표시는 “다시 실행”으로 가능하지만 실험 분모와 혼합하지 않는다.

### 11. 앱 기록 빈도
- Action Log 생성·정정 또는 기록 화면 사용 빈도.
- 실제 행동 빈도와 별도.
- 앱 세션·D1/D7/D30과도 별도.

## 분모 변경·왜곡 방지
- 초기 Goal Revision을 원래 계획 기준선으로 고정.
- 각 Revision은 효력 구간·목표량·Schedule·Action 스냅샷을 가짐.
- 목표량 축소로 현재 Progress가 상승해도 원래 계획 Progress를 함께 보존.
- 종료일 연장으로 과거 Unrecorded·Missed를 삭제하지 않음.
- Schedule 변경으로 취소된 미래 Occurrence만 분모 제외.
- 여러 Revision을 하나의 평생 달성률로 재산출하지 않고 Revision별 비율+누적 실제 행동을 표시.
- 현재 목표량이 누적 실제량보다 작아져도 자동 Completed 처리하지 않고 사용자 확인.

## 예정되지 않은 행동
- 사용자가 Action을 실제 수행했다면 ad hoc Occurrence와 Log 생성 가능.
- ad hoc은 누적 실천·행동량에 포함.
- 예정 계획 실행률 분모·분자에는 포함하지 않는다.
- Goal 완료 기준이 누적량·횟수라면 같은 Action·단위의 ad hoc 행동을 포함할 수 있다.
- 다른 Action·단위는 자동 포함하지 않는다.

## 기록 누락
- 기한 경과+Log 없음은 Unrecorded.
- 실행률의 분모에는 남고 분자에는 포함되지 않지만 Recording Coverage로 불확실성을 함께 표시.
- Missed로 자동 확정하지 않는다.
- 사용자는 뒤늦게 Completed·Partial·Skipped·Missed로 기록 가능.

## 과거 기록 수정·삭제
- 수정 시 최신 유효 Log만 집계하고 Progress를 재계산.
- 수정 전 결과는 이력으로 남길 수 있으나 현재 수치에는 포함하지 않음.
- 사용자 영구 삭제 시 개인 기록을 제거하고 수치를 재계산.
- 수정·삭제가 Goal 완료 여부를 바꾸면 사용자에게 상태 재검토를 요청하고 자동 상태 변경하지 않음.

## 중복 방지
- Occurrence 고유 ID+Log idempotency key 기준으로 중복 저장 방지.
- 동일 오프라인 작업 재동기화는 하나로 병합.
- 서로 다른 결과가 충돌하면 조용히 마지막 값으로 덮지 않고 사용자 확인 또는 충돌 상태를 제공.
- 동일 날짜의 별도 실제 행동은 별도 ad hoc Occurrence로 기록 가능.

## Given-When-Then 예외 정책

### EC-01 하루 기록 누락
- Priority: P0.
- Given Active Goal의 예정 Occurrence 기한이 지남.
- When 유효 Action Log가 없음.
- Then Occurrence는 Scheduled로 유지되고 결과는 Unrecorded로 파생되며 Goal 상태는 바뀌지 않는다.

### EC-02 실제 행동했지만 앱에 기록하지 않음
- Priority: P0.
- Given 과거 Occurrence가 Unrecorded.
- When 사용자가 뒤늦게 실제 행동을 기록.
- Then 해당 Occurrence에 Completed 또는 Partial Log를 연결하고 행동 발생 시각·기록 시각을 분리해 Progress를 재계산한다.

### EC-03 연속으로 행동을 실천하지 못함
- Priority: P0.
- Given 복수 Occurrence가 Missed 또는 Unrecorded.
- When 사용자가 Goal을 확인.
- Then Goal을 자동 종료·초기화하지 않고 Recovery Flow 진입 선택을 제공하며 이전 성취를 유지한다.

### EC-04 목표 진행 중 목표량 변경
- Priority: P0.
- Given target_measure Goal이 Active.
- When 사용자가 목표량을 늘리거나 줄여 확정.
- Then Goal Revision을 생성하고 원래·현재 Progress를 분리하며 과거 Log를 변경하지 않는다.

### EC-05 종료일 연장
- Priority: P0.
- Given finite Goal에 종료 예정일이 있음.
- When 사용자가 종료일을 미래로 연장.
- Then 새 종료일 이후까지 미래 Occurrence를 생성하지만 과거 Missed·Unrecorded를 제거하지 않는다.

### EC-06 종료일 단축
- Priority: P0.
- Given future Occurrence가 있음.
- When 사용자가 종료일을 앞당김.
- Then 새 종료일 뒤 Occurrence를 Cancelled(duration_changed)로 처리하고 완료 조건 변경 여부를 별도 확인한다.

### EC-07 완료 기록 취소·정정
- Priority: P0.
- Given Occurrence에 Completed Log가 있음.
- When 사용자가 Partial·Skipped·Missed로 정정하거나 삭제.
- Then 최신 Log만 집계하고 Progress를 재계산하며 Goal 완료 상태가 영향받으면 재검토를 요청한다.

### EC-08 동일 행동 중복 기록
- Priority: P0.
- Given 같은 Occurrence·idempotency key의 기록이 이미 있음.
- When 동일 요청이 재전송.
- Then 새 행동으로 집계하지 않고 기존 결과를 반환한다.

### EC-09 일시정지 후 재시작
- Priority: P0.
- Given Goal이 Paused이고 Pause 기간 Occurrence가 취소됨.
- When 사용자가 Goal을 Active로 재개하고 다음 Action을 확인.
- Then 미래 Occurrence를 생성하며 Pause 기간은 분모에서 제외하고 실제 Positive Log가 생길 때 재도전으로 계산한다.

### EC-10 하루에 여러 번 행동
- Priority: P0 basic, 고급 Schedule은 P1.
- Given 같은 Action을 같은 로컬 날짜에 이미 기록.
- When 사용자가 추가 실제 행동을 기록.
- Then 별도 ad hoc Occurrence를 만들고 누적 횟수·행동량에 포함하되 예정 실행률은 중복 상승시키지 않는다.

### EC-11 자정 근처 기록
- Priority: P0.
- Given 행동 시각과 기록 시각이 서로 다른 로컬 날짜.
- When 사용자가 Log를 저장.
- Then 사용자가 연결할 Occurrence·행동일을 확인할 수 있고 저장된 intended local date를 기준으로 집계한다.

### EC-12 시간대 변경
- Priority: P0 basic.
- Given 사용자의 기준 시간대가 변경됨.
- When Schedule을 새 시간대로 적용.
- Then 과거 Occurrence의 로컬 날짜·시간대는 고정하고 미래 Occurrence만 새 시간대로 생성한다.

### EC-13 오프라인 기록
- Priority: P0.
- Given 네트워크가 없고 사용자가 기록.
- When 연결 뒤 동기화.
- Then 클라이언트 생성 ID와 idempotency key로 한 번만 반영하고 행동 시각·기록 시각·동기화 시각을 구분한다.

### EC-14 오프라인 충돌
- Priority: P1 또는 P0 안전 축소안.
- Given 같은 Occurrence에 서로 다른 결과가 두 기기에서 저장됨.
- When 동기화 충돌 발생.
- Then 조용히 덮어쓰지 않고 충돌을 표시해 하나를 선택하거나 검증 프로토타입에서는 최신 수정 요청으로 해결한다.

### EC-15 기존 Goal 종료 후 새 Goal 시작
- Priority: P0.
- Given 기존 Goal이 Completed 또는 Ended.
- When 사용자가 이어서 새 Goal을 생성.
- Then 새 Goal은 독립 Progress를 갖고 이전 Goal과 continue·advance·replace·repeat 관계만 저장한다.

### EC-16 예정되지 않은 행동
- Priority: P0.
- Given Active Action에 해당 날짜 Scheduled Occurrence가 없음.
- When 사용자가 실제 행동을 기록.
- Then ad hoc Occurrence를 생성해 누적 행동에는 포함하고 계획 실행률에는 포함하지 않는다.

### EC-17 Pause 시작일 이전의 미기록
- Priority: P0.
- Given 과거 Occurrence가 Unrecorded이고 오늘 Pause를 시작.
- When Pause를 확정.
- Then 과거 Occurrence를 소급 취소하지 않고 Unrecorded로 유지한다.

### EC-18 기술오류로 잘못 생성된 Occurrence
- Priority: P0.
- Given 중복·잘못된 시간대·Schedule 오류로 Occurrence가 생성됨.
- When 오류가 확인됨.
- Then Cancelled(technical_error)로 분모에서 제외하고 사용자에게 성취 손실이 없음을 표시한다.

## 사용자 경험·안전 원칙
- 기록 없음에 “실패” 라벨을 붙이지 않는다.
- 작은 성취는 누적 사실로 인정하고 성격·의지를 칭찬하지 않는다.
- 기록·수정은 최소 단계로 제공하되 되돌리기와 정확성을 희생하지 않는다.
- 모든 Recovery Decision은 사용자 확정·취소 가능.
- streak 손실·수치심·타인 비교를 기본 동기로 사용하지 않는다.
- 위험한 건강·운동·식단 목표는 템플릿에서 제외하고 입력 시 범위를 제한.
- 휴식·종료·졸업 뒤 재참여 압박을 하지 않는다.
- 목표·이유·건강 정보는 최소 수집하며 삭제 가능.
- 기술오류는 Missed·실패로 계산하지 않는다.

## 행동 이벤트 사전
`strategy/06_concept_test.md`의 `goal_created`, `onboarding_started`를 재사용하고 중복 이벤트를 만들지 않는다.

| 이벤트 | 발생 조건 | 핵심 속성 | 행동/앱 구분 |
|---|---|---|---|
| `goal_draft_started` | Goal 초안 시작 | source, template_used | 앱 상호작용 |
| `goal_created` | Goal 저장 | goal_type, direction_linked | 앱 상호작용; EXP-001 재사용 |
| `goal_activated` | Draft→Active 확정 | completion_policy, schedule_type | 앱 상호작용 |
| `action_occurrence_created` | 예정/ad hoc Occurrence 생성 | occurrence_type, revision_id | 계획/행동 준비 |
| `action_log_started` | 기록 흐름 시작 | occurrence_type | 앱 상호작용 |
| `action_logged` | 유효 Log 저장 | outcome, amount_known, evidence_type | 자가보고 행동 |
| `action_log_corrected` | 유효 결과 수정 | from_outcome, to_outcome | 기록 정정 |
| `action_log_deleted` | 유효 Log 삭제 | prior_outcome | 기록 정정 |
| `miss_review_prompted` | Unrecorded 확인 요청 노출 | occurrence_age, trigger_type | 앱 상호작용 |
| `miss_classified` | Unrecorded를 기록/Skip/Miss로 확인 | classification | 자가보고 결과 |
| `recovery_flow_started` | 복구 선택 진입 | entry_reason | 앱 상호작용 |
| `recovery_option_selected` | 여섯 선택 중 임시 선택 | option | 앱 상호작용 |
| `recovery_decision_confirmed` | Recovery Decision 확정 | option, user_initiated | 결정 |
| `goal_revision_created` | 구조 변경 Revision 저장 | revision_type | 계획 변경 |
| `retry_action_set` | 복구 뒤 다음 Action 설정 | decision_type | 계획 |
| `retry_action_logged` | 기준 사건 뒤 첫 Positive Log | evidence_type, days_since_anchor | 자가보고/확인 행동 |
| `goal_paused` | Active→Paused | pause_end_known | 상태 |
| `goal_resumed` | Paused→Active | pause_duration | 상태; 행동 아님 |
| `goal_completed` | Completed 확정 | completion_policy | 목표 상태 |
| `goal_ended` | Ended 확정 | reason_provided | 목표 상태 |
| `goal_archived` | 보관 속성 설정 | prior_state | 목록 표시 |
| `app_session_started` | 앱 세션 시작 | session_source | 앱 리텐션 전용 |
| `safety_exit` | 안전 이유로 흐름 중단 | stage, reason_code | 가드레일 |

## 실제 행동 근거 유형
- `self_reported`: 사용자 직접 기록.
- `sample_verified`: 실험에서 비감시적 표본 확인.
- `device_observed`: 사용자가 동의한 기기 로그. P0 기본 아님.
- evidence_type이 다르더라도 사용자 행동을 거짓으로 단정하지 않는다.
- 객관 확인 지표와 자가보고 지표를 분석에서 분리한다.

## 실험별 계측 연결
| 실험 | 핵심 이벤트·파생 지표 | 상태 |
|---|---|---|
| `EXP-001` | 기존 컨셉·퍼널 이벤트, `goal_created` | planned |
| `EXP-002` | `goal_activated`, `action_logged`, Revision별 실행률, `app_session_started` | planned |
| `EXP-003` | `miss_classified`, Recovery events, `retry_action_logged`, Goal 상태 | planned |
| `EXP-004` | 기록 시작·저장·정정 시간, evidence_type, 행동 일치 | planned |
| `EXP-005` | P0/P1 안정화 후 동일 이벤트에 조건 속성 추가 | planned |

## 앱 리텐션 분리
- D1/D7/D30: 배정 또는 Goal 활성일 기준 `app_session_started`.
- 행동 지속: Positive Action Log 또는 별도 확인.
- 재도전: 기준 사건 뒤 Positive Action Log.
- Goal 졸업: Completed 뒤 앱 사용 감소와 행동 유지가 공존.
- 앱 방문 증가만으로 행동 성공을 주장하지 않는다.
