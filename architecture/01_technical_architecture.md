# 모바일 기술 아키텍처·ADR

## 문서 상태
- Phase/Batch: Architecture Phase 05 / Batch 1.
- 범위: 실제 코드 작성 전 구현 아키텍처.
- 권고: 검증용 MVP `CONDITIONAL GO`; 상용 출시·대규모 확장성 미승인.
- 실제 프로젝트 초기화·패키지 설치·코드 생성: 미실행.
- 기준: `REQ-001`~`REQ-011`, `NFR-001`~`NFR-012`, `TASK-001`~`TASK-026`.

## 확인된 개발 환경

| 항목 | 확인 결과 | 판정 |
|---|---|---|
| OS | macOS 26.3, x86_64 | 사용 가능 |
| 기존 앱 프로젝트 | package.json·Expo/React Native 설정 없음 | 신규 하위 프로젝트 필요 |
| Git 저장소 | 현재 루트가 Git 저장소 아님 | Milestone 0에서 루트 초기화 후보 |
| Git | 2.50.1 | 사용 가능 |
| Node.js | 22.7.0 | Expo SDK 58 최소 22.13 미충족 |
| npm | 10.8.2 | 사용 가능, lockfile 기준 패키지 관리자 선택 |
| Yarn | 1.22.22 | 설치됨, 사용하지 않음 |
| pnpm | 없음 | 사용하지 않음 |
| Xcode | 26.6 | Expo SDK 58 최소 26.4 충족 |
| CocoaPods | 1.16.2 | native build 필요 시 사용 가능 |
| iOS Simulator | iOS 18.5·26.4 다수 | 사용 가능 |
| Java | OpenJDK 17.0.12 | 설치됨 |
| Android SDK/adb/emulator | 명령 없음, Android Studio 미확인 | 현재 사용 불가 |
| Android 실제 기기 | 확인 불가 | Unknown |
| Watchman | 없음 | 선택 설치, Milestone 0 blocker 아님 |

선행 조치:
- Node를 `22.13.1`로 올린 뒤 `node --version`을 확인한다.
- Android 검증은 SDK·adb·emulator 설치 전까지 blocked로 기록하고 iOS Simulator로 Milestone 0을 시작한다.

## 최종 기술 스택

공식 Expo SDK 58 호환표와 2026-12-02 npm 메타데이터 기준이다.

| 영역 | 선택 | 버전·정책 | 이유 |
|---|---|---|---|
| Runtime | Node.js | 22.13.1 | SDK 58 엔진 최소선 충족, 현재 22.7 교체 필요 |
| Package manager | npm | 10.8.2, package-lock.json | 현재 설치·Expo 기본 지원, 도구 추가 없음 |
| Generator | create-expo-app | 5.0.0 | 확인된 안정 생성기 고정 |
| Framework | Expo SDK | `expo ~58.1.1` | 안정 SDK 58, Xcode 26.6 호환 |
| Mobile | React Native | 0.88.1 | SDK 58 공식 타깃 |
| UI runtime | React | 19.3.0 | SDK 58 공식 타깃 |
| Language | TypeScript | `~6.0.3`, strict | SDK 58 template 호환, 도메인 계약 강화 |
| Routing | Expo Router | `~58.0.34` | 공식 file routing, typed routes, SCREEN 매핑 |
| Local DB | Expo SQLite | `~58.0.18` | 앱 재시작 영속성·관계·트랜잭션·Expo Go 지원 |
| IDs | Expo Crypto | `~58.0.9` | 로컬 UUID 생성·idempotency key |
| Dates | date-fns + @date-fns/tz | 4.4.0 + 1.5.0 | local date·IANA timezone·DST 로직을 명시적으로 테스트 |
| Pilot export | Expo FileSystem + Sharing | `~58.0.16` + `~58.0.24` | 백엔드 없이 동의된 sanitized 이벤트 export 후보 |
| Unit test | Jest + jest-expo | 30.5.2 + `~58.0.16` | SDK 58 공식 Jest 30 경로 |
| Component test | React Native Testing Library | 14.1.1 | React 19 호환, 사용자 중심 UI 테스트 |
| Version control | Git | root repository | 문서와 mobile/을 한 저장소에서 추적 |

