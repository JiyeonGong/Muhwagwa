import { TZDate } from '@date-fns/tz';
import { format } from 'date-fns';

export function toLocalDate(instant: Date, timeZone: string): string {
  return format(TZDate.tz(timeZone, instant), 'yyyy-MM-dd');
}
