// 계정 삭제: Apple 연결을 끊고(가능하면) → 계정과 모든 기록을 지운다.
// 표들은 auth.users 에 on delete cascade 로 묶여 있어 함께 지워진다.
import { appleConfigured, revokeToken } from '../_shared/apple.ts';
import { admin, json, requestUser } from '../_shared/clients.ts';

Deno.serve(async (req) => {
  const user = await requestUser(req);
  if (!user) return json({ error: 'unauthorized' }, 401);
  const db = admin();

  if (appleConfigured()) {
    const { data } = await db.from('apple_tokens').select('refresh_token').eq('user_id', user.id).maybeSingle();
    if (data?.refresh_token) {
      try {
        await revokeToken(data.refresh_token);
      } catch (e) {
        // 토큰이 이미 만료됐어도 계정 삭제는 반드시 끝낸다 (Apple 안내)
        console.warn(e);
      }
    }
  }

  const { error } = await db.auth.admin.deleteUser(user.id);
  if (error) return json({ error: error.message }, 500);
  return json({ ok: true });
});
