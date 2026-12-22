import { z } from 'zod';

export const registerSchema = z.object({
  fullName: z.string().min(2).max(150),
  email: z.string().email().max(255),
  phone: z.string().min(6).max(32).optional(),
  password: z.string().min(8).max(128),
  business: z
    .object({
      name: z.string().min(2).max(150),
      businessType: z.string().max(50).optional(),
      timezone: z.string().max(64).optional(),
      currency: z.string().max(8).optional(),
    })
    .optional(),
});

export const loginSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(1).max(128),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

export const logoutSchema = z.object({
  refreshToken: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email().max(255),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8).max(128),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(1),
});

export const resendVerificationSchema = z.object({
  email: z.string().email().max(255),
});

export const googleSignInSchema = z.object({
  idToken: z.string().min(1),
  businessName: z.string().min(2).max(150).optional(),
});

export const googleCallbackQuerySchema = z.object({
  code: z.string().optional(),
  state: z.string().optional(),
  error: z.string().optional(),
});

export type GoogleSignInBody = z.infer<typeof googleSignInSchema>;
export type GoogleCallbackQuery = z.infer<typeof googleCallbackQuerySchema>;
export type RegisterBody = z.infer<typeof registerSchema>;
export type LoginBody = z.infer<typeof loginSchema>;
export type RefreshBody = z.infer<typeof refreshSchema>;
export type LogoutBody = z.infer<typeof logoutSchema>;
export type ForgotPasswordBody = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordBody = z.infer<typeof resetPasswordSchema>;
export type VerifyEmailBody = z.infer<typeof verifyEmailSchema>;
export type ResendVerificationBody = z.infer<typeof resendVerificationSchema>;
