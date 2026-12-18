# 목표 도메인 모델·기간 정책

## 상태와 원칙
- 범위: 검증용 P0 프로토타입의 잠정 구현 정책.
- 효과 상태: 미검증. 이 모델은 `HYP-002`~`HYP-006`을 검증하기 위한 기준안이다.
- 기술 독립: 데이터베이스, API, 프레임워크, 구현 언어를 정하지 않는다.
- 사용자 통제: 목표·기간·행동·일정·기록은 사용자가 만들고 수정·거부·종료할 수 있다.
- 보존: 구조 변경은 과거 행동·기록을 덮어쓰지 않고 새 Revision으로 남긴다.
- 분리: 실제 행동, 예정 행동, 앱 기록, 앱 방문, 목표 상태는 서로 다른 개념이다.

## 개념 관계

```mermaid
flowchart LR
    GD[Growth Direction] -->|0..1 per Goal| G[Goal]
    GD -->|0..N| G
    G -->|1..N conceptual| A[Action]
    A -->|0..N schedules| S[Action Schedule]
    S -->|generates| O[Action Occurrence]
    A -->|ad hoc occurrence| O
    O -->|0..1 effective log| L[Action Log]
    G -->|0..N| R[Goal Revision]
    G -->|0..N| D[Recovery Decision]
    D -->|may create| R
    G --> P[Progress]
    O --> P
    L --> P
    R --> P
```

핵심 단순화:
- `Adjusted`는 Goal 상태가 아니라 `Goal Revision` 결과다.
- `Replaced`는 Goal 상태가 아니라 이전·새 Goal 또는 Action 사이의 관계다.
- `Review Needed`는 상태가 아니라 사용자 확인이 필요한 파생 플래그다.
- `Archived`는 행동 생명주기가 아니라 목록에서 숨기는 표시 속성이다.

## 1. Growth Direction

### 정의와 역할
여러 목표를 묶을 수 있는 장기적인 의미·방향. 예: “체력 회복”, “시험 준비 역량 강화”. 반드시 측정 가능하거나 종료일이 있을 필요는 없다.

### 관계
- 하나의 Growth Direction은 0개 이상의 Goal을 가질 수 있다.
- Goal은 Growth Direction 없이 독립 생성 가능하다.
- P0에서는 Goal당 최대 하나의 Growth Direction에만 연결한다.

### 필수 정보
- 사용자에게 표시할 제목.

### 선택 정보
- 설명·이유.
- 표시 순서·색상 같은 표현 메타데이터는 상세 UI 단계에서 결정.

### 생성·변경 조건
- Goal 생성 전후 언제든 사용자가 생성·연결·연결 해제 가능.
- 연결 변경은 Goal의 과거 로그·완료 조건을 바꾸지 않는다.

### 삭제·보존 정책
- 연결된 Goal이 있으면 기본 삭제 대신 보관 또는 연결 해제를 제안한다.
- 사용자 명시 삭제 시 방향 콘텐츠를 삭제하되 Goal·Action·Log는 보존한다.
- 개인정보 삭제 요청은 일반 보존 정책보다 우선한다.

### 최소 구현 범위
- 선택형 제목과 Goal 연결·해제.
- P0 실험에서는 Growth Direction 없는 Goal도 동일하게 작동.

## 2. Goal

### 정의와 역할
사용자가 달성·유지·종료 여부를 판단할 수 있는 구체적인 목표 단위. 실제 행동을 직접 나타내지 않고 하나 이상의 Action을 조직한다.

### 관계
- 선택적으로 하나의 Growth Direction에 연결.
- 개념적으로 하나 이상의 Action을 가질 수 있다.
- Goal Revision, Recovery Decision, Progress의 기준 단위다.
- P0 검증 흐름은 한 Goal에 하나의 primary Action을 사용해 실험 교란을 줄인다. 다중 Action은 모델에서 허용하되 P1 UI 후보로 둔다.

### 필수 정보
- 제목.
- 목표 운영 방식: `finite` 또는 `ongoing`.
- 시작 기준일.
- 완료 정책.
- 최소 하나의 primary Action.

