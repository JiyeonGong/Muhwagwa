# P0 기능 요구사항

## 공통 규칙
- 모든 요구사항은 검증용 MVP용이며 사용자 효과를 확정하지 않는다.
- 도메인·상태·Progress 상세 정책은 `behavior/01`~`04`를 기준으로 한다.
- 비기능 요구사항은 `product/01_mvp_prd.md`의 `NFR-001`~`NFR-012`를 적용한다.
- 상태 변경·기록 정정은 사용자가 취소·수정할 수 있어야 한다.
- REQ 간 중복 규칙은 선행 REQ를 참조한다.

## REQ-001 선택형 Growth Direction

### 기능명
장기 성장 방향 생성·연결·해제.

### 해결 문제
장기 의미와 구체 Goal을 연결하되 단기 Goal 생성에 불필요한 입력을 강제하지 않는다.

### 사용자 스토리
사용자로서 여러 Goal을 하나의 성장 방향으로 묶거나, 방향 없이 바로 Goal을 시작하고 싶다.

### 입력·출력
- 입력: Direction 제목, 선택 설명, 연결할 Goal.
- 출력: Direction과 Goal 연결, Direction별 Goal 목록.

### 기본 동작
- Goal 생성 시 “방향 없이 시작”이 기본 허용된다.
- Direction은 Goal 생성 전후 추가·수정·해제 가능하다.

### 상태 전환
- Direction 자체 생명주기는 활성·보관 후보만 필요하며 Goal 상태를 변경하지 않는다.

### 비즈니스 규칙
- Goal당 최대 하나의 Direction 연결.
- 하나의 Direction에 여러 Goal 연결 가능.
- 연결 변경은 Revision·Progress·Log를 변경하지 않는다.

### 예외 처리
- 연결 Goal이 있는 Direction 삭제 시 연결 해제 또는 보관을 먼저 제안.
- 사용자 영구 삭제 시 Direction 내용만 제거하고 Goal은 유지.

### 수용 조건
- Given Direction이 없을 때, When Goal을 생성하면, Then 정상 활성화할 수 있다.
- Given 여러 Goal이 있을 때, When 같은 Direction에 연결하면, Then 각 Goal의 Progress는 독립 유지된다.
- Given 연결 해제할 때, Then 과거 Action Log 수치는 변하지 않는다.

### 의존 기능
- `REQ-002` Goal.

### 관련 가설·실험
- `HYP-002`, `EXP-002`.

### 검증 방법
- EXP-002 조건 충실도와 Goal 설정 완료시간·Direction 건너뛰기율 관찰.

## REQ-002 Goal 생성·기간·완료 조건

### 기능명
finite·ongoing Goal 생성·수정·활성화.

### 해결 문제
사용자가 기간·완료 조건을 직접 통제하고 종료일 없는 목표도 운영한다.

### 사용자 스토리
사용자로서 내 목표의 기간과 완료 기준을 직접 정하고, 최적 기간을 강요받지 않고 시작하고 싶다.

### 입력·출력
- 입력: 제목, finite/ongoing, 시작일, 선택 종료 예정일, 완료 정책, 목표량·단위, Direction 선택.
- 출력: Draft Goal, 확인 후 Active Goal, initial Goal Revision.

### 기본 동작
- Draft 저장 후 필수 정보와 `REQ-003` primary Action을 확인해 Active로 전환한다.
- 종료 예정일은 선택사항이며 도달 시 Review Needed만 파생한다.

### 상태 전환
- Draft→Active는 `REQ-006` 규칙 사용.
- 기간·완료 조건 수정은 Active 상태를 유지하고 Goal Revision 생성.

### 비즈니스 규칙
- 완료 정책: target occurrence count, target measure, manual completion.
- 3·7·14·30일 프리셋이 있어도 최적 기간으로 표현하지 않는다.
- 종료일만으로 자동 Completed 처리하지 않는다.
- 현재 목표량을 누적 성취 이하로 낮춰도 사용자 확인 없이 완료하지 않는다.

### 예외 처리
- 종료일이 시작일보다 이른 입력 차단.
- 다른 단위의 목표량 변경은 새 완료 조건으로 확인.
- Draft에는 행동 Log를 만들 수 없다.