플랫폼 기준:
- iOS 16.4+, Xcode 26.4+; 현재 Xcode 26.6 충족.
- Android 7+, compileSdk 37, targetSdk 36; 현재 Android toolchain 미설치.

Router 필수 SDK 패키지:
- react-native-safe-area-context `~5.11.1`.
- react-native-screens `~4.30.1`.
- expo-linking `~58.0.17`.
- expo-constants `~58.0.16`.
- expo-status-bar `~58.0.5`.

호환성 확인 위치와 시점:
- Expo SDK reference v58: `https://docs.expo.dev/versions/latest/` (2026-12-03 확인).
- Expo Router manual installation: `https://docs.expo.dev/router/installation/`.
- Expo SQLite SDK 58: `https://docs.expo.dev/versions/latest/sdk/sqlite/`.
- Expo Jest unit testing: `https://docs.expo.dev/develop/unit-testing/`.
- npm package metadata: expo, expo-router, expo-sqlite, React Native, jest-expo, RNTL, template packages.

도입하지 않는 패키지:
- Redux·Zustand·MobX.
- ORM·query builder.
- form framework·schema framework.
- analytics SDK·backend SDK.
- reanimated·gesture-handler를 직접 요구하는 UI 패턴.
- SQLCipher. 민감정보 최소화·sandbox 저장으로 시작하고 요구가 생기면 재검토.

## 애플리케이션 아키텍처

### 형태
Local-first 단일 프로세스 모듈러 모놀리스.

```mermaid
flowchart TD
    UI[Expo Router Routes + Feature UI] --> APP[Application Use Cases]
    APP --> DOMAIN[Pure Domain Policies]
    APP --> PORTS[Repository / Clock / ID / Event Ports]
    DATA[Expo SQLite Adapters] --> PORTS
    PLATFORM[Clock, Timezone, Crypto, Export] --> PORTS
    DATA --> DB[(SQLite)]
    APP --> BUS[In-process Change Bus]
    BUS --> UI
```

### 의존 방향
- UI는 application use case와 query hook만 호출한다.
- UI·feature 모듈에서 SQL을 실행하지 않는다.
- domain은 React Native·Expo·SQLite를 import하지 않는다.
- application은 repository·clock·ID·event interface에 의존한다.
- data는 interface를 구현하고 transaction을 관리한다.
- Progress·state transition·date policy는 순수 함수로 독립 테스트한다.

## 모듈 책임

### Presentation
- Expo Router route와 SCREEN adapter.
- form draft·loading·empty·error 상태.
- 접근성·디자인 토큰 적용.
- 도메인 정책을 재구현하지 않는다.

### Features
- onboarding, goals, today, logging, recovery, progress, settings 단위.
- 화면 전용 view model과 application query 조합.
- 다른 feature의 data adapter를 직접 import하지 않는다.

### Application
- command: CreateGoal, ActivateGoal, LogAction, CorrectLog, TransitionGoal, ReviseGoal, ConfirmRecovery, DeleteUserData.
- query: GetTodayOccurrences, GetGoalDetail, GetGoalHistory, CalculateGoalProgress.
- 여러 repository write를 transaction boundary로 묶는다.
- command 성공 후 change topic을 publish한다.

### Domain
- entity/value type과 enum.
- Goal transition allowlist.
- Occurrence 생성 정책.
- Log correction·effective version 규칙.
- Recovery 결과 계획.
- Progress 계산.
- local date·timezone 규칙의 platform-independent 부분.

### Data
- SQLite open·migration·pragma.
- repository 구현.
- row↔domain mapping.
- transaction·prepared statement·index 사용.
- local event outbox와 sanitized export.

