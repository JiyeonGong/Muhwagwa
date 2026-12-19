// Sign in with Apple REST API (토큰 교환·해지) 공용 코드.
// 필요한 비밀 값 (supabase secrets set 으로 넣는다):
//   APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY(.p8 내용), APPLE_CLIENT_ID(앱 번들 ID)
import { importPKCS8, SignJWT } from 'npm:jose@5';

const env = (k: string) => Deno.env.get(k) ?? '';

export function appleConfigured(): boolean {
  return !!(env('APPLE_TEAM_ID') && env('APPLE_KEY_ID') && env('APPLE_PRIVATE_KEY') && env('APPLE_CLIENT_ID'));
}

/** Apple에 보낼 client_secret (5분짜리 JWT) */
async function clientSecret(): Promise<string> {
  const key = await importPKCS8(env('APPLE_PRIVATE_KEY').replace(/\\n/g, '\n'), 'ES256');
  return new SignJWT({})
    .setProtectedHeader({ alg: 'ES256', kid: env('APPLE_KEY_ID') })
    .setIssuer(env('APPLE_TEAM_ID'))
    .setIssuedAt()
    .setExpirationTime('5m')
    .setAudience('https://appleid.apple.com')
    .setSubject(env('APPLE_CLIENT_ID'))
    .sign(key);
}

/** 로그인 때 받은 authorization code → refresh token */
export async function exchangeCode(code: string): Promise<string | null> {
  const res = await fetch('https://appleid.apple.com/auth/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env('APPLE_CLIENT_ID'),
      client_secret: await clientSecret(),
      code,
      grant_type: 'authorization_code',
    }),
  });
  if (!res.ok) throw new Error(`Apple 토큰 교환 실패 ${res.status}: ${await res.text()}`);
  const json = await res.json();
  return json.refresh_token ?? null;
}

/** 계정 삭제 때 Apple 연결 끊기 */
export async function revokeToken(refreshToken: string): Promise<void> {
  const res = await fetch('https://appleid.apple.com/auth/revoke', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env('APPLE_CLIENT_ID'),
      client_secret: await clientSecret(),
      token: refreshToken,
      token_type_hint: 'refresh_token',
    }),
  });
  if (!res.ok) throw new Error(`Apple 토큰 해지 실패 ${res.status}: ${await res.text()}`);
}
