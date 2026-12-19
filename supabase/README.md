# 무화과 서버 (Supabase)

앱 기록 백업·여러 기기·친구 기능을 위한 서버. 표 구조와 권한 규칙은 `migrations/`, 서버 함수는 `functions/`.

## 처음 한 번 설정 (순서대로)
1. **프로젝트 만들기**: https://supabase.com → New project
   - Region: **Northeast Asia (Seoul)** 추천
   - Database password: 아무 데나 적어 두기 (앱에는 안 씀)
2. **DB 만들기**: 대시보드 → SQL Editor → `migrations/` 의 파일을 이름 순서대로 붙여 넣고 Run
   - `20261218000000_init.sql` → `20261218000100_apple_tokens.sql` → `20261219000000_friends.sql`
3. **Apple 로그인 켜기**: Authentication → Sign In / Providers → Apple → Enable
   - Client IDs: `io.github.jiyeongong.muhwagwa,host.exp.Exponent`
     (두 번째는 Expo Go로 개발할 때용. 앱스토어 출시 때 빼도 됨)
   - Secret Key 등 나머지 칸은 비워 둔다 (앱 안 로그인만 쓰므로 필요 없음)
4. **앱에 주소·공개 키 넣기**: Project Settings → API Keys
   - `mobile/.env.example` 을 `mobile/.env` 로 복사하고 Project URL, **Publishable key** 를 넣는다
   - `secret` / `service_role` 키는 절대 앱에 넣지 않는다
   - (선택) Apple 개발자 프로그램 가입 전에 시험하려면: Authentication → Sign In / Providers → **Allow anonymous sign-ins** 켜기.
     개발 모드 앱의 가입 화면에 "(개발용) Apple 없이 들어가기"가 생긴다. **출시 전엔 반드시 끈다.**
5. **서버 함수 올리기** (계정 삭제 때 Apple 연결 끊기용):
   ```
   npx supabase login
   npx supabase link --project-ref <프로젝트 ref>
   npx supabase functions deploy apple-auth-code
   npx supabase functions deploy delete-account
   ```
   이 저장소엔 `config.toml` 이 없어 위 명령이 "Missing required field in config" 로 멈춘다.
   그럴 땐 빈 폴더에서 `npx supabase init` → `link` 한 뒤 `supabase/functions/` 를 그 폴더로 복사하고
   `npx supabase functions deploy apple-auth-code delete-account --workdir <그 폴더>` 로 올린다.
6. **Apple 비밀 값 넣기** (Apple 개발자 프로그램 가입 후):
   ```
   npx supabase secrets set APPLE_TEAM_ID=XXXXXXXXXX APPLE_KEY_ID=XXXXXXXXXX \
     APPLE_CLIENT_ID=io.github.jiyeongong.muhwagwa \
     APPLE_PRIVATE_KEY="$(cat AuthKey_XXXXXXXXXX.p8)"
   ```
   값이 없으면 계정 삭제는 되지만 Apple 연결 끊기는 건너뛴다 (TestFlight까지는 괜찮고, 앱스토어 출시 전엔 필요).

## 규칙 점검 (서버 없이)
```
cd supabase && npm install && npm run check
```
다른 사람 기록 접근 막기, 오래된 고침 무시, 계정 삭제 시 기록 삭제, 친구·응원·함께하는 도전 규칙 등 50개 항목을 확인한다.

## 친구 기능 구조
- 친구 코드(6자리)를 넣으면 서로 친구가 된다. 표(friendships, cheers, invites)는 앱에서 직접 못 읽고, `friend_gardens()`·`send_cheer()` 같은 함수로만 다룬다.
- 친구에게 보이는 것: 별명, 목표 이름, 매일 할 일, 체크한 날, 딴 무화과 수. 실명·이메일·"할 시간" 메모·알림 시간은 안 보인다.
- 응원은 정해진 4가지 문구 중 하나, 한 친구에게 하루 한 번.
- 함께하는 도전: 같은 `together_id`를 가진 도전끼리 서로의 체크를 본다.

## 테스트 이용 현황 보기
대시보드 → SQL Editor:
```sql
select * from usage_summary order by joined_at;
```
- 가입일, 마지막 로그인, 목표 수, 시작한/끝낸 7일 도전 수, 체크 수, 마지막 체크 날짜
- 이 화면(view)은 개발자만 볼 수 있다. 앱 사용자는 접근할 수 없게 막아 두었다.

첫 7일을 끝까지 갔는지 / 두 번째 도전을 시작했는지:
```sql
select full_name,
       challenges_finished >= 1 as finished_first,
       challenges_started >= 2 as started_second
from usage_summary;
```