### 수용 조건
- Given 종료일 없는 ongoing Goal, When 필수 정보와 Action을 확인하면, Then Active가 된다.
- Given Active Goal의 목표량 변경, When 확정하면, Then 새 Revision이 생기고 원래 목표량이 보존된다.
- Given 종료일 도달, Then Goal은 Active를 유지하고 완료 확인을 요구한다.

### 의존 기능
- `REQ-001`, `REQ-003`, `REQ-006`, `REQ-010`.

### 관련 가설·실험
- `HYP-002`, `EXP-002`.

### 검증 방법
- Goal 설정 성공률·시간, 유효성 오류, 기간 이해도, EXP-002 조건별 생성 로그.

## REQ-003 primary Action·Schedule·Occurrence

### 기능명
실천 행동과 수행 기회 생성.

### 해결 문제
막연한 Goal을 기록 가능한 실제 행동과 일정으로 바꾼다.

### 사용자 스토리
사용자로서 오늘 무엇을 할지 구체적으로 정하고 반복 또는 일회 일정으로 확인하고 싶다.

### 입력·출력
- 입력: Action 문구, measurement type, 계획량·단위, one-time/recurring, 선택 요일·시간, timezone.
- 출력: primary Action, Schedule, future Scheduled Occurrence 또는 ad hoc Occurrence.

### 기본 동작
- P0 Goal당 primary Action 하나를 Active로 운영한다.
- recurring은 선택 요일과 선택 시간 또는 시간 없음 지원.
- 일정 없는 실제 행동은 ad hoc Occurrence로 생성 가능.

### 상태 전환
- Action Active↔Retired.
- Occurrence Scheduled→Cancelled; Log outcome은 별도 `REQ-005`.

### 비즈니스 규칙
- measurement type: completion·count·duration·quantity.
- Action·Schedule 변경은 미래 Occurrence에만 적용하고 Revision 생성.
- 과거 Occurrence는 intended local date·timezone·계획량 스냅샷 보존.
- 하루 복수 행동은 별도 ad hoc Occurrence로 처리.

### 예외 처리
- 중복 future Occurrence는 idempotency로 한 번만 생성.
- Pause·Schedule 변경·Goal 완료/종료·기술오류는 Cancelled reason 저장.
- 잘못된 timezone Occurrence는 technical_error로 취소·재생성.

### 수용 조건
- Given Active recurring Action, When 선택 요일 도래, Then 해당 local date의 Scheduled Occurrence가 한 번 생성된다.
- Given Schedule 수정, Then 과거 Occurrence는 유지되고 미래 항목만 취소·대체된다.
- Given 예정 없는 행동, When 사용자가 기록을 시작하면, Then ad hoc Occurrence가 생성된다.

### 의존 기능
- `REQ-002`, `REQ-006`, `REQ-010`.

### 관련 가설·실험
- `HYP-002`, `EXP-002`.

### 검증 방법
- 일정 생성 정확성, 시간대·중복 테스트, 오늘 행동 표시, EXP-002 동일 총량 확인.

## REQ-004 선택형 If-Then

### 기능명
시간·상황 단서 기반 실행계획.

### 해결 문제
행동을 언제·어떤 상황에 시작할지 불명확한 문제를 줄일 후보를 제공한다.

### 사용자 스토리
사용자로서 원하면 “언제/어떤 상황이면 이 행동을 한다”를 짧게 추가하고 언제든 끄고 싶다.

### 입력·출력
- 입력: 단서 유형, 단서 문구, 기존 primary Action.
- 출력: 선택형 If-Then 문장과 활성 상태.

### 기본 동작
- Action을 자동 채우고 사용자는 단서만 선택·입력한다.
- 건너뛰기·나중 추가·수정·비활성화·삭제 가능.

### 상태 전환
- absent→active→disabled 또는 deleted; disabled→active 가능.

### 비즈니스 규칙
- If-Then은 Schedule·알림과 동일하지 않다.
- 미이행을 별도 Missed로 집계하지 않는다.
- 위치·센서 데이터는 P0에서 요구하지 않는다.

