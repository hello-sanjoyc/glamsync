import fp from 'fastify-plugin';
import type { FastifyPluginAsync } from 'fastify';
import jwt from '@fastify/jwt';
import { env } from '../config/env.js';

export interface AccessTokenInput {
  sub: string;
  sessionId: string;
}

export interface AccessTokenPayload extends AccessTokenInput {
  iat: number;
  exp: number;
  iss: string;
  aud: string;
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: AccessTokenInput;
    user: AccessTokenPayload;
  }
}

const authenticationPlugin: FastifyPluginAsync = async (fastify) => {
  await fastify.register(jwt, {
    secret: env.JWT_ACCESS_SECRET,
    sign: {
      iss: 'glamsync-api',
      aud: 'glamsync-mobile',
      expiresIn: env.JWT_ACCESS_TTL,
    },
    verify: {
      allowedIss: ['glamsync-api'],
      allowedAud: ['glamsync-mobile'],
    },
  });
};

export default fp(authenticationPlugin, { name: 'authentication' });
