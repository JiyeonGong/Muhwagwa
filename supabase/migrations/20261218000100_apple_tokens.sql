-- Sign in with Apple 토큰 (계정 삭제 때 Apple 연결을 끊는 데만 쓴다).
-- 정책(policy)이 없으므로 앱에서는 읽고 쓸 수 없고, Edge Function(서비스 키)만 다룬다.
create table public.apple_tokens (
  user_id uuid primary key references auth.users (id) on delete cascade,
  refresh_token text not null,
  updated_at timestamptz not null default now()
);
alter table public.apple_tokens enable row level security;
revoke all on public.apple_tokens from anon, authenticated;
