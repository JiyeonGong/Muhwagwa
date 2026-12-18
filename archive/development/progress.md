# Development 진행 상태

## 현재 상태
- Phase/Milestone: Phase 07 / Development Milestone 0.
- 상태: `complete`.
- 실행 경로: `mobile/`.
- Git: 루트 저장소 초기화, commit·remote·push 없음.
- 실제 코드: Milestone 0 기반만 구현.
- Milestone 1~3: 미실행.
- 기존 `research/`, `strategy/`, `behavior/`, `product/`, `architecture/`: 수정 없음.

## TASK 상태

### 완료
- `TASK-001`: Expo Router 앱 셸·SCREEN-001~005 placeholder navigation.
- `TASK-002`: domain type·Goal transition allowlist·unit test.
- `TASK-003`: Expo SQLite open·v1 migration·13 tables·constraints·transaction 기반.
- `TASK-004`: Clock·timezone·UUID ports, date-fns/tz Hermes smoke, test fixture.
- `TASK-005`: research consent setting·idempotent analytics outbox·smoke test.

### 미완료
- `TASK-006`~`TASK-026`: Milestone 1~3 범위, 시작하지 않음.

## 환경 확인·해결
- 기존 Git/package/mobile 프로젝트: 없었음.
- 시스템 Node: 22.7.0, Expo SDK 58 최소 버전 미충족.
- version manager: nvm/fnm/mise/volta/asdf 없음.
- 해결: `npx --package node@22.13.1 --call` 프로젝트 단위 실행 확인, `.nvmrc`와 package engines에 22.13.1 기록.
- npm: 10.8.2.
- Xcode: 26.6.
- iOS Simulator: iPhone 17, iOS 26.4 실제 실행.
- Expo Go: 58.0.7 설치·실행.
- Android SDK·adb·emulator: 없음, Android 검증 blocked.
- Watchman: 없음, iOS 실행 blocker 아님.

## 설치된 직접 패키지

### Runtime
- expo 58.1.1.
- react-native 0.88.1.
- react 19.3.0, react-dom 19.3.0.
- expo-router 58.0.34.
- expo-sqlite 58.0.18.
- expo-crypto 58.0.9.
- expo-file-system 58.0.16.
- expo-sharing 58.0.24.
- expo-constants 58.0.16, expo-linking 58.0.17, expo-status-bar 58.0.5.
- react-native-safe-area-context 5.11.1, react-native-screens 4.30.1, react-native-web 0.21.4.
- date-fns 4.4.0, @date-fns/tz 1.5.0.

### Development
- typescript 6.0.3, @types/react 19.3.3.
- jest 30.5.2, jest-expo 58.0.16, @types/jest 30.0.0.
- @testing-library/react-native 14.1.1.
- eslint 9.39.5, eslint-config-expo 58.0.4.

## 생성·수정 파일

### Root
- `.nvmrc`.
- `.gitignore`.
- `.git/` 초기화.

### Mobile 설정
- `mobile/package.json`, `mobile/package-lock.json`.
- `mobile/app.json`, `mobile/tsconfig.json`.
- `mobile/jest.config.js`, `mobile/eslint.config.js`.
- create-expo-app 생성 assets·AGENTS 문서·mobile .gitignore.
- 기본 `App.tsx`, `index.ts`는 Router entry 전환으로 삭제.

### Router·UI shell
- `mobile/src/app/_layout.tsx`, `index.tsx`.
- `mobile/src/app/(onboarding)/index.tsx`.
- `mobile/src/app/(tabs)/_layout.tsx`, `today.tsx`, `goals/index.tsx`, `settings.tsx`.
- `mobile/src/app/goals/new.tsx`, `goals/[goalId]/index.tsx`.
- `mobile/src/components/AppScreen.tsx`, `InitializationState.tsx`, `NavLink.tsx`.
- `mobile/src/theme/tokens.ts`.

### Domain·data·platform
- `mobile/src/domain/model.ts`, `goal-transitions.ts`.
- `mobile/src/application/ports/platform.ts`, `repositories.ts`.
- `mobile/src/utils/system-platform.ts`.
- `mobile/src/data/database/schema-v1.ts`, `migrations.ts`, `open-database.ts`, `transaction-runner.ts`.
- `mobile/src/data/events/event-outbox.ts`.
- `mobile/src/providers/app-providers.tsx`.
- `mobile/src/dev/sqlite-integration-suite.ts`.

