# 핵심 사용자 플로우·화면 요구사항

## 공통 원칙
- 화면은 기능 단위이며 최종 UI·레이아웃·브랜드를 확정하지 않는다.
- 사용자가 취소·뒤로가기·수정·삭제할 수 있어야 한다.
- Unrecorded, Missed, Paused, Ended를 서로 다른 의미로 표시한다.
- 상태 전환 전 영향을 보여주고 확정 전에는 저장 데이터를 변경하지 않는다.
- 모든 Flow의 실험 이벤트는 `REQ-011`을 따른다.

## Flow A. 최초 이용·Goal 생성

### 정상 경로
1. `SCREEN-001`에서 검증용 MVP 범위·데이터·안전 안내를 확인한다.
2. 사용자는 연구 이벤트 동의 여부를 선택한다. 동의하지 않아도 핵심 Goal 흐름을 사용할 수 있다.
3. `SCREEN-004`에서 Direction을 건너뛰거나 생성한다.
4. Goal 제목, finite/ongoing, 기간·완료 정책을 입력한다.
5. primary Action, 측정 방식, one-time/recurring Schedule을 입력한다.
6. 선택적으로 If-Then을 추가한다.
7. 요약을 확인하고 Goal을 Active로 시작한다.
8. `SCREEN-002`에서 첫 예정 Action을 확인한다.

### 사용자 입력
- Direction, Goal, 기간, 완료 정책, Action, 계획량·단위, Schedule, timezone, 선택 If-Then.

### 시스템 처리·저장
- Direction 선택 저장(`REQ-001`).
- Draft Goal·Action·Schedule 저장(`REQ-002`, `REQ-003`).
- initial Goal Revision과 future Occurrence 생성.
- Draft→Active 상태 이력 저장(`REQ-006`).
- 이벤트: goal_draft_started, goal_created, goal_activated.

### 성공 조건
- 유효한 Active Goal과 primary Action이 존재하고 첫 Occurrence가 표시되거나 ad hoc 시작이 가능하다.

### 예외 경로
- 필수 입력 누락: Draft 유지, 누락 필드 표시.
- 종료일<시작일: 활성화 차단.
- If-Then 건너뜀: 정상 활성화.
- 저장 실패: Draft 입력을 유지하고 재시도.
- 안전 범위 목표: 활성화 중단·범위 안내.

### 관련
- Screens: `SCREEN-001`, `SCREEN-004`, `SCREEN-002`.
- REQ: `REQ-001`~`REQ-004`, `REQ-006`, `REQ-010`, `REQ-011`.

## Flow B. 오늘의 Action 확인

### 정상 경로
1. 사용자가 `SCREEN-002`에 진입한다.
2. Active Goal의 오늘 Scheduled Occurrence를 확인한다.
3. Action 문구·계획량·시간·Goal 방향을 확인한다.
4. 기록을 시작하거나 오늘 Action을 수정하거나 ad hoc 행동을 추가한다.

### 사용자 입력
- 없음 또는 Action 편집·ad hoc 시작 선택.

### 시스템 처리·저장
- 로컬 날짜·timezone 기준 오늘 Occurrence 조회.
- Cancelled·Paused Goal Occurrence 제외.
- today_action_viewed 이벤트.

### 성공 조건
- 오늘 수행할 Action 또는 “예정 없음” 상태가 정확하게 표시된다.

### 예외 경로
- 오늘 예정 없음: ad hoc 기록·Goal 상세 진입 제공.
- Paused Goal만 있음: 쉬는 중 표시와 Resume 진입.
- timezone 변경: 미래 일정 변환 확인.
- 오프라인: 로컬 저장 데이터로 표시.

### 관련
- Screens: `SCREEN-002`, `SCREEN-004`, `SCREEN-006`.
- REQ: `REQ-003`, `REQ-004`, `REQ-006`, `REQ-010`.

## Flow C. 행동 완료·부분 실행 기록

### 정상 경로
1. `SCREEN-002` 또는 `SCREEN-005`에서 Occurrence 기록을 선택한다.
2. `SCREEN-006`에서 Completed 또는 Partial을 선택한다.
3. 측정 방식에 따라 실제량을 선택 입력한다.
4. 행동일을 확인하고 저장한다.
5. 저장 결과와 갱신된 누적 행동을 확인한다.

