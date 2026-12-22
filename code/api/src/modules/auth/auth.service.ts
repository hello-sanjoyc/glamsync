import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { OAuth2Client } from 'google-auth-library';
import { db } from '../../db/client.js';
import { UsersRepository } from '../_shared/users/users.repository.js';
import { SessionsRepository } from './sessions.repository.js';
import { BusinessesRepository } from '../settings/businesses.repository.js';
import { MembershipsRepository } from '../settings/memberships.repository.js';
import { RolesRepository } from '../settings/roles.repository.js';
import { VerificationTokensRepository } from './verification-tokens.repository.js';
import { hashPassword, verifyPasswordTimingSafe } from '../../common/security/password.js';
import { generateOpaqueToken, hashToken } from '../../common/security/tokens.js';
import { parseDurationToMs } from '../../common/utils/duration.js';
import { slugify, generateSuffix } from '../../common/utils/slug.js';
import { env } from '../../config/env.js';
import { ROLES } from '../../config/constants.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import { createModuleLogger } from '../../config/logger.js';
import { businessSettings } from '../../db/schema/settings.js';
import { plans, businessSubscriptions, subscriptionCycles } from '../../db/schema/subscriptions.js';
import { eq } from 'drizzle-orm';
import type { IssuedTokenPair, RefreshContext } from './auth.types.js';
import { toPublicUser, type PublicUser } from '../_shared/users/users.types.js';

const log = createModuleLogger('auth');

const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID || undefined);

export interface GoogleCallbackInput {
  /** Authorization code from Google's redirect */
  code: string;
  redirectUri: string;
  businessName?: string;
}

/** @deprecated Use the authorization-code flow via GET /auth/google */
export interface GoogleSignInInput {
  idToken: string;
  businessName?: string;
}

export interface RegisterInput {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  business?: {
    name: string;
    businessType?: string;
    timezone?: string;
    currency?: string;
  };
}

export interface LoginInput {
  email: string;
  password: string;
}

export class AuthService {
  private readonly usersRepo = new UsersRepository(db);
  private readonly sessionsRepo = new SessionsRepository(db);
  private readonly businessesRepo = new BusinessesRepository(db);
  private readonly membershipsRepo = new MembershipsRepository(db);
  private readonly rolesRepo = new RolesRepository(db);
  private readonly verificationTokensRepo = new VerificationTokensRepository(db);

  constructor(private readonly app: FastifyInstance) {}

  async register(
    input: RegisterInput,
    context: RefreshContext,
  ): Promise<{ user: PublicUser; tokens: IssuedTokenPair }> {
    const existing = await this.usersRepo.findByEmail(input.email);
    if (existing) {
      throw AppError.conflict(ERROR_CODES.DUPLICATE_EMAIL, 'An account with this email already exists');
    }

    const passwordHash = await hashPassword(input.password);

    const result = await db.transaction(async (tx) => {
      const user = await this.usersRepo.create(
        {
          fullName: input.fullName,
          email: input.email,
          phone: input.phone,
          passwordHash,
        },
        tx,
      );

      if (input.business) {
        const ownerRole = await this.rolesRepo.findSystemRoleByCode(ROLES.BUSINESS_OWNER);
        if (!ownerRole) {
          throw AppError.internal('ROLE_SEED_MISSING', 'System roles have not been seeded');
        }

        const baseSlug = slugify(input.business.name) || 'business';
        let slug = baseSlug;
        let attempt = 0;
        // Resolve slug collisions deterministically with a short random suffix.
        while (await this.businessesRepo.findBySlug(slug)) {
          attempt += 1;
          slug = `${baseSlug}-${generateSuffix()}`;
          if (attempt > 5) break;
        }

        const business = await this.businessesRepo.create(
          {
            ownerUserId: user.id,
            name: input.business.name,
            slug,
            businessType: input.business.businessType ?? 'salon',
            email: input.email,
            timezone: input.business.timezone ?? env.DEFAULT_TIMEZONE,
            currency: input.business.currency ?? env.DEFAULT_CURRENCY,
          },
          tx,
        );

        await this.membershipsRepo.create(
          {
            businessId: business.id,
            userId: user.id,
            roleId: ownerRole.id,
            membershipStatus: 'active',
            acceptedAt: new Date(),
          },
          tx,
        );

        await tx.insert(businessSettings).values({ businessId: business.id });

        const [professionalPlan] = await tx
          .select()
          .from(plans)
          .where(eq(plans.code, 'professional'))
          .limit(1);
        if (professionalPlan) {
          const now = new Date();
          // First 2 months are free, per the Professional plan's trial terms.
          const periodEnd = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
          const [subscription] = await tx
            .insert(businessSubscriptions)
            .values({
              businessId: business.id,
              planId: professionalPlan.id,
              status: 'trialing',
              startedAt: now,
              currentPeriodEnd: periodEnd,
            })
            .returning();
          if (subscription) {
            await tx.insert(subscriptionCycles).values({
              businessSubscriptionId: subscription.id,
              cycleStart: now,
              cycleEnd: periodEnd,
            });
          }
        }

        // Welcome email is written to the transactional outbox once the outbox module lands (Phase 7).
      }

      return { user };
    });

    log.info({ event: 'auth.register.success', userId: result.user.id }, 'User registered successfully');

    const tokens = await this.issueTokenPair(result.user.id, context);
    return { user: toPublicUser(result.user), tokens };
  }

