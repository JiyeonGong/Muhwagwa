# 프로젝트 구조·라우팅·UI 계약

## 프로젝트 생성 위치
- 앱 위치: 프로젝트 루트의 `mobile/`.
- 이유: 문서 디렉터리와 package/build 산출물을 분리하고 하나의 root Git 저장소에서 추적.
- Expo Router route root: `mobile/src/app/`.
- native `ios/`, `android/`: 생성하지 않고 managed Expo로 시작.
- web: P0 검증 대상이 아니며 dependency도 설치하지 않음.

## 목표 디렉터리 구조

필요한 기능이 생길 때만 생성하며 빈 계층을 미리 채우지 않는다.

```text
/
├── research/
├── strategy/
├── behavior/
├── product/
├── architecture/
└── mobile/
    ├── src/
    │   ├── app/
    │   │   ├── _layout.tsx
    │   │   ├── index.tsx
    │   │   ├── (onboarding)/
    │   │   │   └── index.tsx
    │   │   ├── (tabs)/
    │   │   │   ├── _layout.tsx
    │   │   │   ├── today.tsx
    │   │   │   ├── goals/
    │   │   │   │   └── index.tsx
    │   │   │   └── settings.tsx
    │   │   ├── goals/
    │   │   │   ├── new.tsx
    │   │   │   └── [goalId]/
    │   │   │       ├── index.tsx
    │   │   │       ├── edit.tsx
    │   │   │       └── history.tsx
    │   │   ├── occurrences/
    │   │   │   └── [occurrenceId]/log.tsx
    │   │   └── recovery/
    │   │       └── [goalId].tsx
    │   ├── domain/
    │   │   ├── model.ts
    │   │   ├── goal-transitions.ts
    │   │   ├── occurrence-policy.ts
    │   │   ├── progress.ts
    │   │   ├── recovery-policy.ts
    │   │   └── time-policy.ts
    │   ├── application/
    │   │   ├── ports/
    │   │   ├── commands/
    │   │   ├── queries/
    │   │   └── app-services.ts
    │   ├── data/
    │   │   ├── database/
    │   │   │   ├── open-database.ts
    │   │   │   ├── migrations.ts
    │   │   │   └── transaction-runner.ts
    │   │   ├── repositories/
    │   │   ├── events/
    │   │   └── export/
    │   ├── features/
    │   │   ├── onboarding/
    │   │   ├── today/
    │   │   ├── goals/
    │   │   ├── logging/
    │   │   ├── recovery/
    │   │   ├── progress/
    │   │   └── settings/
    │   ├── components/
    │   │   ├── primitives/
    │   │   └── feedback/
    │   ├── providers/
    │   ├── theme/
    │   │   └── tokens.ts
    │   └── utils/
    ├── tests/
    │   ├── domain/
    │   ├── application/
    │   ├── components/
    │   ├── fixtures/
    │   └── integration/
    ├── app.json
    ├── package.json
    ├── tsconfig.json
    └── jest.config.js
```

## 구조 규칙
- `src/app` route는 feature screen을 조합하고 비즈니스 로직을 직접 갖지 않는다.
- `src/features`는 screen/view model·feature UI만 포함.
- `src/domain`은 Expo·React·SQLite import 금지.
- `src/application`은 ports와 domain만 import.
- `src/data`는 application port를 구현.
- 공통 컴포넌트는 두 feature 이상에서 실제 사용될 때만 추출.
- barrel export는 순환 의존을 만들지 않는 작은 경계에만 사용.
- 파일 하나당 class 강제 금지; 관련 pure types·functions를 응집해 둔다.

## Provider 구성

`src/app/_layout.tsx`가 최소 Provider를 조립한다.

1. DatabaseProvider: DB open·migration 완료 전 loading/recovery state.
2. AppServicesProvider: repositories, commands, queries, clock, ID, event exporter.
3. ConsentProvider: research consent와 event policy.
4. ChangeBusProvider: query invalidation topics.
5. ThemeProvider 후보: 디자인 토큰 접근. UI framework는 도입하지 않음.

