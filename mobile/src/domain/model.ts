export const GOAL_STATES = ['draft', 'active', 'paused', 'completed', 'ended'] as const;
export type GoalState = (typeof GOAL_STATES)[number];

export const GOAL_KINDS = ['finite', 'ongoing'] as const;
export type GoalKind = (typeof GOAL_KINDS)[number];

export const COMPLETION_POLICIES = [
  'target_occurrence_count',
  'target_measure',
  'manual',
] as const;
export type CompletionPolicy = (typeof COMPLETION_POLICIES)[number];

export const MEASUREMENT_TYPES = ['completion', 'count', 'duration', 'quantity'] as const;
export type MeasurementType = (typeof MEASUREMENT_TYPES)[number];

export const LOG_OUTCOMES = ['completed', 'partial', 'skipped', 'missed'] as const;
export type LogOutcome = (typeof LOG_OUTCOMES)[number];

export const RECOVERY_OPTIONS = [
  'maintain',
  'reduce',
  'reschedule',
  'pause',
  'replace',
  'end',
] as const;
export type RecoveryOption = (typeof RECOVERY_OPTIONS)[number];

export type Direction = {
  id: string;
  title: string;
  description?: string;
  archivedAt?: string;
};

export type Goal = {
  id: string;
  directionId?: string;
  title: string;
  kind: GoalKind;
  state: GoalState;
  startLocalDate: string;
  endLocalDate?: string;
  completionPolicy: CompletionPolicy;
  targetValue?: number;
  targetUnit?: string;
  timezone: string;
  archivedAt?: string;
};

export type Action = {
  id: string;
  goalId: string;
  title: string;
  measurementType: MeasurementType;
  plannedValue?: number;
  unit?: string;
  isPrimary: boolean;
  status: 'active' | 'retired';
};

export type ActionOccurrence = {
  id: string;
  goalId: string;
  actionId: string;
  revisionId: string;
  scheduleId?: string;
  occurrenceType: 'scheduled' | 'ad_hoc';
  plannedLocalDate: string;
  plannedLocalTime?: string;
  timezone: string;
  status: 'scheduled' | 'cancelled';
};

export type ActionLog = {
  id: string;
  occurrenceId: string;
  version: number;
  outcome: LogOutcome;
  actualValue?: number;
  unit?: string;
  actionAt?: string;
  actionLocalDate?: string;
  timezone?: string;
  evidenceType: 'self_reported' | 'sample_verified' | 'device_observed';
};
