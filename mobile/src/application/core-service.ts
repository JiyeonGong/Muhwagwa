import type { Clock, IdGenerator } from '@/application/ports/platform';
import type {
  CoreRepository,
  GoalDraftInput,
  SaveLogInput,
} from '@/application/ports/repositories';
import { toLocalDate } from '@/domain/time-policy';

export type ChangeTopic = 'goals' | 'today' | 'progress' | 'settings';

export interface ChangeBus {
  publish(...topics: ChangeTopic[]): void;
  subscribe(listener: (topics: readonly ChangeTopic[]) => void): () => void;
}

export class CoreService {
  constructor(
    private readonly repository: CoreRepository,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
    private readonly changes: ChangeBus,
  ) {}

  get todayLocalDate(): string {
    return toLocalDate(this.clock.now(), this.clock.timeZone());
  }

  get timeZone(): string {
    return this.clock.timeZone();
  }

  onboardingState() {
    return this.repository.getOnboardingState();
  }

  async completeOnboarding(granted: boolean): Promise<void> {
    await this.repository.completeOnboarding(granted);
    this.changes.publish('settings');
  }

  listToday() {
    return this.repository.listToday(this.todayLocalDate);
  }

  listPausedGoals() {
    return this.repository.listPausedGoals();
  }

  listGoals() {
    return this.repository.listGoals();
  }

  listDirections() {
    return this.repository.listDirections();
  }

  goalDetail(goalId: string) {
    return this.repository.getGoalDetail(goalId);
  }

  occurrence(occurrenceId: string) {
    return this.repository.getOccurrence(occurrenceId);
  }

  async createGoal(input: Omit<GoalDraftInput, 'timeZone'>, activate: boolean): Promise<string> {
    const normalized: GoalDraftInput = {
      ...input,
      actionTitle: input.actionTitle.trim(),
      directionTitle: input.directionTitle?.trim() || undefined,
      goalTitle: input.goalTitle.trim(),
      ifThenCueText: input.ifThenCueText?.trim() || undefined,
      timeZone: this.timeZone,
    };
    if (!normalized.goalTitle || !normalized.actionTitle) {
      throw new Error('목표와 행동을 모두 입력해 주세요.');
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized.startLocalDate)) {
      throw new Error('시작일은 YYYY-MM-DD 형식으로 입력해 주세요.');
    }
    if (normalized.endLocalDate && !/^\d{4}-\d{2}-\d{2}$/.test(normalized.endLocalDate)) {
      throw new Error('종료일은 YYYY-MM-DD 형식으로 입력해 주세요.');
    }
    if (normalized.endLocalDate && normalized.endLocalDate < normalized.startLocalDate) {
      throw new Error('종료일은 시작일보다 빠를 수 없습니다.');
    }
    if (normalized.localTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(normalized.localTime)) {
      throw new Error('시간은 HH:mm 형식으로 입력해 주세요.');
    }
    if (normalized.scheduleKind === 'recurring' && !normalized.weekdaysMask) {
      throw new Error('반복할 요일을 하나 이상 선택해 주세요.');
    }
    if (activate && normalized.completionPolicy !== 'manual' && normalized.targetValue === undefined) {
      throw new Error('완료 기준의 목표량을 입력해 주세요.');
    }
    if (activate && normalized.completionPolicy === 'target_measure' && !normalized.targetUnit) {
      throw new Error('행동량 완료 기준의 단위를 입력해 주세요.');
    }

    const goalId = await this.repository.createGoal(normalized, activate);
    this.changes.publish('goals', 'today', 'progress');
    return goalId;
  }

  async saveLog(input: Omit<SaveLogInput, 'idempotencyKey'>): Promise<void> {
    await this.repository.saveLog({ ...input, idempotencyKey: this.ids.create() });
    this.changes.publish('today', 'goals', 'progress');
  }

  async deleteLog(occurrenceId: string, expectedVersion: number): Promise<void> {
    await this.repository.deleteLog(occurrenceId, this.ids.create(), expectedVersion);
    this.changes.publish('today', 'goals', 'progress');
  }

  async createAdHocLog(
    goalId: string,
    input: Omit<SaveLogInput, 'idempotencyKey' | 'occurrenceId'>,
  ): Promise<string> {
    const occurrenceId = await this.repository.createAdHocLog(goalId, {
      ...input,
      idempotencyKey: this.ids.create(),
    });
    this.changes.publish('today', 'goals', 'progress');
    return occurrenceId;
  }
}
