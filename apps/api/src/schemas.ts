import { z } from "zod";

export const signupBody = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(12).max(128),
});

export const loginBody = z.object({
  email: z.string().trim().toLowerCase(),
  password: z.string().min(1).max(128),
});