### 사용자 입력
- outcome, 실제량·단위, 선택 메모, 행동 시각.

### 시스템 처리·저장
- 최신 유효 Action Log 생성(`REQ-005`).
- evidence_type=self_reported.
- `REQ-009` Progress 재계산.
- action_logged 이벤트.

### 성공 조건
- 하나의 Occurrence에 유효 Log 하나가 저장되고 Progress에 한 번 반영된다.

### 예외 경로
- 동일 저장 재전송: 중복 생성 없이 기존 성공 반환.
- 실제량 없는 Partial: 횟수만 집계, 행동량 제외.
- 예정 없음: ad hoc Occurrence 생성 후 기록.
- 오프라인: 로컬 저장·전송 큐.
- 저장 실패: 입력 보존·재시도.

### 관련
- Screens: `SCREEN-002`, `SCREEN-006`, `SCREEN-005`.
- REQ: `REQ-003`, `REQ-005`, `REQ-009`~`REQ-011`.

## Flow D. Log 취소·수정

### 정상 경로
1. `SCREEN-005` 또는 `SCREEN-008`에서 기록을 선택한다.
2. `SCREEN-006`에서 outcome·실제량·행동일을 수정하거나 삭제한다.
3. 변경 영향을 확인하고 저장한다.
4. 최신 Log와 재계산 Progress를 확인한다.

### 사용자 입력
- 새 outcome·실제량 또는 삭제 확인.

### 시스템 처리·저장
- 기존 Log version을 superseded 또는 deleted 처리.
- 새 유효 version 저장 또는 Unrecorded 파생.
- Goal 완료 상태 영향 시 Review Needed 표시.
- action_log_corrected 또는 action_log_deleted 이벤트.

### 성공 조건
- 최신 유효 결과만 집계되고 이전 값이 중복되지 않는다.

### 예외 경로
- Completed 삭제로 Goal 완료 조건 미충족: 상태 자동 변경 없이 재검토 요청.
- 오프라인 충돌: 조용한 덮어쓰기 금지, 재확인.
- 삭제 실패: 기존 데이터 유지·재시도.

### 관련
- Screens: `SCREEN-005`, `SCREEN-006`, `SCREEN-008`.
- REQ: `REQ-005`, `REQ-009`, `REQ-010`.

## Flow E. Goal 상세·Progress 확인

### 정상 경로
1. `SCREEN-003` 또는 `SCREEN-002`에서 Goal을 선택한다.
2. `SCREEN-005`에서 Goal state·Action·Schedule을 확인한다.
3. 원래 계획, 최근 Revision 이후 현재 계획, Recording Coverage, 누적 행동을 구분해 확인한다.
4. 기록·Revision 이력 또는 Goal 편집·Recovery로 이동한다.

### 사용자 입력
- 보고 기간 선택, 상세 항목 선택.

### 시스템 처리·저장
- `REQ-009` 계산 정책으로 Progress 산출.
- 표시 기준 Revision·기간 저장은 선택; 계산 원자료 변경 없음.
- history_viewed 이벤트.

### 성공 조건
- 분자·분모·Revision 기준이 일관되고 서로 다른 단위를 합산하지 않는다.

### 예외 경로
- Recording Coverage 낮음: 실행률 불확실 표시.
- Goal Revision 있음: 원래·현재 기준을 혼합하지 않음.
- Paused·Ended·Completed: 상태별 Progress와 다음 선택 표시.
- 계산 실패: 마지막 계산값을 성공으로 가장하지 않고 재시도·오류 표시.

### 관련
- Screens: `SCREEN-003`, `SCREEN-005`, `SCREEN-008`.
- REQ: `REQ-006`, `REQ-009`, `REQ-010`.

## Flow F. 미실천·미기록 확인

### 정상 경로
1. past-due Occurrence에 Log가 없으면 `SCREEN-002` 또는 `SCREEN-005`에 “기록 없음”을 표시한다.
2. 사용자가 확인을 선택하면 `SCREEN-006`에서 Completed·Partial·Skipped·Missed 또는 나중 기록을 선택한다.
3. 필요하면 `SCREEN-007` Recovery로 이동한다.