### Platform
- Clock·timezone conversion.
- UUID.
- file export/share.
- app lifecycle/session 이벤트.

## 상태 관리 결정

### 원칙
- SQLite가 영속 domain state의 진실 원본이다.
- form·modal·loading 상태는 화면 로컬 `useState`/`useReducer`.
- database·repository·consent·clock은 React Context로 주입.
- custom in-process Change Bus를 `useSyncExternalStore`로 구독해 관련 query만 재실행.
- domain entity 전체를 별도 global store에 복제하지 않는다.

### 이유
- offline·재시작 영속성이 핵심이며 메모리 store를 원본으로 두면 이중 상태가 생김.
- Redux/Zustand 없이 P0 복잡도를 낮춤.
- UI 변경과 domain/data 계층 분리.

### 트레이드오프
- query invalidation topic을 명확히 관리해야 함.
- 복잡한 캐시 최적화는 없음. 데이터 규모가 작은 MVP에 적합.
- 실제 성능 문제가 생기면 query cache를 추가하되 SQLite 원본 원칙 유지.

## 비즈니스 로직 책임·연결

| 책임 | Application use case | Domain policy | REQ | TASK |
|---|---|---|---|---|
| Goal 생성 | CreateGoalDraft, ActivateGoal | validation, initial revision | `REQ-001`~`REQ-003` | `TASK-007`, `TASK-008` |
| Goal 수정 | ReviseGoal | revision diff, future-only effect | `REQ-002`, `REQ-003`, `REQ-009` | `TASK-015` |
| 상태 전환 | TransitionGoal | transition allowlist | `REQ-006` | `TASK-014`, `TASK-019` |
| 예정 행동 생성 | EnsureOccurrences | recurrence, timezone, idempotency | `REQ-003` | `TASK-008`, `TASK-023` |
| 행동 기록 | SaveActionLog | outcome, effective version | `REQ-005`, `REQ-007` | `TASK-011`, `TASK-016` |
| 기록 정정·삭제 | CorrectActionLog, DeleteActionLog | supersede/delete/recalculate | `REQ-005`, `REQ-010` | `TASK-022` |
| Recovery | ConfirmRecovery | option result plan | `REQ-008` | `TASK-017`~`TASK-019` |
| 이력 보존 | GetGoalHistory | revision/state/log chronology | `REQ-009`, `REQ-010` | `TASK-020` |
| Progress | CalculateGoalProgress | pure calculators | `REQ-009` | `TASK-013`, `TASK-021` |
| 날짜·시간대 | ChangeTimezone, EnsureOccurrences | local date/DST policy | `REQ-003`, `REQ-010` | `TASK-004`, `TASK-023` |
| 계측 | TrackEvent, ExportPilotEvents | consent, schema, dedupe | `REQ-011` | `TASK-005`, `TASK-024` |

## 서버 제외 원칙
- P0에는 인증·API 서버·클라우드 DB를 구축하지 않는다.
- 핵심 Goal 데이터는 기기 SQLite에만 저장한다.
- 파일럿 이벤트는 로컬 outbox와 사용자가 동의한 sanitized export로 수집 가능.
- 원격 업로드가 실제 파일럿 운영에 필수로 확정될 때 최소 ingest endpoint를 별도 결정한다.
- server interface를 미리 범용화하지 않고 EventExporter port 하나만 둔다.

## ADR-001 React Native + Expo SDK 58
- 결정: React Native 0.88.1을 Expo SDK 58 managed workflow로 사용.
- 이유: iOS·Android 단일 코드, Router·SQLite·테스트 공식 호환, 현재 Xcode 충족.
- 대안: bare React Native, Flutter.
- 트레이드오프: Expo release cadence와 Node 요구사항에 맞춰야 함; native customization 제한.
- 변경 조건: 필수 native 기능이 Expo module로 불가능하거나 기존 Flutter 코드베이스가 생김.

