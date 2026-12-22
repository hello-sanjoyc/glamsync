import Fastify, { type FastifyInstance } from 'fastify';
import multipart from '@fastify/multipart';
import cookie from '@fastify/cookie';
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from '@fastify/type-provider-zod';
import { randomUUID } from 'node:crypto';
import { baseLoggerOptions } from './config/logger.js';
import { env } from './config/env.js';
import requestContextPlugin from './plugins/request-context.plugin.js';
import securityPlugin from './plugins/security.plugin.js';
import rateLimitPlugin from './plugins/rate-limit.plugin.js';
import authenticationPlugin from './plugins/authentication.plugin.js';
import authorizationPlugin from './plugins/authorization.plugin.js';
import swaggerPlugin from './plugins/swagger.plugin.js';
import errorHandlerPlugin from './plugins/error-handler.plugin.js';
// ── Infra / shared ───────────────────────────────────────────────────────────
import healthRoutes from './modules/_shared/health/health.routes.js';
import bootstrapRoutes from './modules/_shared/platform-admin/bootstrap.routes.js';
import publicBookingRoutes from './modules/_shared/public-booking/public-booking.routes.js';
import webhooksRoutes from './modules/_shared/webhooks/webhooks.routes.js';
// ── Auth (kept as-is) ─────────────────────────────────────────────────────────
import authRoutes from './modules/auth/auth.routes.js';
// ── Dashboard ─────────────────────────────────────────────────────────────────
import dashboardRoutes from './modules/dashboard/dashboard.routes.js';
// ── Appointments (incl. availability + calendar) ──────────────────────────────
import appointmentsRoutes from './modules/appointments/appointments.routes.js';
import availabilityRoutes from './modules/appointments/availability.routes.js';
import calendarRoutes from './modules/appointments/calendar.routes.js';
// ── Clients ───────────────────────────────────────────────────────────────────
import clientsRoutes from './modules/clients/clients.routes.js';
// ── Services (incl. packages) ─────────────────────────────────────────────────
import servicesRoutes from './modules/services/services.routes.js';
import packagesRoutes from './modules/services/packages.routes.js';
// ── Payments (incl. invoices + refunds) ───────────────────────────────────────
import paymentsRoutes from './modules/payments/payments.routes.js';
import invoicesRoutes from './modules/payments/invoices.routes.js';
import refundsRoutes from './modules/payments/refunds.routes.js';
// ── Marketing ─────────────────────────────────────────────────────────────────
import marketingRoutes from './modules/marketing/marketing.routes.js';
// ── Reviews ───────────────────────────────────────────────────────────────────
import reviewsRoutes from './modules/reviews/reviews.routes.js';
// ── Settings (incl. staff, memberships, onboarding, locations) ────────────────
import settingsRoutes from './modules/settings/settings.routes.js';
// ── Integrations (Google Calendar) ────────────────────────────────────────────
import integrationsRoutes from './modules/integrations/integrations.routes.js';
import membershipsRoutes from './modules/settings/memberships.routes.js';
import onboardingRoutes from './modules/settings/onboarding.routes.js';
import staffRoutes from './modules/settings/staff.routes.js';
import locationsRoutes from './modules/settings/locations.routes.js';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: baseLoggerOptions,
    genReqId: () => randomUUID(),
    trustProxy: true,
    bodyLimit: 2 * 1024 * 1024,
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(cookie, { secret: env.JWT_ACCESS_SECRET });
  await app.register(requestContextPlugin);
  await app.register(errorHandlerPlugin);
  await app.register(securityPlugin);
  await app.register(rateLimitPlugin);
  await app.register(multipart, {
    limits: {
      fileSize: 10 * 1024 * 1024,
      files: 5,
    },
  });
  await app.register(authenticationPlugin);
  await app.register(authorizationPlugin);
  await app.register(swaggerPlugin);

  await app.register(healthRoutes, { prefix: '/health' });
  await app.register(bootstrapRoutes, { prefix: env.API_PREFIX });
  await app.register(authRoutes, { prefix: env.API_PREFIX });
  await app.register(membershipsRoutes, { prefix: env.API_PREFIX });
  await app.register(onboardingRoutes, { prefix: env.API_PREFIX });
  await app.register(clientsRoutes, { prefix: env.API_PREFIX });
  await app.register(servicesRoutes, { prefix: env.API_PREFIX });
  await app.register(packagesRoutes, { prefix: env.API_PREFIX });
  await app.register(staffRoutes, { prefix: env.API_PREFIX });
  await app.register(appointmentsRoutes, { prefix: env.API_PREFIX });
  await app.register(availabilityRoutes, { prefix: env.API_PREFIX });
  await app.register(calendarRoutes, { prefix: env.API_PREFIX });
  await app.register(publicBookingRoutes, { prefix: env.API_PREFIX });
  await app.register(paymentsRoutes, { prefix: env.API_PREFIX });
  await app.register(invoicesRoutes, { prefix: env.API_PREFIX });
  await app.register(refundsRoutes, { prefix: env.API_PREFIX });
  await app.register(webhooksRoutes, { prefix: env.API_PREFIX });
  await app.register(dashboardRoutes, { prefix: env.API_PREFIX });
  await app.register(locationsRoutes, { prefix: env.API_PREFIX });
  await app.register(marketingRoutes, { prefix: env.API_PREFIX });
  await app.register(reviewsRoutes, { prefix: env.API_PREFIX });
  await app.register(settingsRoutes, { prefix: env.API_PREFIX });
  await app.register(integrationsRoutes, { prefix: env.API_PREFIX });

  return app;
}
