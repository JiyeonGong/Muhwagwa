# Stage 00 — PLAN

실행 전 `prompts/research/MASTER.md`를 읽고 적용하라. Stage 00이 아니면 `research/active_run.txt` 또는 사용자가 명시한 실행 루트의 `progress.md`를 읽어 현재 상태를 확인하라. 실행 루트를 확정할 수 없으면 기존 연구를 덮어쓰지 말고 중단한다. `prompts/research/SCHEMAS.md`에서 Evidence Matrix, Sources JSON 및 현재 산출물과 관련된 절만 참조하라. 현재 단계만 한 배치 실행하고 저장 후 반드시 종료한다. 원본 전체나 타 단계 파일을 일괄 열지 않는다. 완료 기준을 충족하지 못하면 partial/blocked로 표시하고 다음 배치를 제안한다. 이미 완료된 단계라면 임의 재실행하지 않는다.

목표: Capability Check와 Research Planning만 수행한다. 기존 프로젝트와 실행 루트 확인, 파일 쓰기/웹 검색/URL 열람 가능 여부를 안전하게 점검한다. 검색 1회와 열람 1회까지만 허용하며 본 연구 수집은 하지 않는다. 로그인 방식(ChatGPT 구독 vs API)과 정확한 모델/추론 강도는 안전하게 확인 가능한 경우만 기록하고 비밀키는 출력하지 않는다. 접근이 불가능해도 우회 설치나 결제를 하지 않는다.

연구 계획에 PICO/PECO, 직접 비교 및 반대 가설(단기목표 무효/역효과, 무료 대안 충분, 트렌드≠앱 수요, AI 불필요), 포함/제외 기준, 핵심 질문, 1·2차 측정 지표, 검색 경로·종료 조건, 단계별 배치 계획, 근거 평가 기준을 기록한다. 초기 단계별 우선순위: C > D > B > A/E > G/H > F. 실행 순서는 파일 번호 순서다.

저장: 00_research_plan.md, progress.md, search_log.md, sources.json(빈 배열 허용), evidence_matrix.csv(스키마 헤더). 연구 루트의 포인터를 생성한다. 나머지 단계 pending. 완료 조건: 실행 경로, 도구 확인, 연구 계획, 파일 저장 검증. 웹 접근 전혀 불가면 blocked로 종료하고 계획만 보존한다. 다음 단계는 01_GOAL_EFFECT.md.