Provider 안에서 domain entity를 global state로 복제하지 않는다.

## 라우팅·SCREEN 매핑

| Route | SCREEN | 주요 Query | 주요 Command | REQ |
|---|---|---|---|---|
| `/(onboarding)` | `SCREEN-001` | GetConsentState | UpdateConsent, CompleteOnboarding | `REQ-010`, `REQ-011` |
| `/(tabs)/today` | `SCREEN-002` | GetTodayOccurrences | CreateAdHocOccurrence | `REQ-003`~`REQ-007` |
| `/(tabs)/goals` | `SCREEN-003` | ListGoals | ArchiveGoal, ResumeGoal | `REQ-001`, `REQ-002`, `REQ-006` |
| `/goals/new` | `SCREEN-004` | ListDirections | CreateGoalDraft, ActivateGoal | `REQ-001`~`REQ-004` |
| `/goals/[goalId]/edit` | `SCREEN-004` | GetGoalEditModel | ReviseGoal | `REQ-001`~`REQ-004`, `REQ-008` |
| `/goals/[goalId]` | `SCREEN-005` | GetGoalDetail, CalculateGoalProgress | TransitionGoal | `REQ-001`~`REQ-010` |
| `/occurrences/[occurrenceId]/log` | `SCREEN-006` | GetOccurrenceLogModel | SaveActionLog, CorrectActionLog, DeleteActionLog | `REQ-003`, `REQ-005`, `REQ-007`, `REQ-010` |
| `/recovery/[goalId]` | `SCREEN-007` | GetRecoveryPreviewModel | ConfirmRecovery | `REQ-006`~`REQ-010` |
| `/goals/[goalId]/history` | `SCREEN-008` | GetGoalHistory | 없음; Log route로 이동 | `REQ-005`, `REQ-006`, `REQ-008`~`REQ-010` |
| `/(tabs)/settings` | `SCREEN-009` | GetSettings, GetExportState | UpdateTimezone, UpdateConsent, DeleteAllData, ExportPilotData | `REQ-006`, `REQ-009`~`REQ-011` |

`SCREEN-006`은 Router modal presentation 후보이며 플랫폼·접근성에 문제가 있으면 inline sheet 대신 full screen으로 유지한다.

## 화면 데이터 계약

### SCREEN-001 온보딩·동의
- Data: onboarding status, consent state/version, privacy summary.
- Actions: consent grant/deny, continue.
- Loading: settings DB query.
- Empty: 신규 설치 기본 상태.
- Error: consent 저장 실패, retry; Goal 핵심 사용 차단 금지.
- Events: participant_consented 등 기존 `EXP-001` 이름 재사용.

### SCREEN-002 홈·오늘
- Data: today local date/timezone, Active Goal의 Scheduled·Unrecorded Occurrence, Paused Goal summary.
- Actions: log, ad hoc, edit today Action, open Goal, resume.
- Loading: today query.
- Empty: no Goal 또는 no occurrence를 구분.
- Error: DB query failure, timezone issue, event upload failure를 분리.
- Commands 후 invalidation: today, goal detail, progress.

### SCREEN-003 Goal 목록
- Data: Goal ID/title/state/direction/next action/archive.
- Actions: create, filter, open, archive, resume.
- Loading: list query.
- Empty: no Goal.
- Error: DB query/mapping error.

### SCREEN-004 Goal 생성·수정
- Data: Draft/Edit model, directions, completion policy, Action, Schedule, If-Then, Recovery change context.
- Actions: save Draft, activate, revise, cancel.
- Local state: unsaved form only.
- Error: field validation, safety restriction, transaction failure; input 유지.
- Success: route back to today/detail after commit.

### SCREEN-005 Goal 상세
- Data: Goal aggregate, Progress view, recent history, Review Needed flags.
- Actions: edit, log, transition, recovery, archive, history.
- Loading: goal detail+progress query.
- Empty: no logs/schedule; not missing Goal.
- Error: missing goal route, progress calculation, transaction feedback.

