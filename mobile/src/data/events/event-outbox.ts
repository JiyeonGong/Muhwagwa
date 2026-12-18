import type { SQLiteDatabase } from 'expo-sqlite';

import { runWriteTransaction } from '@/data/database/transaction-runner';

const CONSENT_KEY = 'research_consent';
const PARTICIPANT_KEY = 'pseudonymous_participant_id';

type ConsentSetting = {
  granted: boolean;
  version: string;
};

type SettingRow = {
  value_json: string;
};

export type ResearchEventInput = {
  arm?: string;
  consentVersion: string;
  eventId: string;
  eventName: string;
  eventVersion: number;
  experimentId?: string;
  localDate?: string;
  occurredAt: string;
  properties: Readonly<Record<string, boolean | number | string | null>>;
  subjectId?: string;
  subjectType?: string;
  timeZone?: string;
};

export async function getResearchConsent(
  database: SQLiteDatabase,
): Promise<ConsentSetting | null> {
  const row = await database.getFirstAsync<SettingRow>(
    'SELECT value_json FROM app_settings WHERE key = ?',
    CONSENT_KEY,
  );

  return row ? (JSON.parse(row.value_json) as ConsentSetting) : null;
}

export async function setResearchConsent(
  database: SQLiteDatabase,
  consent: ConsentSetting,
  participantId: string,
  now: string,
): Promise<void> {
  await runWriteTransaction(database, async (transaction) => {
    await transaction.runAsync(
      `INSERT INTO app_settings (key, value_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`,
      CONSENT_KEY,
      JSON.stringify(consent),
      now,
    );
    await transaction.runAsync(
      `INSERT INTO app_settings (key, value_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`,
      PARTICIPANT_KEY,
      JSON.stringify(participantId),
      now,
    );

    if (!consent.granted) {
      await transaction.runAsync(
        "UPDATE analytics_events SET status = 'discarded' WHERE status IN ('queued', 'failed')",
      );
    }

    return true;
  });
}

export async function enqueueResearchEvent(
  database: SQLiteDatabase,
  input: ResearchEventInput,
): Promise<boolean> {
  const consent = await getResearchConsent(database);
  if (!consent?.granted || consent.version !== input.consentVersion) {
    return false;
  }

  const participant = await database.getFirstAsync<SettingRow>(
    'SELECT value_json FROM app_settings WHERE key = ?',
    PARTICIPANT_KEY,
  );
  const participantId = participant ? (JSON.parse(participant.value_json) as string) : null;

  if (!participantId) {
    return false;
  }

  await runWriteTransaction(database, async (transaction) => {
    await transaction.runAsync(
      `INSERT OR IGNORE INTO analytics_events (
        event_id, event_name, event_version, occurred_at, local_date, timezone,
        participant_id, experiment_id, arm, consent_version, subject_type, subject_id,
        properties_json, status, attempt_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'queued', 0, ?)`,
      input.eventId,
      input.eventName,
      input.eventVersion,
      input.occurredAt,
      input.localDate ?? null,
      input.timeZone ?? null,
      participantId,
      input.experimentId ?? null,
      input.arm ?? null,
      input.consentVersion,
      input.subjectType ?? null,
      input.subjectId ?? null,
      JSON.stringify(input.properties),
      input.occurredAt,
    );

    return true;
  });

  return true;
}
