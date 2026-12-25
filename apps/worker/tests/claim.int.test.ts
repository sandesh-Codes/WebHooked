import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import pg from 'pg';
import { claimNextDelivery } from '../src/claim.js';

const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL });

beforeEach(async () => {
  await pool.query('TRUNCATE customers, merchants, endpoints, events, deliveries, users, sessions');
});

afterAll(async () => {
  await pool.end();
});

async function seedDeliveries(count: number) {
  const c = await pool.query(
    "INSERT INTO customers (name, api_key_hash) VALUES ('Alice', 'x') RETURNING id",
  );
  const m = await pool.query(
    "INSERT INTO merchants (customer_id, name) VALUES ($1, 'Shop') RETURNING id",
    [c.rows[0].id],
  );
  const e = await pool.query(
    "INSERT INTO events (merchant_id, type, payload) VALUES ($1, 'order.paid', '{}') RETURNING id",
    [m.rows[0].id],
  );

  const ids: string[] = [];
  for (let i = 0; i < count; i++) {
    const ep = await pool.query(
      "INSERT INTO endpoints (merchant_id, url, secret) VALUES ($1, 'http://localhost:4000/x', 's') RETURNING id",
      [m.rows[0].id],
    );
    const d = await pool.query(
      'INSERT INTO deliveries (event_id, endpoint_id) VALUES ($1, $2) RETURNING id',
      [e.rows[0].id, ep.rows[0].id],
    );
    ids.push(d.rows[0].id);
  }
  return ids;
}

describe('claimNextDelivery', () => {
  it('gives two simultaneous workers two different deliveries', async () => {
    const ids = await seedDeliveries(2);

    const [a, b] = await Promise.all([
      claimNextDelivery(pool, 60),
      claimNextDelivery(pool, 60),
    ]);

    expect(a).toBeDefined();
    expect(b).toBeDefined();
    expect(a.id).not.toBe(b.id);
    expect([a.id, b.id].sort()).toEqual([...ids].sort());
  });

  it('gives a single delivery to only one of two simultaneous workers', async () => {
    await seedDeliveries(1);

    const results = await Promise.all([
      claimNextDelivery(pool, 60),
      claimNextDelivery(pool, 60),
    ]);

    expect(results.filter((r) => r !== undefined)).toHaveLength(1);    
  });

    it('does not claim a delivery whose endpoint is inactive', async () => {
    const ids = await seedDeliveries(1);
    await pool.query(
      'UPDATE endpoints SET is_active = false WHERE id = (SELECT endpoint_id FROM deliveries WHERE id = $1)',
      [ids[0]],
    );

    const claimed = await claimNextDelivery(pool, 60);

    expect(claimed).toBeUndefined();
  });

  it('does not claim a delivery scheduled for the future', async () => {
    const ids = await seedDeliveries(1);
    await pool.query(
      "UPDATE deliveries SET next_attempt_at = now() + interval '1 hour' WHERE id = $1",
      [ids[0]],
    );

    const claimed = await claimNextDelivery(pool, 60);

    expect(claimed).toBeUndefined();
  });
});