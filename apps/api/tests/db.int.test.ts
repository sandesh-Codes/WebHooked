import { describe, it, expect, afterAll } from 'vitest';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL });

afterAll(async () => {
  await pool.end();
});

describe('test database connection', () => {
  it('is connected to the webhook_test database', async () => {
    const result = await pool.query('SELECT current_database() AS name');
    expect(result.rows[0].name).toBe('webhook_test');
  });

   it('has the migrated tables', async () => {
    const result = await pool.query(
      "SELECT to_regclass('public.customers') IS NOT NULL AS exists"
    );
    expect(result.rows[0].exists).toBe(true);
  });
});