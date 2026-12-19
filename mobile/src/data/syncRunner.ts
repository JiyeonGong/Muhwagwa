// 동기화를 한 번에 하나만 돌리고, 도는 중에 또 요청이 오면 끝난 뒤 한 번 더 돈다.
// 동기화로 서버에서 받은 게 있으면 화면들이 다시 그리도록 알린다.
import type { Db } from '@/data/db';
import { supabase, supabaseRemote } from '@/data/supabase';
import { syncOnce } from '@/data/sync';

let running: Promise<void> | null = null;
let again = false;
const listeners = new Set<() => void>();

/** 서버에서 바뀐 게 들어왔을 때 부른다. 해제 함수를 돌려준다. */
export function onRemoteChange(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function requestSync(db: Db): Promise<void> {
  if (!supabase) return Promise.resolve();
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      const { data } = await supabase.auth.getSession();
      if (!data.session) return;
      try {
        const { pulled } = await syncOnce(db, supabaseRemote(supabase));
        if (pulled > 0) listeners.forEach((cb) => cb());
      } catch (e) {
        // 인터넷이 없을 때 등: 기록은 기기에 남아 있으니 다음에 다시 올린다
        console.warn('동기화 실패', e);
        return;
      }
    } while (again);
  })().finally(() => {
    running = null;
  });
  return running;
}
