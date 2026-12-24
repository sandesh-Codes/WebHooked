import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "../src/passwordHelpers.js";
import { scryptSync } from "node:crypto";

describe("hashPassword", () => {
  it("returns scrypt$N$r$p$salt$hash with hex salt and hash", async () => {
    const stored = await hashPassword("hunter2");
    expect(stored).toMatch(
      /^scrypt\$131072\$8\$1\$[0-9a-f]{32}\$[0-9a-f]{128}$/,
    );
  });

  it("gives different results for the same password", async () => {
    const a = await hashPassword("hunter2");
    const b = await hashPassword("hunter2");
    expect(a).not.toBe(b);
  });
});

describe("verifyPassword", () => {
  it("accepts the correct password", async () => {
    const stored = await hashPassword("hunter2");
    expect(await verifyPassword("hunter2", stored)).toBe(true);
  });

  it("rejects a wrong password", async () => {
    const stored = await hashPassword("hunter2");
    expect(await verifyPassword("hunter3", stored)).toBe(false);
  });

  it("returns false for a malformed stored value", async () => {
    expect(await verifyPassword("hunter2", "not-a-real-hash")).toBe(false);
  });

  it("uses the settings stored in the string, not today's constants", async () => {
    const salt = Buffer.from("00112233445566778899aabbccddeeff", "hex");
    const hash = scryptSync("hunter2", salt, 64, { N: 1024, r: 8, p: 1 });
    const stored = [
      "scrypt",
      1024,
      8,
      1,
      salt.toString("hex"),
      hash.toString("hex"),
    ].join("$");

    expect(await verifyPassword("hunter2", stored)).toBe(true);
    expect(await verifyPassword("hunter3", stored)).toBe(false);
  });
});