### Tests
- `mobile/tests/domain/goal-transitions.test.ts`, `time-policy.test.ts`.
- `mobile/tests/components/app-screen.test.tsx`.
- `mobile/tests/integration/sqlite-schema-contract.test.ts`.
- `mobile/tests/fixtures/clocks.ts`.

## 주요 실행 명령
- preflight: pwd, git status, node/npm, version managers, Xcode/simctl, adb.
- root: `git init`.
- project: create-expo-app 5.0.0 blank-typescript under project-scoped Node 22.13.1.
- install: Expo-compatible Router·SQLite·Crypto·FileSystem·Sharing, date-fns/tz, Jest/RNTL, ESLint.
- compatibility: `expo install --check`, Expo Doctor.
- validation: typecheck, lint, Jest, npm audit.
- iOS: Metro 8082, Expo Go install, simulator URL open, native SQLite smoke.

## 설치 문제·해결
- nested npx project creation이 EUSAGE로 2회 실행 전 실패.
- 해결: Node+create-expo-app를 하나의 npm exec package PATH에 주입.
- Router 설치 뒤 react-dom 19.3.1 peer conflict로 SQLite install 1회 실패.
- 해결: Expo SDK 호환 react-dom 19.3.0·react-native-web 0.21.4 direct pin; force/legacy 미사용.
- `expo lint`가 project Node wrapper 안에서 중첩 npm EUSAGE.
- 해결: 공식 eslint-config-expo를 직접 호출하는 `eslint .` script.
- 첫 iOS open은 Expo Go download timeout, 두 번째 openurl timeout.
- 해결: Expo Go 설치 확인 후 Metro background+simctl openurl로 실제 실행.
- port 8081은 다른 프로젝트 사용 중이라 8082 사용.

## 테스트 결과

### Passed
- Expo package compatibility: dependencies up to date.
- Expo Doctor: 20/20 checks passed. Doctor package bootstrap은 시스템 Node 22.7 engine warning을 출력했으나 프로젝트 검사 자체는 통과.
- TypeScript: `tsc --noEmit` passed.
- Lint: `eslint .` passed, warning/error 0.
- Jest: 4 suites, 15 tests passed, snapshots 0.
- iOS Router: expo-router entry bundle 성공, 1653 modules.
- iOS Expo Go: iPhone 17/iOS 26.4에서 앱 URL 실행.

### 실제 SQLite smoke passed
1. 13개 expected table.
2. `PRAGMA user_version=1`.
3. WAL journal mode.
4. foreign key enforcement.
5. active primary Action partial unique index.
6. transaction rollback.
7. consent-gated idempotent event outbox.
8. date-fns/tz Hermes local-date conversion.
9. DB close/reopen persistence.

### Not Run / Blocked
- Android build·emulator·SQLite: Blocked, SDK/adb/emulator 없음.
- 실제 iOS native development build: Not Run; Expo Go로 검증.
- cloud sync·backend·auth·payment: 범위 밖.
- Milestone 1~3 Flow/E2E: 범위 밖.

## 보안·감사 상태
- `npm audit`: moderate 20, high 0, critical 0.
- 주 원인: Expo fingerprint/minimatch와 Jest/glob 계열 전이 의존성.
- audit 제안의 Expo 52/Jest 30.4 downgrade는 SDK 58 고정과 충돌하거나 호환성 재검토가 필요해 적용하지 않음.
- `--force`, `--legacy-peer-deps`, 강제 audit fix 사용 안 함.
- Milestone 1 전 공식 패치 릴리스와 Expo 호환 업데이트를 재확인.

## 앱 실행 방법

시스템에 Node 22.13.1 version manager가 없는 현재 환경:

```sh
cd "/Users/gongjiyeon/Desktop/무화과/mobile"
npx --yes --package node@22.13.1 --call "npm run ios"
```

SQLite smoke 포함:

```sh
cd "/Users/gongjiyeon/Desktop/무화과/mobile"
EXPO_PUBLIC_DB_TEST_MODE=1 npx --yes --package node@22.13.1 --call "npm run ios"
```

Node 22.13.1을 version manager로 활성화한 뒤에는 `npm run ios`만 실행하면 된다.

