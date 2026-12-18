-- 가입 때 앱이 프로필을 직접 만들면(동의 시각 저장) friend_code 기본값으로 new_friend_code()가 불린다.
-- 이 함수는 무작위 코드만 돌려주므로 로그인 사용자에게 실행을 허용한다.
grant execute on function public.new_friend_code() to authenticated;