  async login(input: LoginInput, context: RefreshContext): Promise<{ user: PublicUser; tokens: IssuedTokenPair }> {
    const user = await this.usersRepo.findByEmail(input.email);

    // Always perform a real Argon2id verification, even when no user
    // exists, so the response time does not reveal whether the email is
    // registered (account enumeration protection via timing).
    const validPassword = await verifyPasswordTimingSafe(user?.passwordHash ?? undefined, input.password);

    if (!user) {
      log.warn({ event: 'auth.login.failed', reason: 'user_not_found' }, 'Login failed');
      throw AppError.unauthorized(ERROR_CODES.INVALID_CREDENTIALS, 'Invalid email or password');
    }

    if (!validPassword) {
      log.warn({ event: 'auth.login.failed', userId: user.id, reason: 'bad_password' }, 'Login failed');
      throw AppError.unauthorized(ERROR_CODES.INVALID_CREDENTIALS, 'Invalid email or password');
    }

    if (user.status !== 'active') {
      log.warn({ event: 'auth.login.failed', userId: user.id, reason: 'inactive' }, 'Login failed');
      throw AppError.forbidden(ERROR_CODES.FORBIDDEN, 'This account is not active');
    }

    await this.usersRepo.updateLastLogin(user.id);
    const tokens = await this.issueTokenPair(user.id, context);
    log.info({ event: 'auth.login.success', userId: user.id }, 'User logged in');

    return { user: toPublicUser(user), tokens };
  }

  /**
   * Rotates a refresh token. Detects reuse of an already-rotated or revoked
   * token and revokes the entire token family if reuse is detected, since
   * that indicates the token was stolen and replayed.
   */
  async refresh(rawRefreshToken: string, context: RefreshContext): Promise<IssuedTokenPair> {
    const tokenHash = hashToken(rawRefreshToken);
    const session = await this.sessionsRepo.findByRefreshTokenHash(tokenHash);

    if (!session) {
      throw AppError.unauthorized(ERROR_CODES.TOKEN_INVALID, 'Invalid refresh token');
    }

    if (session.revokedAt || session.expiresAt.getTime() < Date.now()) {
      // Reusing a revoked/expired token family member indicates token theft/replay.
      await this.sessionsRepo.revokeFamily(session.tokenFamilyId);
      log.warn(
        { event: 'auth.refresh.reuse_detected', userId: session.userId, sessionId: session.id },
        'Refresh token reuse detected; session family revoked',
      );
      throw AppError.unauthorized(ERROR_CODES.SESSION_REUSE_DETECTED, 'Session has been revoked');
    }

    const user = await this.usersRepo.findById(session.userId);
    if (!user || user.status !== 'active') {
      throw AppError.unauthorized(ERROR_CODES.UNAUTHORIZED, 'Account is not active');
    }

    await this.sessionsRepo.revokeById(session.id);

    const tokens = await this.issueTokenPair(user.id, context, session.tokenFamilyId);
    log.info({ event: 'auth.refresh.success', userId: user.id }, 'Refresh token rotated');
    return tokens;
  }

