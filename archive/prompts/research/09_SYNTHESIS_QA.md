# Stage 09 — SYNTHESIS_QA

실행 전 `prompts/research/MASTER.md`를 읽고 적용하라. Stage 00이 아니면 `research/active_run.txt` 또는 사용자가 명시한 실행 루트의 `progress.md`를 읽어 현재 상태를 확인하라. 실행 루트를 확정할 수 없으면 기존 연구를 덮어쓰지 말고 중단한다. `prompts/research/SCHEMAS.md`에서 Evidence Matrix, Sources JSON 및 현재 산출물과 관련된 절만 참조하라. 현재 단계만 한 배치 실행하고 저장 후 반드시 종료한다. 원본 전체나 타 단계 파일을 일괄 열지 않는다. 완료 기준을 충족하지 못하면 partial/blocked로 표시하고 다음 배치를 제안한다. 이미 완료된 단계라면 임의 재실행하지 않는다.

통합·품질 검증. SCHEMAS.md의 Executive Summary, Agent Handoff, Final Research Report & Decision Gate, 파일 검증 규칙을 읽는다. 먼저 progress.md의 partial/blocked/누락을 확인하고 수용하지 않은 핵심 공백은 사용자에게 보고한다. 다른 단계 전체 재수행 금지. 보고서 요약·핵심 근거를 사용하며 핵심 수치·반대 근거·출처 확인은 한 배치의 범위 안에서 우선 검증한다. 검증량이 많으면 배치 단위로 종료 후 같은 단계 재개한다.
JSON/CSV 파싱·ID 연결·중복·23개 산출물·수치/분모·확증편향·미검증 여부 검사. 누락된 연구는 blocked/insufficient evidence 표시만 가능하며 만들어내지 않는다. GO/CONDITIONAL GO/PIVOT/NO-GO/BLOCKED 판정은 다음 제품 탐색 단계에 한정한다. 실제 PMF 검증 주장 금지.
저장: 01_executive_summary.md, 09_research_limitations.md, 10_agent_handoff.md, 14_final_research_report.md, qa_report.md, progress.md. 완료 조건: 모든 핵심 결론에 근거·반대 근거/공백, 판단 변경 조건, 후속 작업/제약 및 파일 연결, 검증 통과 또는 미해결 표시. 전체 완료 여부를 실제 상태에 따라 보고한다. 이후 Product Strategy/Behavior Design 단계는 별도 사용자 요청으로 시작.
