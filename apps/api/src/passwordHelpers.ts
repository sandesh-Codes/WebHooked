import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

function scryptAsync(
  password: string,
  salt: Buffer,
  keyLength: number,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, options, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey)
    })
  })
}

const N = 2 ** 17;
const R = 8;
const P = 1;
const keyLength = 64;
const saltBytes = 16;
const maxMemory = 256 * 1024 * 1024;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(saltBytes);
  const hash = await scryptAsync(password, salt, keyLength, {
    N,
    r: R,
    p: P,
    maxmem: maxMemory,
  });
  return ["scrypt", N, R, P, salt.toString("hex"), hash.toString("hex")].join("$");
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 6) return false;

  const [prefix, nText, rText, pText, saltHex, hashHex] = parts;
  if (prefix !== "scrypt" || !nText || !rText || !pText || !saltHex || !hashHex) {
    return false;
  }
  const n = Number(nText);
  const r = Number(rText);
  const p = Number(pText);
  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");

  if (![n, r, p].every((x) => Number.isInteger(x) && x > 0)) return false;
  if (salt.length === 0 || expected.length === 0) return false;

  const actual = await scryptAsync(password, salt, expected.length, {
    N: n,
    r,
    p,
    maxmem: maxMemory,
  });
  return timingSafeEqual(actual, expected);
}