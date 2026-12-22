import type { FastifyRequest, FastifyReply, FastifyInstance } from 'fastify';
import { AuthService } from './auth.service.js';
import { UsersRepository } from '../_shared/users/users.repository.js';
import { SessionsRepository } from '../auth/sessions.repository.js';
import { db } from '../../db/client.js';
import { successResponse } from '../../common/responses/envelope.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import { toPublicUser } from '../_shared/users/users.types.js';
import { randomBytes } from 'node:crypto';
import { env } from '../../config/env.js';
import type {
  RegisterBody,
  LoginBody,
  RefreshBody,
  LogoutBody,
  ForgotPasswordBody,
  ResetPasswordBody,
  VerifyEmailBody,
  ResendVerificationBody,
  GoogleSignInBody,
  GoogleCallbackQuery,
} from './auth.schema.js';

function extractContext(request: FastifyRequest) {
  return {
    ipAddress: request.ip,
    userAgent: request.headers['user-agent'],
    deviceName: typeof request.headers['x-device-name'] === 'string' ? request.headers['x-device-name'] : undefined,
  };
}

export class AuthController {
  private readonly usersRepo = new UsersRepository(db);
  private readonly sessionsRepo = new SessionsRepository(db);

  constructor(private readonly app: FastifyInstance) {}

  private get service(): AuthService {
    return new AuthService(this.app);
  }

  register = async (request: FastifyRequest<{ Body: RegisterBody }>, reply: FastifyReply) => {
    const result = await this.service.register(request.body, extractContext(request));
    reply.status(201).send(
      successResponse(
        { user: result.user, tokens: result.tokens },
        request.requestId,
        'Account created successfully',
      ),
    );
  };

  login = async (request: FastifyRequest<{ Body: LoginBody }>, reply: FastifyReply) => {
    const result = await this.service.login(request.body, extractContext(request));
    reply
      .status(200)
      .send(successResponse({ user: result.user, tokens: result.tokens }, request.requestId, 'Login successful'));
  };

  refresh = async (request: FastifyRequest<{ Body: RefreshBody }>, reply: FastifyReply) => {
    const tokens = await this.service.refresh(request.body.refreshToken, extractContext(request));
    reply.status(200).send(successResponse({ tokens }, request.requestId));
  };

  logout = async (request: FastifyRequest<{ Body: LogoutBody }>, reply: FastifyReply) => {
    if (request.authSessionId) {
      await this.service.logout(request.authSessionId);
    }
    reply.status(204).send();
  };