### 사용자 입력
- 실제 결과 분류 또는 기록 보류·계획 조정.

### 시스템 처리·저장
- 자동 Missed 생성 없음.
- 선택한 경우 Log 저장, 기술오류면 Occurrence 취소.
- miss_review_prompted, miss_classified 이벤트.

### 성공 조건
- Unrecorded와 confirmed nonexecution이 분리되며 Goal 상태·성취가 자동 초기화되지 않는다.

### 예외 경로
- 앱 미방문: 분류를 추정하지 않음.
- 기술오류: Missed 대신 Cancelled(technical_error).
- Pause 전 과거 Unrecorded: 소급 취소하지 않음.
- 뒤늦은 행동: 행동일·기록일 분리.

### 관련
- Screens: `SCREEN-002`, `SCREEN-006`, `SCREEN-007`.
- REQ: `REQ-005`, `REQ-007`, `REQ-008`, `REQ-010`.

## Flow G. 유지·축소·일정 변경·휴식·대체·종료

### 정상 경로
1. 사용자가 `SCREEN-005` 또는 Flow F에서 `SCREEN-007`에 진입한다.
2. 여섯 옵션을 직접 보거나 실험 조건의 2단계 구조로 탐색한다.
3. 옵션별 변경값을 입력한다.
4. 영향 미리보기에서 미래 일정·완료 조건·기록 보존을 확인한다.
5. 확정하거나 취소한다.
6. 확정 후 다음 Action·Goal state를 확인한다.

### 사용자 입력
- Recovery option, 새 행동량·기간·일정·대체 Action, 선택 이유.

### 시스템 처리·저장
- Recovery Decision 저장.
- reduce·reschedule·replace: Goal Revision.
- pause·end: Goal state 변경.
- maintain: 구조 변경 없음.
- 미래 Occurrence 취소·생성.

### 성공 조건
- 확정 전 데이터가 바뀌지 않고 확정 뒤 과거 기록과 원래 계획 기준이 유지된다.

### 예외 경로
- 새 목표량<누적량: 자동 완료 금지, 완료 여부 재확인.
- 종료일이 과거: 수정 요청.
- 다른 단위 Action 대체: 완료 조건 새로 확인.
- 안전하지 않은 maintain: 범위 제한·종료 안내.
- 저장 실패: 원상태 유지.

### 관련
- Screens: `SCREEN-007`, `SCREEN-004`, `SCREEN-005`.
- REQ: `REQ-006`~`REQ-010`.

## Flow H. Pause 후 Resume

### 정상 경로
1. `SCREEN-003` 또는 `SCREEN-005`에서 Paused Goal을 선택한다.
2. Resume을 선택하고 Schedule·다음 Action을 확인한다.
3. Active 전환을 확정한다.
4. `SCREEN-002`에서 새 future Occurrence를 확인한다.
5. 실제 Positive Log가 생기면 Retry 조건을 평가한다.

### 사용자 입력
- 재개일, 필요 시 Schedule·Action 수정.

### 시스템 처리·저장
- Paused→Active 상태 이력·Revision 저장.
- 재개일 이후 Occurrence 생성.
- goal_resumed 이벤트; Retry 이벤트는 생성하지 않음.

### 성공 조건
- Pause 기간은 current denominator에서 제외되고 과거 기록은 유지된다.

### 예외 경로
- 자동 Pause 종료 금지.
- 과거 Unrecorded 소급 취소 금지.
- Resume 뒤 실제 행동 없음: Retry로 집계하지 않음.
- Schedule 충돌: 확정 전 수정.

### 관련
- Screens: `SCREEN-003`, `SCREEN-005`, `SCREEN-004`, `SCREEN-002`.
- REQ: `REQ-003`, `REQ-006`, `REQ-009`, `REQ-010`.

## Flow I. 누적 성취·Goal 변경 이력

### 정상 경로
1. `SCREEN-005`에서 이력을 선택해 `SCREEN-008`에 진입한다.
2. Goal Revision, Recovery Decision, 상태 변경, Action Log를 시간순으로 확인한다.
3. 원래·현재 계획과 Action별 누적량을 구분한다.
4. 잘못된 기록을 선택해 Flow D로 이동한다.

