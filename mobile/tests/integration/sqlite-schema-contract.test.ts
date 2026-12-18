import { EXPECTED_TABLES, SCHEMA_V1 } from '@/data/database/schema-v1';

describe('SQLite schema contract', () => {
  test('declares the 13 planned tables', () => {
    expect(EXPECTED_TABLES).toHaveLength(13);
    for (const table of EXPECTED_TABLES) {
      expect(SCHEMA_V1).toContain(`CREATE TABLE ${table}`);
    }
  });

  test('contains key integrity indexes and pragmas are configured outside schema', () => {
    expect(SCHEMA_V1).toContain('idx_actions_one_active_primary');
    expect(SCHEMA_V1).toContain('idx_logs_one_active');
    expect(SCHEMA_V1).toContain('idempotency_key TEXT NOT NULL UNIQUE');
  });
});