### 예외 처리
- 연결 Action이 Retired되면 계획을 비활성화하고 새 Action 연결 여부 확인.
- Schedule과 모순돼도 자동 수정하지 않고 사용자에게 확인.

### 수용 조건
- Given If-Then을 건너뛸 때, Then Goal 활성화가 가능하다.
- Given 활성 계획, When 사용자가 비활성화하면, Then Goal·Action·기록은 유지된다.
- Given Action 변경, Then 이전 If-Then은 새 Action에 자동 적용되지 않는다.

### 의존 기능
- `REQ-003`, `REQ-011`.

### 관련 가설·실험
- `HYP-003`, `EXP-002`.

### 검증 방법
- 작성률·시간·수정·건너뛰기, 첫 Positive Log까지 시간; 인과효과로 단정하지 않음.

## REQ-005 최소 Action Log

### 기능명
실제 행동 결과 기록·정정·삭제.

### 해결 문제
미기록과 미실천을 구분하면서 기록 부담·오류를 줄인다.

### 사용자 스토리
사용자로서 완료·일부 실행·건너뜀·실행하지 못함을 빠르게 기록하고 잘못 기록하면 바로 고치고 싶다.

### 입력·출력
- 입력: Occurrence, outcome, 선택 실제량·단위, 선택 메모, 행동 시각.
- 출력: 최신 유효 Action Log, Log version history, 갱신된 Progress.

### 기본 동작
- outcome: Completed, Partial, Skipped, Missed.
- evidence_type 기본값: self_reported.
- 최신 유효 Log 하나만 집계.

### 상태 전환
- Unrecorded→네 outcome.
- outcome 간 정정 가능.
- 삭제 시 Unrecorded 파생 상태로 복귀.

### 비즈니스 규칙
- Scheduled는 Log 결과가 아님.
- Partial은 실행률에는 포함, 완료율에는 제외.
- 실제량 없는 Partial은 누적 횟수에 포함, 행동량에는 제외.
- Log 기록 시각과 행동 발생 시각을 구분.

### 예외 처리
- 같은 idempotency 요청은 중복 생성하지 않음.
- 서로 다른 오프라인 결과 충돌은 조용히 덮어쓰지 않음.
- Completed 정정으로 Goal 완료가 영향받으면 상태 검토 요청.

### 수용 조건
- Given Unrecorded Occurrence, When Partial 저장, Then 실행률에는 포함되고 완료율에는 제외된다.
- Given Completed Log, When Missed로 정정, Then 최신 결과만 집계되고 이전 버전은 이력으로 남는다.
- Given Log 삭제, Then Progress가 재계산되고 결과는 Unrecorded가 된다.

### 의존 기능
- `REQ-003`, `REQ-009`, `REQ-010`, `REQ-011`.

### 관련 가설·실험
- `HYP-004`, `EXP-004`.

### 검증 방법
- 기록시간·오류·정정률·기록 커버리지·표본 행동 일치.

## REQ-006 Goal 상태 관리

### 기능명
Goal lifecycle·보관·재개.

### 해결 문제
진행·휴식·완료·종료를 분리하고 앱 미사용을 실패로 처리하지 않는다.

### 사용자 스토리
사용자로서 목표를 쉬거나 완료·종료하고, 실수라면 기록을 유지한 채 다시 활성화하고 싶다.

### 입력·출력
- 입력: 전이 요청, 선택 이유, 재개일·다음 Action 확인.
- 출력: Goal state history, future Occurrence 취소·생성, archive 속성.

### 기본 동작
- Draft, Active, Paused, Completed, Ended.
- Completed·Ended만 기본 보관 가능.

### 상태 전환
- `behavior/02_state_machine_and_rules.md`의 Goal 전이를 그대로 적용.

### 비즈니스 규칙
- 앱 미방문·Unrecorded·종료일 도달로 자동 상태 변경 금지.
- Pause future Occurrence는 취소하고 과거는 유지.
- Resume 자체는 Retry가 아님.
- Completed·Ended→Active는 정정·재개 Revision 생성.

### 예외 처리
- Active·Paused 보관 요청은 Pause·Complete·End 중 선택 요구.
- 완료 조건 미충족 Completed는 manual completion 확인 필요.
- Goal 삭제는 `REQ-010` 정책 사용.

