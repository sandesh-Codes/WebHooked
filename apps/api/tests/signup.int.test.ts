import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest';

vi.hoisted(() => {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
});

import request from 'supertest';
import { app } from '../src/app.js';
import { pool } from '../src/db.js';
import { verifyPassword } from '../src/passwordHelpers.js';
import { resetDb } from '../src/helpers.js';

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await pool.end();
});

const password = 'correct horse battery';

describe('POST /signup', () => {
  it('stores a lowercase email and a verifiable hash, and never returns the password', async () => {
    const res = await request(app)
      .post('/signup')
      .send({ name: 'Demo Co', email: 'Sara@Demo.com', password });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('sara@demo.com');
    expect(JSON.stringify(res.body)).not.toContain('password');

    const { rows } = await pool.query('SELECT email, password_hash FROM users');
    expect(rows).toHaveLength(1);
    expect(rows[0].email).toBe('sara@demo.com');
    expect(rows[0].password_hash).not.toContain(password);
    expect(await verifyPassword(password, rows[0].password_hash)).toBe(true);
  });

  it('rejects a duplicate email and leaves no orphan customer', async () => {
    await request(app)
      .post('/signup')
      .send({ name: 'Demo Co', email: 'sara@demo.com', password });

    const res = await request(app)
      .post('/signup')
      .send({ name: 'Demo Co 2', email: 'SARA@demo.com', password });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('email already registered');

    const customers = await pool.query('SELECT name FROM customers');
    expect(customers.rows).toEqual([{ name: 'Demo Co' }]);
  }, 15000);
});