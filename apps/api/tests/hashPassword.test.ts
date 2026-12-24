import { describe, it, expect } from "vitest";
import { hashPassword } from "../src/hashPassword.js";

describe("hashPassword", () => {
  it("returns salt:hash as hex (32 + 128 characters)", async () => {
    const stored = await hashPassword("hunter2");
    expect(stored).toMatch(/^[0-9a-f]{32}:[0-9a-f]{128}$/);
  });

  it("gives different results for the same password", async () => {
    const a = await hashPassword("hunter2");
    const b = await hashPassword("hunter2");
    expect(a).not.toBe(b);
  });
});