## ADR-002 `mobile/` 하위 프로젝트
- 결정: 앱을 프로젝트 루트의 `mobile/`에 생성.
- 이유: research/strategy/behavior/product/architecture 문서 보존, package 경계 명확.
- 대안: 루트에 Expo app 생성.
- 트레이드오프: 명령 실행 시 mobile/ workdir 필요.
- 변경 조건: 향후 monorepo tooling이 실제로 필요해질 때.

## ADR-003 Expo Router + `src/app`
- 결정: file-based Router, typed routes, `src/app` 사용.
- 이유: 9개 SCREEN 매핑, 공식 SDK 지원, UI와 domain 분리.
- 대안: React Navigation 수동 설정.
- 트레이드오프: route file 규칙 학습 필요.
- 변경 조건: Router가 요구하는 navigation behavior를 막는 검증된 문제 발생.

## ADR-004 Expo SQLite direct adapter
- 결정: Expo SQLite를 얇은 repository adapter로 직접 사용하고 ORM을 도입하지 않음.
- 이유: 13개 테이블 규모, transaction·constraint 제어, 의존성 최소화.
- 대안: Drizzle ORM, key-value store.
- 트레이드오프: SQL·migration·mapping 직접 관리.
- 변경 조건: schema 변경량·query 복잡성이 수동 관리 비용을 명확히 초과.

## ADR-005 React 기본 상태 관리
- 결정: local state + Context + `useSyncExternalStore` change bus.
- 이유: SQLite 원본, 작은 MVP, 외부 store 불필요.
- 대안: Redux Toolkit, Zustand, TanStack Query.
- 트레이드오프: invalidation 규칙 직접 작성.
- 변경 조건: 캐시·낙관 업데이트·화면 간 상태 복잡성이 실제 문제로 측정됨.

## ADR-006 날짜·시간대
- 결정: UTC instant + intended local date + IANA timezone을 저장하고 date-fns/tz로 변환.
- 이유: 자정·DST·여행 후 미래 일정만 변경하는 NFR 충족.
- 대안: 기본 Date/Intl만 사용, Temporal polyfill.
- 트레이드오프: 두 패키지 추가, 변환 규칙 테스트 필요.
- 변경 조건: SDK/Hermes 호환 문제 또는 Temporal 안정 지원 확인.

## ADR-007 계정·서버 없음, 이벤트 export
- 결정: single-device no-account; consented analytics_events를 sanitized JSON으로 export.
- 이유: 파일럿 속도, 개인정보·운영 복잡도 최소화.
- 대안: 즉시 backend·auth·cloud sync.
- 트레이드오프: 앱 삭제·기기 분실 시 복구 불가, 자동 원격 수집 없음.
- 변경 조건: 종단 파일럿 운영상 원격 수집·복구가 필수로 확인.

## ADR-008 테스트 계층
- 결정: Jest pure domain/component + 실제 iOS Simulator SQLite integration harness.
- 이유: jest-expo mock만으로 DB constraint·transaction 검증 불가.
- 대안: mock repository만 사용, 즉시 E2E framework 도입.
- 트레이드오프: native integration harness 실행 절차 필요.
- 변경 조건: 반복 E2E 자동화 요구가 생기면 Maestro 등 별도 도입 검토.

## 주요 기술 위험
- Node 22.7이 SDK 58 미지원. 개발 전 업그레이드 필수.
- Android SDK·emulator 없음. Android 완료를 주장할 수 없음.
- x86_64 Mac에서 iOS build·simulator 성능 확인 필요.
- local-only는 앱 삭제·기기 분실 복구 불가.
- date-fns/tz의 RN/Hermes 실제 호환을 Milestone 0 spike로 확인.
- Expo SQLite transaction에서 동시 query가 섞이지 않도록 write queue 필요.
- 사용자 삭제와 연구 export 철회 범위는 파일럿 운영 승인 필요.
