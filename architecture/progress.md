# Architecture 진행 상태

## 현재 상태
- Phase/Batch: Phase 05 / Batch 1.
- 상태: `complete`.
- 저장 시각: `2026-12-03T01:20:50Z`.
- 선행 단계: Product Planning Phase 04 `complete`.
- 권고 범위: 검증용 MVP `CONDITIONAL GO`; 상용 개발·출시 미승인.
- 실제 프로젝트 초기화·패키지 설치·코드 작성: 미실행.
- 기존 `research/`, `strategy/`, `behavior/`, `product/` 수정: 없음.
- 자동 다음 단계: 금지.

## 환경 확인
- 기존 앱·package 설정: 없음.
- Git 저장소: 없음; Git 2.50.1 설치.
- macOS 26.3 x86_64.
- Node 22.7.0: Expo SDK 58 최소 22.13 미충족.
- npm 10.8.2.
- Xcode 26.6·CocoaPods 1.16.2·iOS Simulator 사용 가능.
- Java 17 설치.
- Android SDK·adb·emulator·Android Studio: 사용 불가 또는 미확인.
- Watchman: 없음, blocker 아님.

## 최종 기술 스택
- Node 22.13.1, npm 10.8.2.
- Expo SDK ~58.1.1.
- React Native 0.88.1, React 19.3.0, TypeScript ~6.0.3.
- Expo Router ~58.0.34, `src/app`, typed routes.
- Expo SQLite ~58.0.18 direct repository adapter.
- React 기본 state·Context·useSyncExternalStore change bus.
- date-fns 4.4.0 + @date-fns/tz 1.5.0.
- Jest 30.5.2, jest-expo ~58.0.16, RNTL 14.1.1.
- Git root + npm lockfile.

## 애플리케이션 아키텍처
- Local-first, single-device modular monolith.
- UI→Application use cases→Domain/Ports←SQLite adapters.
- SQLite가 영속 domain state의 진실 원본.
- domain은 Expo·React·SQLite와 독립.
- UI form state만 메모리에 유지.
- no-account, no-server, no-cloud-sync.
- 동의된 pilot event는 local outbox+sanitized export.

## DB 설계
- SQLite 13개 테이블.
- Progress table 없음; Revision·Occurrence·최신 유효 Log에서 계산.
- Goal Revision·Log version·state transition·Recovery Decision 보존.
- partial unique index로 Occurrence당 active Log 하나.
- PRAGMA user_version 순차 migration, WAL, foreign_keys.
- write queue+transaction boundary.
- 사용자 삭제권이 성취 보존 기본값보다 우선.

## 프로젝트 위치·구조
- 앱 생성 위치: `mobile/`.
- Router: `mobile/src/app/`.
- 계층: app, features, application, domain, data, providers, components, theme, tests.
- native ios/android directory는 M0에서 생성하지 않음.
- 기존 문서 디렉터리는 루트에 유지.

## 테스트·계측·개인정보
- Jest 순수 domain/application.
- RNTL component/screen.
- 실제 iOS Simulator Expo SQLite integration harness.
- Mock만으로 DB 무결성 통과 선언 금지.
- 18 Edge Case를 domain·SQLite·flow 테스트에 매핑.
- 이벤트 allowlist, 자유 입력 export 금지.
- 계정·위치·건강 데이터 필수 수집 없음.
- local DB는 앱 sandbox, SQLCipher 미사용·재검토 조건 기록.
- 앱 삭제·기기 분실 복구 불가 한계 고지.

## ADR 완료
1. Expo SDK 58 managed React Native.
2. `mobile/` 하위 프로젝트.
3. Expo Router `src/app`.
4. Expo SQLite direct adapter, ORM 없음.
5. React 기본 상태 관리.
6. UTC+local date+IANA timezone, date-fns/tz.
7. 서버·계정 없음, sanitized event export.
8. Jest+실제 native SQLite integration 분리.

## 산출물
- `architecture/01_technical_architecture.md`
- `architecture/02_database_and_domain.md`
- `architecture/03_project_structure_and_ui_contract.md`
- `architecture/04_testing_and_instrumentation.md`
- `architecture/05_development_handoff.md`
- `architecture/progress.md`

## 완료 조건 확인
- REQ 11개 아키텍처 연결: 완료.
- NFR 12개 충족 설계: 완료.
- SCREEN 9개 route·query·command 연결: 완료.
- TASK 26개 Milestone 실행 계획 연결: 완료.
- Edge Case 18개 테스트 매핑: 완료.
- DB 무결성·삭제·migration·transaction 정책: 완료.
- 공식 Expo SDK 58 호환성·패키지 버전 확인: 완료.
- Milestone 0 명령·파일·테스트·완료 조건: 완료.

## 남은 기술 위험
- Node 업그레이드가 실제로 필요.
- Android 환경 설치 전 Android 검증 blocked.
- date-fns/tz Hermes 호환·x86_64 iOS 성능 미실행.
- actual SQLite transaction·index·migration 미실행.
- local-only 데이터 손실과 SQLCipher 미사용.
- 파일럿 export·삭제·철회 운영 승인 필요.

## 다음 실행
Architecture Phase 05를 종료한다. 사용자 승인 후 `architecture/05_development_handoff.md`를 따라 Development Milestone 0을 실행한다. 실제 프로젝트 초기화·설치·코드는 자동 실행하지 않는다.