### 선택 정보
- Growth Direction 연결.
- 종료 예정일.
- 설명·선택 이유.
- 후속 Goal 링크.
- 사용자 정의 단위·목표량.

### 생성·변경 조건
- Draft에서 필수 정보가 유효할 때 사용자가 Active로 시작.
- 제목·기간·완료 조건·Action 변경은 Goal Revision을 생성한다.
- 이미 지난 Occurrence와 Action Log는 변경하지 않는다.

### 삭제·보존 정책
- Draft는 로그가 없을 때 사용자가 영구 삭제 가능.
- Active 이후 일반 삭제는 Ended 또는 보관을 우선 제안한다.
- 사용자 명시 영구 삭제는 관련 개인 데이터를 제거하고 Progress를 재계산한다. 삭제를 막기 위해 보존 원칙을 강제하지 않는다.
- 구조 변경·종료만으로 과거 성취는 삭제하지 않는다.

### 최소 구현 범위
- finite·ongoing.
- 기간·완료 조건 직접 설정·수정.
- 하나의 primary Action.
- Draft, Active, Paused, Completed, Ended 생명주기.
- 보관 표시.

## 3. Action

### 정의와 역할
사용자가 실제로 수행할 수 있고 관찰·기록 가능한 행동 정의. 예: “책 10분 읽기”, “문제 5개 풀기”.

### 관계
- 하나의 Goal에 속한다.
- Action Schedule을 통해 Occurrence를 만든다.
- 예정 없이 수행한 행동도 ad hoc Occurrence로 기록할 수 있다.
- Action 교체는 기존 Action을 소급 변경하지 않고 새 Action과 replacement 관계를 만든다.

### 필수 정보
- 행동 문구: 동사 중심의 구체적 표현.
- 측정 방식: `completion`, `count`, `duration`, `quantity` 중 하나.
- primary 여부.

### 선택 정보
- 계획량과 단위.
- 장소·도구·메모.
- If-Then 계획.
- 난이도 설명은 자유 텍스트가 아니라 사용자가 이해할 수 있는 행동량으로 우선 표현.

### 생성·변경 조건
- Goal Draft 또는 Active에서 사용자가 생성.
- 미래 행동 정의 변경은 새 Action Revision 또는 Goal Revision으로 처리.
- 과거 Occurrence·Log의 Action 정의 스냅샷은 보존.

### 삭제·보존 정책
- 로그 없는 Draft Action은 삭제 가능.
- 로그가 있는 Action은 retire 후 기록을 보존하는 것이 기본.
- 사용자 영구 삭제 요청 시 관련 기록을 제거하고 집계를 재계산.

### 최소 구현 범위
- primary Action 하나.
- 네 가지 측정 방식.
- 직접 입력·검수 템플릿에서 시작 후 완전 수정 가능.
- 다중 Action 운영 UI와 복잡한 의존 관계는 P1.

## 4. Action Schedule

### 정의와 역할
Action이 언제 수행될 예정인지 정의하는 계획. 실제 행동 또는 기록이 아니다.

### 관계
- 하나의 Action에 속한다.
- 미래 Action Occurrence를 생성한다.
- Goal Pause·기간 변경·Schedule 수정은 미래 Occurrence에만 영향을 준다.

### 필수 정보
- 일정 유형: `one_time` 또는 `recurring`.
- 기준 시간대.
- 시작일.

### 선택 정보
- 예정 시각 또는 시간 창.
- 반복 요일·주기.
- 종료일.
- 하루 복수 슬롯.

### 생성·변경 조건
- Action 생성 시 또는 이후 사용자가 설정.
- 사용하지 않아도 ad hoc Action 기록 가능.
- 수정 시 효력 발생 시점 이후 Occurrence를 재생성하고 기존 과거 Occurrence는 보존.

### 삭제·보존 정책
- Schedule 제거는 미래 Occurrence를 취소하되 과거 Occurrence·Log를 삭제하지 않는다.
- Pause 기간의 Occurrence는 분모 제외 사유와 함께 취소 처리한다.

