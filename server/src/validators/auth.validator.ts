import { z } from 'zod';

export const registerSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().toLowerCase(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128),
  }),
};

export const loginSchema = {
  body: z.object({
    email: z.string().trim().email().toLowerCase(),
    password: z.string().min(1),
  }),
};

export const verifyEmailSchema = {
  body: z.object({
    token: z.string().min(10),
  }),
};

export const forgotPasswordSchema = {
  body: z.object({
    email: z.string().trim().email().toLowerCase(),
  }),
};

export const resetPasswordSchema = {
  body: z.object({
    token: z.string().min(10),
    password: z.string().min(8).max(128),
  }),
};
