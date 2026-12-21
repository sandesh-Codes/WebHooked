import { describe, it, expect } from "vitest";
import { signPayload } from "../src/sign.js";

describe("signPayload", () => {
  it("returns a 64-character hex string", () => {
    const sig = signPayload("my-secret", "evt_1", "1700000000", '{"a":1}');
    expect(sig).toMatch(/^[0-9a-f]{64}$/);
  });

  it("gives the same result for the same inputs", () => {
    const a = signPayload("my-secret", "evt_1", "1700000000", '{"a":1}');
    const b = signPayload("my-secret", "evt_1", "1700000000", '{"a":1}');
    expect(a).toBe(b);
  });

  it("gives a different result when the body changes", () => {
    const a = signPayload("my-secret", "evt_1", "1700000000", '{"a":1}');
    const b = signPayload("my-secret", "evt_1", "1700000000", '{"a":2}');
    expect(a).not.toBe(b);
  });

  it("matches a known correct signature", () => {
    const sig = signPayload("my-secret", "evt_1", "1700000000", '{"a":1}');
    expect(sig).toBe("dac4162cbd8b001b6622d212869015de4deaf4ab19c3904b06696b132561adca");
  });
});