### 최소 구현 범위
- one-time.
- recurring: 선택 요일·선택 시간 또는 시간 없음.
- 시간대.
- 하루 복수 수행은 ad hoc Occurrence로 보완.
- 복잡한 월별 규칙·조건부 캘린더 연동은 P2.

## 5. Action Occurrence

### 정의와 역할
특정 시점 또는 로컬 날짜에 예정된 Action의 한 실행 기회. 계획 분모와 기록 연결의 핵심 식별 단위다.

### 관계
- Schedule이 생성하거나 사용자가 ad hoc으로 생성.
- 0개 또는 1개의 현재 유효 Action Log와 연결.
- 같은 Action이라도 날짜·슬롯이 다르면 별도 Occurrence다.

### 필수 정보
- 고유 식별자.
- Action·Goal 참조.
- occurrence 유형: `scheduled` 또는 `ad_hoc`.
- 의도된 로컬 날짜·시간대.
- 생성 당시 Action·Schedule·Goal Revision 참조.

### 선택 정보
- 시간 창.
- 계획량 스냅샷.
- 취소 사유: pause, schedule_changed, user_cancelled, technical_error.

### 생성·변경 조건
- Active Goal의 Schedule에 따라 생성.
- 사용자가 예정 없이 실제 행동을 기록할 때 ad hoc으로 생성.
- 과거 Occurrence의 예정 정보는 소급 변경하지 않는다.

### 삭제·보존 정책
- Schedule 변경은 미래 Occurrence를 취소·대체하고 삭제하지 않는다.
- 중복 생성은 idempotency 기준으로 하나만 유효하게 한다.
- 사용자 영구 삭제 요청은 연결 Log와 함께 처리한다.

### 최소 구현 범위
- scheduled·ad_hoc.
- Scheduled·Cancelled 계획 상태.
- 기한 경과 후 로그가 없으면 `Unrecorded`를 파생하며 자동 Missed로 확정하지 않는다.

## 6. Action Log

### 정의와 역할
사용자가 특정 Occurrence에 대해 실제 행동 결과를 기록한 사실. 행동 자체의 완전한 객관 증명은 아니다.

### 관계
- 하나의 Occurrence에 하나의 현재 유효 Log.
- 수정 이력은 보존하되 현재 집계에는 최신 유효 버전만 사용.
- 앱 방문 이벤트와 독립.

### 필수 정보
- outcome: `completed`, `partial`, `skipped`, `missed`.
- 사용자 기록 시각.
- 행동이 발생한 로컬 날짜·시간대.
- evidence type: 기본 `self_reported`; 실험에서만 `sample_verified` 등 구분 가능.

### 선택 정보
- 실제 수량·시간·횟수.
- 메모.
- skip·miss 이유.
- 오프라인 생성 시각·동기화 시각.

### 생성·변경 조건
- 사용자가 직접 생성.
- `missed`는 기한 경과만으로 자동 생성하지 않고 사용자 확인 또는 실험상 사전 정의된 확인 절차가 필요.
- 수정·취소 시 이전 버전을 비활성화하고 변경 이력을 남긴다.

### 삭제·보존 정책
- 사용자는 정정·삭제 가능.
- 정정은 중복 집계를 막고 Progress를 재계산.
- 삭제된 개인 내용은 제거하며 집계는 삭제 후 데이터로 갱신.
- 감사 목적 메타데이터가 필요하더라도 개인정보 삭제 권리보다 우선하지 않는다.

### 최소 구현 범위
- 네 outcome.
- 실제량 선택 입력.
- 수정·삭제·되돌리기.
- self_reported 표시.

## 7. Goal Revision

### 정의와 역할
Goal·Action·Schedule·완료 조건의 구조적 변경을 시간 순서로 보존하는 불변 변경 기록.

### 관계
- 하나의 Goal에 속한다.
- Recovery Decision 또는 일반 편집이 생성할 수 있다.
- Progress의 원래 계획·현재 계획 분모를 분리하는 기준이다.