  async logout(sessionId: string): Promise<void> {
    await this.sessionsRepo.revokeById(sessionId);
  }

  async logoutAll(userId: string): Promise<void> {
    await this.sessionsRepo.revokeAllForUser(userId);
  }

  async listSessions(userId: string) {
    return this.sessionsRepo.listActiveForUser(userId);
  }

  async revokeSession(userId: string, sessionId: string): Promise<void> {
    const session = await this.sessionsRepo.findById(sessionId);
    if (!session || session.userId !== userId) {
      throw AppError.notFound(ERROR_CODES.NOT_FOUND, 'Session not found');
    }
    await this.sessionsRepo.revokeById(sessionId);
  }

  /**
   * Always returns successfully regardless of whether the email exists, to
   * avoid account enumeration. If the account exists, a reset token is
   * created; actual delivery is wired to the email provider in Phase 8 (for
   * now it is logged at debug level only, never at info/warn, to avoid
   * leaking the token through standard logs).
   */
  async forgotPassword(email: string): Promise<void> {
    const user = await this.usersRepo.findByEmail(email);
    if (!user) {
      log.info({ event: 'auth.forgot_password.unknown_email' }, 'Password reset requested for unknown email');
      return;
    }

    const rawToken = generateOpaqueToken(32);
    const tokenHash = hashToken(rawToken);
    await this.verificationTokensRepo.create({
      userId: user.id,
      purpose: 'password_reset',
      tokenHash,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    log.debug({ event: 'auth.forgot_password.token_issued', userId: user.id }, 'Password reset token issued');
    // Delivery via the transactional email provider is wired in Phase 8.
  }

  async resetPassword(rawToken: string, newPassword: string): Promise<void> {
    const tokenHash = hashToken(rawToken);
    const record = await this.verificationTokensRepo.findValidByHash(tokenHash, 'password_reset');
    if (!record || record.expiresAt.getTime() < Date.now()) {
      throw AppError.badRequest(ERROR_CODES.TOKEN_INVALID, 'Invalid or expired reset token');
    }

    const passwordHash = await hashPassword(newPassword);
    await this.usersRepo.updatePasswordHash(record.userId, passwordHash);
    await this.verificationTokensRepo.markUsed(record.id);
    await this.sessionsRepo.revokeAllForUser(record.userId);

    log.info({ event: 'auth.reset_password.success', userId: record.userId }, 'Password reset successfully');
  }

  async resendVerification(email: string): Promise<void> {
    const user = await this.usersRepo.findByEmail(email);
    if (!user || user.emailVerifiedAt) {
      return;
    }

    const rawToken = generateOpaqueToken(32);
    const tokenHash = hashToken(rawToken);
    await this.verificationTokensRepo.create({
      userId: user.id,
      purpose: 'email_verification',
      tokenHash,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    log.debug({ event: 'auth.resend_verification.token_issued', userId: user.id }, 'Verification token issued');
  }

  async verifyEmail(rawToken: string): Promise<void> {
    const tokenHash = hashToken(rawToken);
    const record = await this.verificationTokensRepo.findValidByHash(tokenHash, 'email_verification');
    if (!record || record.expiresAt.getTime() < Date.now()) {
      throw AppError.badRequest(ERROR_CODES.TOKEN_INVALID, 'Invalid or expired verification token');
    }

    await this.usersRepo.markEmailVerified(record.userId);
    await this.verificationTokensRepo.markUsed(record.id);
    log.info({ event: 'auth.verify_email.success', userId: record.userId }, 'Email verified');
  }

  /** Builds the Google authorization URL. Fastify redirects the browser here. */
  buildGoogleAuthUrl(redirectUri: string, state: string): string {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
      throw AppError.badRequest('GOOGLE_AUTH_DISABLED', 'Google authentication is not configured');
    }
    const client = new OAuth2Client(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET, redirectUri);
    return client.generateAuthUrl({
      access_type: 'offline',
      scope: ['openid', 'email', 'profile'],
      state,
      prompt: 'select_account',
    });
  }

  /**
   * Exchanges the authorization code for Google tokens, verifies the ID token
   * server-side, upserts the GlamSync user/business, and issues app JWT tokens.
   */
  async googleCallback(
    input: GoogleCallbackInput,
    context: RefreshContext,
  ): Promise<{ user: PublicUser; tokens: IssuedTokenPair; isNew: boolean }> {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
      throw AppError.badRequest('GOOGLE_AUTH_DISABLED', 'Google authentication is not configured');
    }

    const client = new OAuth2Client(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET, input.redirectUri);

    let googleTokens;
    try {
      const { tokens } = await client.getToken(input.code);
      googleTokens = tokens;
    } catch {
      throw AppError.unauthorized(ERROR_CODES.INVALID_CREDENTIALS, 'Failed to exchange Google authorization code');
    }

    if (!googleTokens.id_token) {
      throw AppError.unauthorized(ERROR_CODES.INVALID_CREDENTIALS, 'Google did not return an ID token');
    }

    let ticket;
    try {
      ticket = await client.verifyIdToken({
        idToken: googleTokens.id_token,
        audience: env.GOOGLE_CLIENT_ID,
      });
    } catch {
      throw AppError.unauthorized(ERROR_CODES.INVALID_CREDENTIALS, 'Invalid Google ID token');
    }

    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email) {
      throw AppError.unauthorized(ERROR_CODES.INVALID_CREDENTIALS, 'Google token missing required fields');
    }

    const { user, isNew } = await this.upsertGoogleUser(
      { sub: payload.sub, email: payload.email, name: payload.name, picture: payload.picture },
      input.businessName,
      context,
    );
    return { user, isNew, tokens: await this.issueTokenPair(user.id, context) };
  }

  /** @deprecated Use the authorization-code flow via GET /auth/google + GET /auth/google/callback */
  async googleSignIn(
    input: GoogleSignInInput,
    context: RefreshContext,
  ): Promise<{ user: PublicUser; tokens: IssuedTokenPair; isNew: boolean }> {
    if (!env.GOOGLE_CLIENT_ID) {
      throw AppError.badRequest('GOOGLE_AUTH_DISABLED', 'Google authentication is not configured');
    }

    let ticket;
    try {
      ticket = await googleClient.verifyIdToken({
        idToken: input.idToken,
        audience: env.GOOGLE_CLIENT_ID,
      });
    } catch {
      throw AppError.unauthorized(ERROR_CODES.INVALID_CREDENTIALS, 'Invalid Google ID token');
    }

    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email) {
      throw AppError.unauthorized(ERROR_CODES.INVALID_CREDENTIALS, 'Google token missing required fields');
    }

    const { user, isNew } = await this.upsertGoogleUser(
      { sub: payload.sub, email: payload.email, name: payload.name, picture: payload.picture },
      input.businessName,
      context,
    );
    return { user, isNew, tokens: await this.issueTokenPair(user.id, context) };
  }

