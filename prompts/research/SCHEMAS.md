# 산출물·검증 스키마 (필요한 제목의 절만 읽을 것)
경로는 활성 실행 루트에 상대적이다. 현재 단계와 관련된 절만 적용한다.

## 17. Required Deliverables

프로젝트 루트 디렉터리 하위에 research/ 디렉터리를 생성하고 다음 산출물을 저장한다.

- research/00_research_plan.md
- research/01_executive_summary.md
- research/02_consumer_trends.md
- research/03_behavioral_science.md
- research/04_goal_duration_analysis.md
- research/05_user_pain_points.md
- research/06_competitor_analysis.md
- research/07_product_opportunities.md
- research/08_user_research_plan.md
- research/09_research_limitations.md
- research/10_agent_handoff.md
- research/evidence_matrix.csv
- research/sources.json
- research/hypotheses.json
- research/search_log.md
- research/11_motivation_and_retention.md
- research/12_ai_opportunities.md
- research/13_market_and_business_viability.md
- research/14_final_research_report.md
- research/competitor_matrix.csv
- research/experiments.json
- research/progress.md
- research/qa_report.md

위 목록은 실행 루트 기준이며 MASTER.md의 정책을 따른다. 결과 파일은 실제로 생성한다. 접근 제한으로 조사하지 못한 영역은 해당 보고서에 blocked/insufficient evidence 및 이유를 기록한다. 검증되지 않은 내용을 채우지 않는다.

기존 프로젝트 파일은 수정하거나 삭제하지 않는다.

### Executive Summary

핵심 리서치 결과를 빠르게 이해할 수 있도록 다음 내용을 포함한다.

- 연구 목적
- 핵심 발견 사항
- 초기 가설의 검증 결과
- 가장 중요한 사용자 문제
- 단기목표와 장기목표 비교 결과
- 추천하는 목표 설정 모델
- 시장 기회
- 제품 차별화 가능성
- 연구의 한계
- 후속 검증 과제

### Evidence Matrix

CSV 파일에 다음 필드를 포함한다.

claim_id, claim, research_track, source_id, study_id, evidence_type, publication_year, sample_size, target_population, methodology, intervention, comparator, duration, follow_up, metric, numerator, denominator, result, effect_size_type, effect_size, confidence_interval, source_locator, evidence_direction, claim_status, confidence_level, confidence_rationale, limitations, product_implication, verification_status

### Sources JSON

각 출처에 다음 필드를 포함한다.

source_id, study_id, title, authors, publication_date, data_collection_period, publisher, source_type, url, doi, accessed_at, full_text_access, summary, limitations, verification_status

확인되지 않은 값은 null로 저장한다.

### Hypotheses JSON

각 가설에 다음 필드를 포함한다.

hypothesis_id, hypothesis, target_segment, problem, proposed_solution, related_claim_ids, supporting_evidence, contradicting_evidence, status, confidence_level, product_implication, validation_method, related_experiment_ids, expected_behavior_change, success_metric, potential_harm, priority, priority_rationale

가설 상태는 다음 값 중 하나를 사용한다.

- Supported
- Partially Supported
- Contradicted
- Insufficient Evidence
- Not Tested

### Product Opportunities & Competitor Matrix

최소 3개 제품 컨셉 후보를 비교한다. 예: 일반 단기 챌린지, 목표 분해 도구, 적응형 목표 코치 등은 검증되지 않은 후보일 뿐이다. AI 없는 기준안과 기존 도구 개선안도 고려한다.
- 근거가 있는 잠재 세그먼트와 JTBD를 정리한다. 3~5개 페르소나 후보는 인터뷰 전까지 가설로 표시한다.
- 사용자 문제 우선순위는 빈도, 심각도, 기존 해결책의 한계, 해결 의향, 실행 가능성, 사업성을 기준으로 1~5점 또는 Unknown으로 기록한다. 점수 기준·가중치·근거를 공개한다. 자료가 없는 항목을 임의의 점수로 채우지 않는다.
- 초기 5~8개, 확장 시 10개 이상 가설을 탐색 목표로 하되 근거가 뒷받침하는 범위만 작성한다. 예상 기능과 MVP 포함/제외 후보, 위험, 검증 방법을 기록하고 사양·UI·기술 스택은 확정하지 않는다.
- competitor_matrix.csv는 competitor_id, name, market, competitor_type, status, checked_at, target, value_proposition, goal_model, onboarding, failure_recovery, personalization, ai, rewards, social, price, currency, platform, pricing_model, public_metrics, strengths, weaknesses, source_ids, limitations 필드를 사용한다.

### User Research Plan

데스크 리서치의 한계를 보완하기 위해 실제 잠재 사용자를 대상으로 수행할 연구 계획을 작성한다.

- 사용자 인터뷰 질문
- 정량적 설문 문항
- 사용자 모집 기준
- 가설별 검증 방법
- 목표 기간별 비교 실험
- 행동 개시율 측정 방법
- 목표 달성률 측정 방법
- 목표 종료 이후 행동 유지율 측정 방법
- 실패 후 재도전율 측정 방법
- 예상되는 교란변수
- 성공 및 실패 판단 기준

### 핵심 검증 실험 설계

