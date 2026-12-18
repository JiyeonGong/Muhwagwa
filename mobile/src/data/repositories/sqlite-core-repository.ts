import type { SQLiteDatabase } from 'expo-sqlite';

import type { Clock, IdGenerator } from '@/application/ports/platform';
import type {
  CoreRepository,
  DirectionSummary,
  GoalDetail,
  GoalDraftInput,
  GoalSummary,
  OccurrenceListItem,
  ResearchConsent,
  SaveLogInput,
} from '@/application/ports/repositories';
import { runWriteTransaction } from '@/data/database/transaction-runner';
import { enqueueResearchEvent } from '@/data/events/event-outbox';
import { addLocalDays, projectOccurrenceDates } from '@/domain/occurrence-policy';
import { toLocalDate } from '@/domain/time-policy';

type SettingRow = { value_json: string };
type GoalRow = {
  action_title: string;
  direction_title: string | null;
  id: string;
  state: GoalSummary['state'];
  title: string;
};
type OccurrenceRow = {
  action_title: string;
  actual_value: number | null;
  goal_id: string;
  goal_state: OccurrenceListItem['goalState'];
  goal_title: string;
  id: string;
  local_time: string | null;
  outcome: OccurrenceListItem['outcome'] | null;
  planned_local_date: string;
  planned_value: number | null;
  unit: string | null;
  version_no: number | null;
};
type DetailRow = GoalRow & {
  end_local_date: string | null;
  if_then_cue_text: string | null;
  kind: GoalDetail['kind'];
  local_time: string | null;
  schedule_kind: GoalDetail['scheduleKind'] | null;
  start_local_date: string;
  timezone: string;
  weekdays_mask: number | null;
};
type CountRow = {
  completed_count: number;
  execution_count: number;
  total_scheduled: number;
  unrecorded_count: number;
};
type ActiveLogRow = { id: string; version_no: number };
type IdRow = { id: string };

const OCCURRENCE_SELECT = `
  SELECT o.id, o.goal_id, o.planned_local_date, o.planned_local_time AS local_time,
    o.planned_value, o.unit, g.title AS goal_title, g.state AS goal_state,
    a.title AS action_title, l.outcome, l.actual_value, l.version_no
  FROM action_occurrences o
  JOIN goals g ON g.id = o.goal_id
  JOIN actions a ON a.id = o.action_id
  LEFT JOIN action_log_versions l
    ON l.occurrence_id = o.id AND l.version_status = 'active'
`;

function mapGoal(row: GoalRow): GoalSummary {
  return {
    actionTitle: row.action_title,
    directionTitle: row.direction_title ?? undefined,
    id: row.id,
    state: row.state,
    title: row.title,
  };
}

function mapOccurrence(row: OccurrenceRow): OccurrenceListItem {
  return {
    actionTitle: row.action_title,
    actualValue: row.actual_value ?? undefined,
    goalId: row.goal_id,
    goalState: row.goal_state,
    goalTitle: row.goal_title,
    id: row.id,
    localTime: row.local_time ?? undefined,
    outcome: row.outcome ?? undefined,
    plannedLocalDate: row.planned_local_date,
    plannedValue: row.planned_value ?? undefined,
    unit: row.unit ?? undefined,
    version: row.version_no ?? undefined,
  };
}

