import type { FastifyPluginAsync } from 'fastify';
import { successResponse } from '../../../common/responses/envelope.js';

const bootstrapRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/app/bootstrap', async (request, reply) => {
    reply.status(200).send(
      successResponse(
        {
          minSupportedVersion: '1.0.0',
          latestVersion: '1.0.0',
          maintenanceMode: false,
          features: {
            whatsappMessaging: true,
            onlinePayments: true,
            publicBooking: true,
          },
          auth: {
            passwordLogin: true,
            emailVerificationRequired: false,
          },
        },
        request.requestId,
      ),
    );
  });
};

export default bootstrapRoutes;