### 사용자 입력
- 필터·기록 선택·정정 진입.

### 시스템 처리·저장
- 이력 원자료 조회; 표시만으로 데이터 변경 없음.
- 서로 다른 Action·단위의 누적량 분리.

### 성공 조건
- Goal 변경 전후 기록을 잃지 않고 현재 유효 결과와 변경 이력을 구분한다.

### 예외 경로
- 삭제된 사용자 데이터: 복원 불가 표시, 집계 재계산.
- 보관 Goal: 읽기 가능.
- 이력 없음: Goal 시작 정보만 표시.
- 데이터 조회 오류: 빈 상태로 가장하지 않고 오류·재시도.

### 관련
- Screens: `SCREEN-005`, `SCREEN-008`, `SCREEN-006`.
- REQ: `REQ-005`, `REQ-006`, `REQ-008`~`REQ-010`.

## 화면 목록

## SCREEN-001 온보딩·동의
- 목적: MVP 범위·안전·데이터·연구 이벤트 동의를 안내.
- 진입 조건: 첫 실행 또는 동의 버전 변경.
- 주요 표시: 제품 목적, 미지원 범위, 연구 이벤트 선택, 개인정보·삭제권.
- 핵심 행동: 계속, 연구 동의/거부, 정책 확인.
- 필요한 상태: onboarding incomplete/complete, consent absent/granted/withdrawn.
- 빈 상태: 해당 없음.
- 오류 상태: 동의 저장 실패 시 재시도; 핵심 기능 진입을 불필요하게 차단하지 않음.
- 관련 REQ: `REQ-010`, `REQ-011`.

## SCREEN-002 홈·오늘의 행동
- 목적: 오늘 Scheduled·Unrecorded Action과 빠른 기록·ad hoc 시작 제공.
- 진입 조건: 온보딩 완료.
- 주요 표시: Active Goal, 오늘 Action, 상태, Paused 안내, 기록 없음 확인.
- 핵심 행동: 기록, Action 수정, ad hoc 추가, Goal 상세, Resume.
- 필요한 상태: loading, active occurrences, no occurrence, paused only, unrecorded, offline.
- 빈 상태: Goal 없음→Goal 생성 CTA; 오늘 일정 없음→ad hoc·Goal 목록.
- 오류 상태: 로컬 조회 실패·시간대 충돌·이벤트 업로드 실패를 구분.
- 관련 REQ: `REQ-002`~`REQ-007`, `REQ-010`, `REQ-011`.

## SCREEN-003 Goal 목록
- 목적: Active·Paused·Completed·Ended·보관 Goal 탐색.
- 진입 조건: 온보딩 완료.
- 주요 표시: 제목, state, Direction, 다음 Action 또는 마지막 상태.
- 핵심 행동: Goal 선택, 새 Goal, 필터, 보관 보기, Resume.
- 필요한 상태: loading, grouped list, archived filter.
- 빈 상태: Goal 생성 안내.
- 오류 상태: 조회 실패·손상 데이터 복구 안내.
- 관련 REQ: `REQ-001`, `REQ-002`, `REQ-006`, `REQ-010`.

## SCREEN-004 Goal 생성·수정
- 목적: Direction·Goal·Action·Schedule·If-Then·Recovery 변경값 입력.
- 진입 조건: 새 Goal, 기존 Goal 편집, Recovery 상세 변경.
- 주요 표시: Goal type, 기간, 완료 정책, Action 측정, Schedule, If-Then, 영향 요약.
- 핵심 행동: 저장 Draft, 활성화, 수정 확정, 취소.
- 필요한 상태: create/edit/recovery-edit, validation error, saving, saved.
- 빈 상태: 직접 입력·검수 템플릿 선택.
- 오류 상태: 필수값·단위·기간 오류, 저장 실패, 안전 범위 차단.
- 관련 REQ: `REQ-001`~`REQ-004`, `REQ-008`, `REQ-010`.

