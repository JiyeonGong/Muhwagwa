import type { SQLiteDatabase } from 'expo-sqlite';

import type {
  CompletionPolicy,
  GoalKind,
  GoalState,
  LogOutcome,
  MeasurementType,
} from '@/domain/model';

export interface DatabasePort {
  readonly database: SQLiteDatabase;
}

export type ResearchConsent = {
  granted: boolean;
  version: string;
};

export interface ResearchConsentRepository {
  get(): Promise<ResearchConsent | null>;
  set(consent: ResearchConsent): Promise<void>;
}

export type GoalDraftInput = {
  actionTitle: string;
  completionPolicy: CompletionPolicy;
  directionTitle?: string;
  directionId?: string;
  endLocalDate?: string;
  goalKind: GoalKind;
  goalTitle: string;
  ifThenCueText?: string;
  ifThenCueType?: 'time' | 'situation';
  localTime?: string;
  measurementType: MeasurementType;
  plannedValue?: number;
  scheduleKind: 'one_time' | 'recurring';
  startLocalDate: string;
  targetUnit?: string;
  targetValue?: number;
  timeZone: string;
  unit?: string;
  weekdaysMask?: number;
};

export type GoalSummary = {
  actionTitle: string;
  directionTitle?: string;
  id: string;
  state: GoalState;
  title: string;
};

export type DirectionSummary = { id: string; title: string };

export type OccurrenceListItem = {
  actionTitle: string;
  actualValue?: number;
  goalId: string;
  goalState: GoalState;
  goalTitle: string;
  id: string;
  localTime?: string;
  outcome?: LogOutcome;
  plannedLocalDate: string;
  plannedValue?: number;
  unit?: string;
  version?: number;
};

export type GoalDetail = GoalSummary & {
  completedCount: number;
  endLocalDate?: string;
  executionCount: number;
  ifThenCueText?: string;
  kind: GoalKind;
  localTime?: string;
  recentOccurrences: OccurrenceListItem[];
  scheduleKind?: 'one_time' | 'recurring';
  startLocalDate: string;
  totalScheduled: number;
  unrecordedCount: number;
  weekdaysMask?: number;
};

export type SaveLogInput = {
  actionLocalDate: string;
  actualValue?: number;
  expectedVersion?: number;
  idempotencyKey: string;
  occurrenceId: string;
  outcome: LogOutcome;
};

export interface CoreRepository {
  completeOnboarding(granted: boolean): Promise<void>;
  createAdHocLog(goalId: string, input: Omit<SaveLogInput, 'occurrenceId'>): Promise<string>;
  createGoal(input: GoalDraftInput, activate: boolean): Promise<string>;
  deleteLog(occurrenceId: string, idempotencyKey: string, expectedVersion: number): Promise<void>;
  getGoalDetail(goalId: string): Promise<GoalDetail | null>;
  getOccurrence(occurrenceId: string): Promise<OccurrenceListItem | null>;
  getOnboardingState(): Promise<{ completed: boolean; consent: ResearchConsent | null }>;
  listDirections(): Promise<DirectionSummary[]>;
  listGoals(): Promise<GoalSummary[]>;
  listPausedGoals(): Promise<GoalSummary[]>;
  listToday(localDate: string): Promise<OccurrenceListItem[]>;
  saveLog(input: SaveLogInput): Promise<void>;
}