### SCREEN-006 기록
- Data: Occurrence snapshot, current effective log, measurement metadata.
- Actions: outcome save, correct, delete, cancel.
- Local state: form value·conflict state.
- Error: duplicate is idempotent success; conflicting version requires refresh/confirm.

### SCREEN-007 Recovery
- Data: current Goal/Action/Schedule, option list/experiment arm, preview result.
- Actions: choose, edit, preview, confirm, cancel.
- Loading: preview model.
- Error: invalid change, stale revision, safety restriction, transaction rollback.
- Success: next Action/detail route.

### SCREEN-008 이력
- Data: revisions, decisions, transitions, log versions, separated cumulative amounts.
- Actions: filter, open log correction, related Goal.
- Empty: initial activation only.
- Error: query failure is not shown as empty.

### SCREEN-009 설정·데이터
- Data: timezone, consent, export queue, archived count, app/schema/event versions.
- Actions: timezone change, consent withdraw, export, delete all, archived list.
- Error: deletion/export/timezone failures with retry and no false success.

## 내비게이션 구조
- Root Stack: onboarding group, tabs group, goal/editor/detail/history, log modal, recovery.
- Tabs: Today, Goals, Settings. 탭 수와 이름은 UX 검증 전 후보.
- Goal 생성·Recovery는 deep link보다 내부 route 우선; scheme은 Router 설정 요구로만 구성.
- 삭제·종료·Recovery confirm 후 예측 가능한 이전 화면 또는 Goal detail로 이동.
- invalid/missing ID는 safe not-found state로 처리.

## 공통 UI 컴포넌트 경계

### Primitives 후보
- AppText, Button, TextField, SelectField, DateField, ErrorText.
- 디자인 토큰과 접근성 속성만 담당, domain 의미 없음.

### Feedback 후보
- LoadingState, EmptyState, ErrorState, OfflineBanner, UnsyncedEventNotice.

### Domain-aware shared 후보
- GoalStateLabel.
- ActionOutcomePicker.
- ProgressMetricCard.
- RevisionImpactSummary.
- RecoveryOptionList.

두 화면 이상에서 실제 재사용되기 전 범용화하지 않는다.

## 테마·디자인 토큰
- 위치: `src/theme/tokens.ts`.
- 범위: spacing, radius, type scale, semantic colors, minimum touch target.
- 상태 색상은 텍스트·아이콘 레이블과 함께 사용.
- 브랜드 색·폰트·일러스트는 UX/UI 단계에서 교체 가능.
- feature/domain은 raw 브랜드 color를 import하지 않고 semantic token만 사용.

## 로딩·빈·오류 상태 계약
- Loading은 DB migration, query, transaction, export를 구분.
- Empty는 “Goal 없음”, “오늘 예정 없음”, “기록 없음”, “이력 없음”을 구분.
- Error는 입력을 지우지 않고 retry/cancel 경로 제공.
- analytics upload failure는 domain save success를 뒤집지 않음.
- migration failure는 write를 차단하고 recovery/export 상태 제공.
- Unrecorded는 Error가 아님.

## 접근성 계약
- 모든 interactive element에 role·label·state.
- state·outcome을 color만으로 구분 금지.
- dynamic type에서 핵심 CTA·오류가 잘리지 않음.
- 키보드·보조 입력의 focus 순서.
- modal open/close focus 복귀.
- Progress는 기준 기간·분자·분모를 접근 가능한 설명으로 제공.
- Recovery 문구는 실패 낙인·강압 없음.

## 초기 생성 원칙
Milestone 0에서 전체 목표 구조를 빈 폴더로 생성하지 않는다.
- 먼저 src/app, domain, data/database, application/ports, providers, tests/domain, tests/integration만 생성.
- Milestone 1부터 실제 feature 디렉터리를 추가.
- 사용되지 않는 service/repository interface를 미리 생성하지 않는다.

## 관련 요구사항
- SCREEN 9개 모두 route·query·command·REQ에 연결.
- `TASK-001`, `TASK-006`~`TASK-012`, `TASK-017`, `TASK-020`~`TASK-026` 구현 입력.
- `NFR-007` 접근성과 `NFR-009` 오류 복구 직접 지원.
