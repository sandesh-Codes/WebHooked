import { randomBytes, scrypt, type ScryptOptions } from "node:crypto";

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
