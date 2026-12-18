# Development Agent Handoff·실행 계획

## 실행 승인 경계
- 이 문서는 다음 사용자 승인 후 Development Agent가 Milestone 0을 실행하기 위한 명령·범위다.
- 현재는 어떤 명령도 실행하지 않았고 package·app 코드도 생성하지 않았다.
- Milestone 0은 실제 iOS Simulator 실행·SQLite persistence·테스트 기반까지다.
- 상용 개발·출시, UX/UI 완성, P1/P2 구현은 범위 밖이다.

## 최종 기술 스택

| 항목 | 버전 |
|---|---|
| Node.js | 22.13.1 |
| npm | 10.8.2 |
| create-expo-app | 5.0.0 |
| Expo | ~58.1.1 |
| React Native | 0.88.1 |
| React | 19.3.0 |
| TypeScript | ~6.0.3 |
| Expo Router | ~58.0.34 |
| Expo SQLite | ~58.0.18 |
| Expo Crypto | ~58.0.9 |
| Expo FileSystem | ~58.0.16 |
| Expo Sharing | ~58.0.24 |
| date-fns | 4.4.0 |
| @date-fns/tz | 1.5.0 |
| Jest | 30.5.2 |
| jest-expo | ~58.0.16 |
| React Native Testing Library | 14.1.1 |
| @types/jest | 30.0.0 |

Expo-compatible package는 임의 npm install 대신 `npx expo install`을 사용한다.

## 선행 환경 조치
- 현재 Node 22.7.0은 Expo SDK 58 minimum 22.13을 충족하지 않는다.
- 사용 가능한 version manager로 Node 22.13.1을 설치·활성화한다. version manager는 현재 Unknown이므로 Development Agent가 확인한다.
- `.nvmrc` 또는 동등한 version file에 `22.13.1`을 저장한다.
- Android SDK·adb·emulator는 현재 없음. Android 완료를 선언하지 않는다.
- iOS Simulator와 Xcode 26.6은 사용 가능.

## 프로젝트 생성 위치
- Git root: 현재 프로젝트 루트.
- Expo app: `mobile/`.
- Router root: `mobile/src/app/`.
- 기존 research/strategy/behavior/product/architecture 문서 유지.

## Milestone 0 실행 명령

아래 명령은 사용자 승인 후 순서대로 실행한다. 각 줄의 성공을 확인한 뒤 다음으로 이동한다.

```sh
node --version
npm --version
git init
npx create-expo-app@5.0.0 mobile --template blank-typescript --yes
```

`mobile/`에서:

```sh
npx expo install expo-router react-native-safe-area-context react-native-screens expo-linking expo-constants expo-status-bar
npx expo install expo-sqlite expo-crypto expo-file-system expo-sharing
npm install date-fns@4.4.0 @date-fns/tz@1.5.0
npx expo install jest-expo jest @types/jest -- --dev
npx expo install @testing-library/react-native -- --dev
npx expo install --check
```

설정 뒤:

```sh
npm run typecheck
npm run test -- --runInBand
npm run ios
```

주의:
- package manager는 npm만 사용하고 package-lock.json을 생성·유지한다.
- create-expo-app 결과가 Expo `~58.1.1`, RN `0.88.1`, React `19.3.0`, TS `~6.0.3`인지 확인한다.
- 버전이 다르면 설치를 계속하지 말고 공식 SDK 58 호환표와 비교한다.
- Git commit은 사용자가 별도 요청하지 않으면 만들지 않는다.

## Router 설정
- package.json `main`: `expo-router/entry`.
- app.json plugin: expo-router.
- app.json experiments: typedRoutes true.
- tsconfig path: `@/*`→`./src/*`, strict true, jest types.
- `App.tsx` entry는 Router 전환 후 제거 또는 사용하지 않음.
- root layout에서 DatabaseProvider migration loading/recovery를 먼저 처리.

## 테스트 scripts 목표

package.json에 다음 의미의 scripts를 둔다. 정확한 문자열은 SDK 생성 결과와 충돌하지 않게 Development Agent가 반영한다.

```json
{
  "typecheck": "tsc --noEmit",
  "test": "jest",
  "test:domain": "jest tests/domain tests/application",
  "test:components": "jest tests/components",
  "ios": "expo start --ios",
  "android": "expo start --android"
}
```

- SQLite integration은 Jest mock과 분리한다.
- `test:sqlite:ios` 후보는 dev-only native suite runner가 생긴 뒤 추가한다.
- Android script는 환경 설치 전 실행하지 않는다.

## Milestone 0 구현 대상

### TASK-001 앱 셸·라우팅
- src/app root·onboarding·tabs·Goal placeholder route.
- SCREEN-001~005 placeholder navigation.
- 기본 loading·not-found.

### TASK-002 도메인 계약
- `src/domain/model.ts` enum·type.
- Goal transition allowlist.
- pure Clock/ID interface는 application ports에 정의.
- 첫 unit test.

### TASK-003 SQLite 기반
- DB open, WAL, foreign keys.
- migration registry와 schema v1.
- 13개 테이블·constraints·indexes.
- repository interface와 최소 settings/seed adapter.

### TASK-004 clock·timezone·fixture
- Clock port와 FixedClock test.
- UTC/local date/IANA conversion adapter.
- date-fns/tz Hermes spike.
- fixture builders.

### TASK-005 consent·event outbox
- consent settings.
- analytics_events enqueue·idempotency.
- event export interface stub.
- 동의 off 시 연구 event 차단 test.