### 필수 정보
- 변경 시각·효력 발생 시각.
- 변경 주체: user 또는 system_proposal_accepted. P0는 user만.
- 변경 유형.
- 변경 전·후의 의미 있는 필드.

### 선택 정보
- 사용자 선택 이유.
- 연결 Recovery Decision.

### 생성·변경 조건
- 기간·완료 조건·primary Action·Schedule·목표량 변경 시 생성.
- 제목 오탈자처럼 지표에 영향 없는 변경도 이력 여부를 선택할 수 있으나 P0에서는 사용자 신뢰를 위해 최근 변경을 보존한다.

### 삭제·보존 정책
- 일반적으로 수정·삭제하지 않는 이력.
- 사용자 개인정보 삭제 요청 시 식별·내용을 제거.
- Revision 삭제로 과거 Progress를 조용히 다시 쓰지 않는다.

### 최소 구현 범위
- 변경 전·후 스냅샷 또는 의미 차이.
- 원래 계획·현재 계획 기준선 식별.
- 사용자에게 최근 변경 이력 제공.

## 8. Recovery Decision

### 정의와 역할
누락·반복 중단·제약 변화 뒤 사용자가 선택한 다음 운영 방식. 효과가 검증된 처방이 아니라 `HYP-005`, `HYP-006`을 위한 제품 가설이다.

### 관계
- Goal에 속하고 선택적으로 특정 Occurrence·Log와 연결.
- 유지 선택은 Revision을 만들지 않을 수 있다.
- 축소·기간변경·대체는 Revision을 생성.
- 휴식·종료는 Goal 상태를 변경.

### 필수 정보
- 선택: maintain, reduce, reschedule, pause, replace, end.
- 선택 시각·주체.
- 적용할 다음 행동 또는 상태.

### 선택 정보
- 이유 범주·메모.
- 연결 누락 사건.

### 생성·변경 조건
- 사용자가 직접 선택·확정.
- P1 규칙 제안은 승인 전 Decision이 아니다.
- 사용자는 확정 전 취소 가능하며 확정 후에도 새 Decision으로 재변경 가능.

### 삭제·보존 정책
- 목표 변경으로 과거 Decision을 삭제하지 않는다.
- 사용자 영구 삭제 권리 보장.

### 최소 구현 범위
- 여섯 선택.
- 변경 영향 미리보기.
- 확정·취소.
- 다음 Action 확인.

## 9. Progress

### 정의와 역할
Occurrence, 최신 유효 Action Log, Revision, Goal 상태에서 계산하는 파생 결과. 독립된 사용자 입력 사실이 아니다.

### 관계
- Goal·Action·Revision별로 다시 계산 가능해야 한다.
- 원래 계획, 현재 계획, 누적 실제 행동을 별도 보기로 제공.

### 필수 정보
- 계산 기준 시점·시간대.
- 사용한 Revision 범위.
- 분모·분자·제외 사유.

### 선택 정보
- 표시 기간.
- 행동 단위별 누적량.
- 실험용 근거 유형 분리.

### 생성·변경 조건
- 로그·스케줄·Revision·상태 변경 뒤 재계산.
- 집계 캐시를 사용하더라도 원자료에서 재현 가능해야 한다.

### 삭제·보존 정책
- Progress 표시값을 직접 수정하지 않는다.
- 원자료 정정·삭제 후 재계산.
- 과거 Revision 기준 결과를 현재 목표율로 덮어쓰지 않는다.

### 최소 구현 범위
- 원래 계획 실행률.
- 현재 계획 실행률.
- 누적 실천 횟수·동일 단위 행동량.
- 목표 완료·부분 진척.
- 현재 계획에서는 Pause·Revision 구간을 반영하고 Unrecorded를 별도 표시. 원래 계획 분모는 초기 Revision 기준으로 동결.

## Goal 구조 정책

### 장기 방향 없는 단기 Goal
- 허용한다.
- Growth Direction은 선택 정보이며 단기 Goal을 열등하게 취급하지 않는다.
- 기간 프리셋 3·7·14·30일을 제공할 경우 편의 선택지일 뿐 최적 기간으로 표시하지 않는다.

