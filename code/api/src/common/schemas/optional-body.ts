import { z } from 'zod';

/**
 * Wraps a Zod object schema so a request sent with no body at all (which
 * Fastify surfaces as `request.body === null`, not `undefined`, when no
 * Content-Type/body is present) is treated the same as an empty object `{}`
 * instead of failing validation. Use this for routes where every field is
 * optional and a client should be able to omit the body entirely.
 */
export function optionalBody<T extends z.ZodRawShape>(shape: T) {
  return z
    .object(shape)
    .nullable()
    .optional()
    .transform((value) => value ?? ({} as z.infer<z.ZodObject<T>>));
}