## Milestone 0 초기 파일

실제 사용될 최소 파일만 만든다.

```text
mobile/src/app/_layout.tsx
mobile/src/app/index.tsx
mobile/src/app/(onboarding)/index.tsx
mobile/src/app/(tabs)/_layout.tsx
mobile/src/app/(tabs)/today.tsx
mobile/src/app/(tabs)/goals/index.tsx
mobile/src/app/(tabs)/settings.tsx
mobile/src/app/goals/new.tsx
mobile/src/app/goals/[goalId]/index.tsx
mobile/src/domain/model.ts
mobile/src/domain/goal-transitions.ts
mobile/src/application/ports/repositories.ts
mobile/src/application/ports/platform.ts
mobile/src/data/database/open-database.ts
mobile/src/data/database/migrations.ts
mobile/src/data/database/transaction-runner.ts
mobile/src/providers/app-providers.tsx
mobile/tests/domain/goal-transitions.test.ts
mobile/tests/integration/sqlite-migrations.ts
mobile/tests/fixtures/clocks.ts
```

빈 feature·service 파일을 전체 구조에 맞추기 위해 미리 만들지 않는다.

## Milestone 0 완료 조건
- Node·package versions가 SDK 58 호환.
- 앱이 iOS Simulator에서 시작되고 SCREEN placeholder 이동 가능.
- DB v1 migration이 실제 Expo SQLite에서 성공.
- 앱 재시작 후 seeded row 유지.
- foreign key·unique partial index·transaction rollback integration suite 성공.
- domain transition unit test 성공.
- research consent off/on에 따른 event outbox 동작.
- typecheck·Jest 성공.
- Android는 환경 미비로 별도 blocked 기록.

## Milestone 1 실행 계획
- 관련 TASK: `TASK-006`~`TASK-013`.
- 구현: 온보딩, Direction·Goal Draft, Action·Schedule·Occurrence, If-Then, Today, Log, Goal detail, basic cumulative.
- 추가 package: 원칙적으로 없음.
- 실행 명령:

```sh
npm run typecheck
npm run test -- --runInBand
npm run ios
```

- 완료: Goal 생성→오늘 Action→Positive Log→앱 재시작→누적 count 유지.
- 검증: domain+application+component+actual SQLite vertical flow.

## Milestone 2 실행 계획
- 관련 TASK: `TASK-014`~`TASK-020`.
- 구현: lifecycle, Revision, Unrecorded, Recovery preview/confirm, History.
- 완료: Recovery 전 transaction 불변, 확정 뒤 과거 기록·original plan 보존, Resume≠Retry.
- 검증: state matrix, rollback, EXP-003 condition fidelity.

## Milestone 3 실행 계획
- 관련 TASK: `TASK-021`~`TASK-026`.
- 구현: full Progress, correction/delete, offline/timezone, experiment events, accessibility, E2E.
- 완료: Flow A~I, 18 Edge Cases, NFR 12개, EXP-002~004 instrumentation checklist.
- 검증: typecheck, Jest, actual SQLite suite, iOS manual E2E. Android 환경 준비 후 별도 실행.

## 변경 금지 정책
- P1/P2를 P0로 추가하지 않는다.
- Goal lifecycle enum을 임의 변경하지 않는다.
- Unrecorded를 Missed로 저장하지 않는다.
- 종료일로 자동 Completed 처리하지 않는다.
- 사용자 승인 없이 Recovery 변경을 commit하지 않는다.
- Progress를 수정 가능한 저장 숫자로 만들지 않는다.
- Revision·과거 Log를 Goal 수정으로 덮어쓰지 않는다.
- 앱 세션을 실제 행동으로 집계하지 않는다.
- analytics에 자유 입력을 전송하지 않는다.
- 기존 문서 디렉터리를 이동·삭제하지 않는다.

변경 필요 시 Architecture 문서에 영향을 받는 REQ/NFR/TASK/HYP/EXP와 이유를 기록하고 사용자 승인을 받는다.

## 주요 기술 위험·대응

| 위험 | 현재 상태 | 대응 |
|---|---|---|
| Node incompatibility | 확인됨 | 22.13.1 업그레이드 전 초기화 금지 |
| Android toolchain 없음 | 확인됨 | iOS 우선, Android 완료 주장 금지 |
| x86_64 simulator 성능 | 미확인 | M0 실제 start/build 시간 확인 |
| date-fns/tz Hermes | 미확인 | M0 timezone spike+fixtures |
| SQLite transaction concurrency | 설계 위험 | serialized write queue+integration rollback test |
| local-only 데이터 손실 | 수용된 한계 | UI 고지, export 후보, cloud sync 금지 |
| SQLCipher 미사용 | 수용된 한계 | 민감정보 최소화, sandbox, pilot risk review |
| 수동 pilot export | 운영 위험 | allowlist manifest·temp delete·동의 checklist |
| Jest native mock 한계 | 확인됨 | actual SQLite in-app suite 필수 |
| migration 실패 | 설계 위험 | write block, rollback, no destructive fallback |

## 다음 실행 요청
사용자가 Milestone 0 개발을 승인하면 Development Agent는 먼저 Node 호환성을 해결하고 위 명령으로 root Git+`mobile/` Expo 프로젝트를 초기화한다. Architecture·UX/UI·실제 코드 구현을 이 문서 없이 임의 확장하지 않는다.
