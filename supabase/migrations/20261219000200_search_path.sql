-- 보안 점검(advisors) 권고: 트리거 함수도 search_path를 고정한다 (함수 안에서 표 이름을 쓰지 않으므로 영향 없음)
alter function public.touch_synced_at() set search_path = '';
