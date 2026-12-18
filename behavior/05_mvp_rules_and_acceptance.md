# 검증용 MVP 규칙·우선순위·수용 조건

## 범위 판정
- P0: `EXP-002`~`EXP-004`를 수행하고 핵심 행동 흐름을 정성 검증하는 데 필요.
- P1: P0 사용자 실험 뒤 추가 비교 가치가 있을 때 검토.
- P2: 초기 개발에서 제외.
- 여기서 수용은 프로토타입 구현 기준 충족을 뜻하며 사용자 효과 검증이 아니다.

## P0 기능과 수용 조건

### P0-01 선택형 Growth Direction
목적:
- Goal에 장기 의미를 연결하되 독립 Goal 생성을 허용.

수용 조건:
- Growth Direction 없이 Goal을 생성·활성화할 수 있다.
- 하나의 Direction에 여러 Goal을 연결할 수 있다.
- 연결·해제해도 Goal 상태·Log·Progress가 변하지 않는다.
- Direction 삭제 요청 시 Goal 삭제를 강제하지 않는다.

의존성:
- Goal 참조 관계.

연결:
- `HYP-002`, `EXP-002`.

### P0-02 Goal 생성·기간·완료 조건
목적:
- 사용자가 finite·ongoing Goal을 직접 정의.

수용 조건:
- Draft에서 제목, 운영 방식, primary Action, 완료 정책을 확인해야 Active 가능.
- 종료일 없이 ongoing Goal을 활성화할 수 있다.
- 기간 프리셋이 있어도 최적값으로 표시하지 않는다.
- 종료일 도달만으로 Completed가 되지 않는다.
- 기간·목표량 변경은 Revision을 생성하고 과거 데이터를 보존한다.

의존성:
- Goal lifecycle, Revision, Completion policy.

연결:
- `HYP-002`, `EXP-002`, `CLM-001`, `CLM-005`.

### P0-03 primary Action·Schedule·Occurrence
목적:
- Goal을 한 번 실행 가능한 행동과 수행 기회로 변환.

수용 조건:
- Action은 completion·count·duration·quantity 중 하나의 측정 방식을 갖는다.
- one-time 또는 recurring 선택 요일 Schedule을 지원한다.
- 시간대와 intended local date를 저장한다.
- Action 변경은 과거 Occurrence·Log를 소급 변경하지 않는다.
- 예정 없는 실제 행동은 ad hoc Occurrence로 기록 가능하다.

의존성:
- Goal Active, Schedule, Occurrence identity.

연결:
- `HYP-002`, `EXP-002`.

### P0-04 선택형 If-Then
목적:
- 행동 시작 단서와 Action을 낮은 부담으로 연결.

수용 조건:
- 건너뛰고 Goal을 시작할 수 있다.
- 기존 Action을 다시 입력하지 않고 단서만 추가할 수 있다.
- 시간·상황 기반 단서를 직접 수정·비활성화·삭제할 수 있다.
- If-Then 미이행을 별도 Missed로 중복 집계하지 않는다.
- 작성·수정·비활성화 이벤트를 구분한다.

의존성:
- Action.

연결:
- `HYP-003`, `EXP-002`, `CLM-022`, `CLM-023`.

### P0-05 최소 Action Log
목적:
- 실제 행동을 낮은 부담으로 기록하면서 미기록·미실행을 구분.

수용 조건:
- Completed·Partial·Skipped·Missed를 지원한다.
- Unrecorded는 저장 상태가 아니라 파생 결과다.
- 실제량·메모는 측정 방식에 맞춰 선택 입력.
- 하나의 Occurrence에 최신 유효 Log 하나만 집계한다.
- 사용자 정정·삭제 뒤 Progress가 재계산된다.
- evidence_type으로 self_reported와 실험상 확인을 구분한다.

의존성:
- Occurrence, Log version, idempotency.

연결:
- `HYP-004`, `EXP-004`, `CLM-020`, `CLM-040`.

### P0-06 Goal 상태 관리
목적:
- 진행·휴식·완료·종료를 실패와 구분.

수용 조건:
- Draft·Active·Paused·Completed·Ended를 지원한다.
- 앱 미방문·미기록으로 상태를 자동 변경하지 않는다.
- Completed·Ended를 사용자 정정으로 Active 재개할 수 있다.
- Archive는 상태가 아니라 표시 속성이다.
- 모든 전이에서 기록·Revision을 보존한다.