## 다음 Milestone 조건
- 사용자 승인 필요.
- `architecture/05_development_handoff.md`의 Milestone 1 범위 유지.
- Android 검증이 필요하면 SDK·adb·emulator 설치를 별도 승인·준비.
- moderate audit 이슈의 호환 가능한 패치 존재 여부 재확인.
- Milestone 1에서는 `TASK-006`~`TASK-013`만 구현.
- 상세 UX/UI·Milestone 2 Recovery·AI·backend는 자동 시작하지 않음.

## Milestone 1 체크포인트 (2026-12-06)

### 구현 결과
- `TASK-006`~`TASK-013` application/domain/repository/UI 구현 완료.
- 사용자 흐름: 온보딩 동의/거부 → Goal·Action·Schedule·If-Then 생성 → 오늘 조회 → Completed/Partial/Skipped/Missed 기록 → 정정/삭제 → 누적 조회.
- Draft 저장, Direction 재사용/신규 생성/건너뛰기, one-time/요일 반복, ad hoc 기록 지원.
- UI는 `CoreService`와 `CoreRepository`를 통해서만 접근하며 SQLite 직접 조작 없음.
- Clock, timezone 변환, UUID, serialized transaction runner, consent/event outbox, change bus 재사용.
- 연구 event에는 자유 입력을 제외하고 `goal_created`, `action_logged`, correction/delete만 consent-gated enqueue.

### 주요 생성·수정 파일
- application/domain: `core-service.ts`, `change-bus.ts`, repository ports, `occurrence-policy.ts`, `time-policy.ts`.
- data: `sqlite-core-repository.ts`, 확장된 `sqlite-integration-suite.ts`.
- UI: onboarding, today, goals list/detail/new, settings, `occurrences/[occurrenceId]/log.tsx`, `FormControls.tsx`, Provider/Stack 연결.
- tests: occurrence projection, CoreService, form controls, 실제 SQLite core flow.

### DB 변경
- schema version은 v1 유지, 새 migration 없음.
- 기존 13개 table·FK·partial unique index·Log version 정책을 그대로 사용.
- Goal 활성화와 initial Revision/Schedule/Occurrence/state history는 단일 transaction.
- Log correction/delete는 superseded/deleted append-only version이며 최신 active 하나만 집계.

### 테스트 결과
- Node: 프로젝트 전용 22.13.1 래퍼 사용. 시스템 Node 22.7.0 변경 없음.
- Typecheck: passed.
- Lint: passed, warning/error 0.
- Jest: 7 suites, 23 tests passed.
- Expo package check: dependencies up to date.
- Expo Doctor: 18/18 passed.
- 실제 iOS: iPhone 17 / iOS 26.4 / Expo Go 58.0.7, Router bundle 1660 modules, 앱 시작·온보딩 렌더 확인.
- 실제 SQLite: 11 checks passed. schema/FK/WAL/rollback/outbox + Goal→Occurrence→Log→Partial correction→delete→Unrecorded→re-log + 최신 Log 누적 + DB reopen persistence.
- 시간대: Asia/Seoul 날짜 경계와 DST local-date projection 단위 테스트 통과.

### 확인 가능한 기능
- 연구 동의를 거부해도 Goal 생성 진입 가능하며 설정에서 동의/철회 가능.
- Goal 생성 시 Direction, 기간, 완료 정책, 행동량, 일정, If-Then을 설정 가능.
- 오늘 예정 행동과 미기록을 표시하고 완료·부분·건너뜀·확인된 미실천을 구분.
- 기존 기록 수정·삭제, 삭제 후 미기록 복귀, 예정 외 행동 기록 가능.
- Goal 상세에서 실제 실행/완료/예정/기록 없음과 최근 기록 조회 가능.

### 남은 오류·위험
- 실제 UI를 손으로 끝까지 탭하는 Flow A→C→E와 network-off 전환 상태는 미검증; 자동 통합은 repository/native SQLite 수준 통과.
- 실제 iOS native development build는 미실행, Expo Go만 검증.
- Android SDK/adb/emulator 없음으로 Android 미검증 유지.
- `npm audit`: production 포함 moderate 20, 전체 moderate 22, high/critical 0. Expo fingerprint/Jest glob·minimatch 전이 의존성이고 강제 수정은 Expo 52/Jest 30.4 변경을 제안해 미적용.
- ongoing 반복 Occurrence는 초기 90일 horizon으로 생성하며 장기 rolling replenishment는 후속 설계 필요.

