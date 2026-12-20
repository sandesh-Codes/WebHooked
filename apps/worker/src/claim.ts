import type { Pool } from "pg";

export async function claimNextDelivery(pool: Pool, leaseSeconds: number) {
  const result = await pool.query(
    `WITH claimed AS (
       SELECT d.id
       FROM deliveries d
       JOIN endpoints ce ON ce.id = d.endpoint_id
       WHERE d.status = 'pending'
        AND d.next_attempt_at <= now()
        AND ce.is_active = true
       ORDER BY d.next_attempt_at
       LIMIT 1
       FOR UPDATE OF d SKIP LOCKED
     ),
     leased AS (
       UPDATE deliveries d
       SET next_attempt_at = now() + make_interval(secs => $1)
       FROM claimed
       WHERE d.id = claimed.id
       RETURNING d.id, d.event_id, d.endpoint_id, d.attempt_count
     )
     SELECT l.id, l.attempt_count, e.type, e.payload, ep.url, ep.secret
     FROM leased l
     JOIN events e ON e.id = l.event_id
     JOIN endpoints ep ON ep.id = l.endpoint_id`,
    [leaseSeconds]
  );

  return result.rows[0];
}