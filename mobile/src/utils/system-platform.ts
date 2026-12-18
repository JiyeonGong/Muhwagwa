import { randomUUID } from 'expo-crypto';

import type { Clock, IdGenerator } from '@/application/ports/platform';
export { toLocalDate } from '@/domain/time-policy';

export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }

  timeZone(): string {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  }
}

export class CryptoIdGenerator implements IdGenerator {
  create(): string {
    return randomUUID();
  }
}