### 수용 조건
- Given Active Goal, When Pause 확정, Then 미래 Occurrence가 pause 이유로 취소되고 과거 Progress는 유지된다.
- Given Paused Goal, When Resume, Then 다음 Occurrence가 생성되지만 Retry는 아직 기록되지 않는다.
- Given Ended Goal, When 재개, Then 이전 종료 이력을 보존한 Active Revision이 생성된다.

### 의존 기능
- `REQ-002`, `REQ-003`, `REQ-009`, `REQ-010`.

### 관련 가설·실험
- `HYP-005`, `EXP-003`.

### 검증 방법
- 상태 전이 통합 테스트, 금지 전이 테스트, Pause·재개 이해도와 행동 로그.

## REQ-007 Unrecorded 검토

### 기능명
미기록 확인·분류.

### 해결 문제
기록 없음·미실천·의도적 건너뜀·기술오류를 혼동하지 않는다.

### 사용자 스토리
사용자로서 기록하지 않은 행동을 뒤늦게 입력하거나 실제로 하지 않았음을 직접 구분하고 싶다.

### 입력·출력
- 입력: past-due Unrecorded Occurrence, 사용자 분류.
- 출력: Completed·Partial·Skipped·Missed Log 또는 Unrecorded 유지.

### 기본 동작
- 기한이 지나도 자동 Missed로 만들지 않는다.
- 비판 없는 확인 문구와 기록·계획 조정 진입을 제공한다.

### 상태 전환
- Goal 상태는 유지.
- Occurrence Scheduled 유지; Log만 생성·미생성.

### 비즈니스 규칙
- 앱 미방문만으로 검토 결과를 추정하지 않는다.
- 기술오류가 확인되면 Occurrence Cancelled(technical_error).
- Review Needed는 파생 플래그이며 사용자가 무시해도 처벌 없음.

### 예외 처리
- 미래 Occurrence는 검토 대상 아님.
- Pause 시작 전에 지난 Unrecorded를 소급 취소하지 않음.
- 뒤늦은 실제 행동은 행동일과 기록일을 분리.

### 수용 조건
- Given past-due Log 없음, Then Unrecorded로 표시되고 Goal은 Active다.
- When 사용자가 뒤늦게 Completed를 선택, Then 해당 Occurrence에 연결되고 Progress가 재계산된다.
- When 기술오류를 확인, Then 분모에서 제외되고 Missed로 집계되지 않는다.

### 의존 기능
- `REQ-003`, `REQ-005`, `REQ-008`, `REQ-010`.

### 관련 가설·실험
- `HYP-005`, `EXP-003`.

### 검증 방법
- Unrecorded→분류 정확성, 오탐·무응답, 죄책감 가드레일.

## REQ-008 Recovery Decision

### 기능명
유지·축소·일정변경·휴식·대체·종료.

### 해결 문제
계획이 현실과 어긋난 뒤 사용자가 다음 운영 방식을 선택할 구조를 제공한다.

### 사용자 스토리
사용자로서 누락 뒤 기존 기록을 잃지 않고 목표를 유지하거나 바꾸거나 쉬거나 끝내고 싶다.

### 입력·출력
- 입력: entry reason, Recovery option, 선택 변경값, 선택 이유.
- 출력: Recovery Decision, 선택적 Goal Revision, Goal state, next Action.

### 기본 동작
- 여섯 옵션을 직접 노출하거나 2단계 구조로 제공하는 실험 가능.
- 영향 미리보기 후 사용자 확정.
- P0에서 자동 추천·자동 변경 없음.

### 상태 전환
- maintain: 구조 전이 없음.
- reduce·reschedule·replace: Active 유지+Revision.
- pause: Active→Paused.
- end: Active/Paused→Ended.

### 비즈니스 규칙
- 과거 Log·원래 계획 Progress 보존.
- reduce 시 완료 조건을 자동 축소하지 않음.
- reschedule 시 미래 Occurrence만 대체.
- replace 시 기존 Action Retired, 새 Action Active.
- Resume·Decision 확정은 Retry가 아니며 Positive Log가 필요.

