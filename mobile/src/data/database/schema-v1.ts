export const DATABASE_VERSION = 1;

export const SCHEMA_V1 = `
CREATE TABLE directions (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  description TEXT,
  archived_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_directions_archive_updated
  ON directions (archived_at, updated_at);

CREATE TABLE goals (
  id TEXT PRIMARY KEY NOT NULL,
  direction_id TEXT REFERENCES directions(id) ON DELETE SET NULL,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  kind TEXT NOT NULL CHECK (kind IN ('finite', 'ongoing')),
  state TEXT NOT NULL CHECK (state IN ('draft', 'active', 'paused', 'completed', 'ended')),
  start_local_date TEXT NOT NULL,
  end_local_date TEXT,
  completion_policy TEXT NOT NULL CHECK (
    completion_policy IN ('target_occurrence_count', 'target_measure', 'manual')
  ),
  target_value REAL CHECK (target_value IS NULL OR target_value >= 0),
  target_unit TEXT,
  timezone TEXT NOT NULL,
  archived_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (end_local_date IS NULL OR end_local_date >= start_local_date)
);

CREATE INDEX idx_goals_state_archive ON goals (state, archived_at);
CREATE INDEX idx_goals_direction ON goals (direction_id);
CREATE INDEX idx_goals_updated ON goals (updated_at);

CREATE TABLE actions (
  id TEXT PRIMARY KEY NOT NULL,
  goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  measurement_type TEXT NOT NULL CHECK (
    measurement_type IN ('completion', 'count', 'duration', 'quantity')
  ),
  planned_value REAL CHECK (planned_value IS NULL OR planned_value >= 0),
  unit TEXT,
  is_primary INTEGER NOT NULL CHECK (is_primary IN (0, 1)),
  status TEXT NOT NULL CHECK (status IN ('active', 'retired')),
  if_then_cue_type TEXT CHECK (if_then_cue_type IS NULL OR if_then_cue_type IN ('time', 'situation')),
  if_then_cue_text TEXT,
  if_then_status TEXT CHECK (if_then_status IS NULL OR if_then_status IN ('active', 'disabled')),
  replaces_action_id TEXT REFERENCES actions(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  retired_at TEXT
);

CREATE UNIQUE INDEX idx_actions_one_active_primary
  ON actions (goal_id)
  WHERE is_primary = 1 AND status = 'active';
CREATE INDEX idx_actions_goal_status ON actions (goal_id, status);
CREATE INDEX idx_actions_replaces ON actions (replaces_action_id);

CREATE TABLE goal_revisions (
  id TEXT PRIMARY KEY NOT NULL,
  goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  sequence_no INTEGER NOT NULL CHECK (sequence_no >= 1),
  revision_type TEXT NOT NULL CHECK (revision_type IN (
    'initial', 'goal_edit', 'action_reduced', 'schedule_changed',
    'duration_changed', 'action_replaced', 'state_reopened'
  )),
  effective_at TEXT NOT NULL,
  actor TEXT NOT NULL CHECK (actor IN ('user', 'system_proposal_accepted')),
  before_json TEXT,
  after_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (goal_id, sequence_no)
);

CREATE INDEX idx_goal_revisions_effective ON goal_revisions (goal_id, effective_at);
CREATE INDEX idx_goal_revisions_type ON goal_revisions (goal_id, revision_type);

CREATE TABLE action_schedules (
  id TEXT PRIMARY KEY NOT NULL,
  action_id TEXT NOT NULL REFERENCES actions(id) ON DELETE CASCADE,
  revision_id TEXT NOT NULL REFERENCES goal_revisions(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('one_time', 'recurring')),
  start_local_date TEXT NOT NULL,
  end_local_date TEXT,
  weekdays_mask INTEGER,
  local_time TEXT,
  timezone TEXT NOT NULL,
  effective_from TEXT NOT NULL,
  retired_at TEXT,
  created_at TEXT NOT NULL,
  CHECK (end_local_date IS NULL OR end_local_date >= start_local_date),
  CHECK (kind != 'recurring' OR weekdays_mask IS NOT NULL)
);

CREATE INDEX idx_action_schedules_active ON action_schedules (action_id, retired_at);
CREATE INDEX idx_action_schedules_revision ON action_schedules (revision_id);
CREATE INDEX idx_action_schedules_timezone_start ON action_schedules (timezone, start_local_date);

CREATE TABLE action_occurrences (
  id TEXT PRIMARY KEY NOT NULL,
  goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  action_id TEXT NOT NULL REFERENCES actions(id) ON DELETE CASCADE,
  schedule_id TEXT REFERENCES action_schedules(id) ON DELETE SET NULL,
  revision_id TEXT NOT NULL REFERENCES goal_revisions(id) ON DELETE CASCADE,
  occurrence_type TEXT NOT NULL CHECK (occurrence_type IN ('scheduled', 'ad_hoc')),
  planned_local_date TEXT NOT NULL,
  planned_local_time TEXT,
  timezone TEXT NOT NULL,
  due_at_utc TEXT,
  planned_value REAL CHECK (planned_value IS NULL OR planned_value >= 0),
  unit TEXT,
  status TEXT NOT NULL CHECK (status IN ('scheduled', 'cancelled')),
  cancel_reason TEXT CHECK (
    cancel_reason IS NULL OR cancel_reason IN (
      'pause', 'schedule_changed', 'goal_completed', 'goal_ended',
      'user_cancelled', 'technical_error'
    )
  ),
  is_original_plan INTEGER NOT NULL CHECK (is_original_plan IN (0, 1)),
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (
    (status = 'scheduled' AND cancel_reason IS NULL) OR
    (status = 'cancelled' AND cancel_reason IS NOT NULL)
  )
);

CREATE UNIQUE INDEX idx_occurrences_schedule_slot
  ON action_occurrences (
    schedule_id,
    planned_local_date,
    IFNULL(planned_local_time, ''),
    revision_id
  )
  WHERE schedule_id IS NOT NULL;
CREATE INDEX idx_occurrences_goal_date_status
  ON action_occurrences (goal_id, planned_local_date, status);
CREATE INDEX idx_occurrences_action_date
  ON action_occurrences (action_id, planned_local_date);
CREATE INDEX idx_occurrences_revision ON action_occurrences (revision_id);
CREATE INDEX idx_occurrences_due ON action_occurrences (due_at_utc);

CREATE TABLE action_log_versions (
  id TEXT PRIMARY KEY NOT NULL,
  occurrence_id TEXT NOT NULL REFERENCES action_occurrences(id) ON DELETE CASCADE,
  version_no INTEGER NOT NULL CHECK (version_no >= 1),
  version_status TEXT NOT NULL CHECK (version_status IN ('active', 'superseded', 'deleted')),
  outcome TEXT CHECK (outcome IS NULL OR outcome IN ('completed', 'partial', 'skipped', 'missed')),
  actual_value REAL CHECK (actual_value IS NULL OR actual_value >= 0),
  unit TEXT,
  action_at_utc TEXT,
  action_local_date TEXT,
  timezone TEXT,
  evidence_type TEXT CHECK (
    evidence_type IS NULL OR evidence_type IN ('self_reported', 'sample_verified', 'device_observed')
  ),
  note TEXT,
  supersedes_log_id TEXT REFERENCES action_log_versions(id) ON DELETE SET NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  deleted_at TEXT,
  UNIQUE (occurrence_id, version_no),
  CHECK (
    (version_status = 'deleted' AND outcome IS NULL) OR
    (version_status IN ('active', 'superseded') AND outcome IS NOT NULL)
  )
);

CREATE UNIQUE INDEX idx_logs_one_active
  ON action_log_versions (occurrence_id)
  WHERE version_status = 'active';
CREATE INDEX idx_logs_occurrence_status
  ON action_log_versions (occurrence_id, version_status);
CREATE INDEX idx_logs_action_local_date ON action_log_versions (action_local_date);
CREATE INDEX idx_logs_created ON action_log_versions (created_at);

CREATE TABLE goal_state_transitions (
  id TEXT PRIMARY KEY NOT NULL,
  goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  from_state TEXT CHECK (from_state IS NULL OR from_state IN ('draft', 'active', 'paused', 'completed', 'ended')),
  to_state TEXT NOT NULL CHECK (to_state IN ('draft', 'active', 'paused', 'completed', 'ended')),
  reason_code TEXT,
  revision_id TEXT REFERENCES goal_revisions(id) ON DELETE SET NULL,
  actor TEXT NOT NULL CHECK (actor IN ('user', 'system_proposal_accepted')),
  occurred_at TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE
);

CREATE INDEX idx_state_transitions_goal_time
  ON goal_state_transitions (goal_id, occurred_at);

CREATE TABLE recovery_decisions (
  id TEXT PRIMARY KEY NOT NULL,
  goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  occurrence_id TEXT REFERENCES action_occurrences(id) ON DELETE SET NULL,
  option TEXT NOT NULL CHECK (option IN ('maintain', 'reduce', 'reschedule', 'pause', 'replace', 'end')),
  reason_code TEXT,
  reason_note TEXT,
  resulting_revision_id TEXT REFERENCES goal_revisions(id) ON DELETE SET NULL,
  next_action_id TEXT REFERENCES actions(id) ON DELETE SET NULL,
  confirmed_at TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE
);

CREATE INDEX idx_recovery_goal_time ON recovery_decisions (goal_id, confirmed_at);
CREATE INDEX idx_recovery_occurrence ON recovery_decisions (occurrence_id);

CREATE TABLE goal_relations (
  source_goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  target_goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  relation_type TEXT NOT NULL CHECK (relation_type IN ('continue', 'advance', 'replace', 'repeat')),
  created_at TEXT NOT NULL,
  PRIMARY KEY (source_goal_id, target_goal_id, relation_type),
  CHECK (source_goal_id != target_goal_id)
);

CREATE INDEX idx_goal_relations_target ON goal_relations (target_goal_id);

CREATE TABLE experiment_assignments (
  experiment_id TEXT NOT NULL,
  participant_id TEXT NOT NULL,
  arm TEXT NOT NULL,
  assignment_version INTEGER NOT NULL CHECK (assignment_version >= 1),
  stratum_json TEXT,
  assigned_at TEXT NOT NULL,
  PRIMARY KEY (experiment_id, participant_id)
);

CREATE INDEX idx_assignments_experiment_arm
  ON experiment_assignments (experiment_id, arm);

CREATE TABLE analytics_events (
  event_id TEXT PRIMARY KEY NOT NULL,
  event_name TEXT NOT NULL,
  event_version INTEGER NOT NULL CHECK (event_version >= 1),
  occurred_at TEXT NOT NULL,
  local_date TEXT,
  timezone TEXT,
  participant_id TEXT,
  experiment_id TEXT,
  arm TEXT,
  consent_version TEXT,
  subject_type TEXT,
  subject_id TEXT,
  properties_json TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued', 'sent', 'failed', 'discarded')),
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  next_retry_at TEXT,
  created_at TEXT NOT NULL,
  sent_at TEXT
);

CREATE INDEX idx_events_status_retry ON analytics_events (status, next_retry_at);
CREATE INDEX idx_events_experiment_arm_name
  ON analytics_events (experiment_id, arm, event_name);
CREATE INDEX idx_events_occurred ON analytics_events (occurred_at);
CREATE INDEX idx_events_subject ON analytics_events (subject_type, subject_id);

CREATE TABLE app_settings (
  key TEXT PRIMARY KEY NOT NULL,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
`;

export const EXPECTED_TABLES = [
  'directions',
  'goals',
  'actions',
  'goal_revisions',
  'action_schedules',
  'action_occurrences',
  'action_log_versions',
  'goal_state_transitions',
  'recovery_decisions',
  'goal_relations',
  'experiment_assignments',
  'analytics_events',
  'app_settings',
] as const;