- 발견 연구: 잠재 사용자 인터뷰 및 설문(최근 목표 설정, 실제 행동, 실패 경험, 사용 중인 대안, 구체적 결제 행동). 유도 질문을 피하고 반대 사례도 수집한다.
- 수요 검증: 랜딩페이지 컨셉 비교, 사용 의향과 실제 클릭·가입·결제 행동을 구분한다. 허위 결제나 오인 유도는 하지 않는다.
- 비교 실험: A(장기목표), B(단기목표), C(계층형 목표)를 공통 최종 목적·총 행동량·평가 시점·알림·보상 조건으로 가능한 한 맞춘다. 과정/결과 및 적응형/고정형은 별도의 실험 축으로 평가한다. 필요시 기존 도구 또는 일반 목표 설정 대조군을 추가한다.
- 측정 설계: 목표 설정자 대비 첫 행동 개시율, 전체 배정 참여자 대비 목표 달성률, 공통 관찰 기간의 행동 실행률/총 행동량, 실패 후 재도전율(실패 사용자 기준), 종료 후 행동 유지율, 자기효능감, 부담, 앱 D1/D7/D30 리텐션을 명시적으로 정의한다.
- 실험별 primary outcome, secondary outcomes, guardrail metrics(부담, 죄책감, 자율성, 안전성), 관찰 기간 및 추적 시점을 정한다. 목표 기간이 서로 다르면 공통 평가 시점으로 비교한다.
- 무작위 배정 가능성, 기준선, 교란변수, 이탈/결측치 처리, 분석 대상(가능하면 배정 기준), 기대 효과가 아닌 최소 의미 있는 변화량 및 표본 수 산정 근거를 작성한다. 정보가 부족하면 탐색적 파일럿으로 계획한다.
- D1/D7/D30 리텐션의 기산점과 코호트, 실제 행동 측정 방법 및 분모를 정의하고 성취 후 자연스러운 앱 졸업을 실패로 자동 분류하지 않는다.

experiments.json은 experiment_id, hypothesis_ids, research_question, population, recruitment, arms, controls, primary_metric, secondary_metrics, guardrails, metric_definitions, duration, follow_up, sample_size_rationale, confounders, missing_data_plan, decision_rule, limitations, status를 포함한다. 이번 단계에서 실험을 실행하지 않으며 status는 planned 등 실제 상태만 기록한다.

### Agent Handoff

후속 Product Strategy Agent가 원본 리서치를 다시 수행하지 않고도 작업을 이어갈 수 있도록 다음 항목을 정리한다.

- 프로젝트 배경
- 검증된 핵심 사실
- 검증되지 않은 가설
- 주요 Claim ID
- 핵심 사용자 문제
- 추천 사용자 세그먼트
- 서비스 가치 제안 후보
- 목표 설정 모델 후보
- 제품 기획 시 반드시 고려해야 할 제약
- 우선 검증할 MVP 가설
- 추가 조사가 필요한 항목
- 참조할 파일 경로
- 우선순위가 높은 HYP/EXP ID와 연결된 CLM/SRC ID
- 강한 반대 근거, 근거 공백, 재검토 조건
- 후속 Product Strategy Agent 및 Behavior Design Agent의 작업 범위와 의사결정 금지 사항

### Final Research Report & Decision Gate

최종 보고서는 다음 세 가지 질문을 구분해 답한다.
1. 갓생 및 지속 가능한 자기계발에 대한 수요가 존재하는가?
2. 어떤 목표 설계가 실제 행동과 장기 성취를 개선하는가? 단기목표의 우월성에 직접 비교 근거가 있는가?
3. 그 개선을 제공하는 앱에 해결되지 않은 사용자 문제, 기존 대안 대비 차별성 및 사업 기회가 존재하는가?

핵심 연구 질문, 비교 결과, 효과 수치(존재할 때), 분야별 차이, 타깃 후보, 차별화 컨셉, MVP 검증 순서, 주요 리스크, 미검증 항목을 종합한다.

다음 권고 상태 중 하나를 선택한다. 이는 정식 출시 또는 개발 승인 판단이 아니라 다음 제품 탐색 단계에 대한 권고다.
- GO: 충분히 근거 있는 사용자 문제와 검증할 제품 가설이 있으며 후속 제품 기획·검증 단계 진행이 타당함.
- CONDITIONAL GO: 핵심 가설에 불확실성이 있어 특정 검증을 우선 수행해야 함.
- PIVOT: 초기 단기목표 중심 해결책보다 다른 문제 또는 목표 설정 모델에 더 유력한 근거가 있음.
- NO-GO: 핵심 사용자 문제 또는 해결책의 타당성에 충분한 반대 근거가 있거나 중요한 위험이 통제 불가능함.
- BLOCKED / INSUFFICIENT EVIDENCE: 환경 또는 데이터 제약으로 위 판단을 책임 있게 내릴 수 없음. 이는 실패 또는 NO-GO와 다름.

문제 수요, 해결책 효과, 차별화/사업성, 안전성에 대한 판단을 각각 표시하고, 최종 권고의 근거 ID, 반대 근거, 판단을 바꿀 조건을 기록한다. 사용자 인터뷰나 실제 제품 실험 없이 제품-시장 적합성(PMF), 매출, 리텐션을 검증 완료로 선언하지 않는다.

### 파일 검증 규칙

CSV는 UTF-8 및 일관된 헤더로 작성한다. 누락 숫자는 빈 필드로 두고 사유를 limitations에 기록한다. JSON은 유효한 배열/객체 형식으로 저장하고 확인되지 않은 값은 null로 둔다. 파일 경로와 모든 ID 연결의 존재 여부, 중복 ID, 검증 상태를 실제로 검사한다. 연구 결과와 별도로 QA 결과 및 미해결 사항을 qa_report.md에 기록한다.