### 하나의 Growth Direction에 여러 Goal
- 허용한다.
- P0 프로토타입은 여러 Goal 동시 대시보드를 구현하지 않아도 된다.
- Goal별 Progress·상태는 독립이다.

### 하나의 Goal에 여러 Action
- 도메인상 허용한다.
- P0 검증 흐름은 하나의 primary Action을 필수로 하고 추가 Action UI는 제외한다.
- 다중 Action 완료 정책은 P1에서 검토한다.

### 종료일 없는 Goal
- `ongoing` Goal로 허용한다.
- 자동 완료되지 않으며 사용자가 Completed 또는 Ended를 선택.
- Progress는 고정 전체 기간이 아니라 선택 기간·Revision 구간으로 표시.

### 기간형과 반복형 차이
- `finite`: 완료 기준이 있고 선택적으로 종료 예정일이 있음.
- `ongoing`: 반복 행동을 운영하며 자동 완료 기준이 필수 아님.
- 반복 Action은 finite·ongoing Goal 모두에 연결 가능.
- 종료일 도달은 자동 Completed가 아니라 Review Needed 파생 플래그를 만든다.

## 측정 방식
| 방식 | 계획값 | 실제값 | 완료 판단 |
|---|---|---|---|
| completion | 수행 여부 | completed/partial | completed만 완전 수행, partial은 실행으로만 집계 |
| count | 목표 횟수 | 실제 횟수 | 실제 횟수가 목표 이상일 때 해당 Action 기준 충족 |
| duration | 목표 시간 | 실제 시간 | 같은 시간 단위 합계로 판단 |
| quantity | 목표 수량·단위 | 실제 수량·단위 | 같은 단위에서만 합산 |

- 서로 다른 단위를 임의 환산·합산하지 않는다.
- Partial에 임의의 0.5 가중치를 부여하지 않는다.
- 실제량이 없는 Partial은 실천 횟수에는 포함되지만 누적 행동량에는 포함하지 않는다.

## 완료 정책

### P0 지원
- `target_occurrence_count`: completed Occurrence 수가 목표 횟수 이상.
- `target_measure`: 동일 단위 누적 실제량이 목표량 이상.
- `manual_completion`: 사용자가 결과 달성을 직접 확인.
- ongoing Goal의 사용자 직접 완료·종료.

### 원칙
- 종료일 도달만으로 Completed 처리하지 않는다.
- Partial·Skipped·Missed·Unrecorded를 Completed로 계산하지 않는다.
- 사용자가 완료를 취소하면 Active로 되돌리고 완료 이벤트·정정 이력을 보존.

## 기간·일정 변경 정책
- 사용자가 언제든 미래 기간·Schedule을 변경할 수 있다.
- 과거 Occurrence·Log·원래 계획 기준선은 변하지 않는다.
- 변경 시 새 Goal Revision을 생성하고 현재 계획 계산은 효력 발생 이후 새 분모를 사용한다.
- 종료일 연장은 과거 Missed를 자동 제거하지 않는다.
- 종료일 단축은 새 종료일 이후 미래 Occurrence를 취소하지만 과거 기록은 보존한다.

## 목표 종료 후 연결
- Completed·Ended Goal에서 새 Goal 생성 가능.
- 관계 유형 후보: continue, advance, replace, repeat.
- 새 Goal은 별도 상태·기간·Progress를 갖고 이전 성취를 복사 집계하지 않는다.
- 이전 Goal은 읽기 가능하고 후속 Goal 링크만 제공.
- P0에서는 “이 목표를 바탕으로 새 목표 만들기”와 관계 저장까지만 지원 가능.

## P0에서 제외할 복잡성
- Goal 간 선후행 의존성·가중치.
- 다중 Action의 복합 AND/OR 완료 공식.
- 자동 목표 분해·난이도 추정.
- 다른 단위 간 환산.
- 캘린더 예외 규칙의 전체 지원.
- 팀·공동 목표·공개 순위.
- AI 기반 Goal·Action 생성.
