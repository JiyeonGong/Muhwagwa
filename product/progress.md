# Product Planning 진행 상태

## 현재 상태
- Phase/Batch: Phase 04 / Batch 1.
- 상태: `complete`.
- 저장 시각: `2026-12-02T06:23:09Z`.
- 선행 단계: Behavior Design Phase 03 `complete`.
- 권고 범위: 검증용 MVP `CONDITIONAL GO`; 상용 개발·출시 미승인.
- 실제 앱 코드: 작성하지 않음.
- 기존 `research/`, `strategy/`, `behavior/` 수정: 없음.
- 신규 검색·Source·Claim: 0건.
- `EXP-001`~`EXP-005`: 모두 `planned` 유지.
- 자동 다음 단계: 금지.

## MVP 핵심 범위
- 선택형 Growth Direction.
- finite·ongoing Goal, 기간·완료 조건.
- primary Action·Schedule·Occurrence.
- 선택형 If-Then.
- Completed·Partial·Skipped·Missed 최소 Log와 정정·삭제.
- Draft·Active·Paused·Completed·Ended lifecycle.
- Unrecorded 검토.
- maintain·reduce·reschedule·pause·replace·end Recovery.
- 원래·현재 계획·기록 커버리지·누적 성취 Progress.
- 기록 보존·오프라인 idempotency·기술오류 복구.
- 행동·기록·앱 세션 분리 계측.

## 산출물 수
- 기능 요구사항: `REQ-001`~`REQ-011`, 11개.
- 비기능 요구사항: `NFR-001`~`NFR-012`, 12개.
- 핵심 사용자 Flow: A~I, 9개.
- 화면: `SCREEN-001`~`SCREEN-009`, 9개.
- 개발 작업: `TASK-001`~`TASK-026`, 26개.
- Milestone: 0~3, 4개.

## Milestone
- M0 프로젝트 기반: 셸·도메인·로컬 저장·clock·이벤트 큐.
- M1 핵심 루프: Goal→오늘 Action→Log→기본 누적.
- M2 차별화 후보: lifecycle·Revision·Unrecorded·Recovery·History.
- M3 MVP 완성: 전체 Progress·정정·삭제·오프라인·계측·접근성·E2E.

## 주요 비기능 정책
- Revision·Occurrence·Log 시간적 무결성.
- original/current Progress 재현성.
- 최신 유효 Log 하나와 idempotency.
- 정정·삭제·개인정보 권리.
- intended local date·timezone과 미래 일정 변환.
- 로컬 오프라인 핵심 흐름·이벤트 재전송 큐.
- 접근성·안전·오류 복구.
- 연구 동의·evidence_type·이벤트 버전 정확성.

## 제외 범위
- 생성형 AI·자동 목표 변경·자동 난이도.
- 다중 Action 운영 UI·복합 완료 공식.
- 복잡 게임화·소셜·경쟁·랭킹.
- 전문 건강 조언.
- 다기기 cloud sync·전체 외부 연동.
- 실제 구독 결제·광고.
- 대규모 개인화·확장성 기반.

## 생성 파일
- `product/01_mvp_prd.md`
- `product/02_functional_requirements.md`
- `product/03_user_flows_and_screens.md`
- `product/04_development_backlog.md`
- `product/05_architecture_and_design_handoff.md`
- `product/progress.md`

## 완료 확인
- Behavior P0 11개→REQ 11개 일대일 연결: 완료.
- 상태·금지 전이·Recovery·Progress 정책 보존: 완료.
- Flow A~I와 SCREEN 9개: 완료.
- REQ·SCREEN·TASK 참조 구조: 완료 대상, 최종 스크립트 검증 수행.
- TASK 의존성·Milestone 수직 작동 조건: 완료.
- EXP-002~004 조건·이벤트·가드레일 보존: 완료.
- Architecture·UX/UI 독립 시작 Handoff: 완료.
- 상세 UX/UI·기술 스택·실제 코드: 미결정·미실행.

## 남은 결정
- Architecture 기술 스택·저장·Revision·Occurrence·Progress·이벤트 구조.
- UX/UI 내비게이션·화면 통합·Recovery 6개 대 2단계.
- finite Goal 완료 정책의 첫 구현 조합.
- 오프라인 충돌 처리 수준.
- 개인정보·연구 이벤트 삭제·보관의 운영 승인.
- 실험 MDE·표본 수·기간·중단 기준.

## 다음 실행
Product Planning Phase 04를 종료한다. 사용자 요청 후 `product/05_architecture_and_design_handoff.md`를 시작점으로 Architecture Phase를 실행할 수 있다. 상세 UX/UI Design과 실제 코드 구현은 자동 실행하지 않는다.
