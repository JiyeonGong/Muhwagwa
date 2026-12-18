import type { Clock } from '@/application/ports/platform';

export class FixedClock implements Clock {
  constructor(
    private readonly instant: Date,
    private readonly zone: string,
  ) {}

  now(): Date {
    return new Date(this.instant);
  }

  timeZone(): string {
    return this.zone;
  }
}