export class SqliteCoreRepository implements CoreRepository {
  constructor(
    private readonly database: SQLiteDatabase,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  async getOnboardingState(): Promise<{
    completed: boolean;
    consent: ResearchConsent | null;
  }> {
    const [onboarding, consent] = await Promise.all([
      this.database.getFirstAsync<SettingRow>(
        "SELECT value_json FROM app_settings WHERE key = 'onboarding_completed'",
      ),
      this.database.getFirstAsync<SettingRow>(
        "SELECT value_json FROM app_settings WHERE key = 'research_consent'",
      ),
    ]);
    return {
      completed: onboarding ? (JSON.parse(onboarding.value_json) as boolean) : false,
      consent: consent ? (JSON.parse(consent.value_json) as ResearchConsent) : null,
    };
  }

  async completeOnboarding(granted: boolean): Promise<void> {
    const now = this.clock.now().toISOString();
    await runWriteTransaction(this.database, async (transaction) => {
      const settings = [
        ['onboarding_completed', JSON.stringify(true)],
        ['research_consent', JSON.stringify({ granted, version: 'v1' })],
        ['pseudonymous_participant_id', JSON.stringify(this.ids.create())],
      ] as const;
      for (const [key, value] of settings) {
        await transaction.runAsync(
          `INSERT INTO app_settings (key, value_json, updated_at) VALUES (?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`,
          key,
          value,
          now,
        );
      }
      if (!granted) {
        await transaction.runAsync(
          "UPDATE analytics_events SET status = 'discarded' WHERE status IN ('queued', 'failed')",
        );
      }
    });
  }

  async createGoal(input: GoalDraftInput, activate: boolean): Promise<string> {
    const now = this.clock.now().toISOString();
    const goalId = this.ids.create();
    const actionId = this.ids.create();
    const directionId = input.directionId ?? (input.directionTitle ? this.ids.create() : null);

    await runWriteTransaction(this.database, async (transaction) => {
      if (!input.directionId && directionId && input.directionTitle) {
        await transaction.runAsync(
          `INSERT INTO directions (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)`,
          directionId,
          input.directionTitle,
          now,
          now,
        );
      }
      await transaction.runAsync(
        `INSERT INTO goals (
          id, direction_id, title, kind, state, start_local_date, end_local_date,
          completion_policy, target_value, target_unit, timezone, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        goalId,
        directionId,
        input.goalTitle,
        input.goalKind,
        activate ? 'active' : 'draft',
        input.startLocalDate,
        input.endLocalDate ?? null,
        input.completionPolicy,
        input.targetValue ?? null,
        input.targetUnit ?? null,
        input.timeZone,
        now,
        now,
      );
      await transaction.runAsync(
        `INSERT INTO actions (
          id, goal_id, title, measurement_type, planned_value, unit, is_primary, status,
          if_then_cue_type, if_then_cue_text, if_then_status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 1, 'active', ?, ?, ?, ?, ?)`,
        actionId,
        goalId,
        input.actionTitle,
        input.measurementType,
        input.plannedValue ?? null,
        input.unit ?? null,
        input.ifThenCueText ? input.ifThenCueType ?? 'situation' : null,
        input.ifThenCueText ?? null,
        input.ifThenCueText ? 'active' : null,
        now,
        now,
      );

      if (!activate) {
        return;
      }

      const revisionId = this.ids.create();
      const scheduleId = this.ids.create();
      const snapshot = JSON.stringify({
        action: {
          measurementType: input.measurementType,
          plannedValue: input.plannedValue,
          unit: input.unit,
        },
        goal: {
          completionPolicy: input.completionPolicy,
          endLocalDate: input.endLocalDate,
          kind: input.goalKind,
          startLocalDate: input.startLocalDate,
          targetUnit: input.targetUnit,
          targetValue: input.targetValue,
        },
        schedule: {
          kind: input.scheduleKind,
          localTime: input.localTime,
          weekdaysMask: input.weekdaysMask,
        },
      });
      await transaction.runAsync(
        `INSERT INTO goal_revisions (
          id, goal_id, sequence_no, revision_type, effective_at, actor, after_json, created_at
        ) VALUES (?, ?, 1, 'initial', ?, 'user', ?, ?)`,
        revisionId,
        goalId,
        now,
        snapshot,
        now,
      );
      await transaction.runAsync(
        `INSERT INTO action_schedules (
          id, action_id, revision_id, kind, start_local_date, end_local_date,
          weekdays_mask, local_time, timezone, effective_from, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        scheduleId,
        actionId,
        revisionId,
        input.scheduleKind,
        input.startLocalDate,
        input.endLocalDate ?? null,
        input.scheduleKind === 'recurring' ? input.weekdaysMask ?? null : null,
        input.localTime ?? null,
        input.timeZone,
        now,
        now,
      );

      const horizon = input.endLocalDate ?? addLocalDays(input.startLocalDate, 89);
      const dates = projectOccurrenceDates(
        {
          endLocalDate: input.endLocalDate,
          kind: input.scheduleKind,
          startLocalDate: input.startLocalDate,
          weekdaysMask: input.weekdaysMask,
        },
        horizon,
      );
      for (const date of dates) {
        await transaction.runAsync(
          `INSERT OR IGNORE INTO action_occurrences (
            id, goal_id, action_id, schedule_id, revision_id, occurrence_type,
            planned_local_date, planned_local_time, timezone, planned_value, unit,
            status, is_original_plan, idempotency_key, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, 'scheduled', ?, ?, ?, ?, ?, 'scheduled', 1, ?, ?, ?)`,
          this.ids.create(),
          goalId,
          actionId,
          scheduleId,
          revisionId,
          date,
          input.localTime ?? null,
          input.timeZone,
          input.plannedValue ?? null,
          input.unit ?? null,
          `schedule:${scheduleId}:${date}:${input.localTime ?? ''}:${revisionId}`,
          now,
          now,
        );
      }
      await transaction.runAsync(
        `INSERT INTO goal_state_transitions (
          id, goal_id, from_state, to_state, reason_code, revision_id, actor, occurred_at, idempotency_key
        ) VALUES (?, ?, 'draft', 'active', 'activate', ?, 'user', ?, ?)`,
        this.ids.create(),
        goalId,
        revisionId,
        now,
        `activate:${goalId}`,
      );
    });

    if (activate) {
      await enqueueResearchEvent(this.database, {
        consentVersion: 'v1',
        eventId: this.ids.create(),
        eventName: 'goal_created',
        eventVersion: 1,
        localDate: input.startLocalDate,
        occurredAt: now,
        properties: { goal_kind: input.goalKind, schedule_kind: input.scheduleKind },
        subjectId: goalId,
        subjectType: 'goal',
        timeZone: input.timeZone,
      }).catch(() => false);
    }

    return goalId;
  }

  async listGoals(): Promise<GoalSummary[]> {
    const rows = await this.database.getAllAsync<GoalRow>(
      `SELECT g.id, g.title, g.state, d.title AS direction_title, a.title AS action_title
       FROM goals g
       LEFT JOIN directions d ON d.id = g.direction_id
       JOIN actions a ON a.goal_id = g.id AND a.is_primary = 1 AND a.status = 'active'
       WHERE g.archived_at IS NULL
       ORDER BY g.updated_at DESC`,
    );
    return rows.map(mapGoal);
  }

  async listDirections(): Promise<DirectionSummary[]> {
    return this.database.getAllAsync<DirectionSummary>(
      `SELECT id, title FROM directions WHERE archived_at IS NULL ORDER BY updated_at DESC`,
    );
  }

  async listPausedGoals(): Promise<GoalSummary[]> {
    const goals = await this.listGoals();
    return goals.filter((goal) => goal.state === 'paused');
  }

  async listToday(localDate: string): Promise<OccurrenceListItem[]> {
    const rows = await this.database.getAllAsync<OccurrenceRow>(
      `${OCCURRENCE_SELECT}
       WHERE o.planned_local_date = ? AND o.status = 'scheduled' AND g.state = 'active'
       ORDER BY COALESCE(o.planned_local_time, '99:99'), g.title`,
      localDate,
    );
    return rows.map(mapOccurrence);
  }

  async getOccurrence(occurrenceId: string): Promise<OccurrenceListItem | null> {
    const row = await this.database.getFirstAsync<OccurrenceRow>(
      `${OCCURRENCE_SELECT} WHERE o.id = ? AND o.status = 'scheduled'`,
      occurrenceId,
    );
    return row ? mapOccurrence(row) : null;
  }

  async getGoalDetail(goalId: string): Promise<GoalDetail | null> {
    const row = await this.database.getFirstAsync<DetailRow>(
      `SELECT g.id, g.title, g.state, g.kind, g.start_local_date, g.end_local_date, g.timezone,
        d.title AS direction_title, a.title AS action_title, a.if_then_cue_text,
        s.kind AS schedule_kind, s.local_time, s.weekdays_mask
       FROM goals g
       LEFT JOIN directions d ON d.id = g.direction_id
       JOIN actions a ON a.goal_id = g.id AND a.is_primary = 1 AND a.status = 'active'
       LEFT JOIN action_schedules s ON s.action_id = a.id AND s.retired_at IS NULL
       WHERE g.id = ?`,
      goalId,
    );
    if (!row) return null;

    const counts = await this.database.getFirstAsync<CountRow>(
      `SELECT
        COUNT(*) AS total_scheduled,
        SUM(CASE WHEN l.id IS NULL AND o.planned_local_date <= ? THEN 1 ELSE 0 END) AS unrecorded_count,
        SUM(CASE WHEN l.outcome IN ('completed', 'partial') THEN 1 ELSE 0 END) AS execution_count,
        SUM(CASE WHEN l.outcome = 'completed' THEN 1 ELSE 0 END) AS completed_count
       FROM action_occurrences o
       LEFT JOIN action_log_versions l
         ON l.occurrence_id = o.id AND l.version_status = 'active'
       WHERE o.goal_id = ? AND o.status = 'scheduled'`,
      toLocalDate(this.clock.now(), row.timezone),
      goalId,
    );
    const recent = await this.database.getAllAsync<OccurrenceRow>(
      `${OCCURRENCE_SELECT}
       WHERE o.goal_id = ? AND o.status = 'scheduled'
       ORDER BY o.planned_local_date DESC, o.created_at DESC LIMIT 10`,
      goalId,
    );

    return {
      ...mapGoal(row),
      completedCount: counts?.completed_count ?? 0,
      endLocalDate: row.end_local_date ?? undefined,
      executionCount: counts?.execution_count ?? 0,
      ifThenCueText: row.if_then_cue_text ?? undefined,
      kind: row.kind,
      localTime: row.local_time ?? undefined,
      recentOccurrences: recent.map(mapOccurrence),
      scheduleKind: row.schedule_kind ?? undefined,
      startLocalDate: row.start_local_date,
      totalScheduled: counts?.total_scheduled ?? 0,
      unrecordedCount: counts?.unrecorded_count ?? 0,
      weekdaysMask: row.weekdays_mask ?? undefined,
    };
  }

  async saveLog(input: SaveLogInput): Promise<void> {
    const existingRequest = await this.database.getFirstAsync<IdRow>(
      'SELECT id FROM action_log_versions WHERE idempotency_key = ?',
      input.idempotencyKey,
    );
    if (existingRequest) return;

    const now = this.clock.now().toISOString();
    await runWriteTransaction(this.database, async (transaction) => {
      const duplicate = await transaction.getFirstAsync<IdRow>(
        'SELECT id FROM action_log_versions WHERE idempotency_key = ?',
        input.idempotencyKey,
      );
      if (duplicate) return;
      const occurrence = await transaction.getFirstAsync<IdRow>(
        "SELECT id FROM action_occurrences WHERE id = ? AND status = 'scheduled'",
        input.occurrenceId,
      );
      if (!occurrence) throw new Error('기록할 행동을 찾을 수 없습니다.');

      const active = await transaction.getFirstAsync<ActiveLogRow>(
        `SELECT id, version_no FROM action_log_versions
         WHERE occurrence_id = ? AND version_status = 'active'`,
        input.occurrenceId,
      );
      const latest = await transaction.getFirstAsync<ActiveLogRow>(
        `SELECT id, version_no FROM action_log_versions
         WHERE occurrence_id = ? ORDER BY version_no DESC LIMIT 1`,
        input.occurrenceId,
      );
      if (input.expectedVersion !== undefined && active?.version_no !== input.expectedVersion) {
        throw new Error('기록이 변경되었습니다. 새로고침 후 다시 시도해 주세요.');
      }
      if (active) {
        await transaction.runAsync(
          "UPDATE action_log_versions SET version_status = 'superseded' WHERE id = ?",
          active.id,
        );
      }
      await transaction.runAsync(
        `INSERT INTO action_log_versions (
          id, occurrence_id, version_no, version_status, outcome, actual_value, unit,
          action_at_utc, action_local_date, timezone, evidence_type,
          supersedes_log_id, idempotency_key, created_at
        )
        SELECT ?, o.id, ?, 'active', ?, ?, o.unit, ?, ?, o.timezone, 'self_reported', ?, ?, ?
        FROM action_occurrences o WHERE o.id = ?`,
        this.ids.create(),
        (latest?.version_no ?? 0) + 1,
        input.outcome,
        input.actualValue ?? null,
        now,
        input.actionLocalDate,
        latest?.id ?? null,
        input.idempotencyKey,
        now,
        input.occurrenceId,
      );
    });
    await enqueueResearchEvent(this.database, {
      consentVersion: 'v1',
      eventId: this.ids.create(),
      eventName: input.expectedVersion === undefined ? 'action_logged' : 'action_log_corrected',
      eventVersion: 1,
      localDate: input.actionLocalDate,
      occurredAt: now,
      properties: { evidence_type: 'self_reported', outcome: input.outcome },
      subjectId: input.occurrenceId,
      subjectType: 'occurrence',
    }).catch(() => false);
  }

  async deleteLog(
    occurrenceId: string,
    idempotencyKey: string,
    expectedVersion: number,
  ): Promise<void> {
    const now = this.clock.now().toISOString();
    await runWriteTransaction(this.database, async (transaction) => {
      const active = await transaction.getFirstAsync<ActiveLogRow>(
        `SELECT id, version_no FROM action_log_versions
         WHERE occurrence_id = ? AND version_status = 'active'`,
        occurrenceId,
      );
      if (!active || active.version_no !== expectedVersion) {
        throw new Error('삭제할 최신 기록을 찾을 수 없습니다.');
      }
      await transaction.runAsync(
        "UPDATE action_log_versions SET version_status = 'superseded' WHERE id = ?",
        active.id,
      );
      await transaction.runAsync(
        `INSERT INTO action_log_versions (
          id, occurrence_id, version_no, version_status, supersedes_log_id,
          idempotency_key, created_at, deleted_at
        ) VALUES (?, ?, ?, 'deleted', ?, ?, ?, ?)`,
        this.ids.create(),
        occurrenceId,
        active.version_no + 1,
        active.id,
        idempotencyKey,
        now,
        now,
      );
    });
    await enqueueResearchEvent(this.database, {
      consentVersion: 'v1',
      eventId: this.ids.create(),
      eventName: 'action_log_deleted',
      eventVersion: 1,
      occurredAt: now,
      properties: {},
      subjectId: occurrenceId,
      subjectType: 'occurrence',
    }).catch(() => false);
  }

  async createAdHocLog(
    goalId: string,
    input: Omit<SaveLogInput, 'occurrenceId'>,
  ): Promise<string> {
    const now = this.clock.now().toISOString();
    const occurrenceId = this.ids.create();
    const savedOccurrenceId = await runWriteTransaction(this.database, async (transaction) => {
      const duplicate = await transaction.getFirstAsync<{ occurrence_id: string }>(
        'SELECT occurrence_id FROM action_log_versions WHERE idempotency_key = ?',
        input.idempotencyKey,
      );
      if (duplicate) return duplicate.occurrence_id;
      const source = await transaction.getFirstAsync<{
        action_id: string;
        revision_id: string;
        timezone: string;
        planned_value: number | null;
        unit: string | null;
      }>(
        `SELECT a.id AS action_id, r.id AS revision_id, g.timezone, a.planned_value, a.unit
         FROM goals g
         JOIN actions a ON a.goal_id = g.id AND a.is_primary = 1 AND a.status = 'active'
         JOIN goal_revisions r ON r.goal_id = g.id
         WHERE g.id = ? AND g.state = 'active'
         ORDER BY r.sequence_no DESC LIMIT 1`,
        goalId,
      );
      if (!source) throw new Error('활성 목표를 찾을 수 없습니다.');
      await transaction.runAsync(
        `INSERT INTO action_occurrences (
          id, goal_id, action_id, revision_id, occurrence_type, planned_local_date,
          timezone, planned_value, unit, status, is_original_plan, idempotency_key,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, 'ad_hoc', ?, ?, ?, ?, 'scheduled', 0, ?, ?, ?)`,
        occurrenceId,
        goalId,
        source.action_id,
        source.revision_id,
        input.actionLocalDate,
        source.timezone,
        source.planned_value,
        source.unit,
        `adhoc:${input.idempotencyKey}`,
        now,
        now,
      );
      await transaction.runAsync(
        `INSERT INTO action_log_versions (
          id, occurrence_id, version_no, version_status, outcome, actual_value, unit,
          action_at_utc, action_local_date, timezone, evidence_type,
          idempotency_key, created_at
        ) VALUES (?, ?, 1, 'active', ?, ?, ?, ?, ?, ?, 'self_reported', ?, ?)`,
        this.ids.create(),
        occurrenceId,
        input.outcome,
        input.actualValue ?? null,
        source.unit,
        now,
        input.actionLocalDate,
        source.timezone,
        input.idempotencyKey,
        now,
      );
      return occurrenceId;
    });
    await enqueueResearchEvent(this.database, {
      consentVersion: 'v1',
      eventId: this.ids.create(),
      eventName: 'action_logged',
      eventVersion: 1,
      localDate: input.actionLocalDate,
      occurredAt: now,
      properties: { ad_hoc: true, evidence_type: 'self_reported', outcome: input.outcome },
      subjectId: savedOccurrenceId,
      subjectType: 'occurrence',
    }).catch(() => false);
    return savedOccurrenceId;
  }
}
