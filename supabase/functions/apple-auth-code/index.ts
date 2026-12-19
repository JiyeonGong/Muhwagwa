// 로그인 직후 앱이 Apple authorization code를 보내면 refresh token으로 바꿔 저장한다.
// (계정 삭제 때 Apple 연결을 끊기 위해서만 쓴다)
import { appleConfigured, exchangeCode } from '../_shared/apple.ts';
import { admin, json, requestUser } from '../_shared/clients.ts';

Deno.serve(async (req) => {
  const user = await requestUser(req);
  if (!user) return json({ error: 'unauthorized' }, 401);
  if (!appleConfigured()) return json({ skipped: 'apple secrets not set' });
  const { code } = await req.json().catch(() => ({}));
  if (typeof code !== 'string' || !code) return json({ error: 'code required' }, 400);

  const refreshToken = await exchangeCode(code);
  if (refreshToken) {
    const { error } = await admin()
      .from('apple_tokens')
      .upsert({ user_id: user.id, refresh_token: refreshToken, updated_at: new Date().toISOString() });
    if (error) return json({ error: error.message }, 500);
  }
  return json({ ok: true });
});
