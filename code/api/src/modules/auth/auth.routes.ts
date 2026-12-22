import type { FastifyPluginAsync } from 'fastify';
import { AuthController } from './auth.controller.js';
import { authenticate } from '../../middlewares/authenticate.js';
import { routeRateLimit } from '../../common/utils/route-rate-limit.js';
import {
  registerSchema,
  loginSchema,
  refreshSchema,
  logoutSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  googleSignInSchema,
  googleCallbackQuerySchema,
  type RegisterBody,
  type LoginBody,
  type RefreshBody,
  type LogoutBody,
  type ForgotPasswordBody,
  type ResetPasswordBody,
  type VerifyEmailBody,
  type ResendVerificationBody,
  type GoogleSignInBody,
  type GoogleCallbackQuery,
} from './auth.schema.js';

const authRoutes: FastifyPluginAsync = async (fastify) => {
  const controller = new AuthController(fastify);

  fastify.post<{ Body: RegisterBody }>(
    '/auth/register',
    {
      schema: { body: registerSchema },
      config: {
        rateLimit: routeRateLimit({ max: 10, timeWindow: '10 minutes' }),
      },
    },
    controller.register,
  );

  fastify.post<{ Body: LoginBody }>(
    '/auth/login',
    {
      schema: { body: loginSchema },
      config: {
        rateLimit: routeRateLimit({ max: 10, timeWindow: '5 minutes' }),
      },
    },
    controller.login,
  );

  fastify.post<{ Body: RefreshBody }>(
    '/auth/refresh',
    {
      schema: { body: refreshSchema },
      config: {
        rateLimit: routeRateLimit({ max: 30, timeWindow: '5 minutes' }),
      },
    },
    controller.refresh,
  );

  fastify.post<{ Body: LogoutBody }>(
    '/auth/logout',
    { schema: { body: logoutSchema }, preHandler: authenticate },
    controller.logout,
  );

  fastify.post('/auth/logout-all', { preHandler: authenticate }, controller.logoutAll);

  fastify.get('/auth/me', { preHandler: authenticate }, controller.me);

  fastify.get('/auth/sessions', { preHandler: authenticate }, controller.listSessions);

  fastify.delete<{ Params: { id: string } }>(
    '/auth/sessions/:id',
    { preHandler: authenticate },
    controller.revokeSession,
  );

  fastify.post<{ Body: ForgotPasswordBody }>(
    '/auth/forgot-password',
    {
      schema: { body: forgotPasswordSchema },
      config: { rateLimit: routeRateLimit({ max: 5, timeWindow: '15 minutes' }) },
    },
    controller.forgotPassword,
  );

  fastify.post<{ Body: ResetPasswordBody }>(
    '/auth/reset-password',
    {
      schema: { body: resetPasswordSchema },
      config: { rateLimit: routeRateLimit({ max: 10, timeWindow: '15 minutes' }) },
    },
    controller.resetPassword,
  );

  fastify.post<{ Body: VerifyEmailBody }>(
    '/auth/verify-email',
    {
      schema: { body: verifyEmailSchema },
      config: { rateLimit: routeRateLimit({ max: 10, timeWindow: '15 minutes' }) },
    },
    controller.verifyEmail,
  );

  fastify.post<{ Body: ResendVerificationBody }>(
    '/auth/resend-verification',
    {
      schema: { body: resendVerificationSchema },
      config: { rateLimit: routeRateLimit({ max: 5, timeWindow: '15 minutes' }) },
    },
    controller.resendVerification,
  );

  // Authorization code flow — primary Google OAuth integration.
  // Step 1: browser navigates to this URL; Fastify builds the Google auth URL and redirects.
  fastify.get<{ Querystring: { businessName?: string } }>(
    '/auth/google',
    { config: { rateLimit: routeRateLimit({ max: 30, timeWindow: '5 minutes' }) } },
    controller.googleRedirect,
  );

  // Step 2: Google redirects back here after user grants consent.
  // Fastify exchanges the code, upserts the user, then redirects to the Next.js callback page.
  fastify.get<{ Querystring: GoogleCallbackQuery }>(
    '/auth/google/callback',
    {
      schema: { querystring: googleCallbackQuerySchema },
      config: { rateLimit: routeRateLimit({ max: 30, timeWindow: '5 minutes' }) },
    },
    controller.googleCallbackHandler,
  );

  // Legacy credential flow (kept for backward compatibility; prefer the redirect flow above).
  fastify.post<{ Body: GoogleSignInBody }>(
    '/auth/google/credential',
    {
      schema: { body: googleSignInSchema },
      config: { rateLimit: routeRateLimit({ max: 20, timeWindow: '5 minutes' }) },
    },
    controller.googleSignIn,
  );
};

export default authRoutes;
