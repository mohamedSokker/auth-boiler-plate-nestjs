import * as z from 'zod';

export const LoginSchema = z.object({
  email: z.email({ error: 'Email is Invalid' }),
  password: z.string().min(1, { error: 'Password is required' }),
});

export const SignUpSchema = z.object({
  name: z.string().min(3, { error: 'Name is required' }),
  email: z.email({ error: 'Email is Invalid' }),
  password: z
    .string()
    .min(8, { error: 'Password must be at least 8 characters' })
    .regex(/[a-zA-Z]/, { error: 'Password must contain at least one letter' })
    .regex(/\d/, { error: 'Password must contain at least one number' })
    .regex(/[^a-zA-Z\d]/, {
      error: 'Password must contain at least one special character',
    }),
});
