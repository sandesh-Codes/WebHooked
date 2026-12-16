import { describe, it, expect } from 'vitest';

describe('test database safety net', () => {
  it('has TEST_DATABASE_URL set', () => {
    expect(process.env.TEST_DATABASE_URL).toBeDefined();
  });

  it('points at a database whose name ends in _test', () => {
    const url = new URL(process.env.TEST_DATABASE_URL!);
    const dbName = url.pathname.slice(1);
    expect(dbName.endsWith('_test')).toBe(true);
  });
});