의존성:
- Goal state history, future Occurrence cancellation.

연결:
- `HYP-005`, `EXP-003`.

### P0-07 Unrecorded 검토
목적:
- 기록 없음과 확인된 미실천을 구분.

수용 조건:
- 기한이 지나도 Log가 없으면 Unrecorded로 표시한다.
- 자동 Missed·실패·streak 초기화를 하지 않는다.
- 사용자가 Completed·Partial·Skipped·Missed 또는 기록 없음 유지 중 선택 가능.
- 기술오류 Occurrence는 Missed가 아니라 취소·복구 가능.

의존성:
- Occurrence due evaluation, Goal Active.

연결:
- `HYP-005`, `EXP-003`, `CLM-015`.

### P0-08 Recovery Decision
목적:
- 누락·제약 변화 뒤 사용자가 다음 운영 방식을 직접 선택.

수용 조건:
- maintain·reduce·reschedule·pause·replace·end를 제공한다.
- 변경 영향과 기존 기록 보존을 확정 전에 표시한다.
- 사용자 확정 전 구조 데이터가 바뀌지 않는다.
- reduce·reschedule·replace는 Goal Revision을 만든다.
- pause·end는 Goal 상태를 바꾼다.
- 자동 난이도·기간 변경을 하지 않는다.
- 결정 취소와 이후 재변경이 가능하다.

의존성:
- Goal state, Revision, Action replacement, Schedule.

연결:
- `HYP-005`, `HYP-006`, `EXP-003`, `CLM-028`, `CLM-032`.

### P0-09 Progress·성취 보존
목적:
- 계획 변경 뒤 과거 성취를 지우거나 분모를 다시 쓰지 않음.

수용 조건:
- 원래 계획 실행률과 현재 Revision 실행률을 별도 계산한다.
- Recording Coverage·누적 실천·누적 행동량·Goal 완료를 분리한다.
- Pause 미래 Occurrence는 제외하고 과거 Occurrence는 소급 제외하지 않는다.
- Revision 전·후 목표량과 Progress를 조회할 수 있다.
- 서로 다른 단위를 합산하지 않는다.
- ad hoc 행동은 누적 행동에는 포함하고 계획 실행률에는 포함하지 않는다.

의존성:
- Revision, Occurrence, effective Log, calculation policy.

연결:
- `HYP-004`, `HYP-005`, `EXP-003`, `EXP-004`, `CLM-041`.

### P0-10 기록 보존·정정·개인정보
목적:
- 기술·사용자 오류를 복구하면서 삭제권 보장.

수용 조건:
- 잘못된 Log·Goal 상태를 사용자 정정 가능.
- 구조 변경·Pause·End만으로 과거 기록이 삭제되지 않는다.
- 사용자 영구 삭제 요청은 보존 기본값보다 우선한다.
- 오프라인 재전송을 중복 집계하지 않는다.
- 기술오류를 행동 Missed로 기록하지 않는다.

의존성:
- versioning, idempotency, deletion propagation. 기술 선택은 Architecture에서 결정.

연결:
- `HYP-004`, `EXP-004`, `CLM-041`.

### P0-11 실험 계측
목적:
- 행동·기록·앱 방문·복구를 별도로 측정.

수용 조건:
- `strategy/06_concept_test.md`의 `goal_created`를 재사용한다.
- 행동 이벤트는 outcome과 evidence_type을 포함한다.
- 첫 행동 개시는 첫 Positive Action Log로 파생 가능하다.
- 재도전은 기준 사건 뒤 첫 Positive Action Log로 파생 가능하다.
- 앱 세션은 행동 이벤트와 별도다.
- 모든 `EXP-001`~`EXP-005` 상태를 `planned`로 유지한다.

의존성:
- 이벤트 사전, 실험 조건 속성, 동의.

## P1 후보