  logoutAll = async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.authUserId) throw AppError.unauthorized();
    await this.service.logoutAll(request.authUserId);
    reply.status(204).send();
  };

  me = async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.authUserId) throw AppError.unauthorized();
    const user = await this.usersRepo.findById(request.authUserId);
    if (!user) throw AppError.notFound(ERROR_CODES.USER_NOT_FOUND, 'User not found');
    reply.status(200).send(successResponse(toPublicUser(user), request.requestId));
  };

  listSessions = async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.authUserId) throw AppError.unauthorized();
    const sessions = await this.sessionsRepo.listActiveForUser(request.authUserId);
    reply.status(200).send(
      successResponse(
        sessions.map((s) => ({
          id: s.id,
          deviceName: s.deviceName,
          ipAddress: s.ipAddress,
          userAgent: s.userAgent,
          createdAt: s.createdAt,
          expiresAt: s.expiresAt,
          current: s.id === request.authSessionId,
        })),
        request.requestId,
      ),
    );
  };

  revokeSession = async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    if (!request.authUserId) throw AppError.unauthorized();
    await this.service.revokeSession(request.authUserId, request.params.id);
    reply.status(204).send();
  };

  forgotPassword = async (request: FastifyRequest<{ Body: ForgotPasswordBody }>, reply: FastifyReply) => {
    await this.service.forgotPassword(request.body.email);
    reply
      .status(200)
      .send(successResponse(null, request.requestId, 'If the account exists, a reset link has been sent'));
  };

  resetPassword = async (request: FastifyRequest<{ Body: ResetPasswordBody }>, reply: FastifyReply) => {
    await this.service.resetPassword(request.body.token, request.body.password);
    reply.status(200).send(successResponse(null, request.requestId, 'Password reset successfully'));
  };

  verifyEmail = async (request: FastifyRequest<{ Body: VerifyEmailBody }>, reply: FastifyReply) => {
    await this.service.verifyEmail(request.body.token);
    reply.status(200).send(successResponse(null, request.requestId, 'Email verified successfully'));
  };

  resendVerification = async (
    request: FastifyRequest<{ Body: ResendVerificationBody }>,
    reply: FastifyReply,
  ) => {
    await this.service.resendVerification(request.body.email);
    reply
      .status(200)
      .send(successResponse(null, request.requestId, 'If the account exists, a verification email has been sent'));
  };

  googleSignIn = async (request: FastifyRequest<{ Body: GoogleSignInBody }>, reply: FastifyReply) => {
    const result = await this.service.googleSignIn(request.body, extractContext(request));
    reply
      .status(result.isNew ? 201 : 200)
      .send(
        successResponse(
          { user: result.user, tokens: result.tokens },
          request.requestId,
          result.isNew ? 'Account created via Google' : 'Login successful',
        ),
      );
  };

  /**
   * Initiates the OAuth authorization code flow.
   * Generates a CSRF state token, stores it in a short-lived cookie, then
   * redirects the browser to Google's authorization endpoint.
   */
  googleRedirect = async (request: FastifyRequest<{ Querystring: { businessName?: string } }>, reply: FastifyReply) => {
    const state = randomBytes(16).toString('hex');
    const callbackUrl = this.buildCallbackUrl(request);

    // Encode optional businessName into state so it survives the OAuth round-trip.
    const encodedState = Buffer.from(
      JSON.stringify({ csrf: state, businessName: request.query.businessName }),
    ).toString('base64url');

    const authUrl = this.service.buildGoogleAuthUrl(callbackUrl, encodedState);

    // Store the raw CSRF token in a short-lived, httpOnly, SameSite=lax cookie.
    reply.setCookie('google_oauth_state', state, {
      httpOnly: true,
      sameSite: 'lax',
      secure: request.protocol === 'https',
      maxAge: 600, // 10 min — longer than any reasonable OAuth round-trip
      path: '/',
    });

    return reply.redirect(authUrl);
  };

  /**
   * Handles the callback redirect from Google.
   * Verifies CSRF state, exchanges the authorization code, upserts the user,
   * then redirects to the Next.js callback page with app tokens in the URL.
   */
  googleCallbackHandler = async (
    request: FastifyRequest<{ Querystring: GoogleCallbackQuery }>,
    reply: FastifyReply,
  ) => {
    const { code, state: encodedState, error } = request.query;

    const appUrl = new URL(env.APP_URL);
    const failUrl = (reason: string) => {
      appUrl.pathname = '/auth/callback';
      appUrl.searchParams.set('error', reason);
      return appUrl.toString();
    };

    if (error) {
      return reply.redirect(failUrl('google_denied'));
    }

    if (!code || !encodedState) {
      return reply.redirect(failUrl('missing_params'));
    }

    // Decode and verify CSRF state.
    let statePayload: { csrf: string; businessName?: string };
    try {
      statePayload = JSON.parse(Buffer.from(encodedState, 'base64url').toString('utf8'));
    } catch {
      return reply.redirect(failUrl('invalid_state'));
    }

    const storedCsrf = request.cookies['google_oauth_state'];
    if (!storedCsrf || storedCsrf !== statePayload.csrf) {
      return reply.redirect(failUrl('csrf_mismatch'));
    }

    // Clear the CSRF cookie immediately.
    reply.clearCookie('google_oauth_state', { path: '/' });

    const callbackUrl = this.buildCallbackUrl(request);

    let result;
    try {
      result = await this.service.googleCallback(
        { code, redirectUri: callbackUrl, businessName: statePayload.businessName },
        extractContext(request),
      );
    } catch (err) {
      // TEMP DIAGNOSTIC — remove once the root cause of auth_failed is confirmed.
      request.log.error({ err, callbackUrl }, 'google oauth callback failed');
      return reply.redirect(failUrl('auth_failed'));
    }

    // Redirect to Next.js with app tokens in the URL fragment-safe query params.
    appUrl.pathname = '/auth/callback';
    appUrl.searchParams.set('token', result.tokens.accessToken);
    appUrl.searchParams.set('refreshToken', result.tokens.refreshToken);
    if (result.isNew) appUrl.searchParams.set('new', '1');
    return reply.redirect(appUrl.toString());
  };

  private buildCallbackUrl(request: FastifyRequest): string {
    // When GOOGLE_REDIRECT_URI is set, use it exactly — it must match what is
    // registered in Google Cloud Console.
    if (env.GOOGLE_REDIRECT_URI) return env.GOOGLE_REDIRECT_URI;
    // Fallback: derive from the incoming request (works for local development).
    const proto = request.protocol;
    const host = request.hostname;
    const port = host.includes(':') ? '' : (proto === 'https' ? '' : `:${env.PORT}`);
    return `${proto}://${host}${port}${env.API_PREFIX}/auth/google/callback`;
  }
}
