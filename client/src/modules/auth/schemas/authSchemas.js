import { z } from 'zod';

/**
 * Client-side validation schema aligned with server/src/modules/auth/auth.validation.js.
 */
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Email is required')
    .email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
  rememberEmail: z.boolean().optional().default(false),
});