### 예외 처리
- 위험 목표는 maintain을 제한하고 안전 안내.
- 새 목표량이 누적량보다 작아도 자동 완료 금지.
- 종료 후 새 Goal은 독립 Progress와 관계 링크 사용.

### 수용 조건
- Given Recovery option 선택, When 확정 전, Then 데이터가 변경되지 않는다.
- When reduce 확정, Then Revision이 생성되고 원래 목표량이 보존된다.
- When pause 확정, Then future Occurrence만 취소된다.
- When replace 확정, Then 이전 Action Log는 유지되고 새 Action의 다음 Occurrence가 생성된다.

### 의존 기능
- `REQ-002`, `REQ-003`, `REQ-006`, `REQ-007`, `REQ-009`, `REQ-010`.

### 관련 가설·실험
- `HYP-005`, `HYP-006`, `EXP-003`.

### 검증 방법
- EXP-003 조건 충실도, Recovery 선택·취소·Revision·7일 Retry와 안전 가드레일.

## REQ-009 Progress·성취 보존

### 기능명
원래·현재 계획·누적 실제 행동 계산·표시.

### 해결 문제
목표 변경으로 과거 분모와 성취가 다시 쓰이거나 앱 기록이 행동 성공으로 오인되는 문제를 방지한다.

### 사용자 스토리
사용자로서 처음 계획, 최근 조정 이후 실행, 실제 누적 행동과 기록 상태를 구분해 보고 싶다.

### 입력·출력
- 입력: Goal Revision, Occurrence, 최신 유효 Log, Goal state, 보고 기간.
- 출력: original/current plan execution, recording coverage, completion rate, cumulative count/amount, goal progress, retry.

### 기본 동작
- 계산식은 `behavior/04_progress_and_edge_cases.md`를 단일 기준으로 사용.
- Progress는 직접 수정하지 않고 원자료에서 재계산.

### 상태 전환
- 없음. 로그·Revision·상태 변경에 따라 파생값 갱신.

### 비즈니스 규칙
- Original Plan Occurrence Set은 초기 Revision 기준으로 고정.
- Current rate는 현재 Revision 효력 구간만 사용.
- Partial은 execution에 포함, completion에 제외.
- ad hoc은 누적 행동에 포함, 계획 실행률에 제외.
- 서로 다른 단위를 합산하지 않음.
- Pause future Occurrence는 current denominator에서 제외, original denominator는 유지.

### 예외 처리
- Recording Coverage가 낮으면 실행률 불확실성을 표시.
- 목표량 변경 전·후 Progress를 모두 제공.
- 삭제·정정 뒤 완료 상태가 영향받으면 검토 요청.

### 수용 조건
- Given Goal Revision, Then 원래 계획 수치는 변하지 않고 현재 기준 구간이 새로 시작된다.
- Given Partial Log, Then execution numerator는 증가하고 completion numerator는 증가하지 않는다.
- Given ad hoc Log, Then cumulative count는 증가하고 plan rate는 변하지 않는다.
- Given Pause, Then current future denominator만 제외된다.

### 의존 기능
- `REQ-002`, `REQ-003`, `REQ-005`, `REQ-006`, `REQ-008`, `REQ-010`.

### 관련 가설·실험
- `HYP-002`, `HYP-004`, `HYP-005`, `EXP-002`, `EXP-003`, `EXP-004`.

### 검증 방법
- 고정 fixture 계산 테스트, Revision 전후 snapshot 비교, 실험 지표 재현성 검증.

## REQ-010 데이터 정정·보존·오프라인 복구

### 기능명
기록 무결성·삭제권·idempotency·오프라인 처리.

### 해결 문제
오체크·중복·기술오류·네트워크 단절로 기록 신뢰와 성취가 훼손되는 것을 방지한다.

### 사용자 스토리
사용자로서 잘못된 기록을 고치고, 오프라인에서도 기록하며, 원하면 내 데이터를 삭제하고 싶다.

### 입력·출력
- 입력: 정정·삭제 요청, idempotency key, offline timestamps, sync result.
- 출력: 최신 유효 버전, 변경 이력, 재계산 Progress, 삭제 확인.