  /** Shared user upsert logic for both OAuth flows. */
  private async upsertGoogleUser(
    payload: { sub: string; email: string; name?: string | null; picture?: string | null },
    businessName: string | undefined,
    _context: RefreshContext,
  ): Promise<{ user: PublicUser; isNew: boolean }> {
    const { sub: googleId, email, name, picture } = payload;
    const fullName: string = name ?? email;
    const avatarUrl = picture ?? undefined;

    // Try to find by googleId first, then fall back to email to link existing accounts.
    let existingUser = await this.usersRepo.findByGoogleId(googleId);
    if (!existingUser) {
      existingUser = await this.usersRepo.findByEmail(email);
      if (existingUser) {
        await this.usersRepo.linkGoogleId(existingUser.id, googleId);
      }
    }

    let isNew = false;
    const result = await db.transaction(async (tx) => {
      let user = existingUser;

      if (!user) {
        isNew = true;
        user = await this.usersRepo.create(
          {
            fullName,
            email,
            googleId,
            avatarUrl,
            emailVerifiedAt: new Date(),
            status: 'active',
          },
          tx,
        );

        if (businessName) {
          const ownerRole = await this.rolesRepo.findSystemRoleByCode(ROLES.BUSINESS_OWNER);
          if (!ownerRole) {
            throw AppError.internal('ROLE_SEED_MISSING', 'System roles have not been seeded');
          }

          const baseSlug = slugify(businessName) || 'business';
          let slug = baseSlug;
          let attempt = 0;
          while (await this.businessesRepo.findBySlug(slug)) {
            attempt += 1;
            slug = `${baseSlug}-${generateSuffix()}`;
            if (attempt > 5) break;
          }

          const business = await this.businessesRepo.create(
            {
              ownerUserId: user.id,
              name: businessName,
              slug,
              businessType: 'salon',
              email,
              timezone: env.DEFAULT_TIMEZONE,
              currency: env.DEFAULT_CURRENCY,
            },
            tx,
          );

          await this.membershipsRepo.create(
            {
              businessId: business.id,
              userId: user.id,
              roleId: ownerRole.id,
              membershipStatus: 'active',
              acceptedAt: new Date(),
            },
            tx,
          );

          await tx.insert(businessSettings).values({ businessId: business.id });

          const [professionalPlan] = await tx
            .select()
            .from(plans)
            .where(eq(plans.code, 'professional'))
            .limit(1);
          if (professionalPlan) {
            const now = new Date();
            // First 2 months are free, per the Professional plan's trial terms.
            const periodEnd = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
            const [subscription] = await tx
              .insert(businessSubscriptions)
              .values({
                businessId: business.id,
                planId: professionalPlan.id,
                status: 'trialing',
                startedAt: now,
                currentPeriodEnd: periodEnd,
              })
              .returning();
            if (subscription) {
              await tx.insert(subscriptionCycles).values({
                businessSubscriptionId: subscription.id,
                cycleStart: now,
                cycleEnd: periodEnd,
              });
            }
          }
        }
      }

      if (user.status !== 'active') {
        throw AppError.forbidden(ERROR_CODES.FORBIDDEN, 'This account is not active');
      }

      await this.usersRepo.updateLastLogin(user.id, tx);
      return { user };
    });

    log.info(
      { event: isNew ? 'auth.google.register' : 'auth.google.login', userId: result.user.id },
      isNew ? 'New user via Google OAuth' : 'User signed in via Google OAuth',
    );

    return { user: toPublicUser(result.user), isNew };
  }

  private async issueTokenPair(
    userId: string,
    context: RefreshContext,
    tokenFamilyId: string = randomUUID(),
  ): Promise<IssuedTokenPair> {
    const sessionId = randomUUID();
    const rawRefreshToken = generateOpaqueToken();
    const refreshTokenHash = hashToken(rawRefreshToken);
    const refreshTtlMs = parseDurationToMs(env.JWT_REFRESH_TTL);
    const expiresAt = new Date(Date.now() + refreshTtlMs);

    await this.sessionsRepo.create({
      id: sessionId,
      userId,
      refreshTokenHash,
      tokenFamilyId,
      deviceName: context.deviceName,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      expiresAt,
    });

    const accessToken = this.app.jwt.sign({ sub: userId, sessionId });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      sessionId,
      expiresInSeconds: Math.floor(parseDurationToMs(env.JWT_ACCESS_TTL) / 1000),
    };
  }
}