## SCREEN-005 Goal 상세
- 목적: Goal state·Action·Schedule·Progress·다음 결정의 중심 화면.
- 진입 조건: Goal 선택.
- 주요 표시: Direction, state, original/current Progress, coverage, cumulative actions, recent history.
- 핵심 행동: 편집, 기록, Pause/Resume, Complete/End, Recovery, 이력, 보관.
- 필요한 상태: Draft/Active/Paused/Completed/Ended, Review Needed, archived.
- 빈 상태: 기록 없음·Schedule 없음에 맞는 다음 행동.
- 오류 상태: Progress 계산 실패·데이터 참조 오류·저장 실패.
- 관련 REQ: `REQ-001`~`REQ-010`.

## SCREEN-006 Action 기록 패널
- 목적: Occurrence 결과 기록·정정·삭제.
- 진입 조건: Scheduled·Unrecorded·기존 Log·ad hoc 기록 선택.
- 주요 표시: Action, 행동일, outcome, 계획량, 실제량, evidence type 안내.
- 핵심 행동: Completed/Partial/Skipped/Missed 저장, 수정, 삭제, 취소.
- 필요한 상태: create/edit/delete-confirm, offline queued, conflict.
- 빈 상태: ad hoc의 경우 Action 선택 또는 현재 primary Action 자동 선택.
- 오류 상태: 중복·단위·시간 오류, 저장 실패, 충돌 재확인.
- 관련 REQ: `REQ-003`, `REQ-005`, `REQ-007`, `REQ-009`~`REQ-011`.

## SCREEN-007 Recovery·재시작
- 목적: 여섯 Recovery option, 영향 미리보기, 확정·취소.
- 진입 조건: 사용자 직접 계획 조정 또는 Unrecorded/Missed 확인 뒤 진입.
- 주요 표시: 기존 성취 보존, option, 변경 영향, 다음 Action.
- 핵심 행동: maintain/reduce/reschedule/pause/replace/end 선택·편집·확정.
- 필요한 상태: option-list 또는 2-step experiment, edit, preview, saving, success.
- 빈 상태: 해당 없음; 선택 없이 취소 가능.
- 오류 상태: 잘못된 기간·단위·Schedule, 안전 제한, 저장 실패 원복.
- 관련 REQ: `REQ-006`~`REQ-011`.

## SCREEN-008 누적 성취·기록 이력
- 목적: Revision·Recovery·state·Log와 원래/현재 Progress 확인.
- 진입 조건: Goal 상세 또는 보관 Goal.
- 주요 표시: 시간순 이력, 누적 횟수·행동량, 변경 전·후, 삭제·정정 상태.
- 핵심 행동: 필터, Log 정정, Revision 상세, 후속 Goal 이동.
- 필요한 상태: history, no history, filtered, archived goal.
- 빈 상태: Goal 시작 이력만 표시.
- 오류 상태: 조회 실패를 빈 이력으로 표시하지 않고 재시도.
- 관련 REQ: `REQ-005`, `REQ-006`, `REQ-008`~`REQ-010`.

## SCREEN-009 최소 설정·데이터 관리
- 목적: timezone, 연구 동의, 데이터 조회·삭제, 보관 Goal 접근.
- 진입 조건: 온보딩 완료.
- 주요 표시: timezone, consent, local/cloud 지원 범위, 삭제 영향, 앱 버전·이벤트 버전.
- 핵심 행동: timezone 변경, 동의 철회, 전체 데이터 삭제 요청, 보관 목록.
- 필요한 상태: default, editing, deletion-confirm, deletion-progress, deletion-failed.
- 빈 상태: 해당 없음.
- 오류 상태: 삭제·timezone 저장 실패, 이벤트 전송 상태 안내.
- 관련 REQ: `REQ-006`, `REQ-009`~`REQ-011`.

## 화면 통합 가능성
- `SCREEN-006`은 `SCREEN-002`·`SCREEN-005`의 모달/바텀시트로 구현 가능.
- `SCREEN-007`은 복구 옵션과 변경 편집을 `SCREEN-004`와 결합 가능하나 실험 arm과 이벤트를 구분해야 함.
- `SCREEN-008`은 `SCREEN-005`의 탭으로 통합 가능.
- 통합 여부와 내비게이션 패턴은 UX/UI Design에서 결정하되 SCREEN ID와 REQ 추적은 유지한다.