### 다음 실행 조건
- Milestone 1 complete 전 iOS UI 수동 E2E와 network-off 저장/재실행 확인.
- 필요 시 90일 horizon 보충 정책을 기존 Revision/Occurrence 보존 규칙에 맞춰 확정.
- Milestone 2(`TASK-014`~`TASK-020`)와 상세 UX/UI는 사용자 승인 전 시작하지 않음.

## Milestone 1 Completion QA (2026-12-06)

### 실행 결과
- 기존 구현·자동 검증 결과를 재사용했으며 코드, DB schema, migration, package를 변경하지 않음.
- iPhone 17 / iOS 26.4 Simulator는 Booted, Metro는 port 8082에서 실행 중인 상태를 확인.
- 이 세션에는 Simulator 클릭·키보드 입력용 computer-use 도구가 제공되지 않음.
- 기존 UI 자동화 도구 Maestro, idb, Appium도 설치되어 있지 않아 실제 사용자 입력을 자동 대체할 수 없음.
- 실제 사용자 조작이 없는 항목은 PASS로 처리하지 않으며 Milestone 1 상태는 `partial` 유지.

### 남은 필수 UI 검증 절차
1. Expo Go에서 앱을 열고 연구 동의는 `동의하지 않고 계속`을 선택한다. Today 화면 진입 성공 여부를 확인한다.
2. `새 목표 만들기`에서 제목 `M1 QA`, 행동 `10분 쓰기`, 시작일=오늘, `한 번`, 완료 기준=`직접 확인`으로 목표를 시작한다.
3. Today에 `10분 쓰기`가 한 번만 표시되고 상태가 `기록 없음`인지 확인한다.
4. 기록 화면에서 `완료`와 실제량 `10`을 저장하고 Goal 상세에서 실제 실행 1회·완료 1회인지 확인한다.
5. 같은 기록을 `일부 실행`, 실제량 `5`로 수정하고 실제 실행 1회·완료 0회인지 확인한다. 완료와 부분이 중복 합산되면 실패다.
6. 기록을 삭제하고 Today/Goal 상세에서 `기록 없음`, 실제 실행 0회·완료 0회로 복귀하는지 확인한다.
7. 다시 `완료`를 저장하고 Expo Go를 완전히 종료한 뒤 Metro가 실행 중인 상태에서 재실행한다. Goal, Action, 완료 1회가 유지되는지 확인한다.

### 남은 필수 오프라인 검증 절차
1. Expo Go에서 앱과 JS bundle을 먼저 정상 로드한 뒤 macOS Wi-Fi/유선 네트워크를 끊는다. Metro는 로컬 개발 서버이므로 종료하지 않는다.
2. 네트워크 차단 상태에서 Today 조회, Partial 기록, 기록 수정·삭제, Goal 상세 누적 갱신을 수행한다.
3. 네트워크를 복구하기 전까지 각 화면이 외부 요청 없이 즉시 반영되고 SQLite 저장 오류가 없는지 확인한다.
4. 이 검증은 `이미 로드된 Expo Go 세션의 오프라인 핵심 기능`만 판정한다.
5. Expo Go 종료+Metro 종료+네트워크 차단 뒤의 독립 cold launch는 embedded app bundle이 없는 Expo Go 특성상 제품 앱의 독립 실행 검증으로 인정하지 않는다.
6. 독립 cold launch는 별도 native development build 검증 항목으로 유지하며 이번 Milestone 범위에서는 PASS로 처리하지 않는다.

### 판정·차단
- 중요도: 높음. 실제 UI 경로의 route/form/change-bus 연결과 사용자가 보는 누적 결과는 아직 직접 확인되지 않음.
- Milestone 2 진행: 차단. 위 UI 흐름과 이미 로드된 Expo Go offline 흐름을 사용자가 확인하기 전 Milestone 1을 `complete`로 변경하지 않음.
- Native Development Build 독립 cold launch와 Android 검증은 기존 백로그의 별도 후속 작업이며 이번 QA에서 새로 실행하지 않음.