### 기본 동작
- 핵심 Goal·Action·Log는 로컬에 지속 저장.
- 오프라인 기록은 client-generated ID로 큐에 저장.
- 재연결 시 중복 없이 이벤트·데이터를 반영.

### 상태 전환
- Log version active→superseded/deleted.
- 잘못된 Occurrence Scheduled→Cancelled(technical_error).
- 사용자 영구 삭제 시 관련 개인 데이터 제거.

### 비즈니스 규칙
- 구조 변경만으로 과거 기록 삭제 금지.
- 사용자 영구 삭제는 보존 기본값보다 우선.
- 동일 idempotency key는 한 번만 유효.
- 다기기 cloud sync는 P0 아님; 충돌 UI는 P1.

### 예외 처리
- 오프라인 상충 결과는 P0 단일 기기 범위에서 발생 원인을 기록하고 조용히 덮어쓰지 않음.
- 이벤트 업로드 실패는 제품 데이터 저장 실패로 처리하지 않음.
- 삭제 실패 시 원상태와 재시도 가능성을 명확히 표시.

### 수용 조건
- Given 동일 offline request 재전송, Then Log와 이벤트는 한 번만 집계된다.
- Given Log 삭제, Then 개인 내용이 제거되고 Progress가 재계산된다.
- Given 기술오류 Occurrence, Then Missed가 아닌 cancelled로 처리된다.
- Given 이벤트 전송 실패, Then Goal·Log 저장은 유지되고 전송은 재시도 가능하다.

### 의존 기능
- 모든 도메인 REQ, `REQ-011`.

### 관련 가설·실험
- `HYP-004`, `EXP-004`.

### 검증 방법
- offline/retry/idempotency/삭제/복구 통합 테스트와 데이터 재계산 비교.

## REQ-011 실험 계측·안전 가드레일

### 기능명
행동·기록·Goal·앱 이벤트와 실험 조건 계측.

### 해결 문제
앱 사용을 실제 행동으로 오인하지 않고 HYP·EXP를 검증할 수 있게 한다.

### 사용자 스토리
연구 참여 사용자로서 어떤 데이터가 수집되는지 알고 동의·철회할 수 있으며, 제품 팀은 행동과 앱 이벤트를 구분해 측정하고 싶다.

### 입력·출력
- 입력: 이벤트, event version, experiment/arm, evidence_type, timestamps, pseudonymous participant ID, consent state.
- 출력: 중복 없는 이벤트 큐·전송 상태·삭제/철회 반영.

### 기본 동작
- `strategy/06_concept_test.md`의 이벤트를 재사용하고 Behavior 이벤트를 추가한다.
- app_session, action log, recovery, goal state를 별도 이벤트로 저장.
- 첫 행동·Retry·D1/D7/D30은 원자 이벤트에서 파생.

### 상태 전환
- consent absent→granted→withdrawn.
- event queued→sent 또는 failed→retried.

### 비즈니스 규칙
- 동의 없는 연구 이벤트 전송 금지.
- Goal·Log 핵심 사용은 연구 동의 철회 후에도 가능해야 함.
- evidence_type: self_reported, sample_verified, device_observed를 구분.
- 모든 EXP 상태는 planned; 결과를 생성하지 않음.

### 예외 처리
- 이벤트 전송 실패가 사용자 행동 저장을 막지 않음.
- 중복 이벤트는 idempotency로 제거.
- 철회·삭제 요청에 따른 이벤트 처리 정책은 개인정보 승인 후 구현.

### 수용 조건
- Given action_logged, Then app_session과 별도 이벤트로 outcome·evidence_type이 저장된다.
- Given Goal resume, Then Retry는 생성되지 않고 후속 Positive Log에서만 파생된다.
- Given 연구 동의 철회, Then 신규 연구 이벤트 전송이 중단된다.
- Given 같은 event ID 재전송, Then 한 번만 집계된다.

### 의존 기능
- `REQ-002`~`REQ-010`, consent, event queue.

### 관련 가설·실험
- `HYP-002`~`HYP-006`, `HYP-008`, `EXP-001`~`EXP-005`.

### 검증 방법
- 이벤트 사전 대 실제 이벤트 자동 검증, 실험 arm 충실도, 중복·누락·철회 테스트.