| 기능 | 승격 조건 | 의존성 | 주요 위험 |
|---|---|---|---|
| 다중 Action Goal 운영 | 단일 Action이 실제 Goal을 표현하기 부족 | 복합 완료 정책 | 입력·계산 복잡성 |
| 규칙 기반 복구 제안 | P0 Recovery 이해·재도전 기준선 확보 | 원인 범주·설명·승인 | 과소도전·조작감 |
| 난이도·기간 조정 제안 | `EXP-003` C가 B 대비 추가 이점 | Revision·가드레일 | 임의 연장·회피 |
| 복잡 Schedule·예외 | 실제 사용 사례가 단순 일정으로 표현 불가 | 캘린더 규칙 | 시간대·분모 오류 |
| 오프라인 충돌 선택 UI | 실제 다기기 충돌 발생 | 동기화 정책 | 기록 손실·혼란 |
| 선택형 긍정 피드백·보상 | 행동·흥미 이점과 피로 가드레일 | 메시지·설정 | 내재동기·상업화 |
| 상세 기록 조건 | `EXP-004`에서 최소 기록만으로 행동 일치 부족 | 추가 필드 | 기록 부담 |

## P2 제외
- 생성형 AI 코칭·목표 분해·회고.
- 자동 목표·난이도·기간 변경.
- 복잡한 생활 패턴·위치·건강 데이터 개인화.
- 커뮤니티·친구·리더보드·공개 경쟁.
- 캐릭터·포인트 경제·보상 상점.
- 전문 의료·영양·정신건강 조언.
- 여러 Goal 간 의존성·가중치·포트폴리오 최적화.
- 외부 캘린더·웨어러블 전체 연동.
- 상용 결제·구독·광고 시스템.

AI는 `EXP-005`에서 규칙 기반 대비 실제 행동·안전·자율성·비용 기준을 통과할 때만 P1 재검토하며, 현재 무효라고 결론내리지 않는다.

## 실험 조건 충실도

### EXP-002
- A: 장기 Goal 정보만 표시, 같은 Action·총 행동량 사용.
- B: 주 단위 단기 Goal만 표시, 같은 Action·총 행동량 사용.
- C: 장기 방향+주·일 Action 연결, 같은 Action·총 행동량 사용.
- 알림·기록·보상 없음·평가 시점 동일.
- If-Then은 모든 군에서 선택형으로 동일 제공하고 사용성만 탐색.

### EXP-003
- A: 기록 보존+기존 Goal 유지+일반 알림.
- B: 비판 없는 설명+유지·휴식·대체·종료.
- C: B+사용자 승인 축소·기간 변경.
- 메시지 시점·길이·알림 수·실패 정의 동일.
- 자동 변경·처벌·streak 초기화 없음.

### EXP-004
- A: 행동량·시간·메모를 요구하는 상세 기록.
- B: Completed·Partial·Skipped·Missed+선택 메모의 최소 기록.
- 목표·알림·시각 피드백·보존·기간 동일.
- 기록시간·오류·행동 일치·실제 행동·성취감을 측정.

### EXP-005
- P0/P1 기준안이 안정되기 전 구현하지 않음.
- 직접 설정·템플릿·규칙 기반·AI 모두 같은 입력·안전·수정권 사용.

## 공통 안전 수용 조건
- 실패·미기록을 성격·의지 문제로 표현하지 않음.
- 휴식·종료·삭제를 불필요하게 막지 않음.
- 강제 streak·공개·경쟁 없음.
- 위험한 건강·식단·운동 목표를 P0 템플릿에서 제외.
- 민감정보·위치·건강 데이터는 P0 필수 아님.
- 사용자가 기록·이유·목표를 수정·삭제 가능.
- 안전 사건은 평균 행동 성과로 상쇄하지 않음.

## PRD 착수 준비 체크
- 도메인 개념·관계: 완료.
- 상태·전이·금지 전이: 완료.
- Action·If-Then·Recovery 정책: 완료.
- Progress·분모·Revision 정책: 완료.
- 18개 Edge Case: 완료.
- 행동 이벤트·실험 연결: 완료.
- P0 수용 조건·P1/P2 경계: 완료.
- 남은 것: 상세 화면·문구 실험안, 기술 구조, 보안·동기화 구현, 실제 MDE·표본 수·사용자 결과.

## 변경 관리
Product Planning이 P0 경계를 변경하려면 다음을 기록한다.
- 변경 이유.
- 영향을 받는 HYP·EXP.
- 상태·Progress·실험 충실도 영향.
- 안전·자율성 영향.
- P1/P2 기능을 P0로 당길 경우 필요한 선행 검증.
