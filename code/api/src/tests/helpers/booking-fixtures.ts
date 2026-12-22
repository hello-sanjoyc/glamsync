import type { FastifyInstance } from 'fastify';
import { uniqueEmail } from './fixtures.js';

export interface BookingFixture {
  accessToken: string;
  businessId: string;
  staffId: string;
  serviceId: string;
  clientId: string;
  timezone: string;
}

/**
 * Registers an owner with a business, creates a staff member with a wide
 * working-hours window (00:00-23:59, every day) so tests are not sensitive
 * to "today"'s weekday, a 30-minute service, and a client — everything a
 * booking integration test needs, created through the real HTTP API.
 */
export async function createBookingFixture(app: FastifyInstance, prefix: string): Promise<BookingFixture> {
  const email = uniqueEmail(prefix);
  const registerResponse = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/register',
    payload: {
      fullName: `${prefix} Owner`,
      email,
      password: 'SuperSecret123',
      business: { name: `${prefix} Business`, timezone: 'Asia/Kolkata' },
    },
  });
  const accessToken = registerResponse.json().data.tokens.accessToken as string;

  const businessesResponse = await app.inject({
    method: 'GET',
    url: '/api/v1/me/businesses',
    headers: { authorization: `Bearer ${accessToken}` },
  });
  const businessId = businessesResponse.json().data[0].businessId as string;
  const headers = { authorization: `Bearer ${accessToken}`, 'x-business-id': businessId };

  const staffResponse = await app.inject({
    method: 'POST',
    url: '/api/v1/staff',
    headers,
    payload: { displayName: `${prefix} Stylist` },
  });
  const staffId = staffResponse.json().data.id as string;

  await app.inject({
    method: 'PUT',
    url: `/api/v1/staff/${staffId}/working-hours`,
    headers,
    payload: {
      workingHours: Array.from({ length: 7 }, (_, weekday) => ({
        weekday,
        startLocalTime: '00:00',
        endLocalTime: '23:59',
      })),
    },
  });

  const serviceResponse = await app.inject({
    method: 'POST',
    url: '/api/v1/services',
    headers,
    payload: { name: `${prefix} Haircut`, durationMinutes: 30, priceMinor: 50000 },
  });
  const serviceId = serviceResponse.json().data.id as string;

  const clientResponse = await app.inject({
    method: 'POST',
    url: '/api/v1/clients',
    headers,
    payload: { fullName: `${prefix} Client`, phone: `+1555${Math.floor(Math.random() * 1_000_0000)}` },
  });
  const clientId = clientResponse.json().data.id as string;

  return { accessToken, businessId, staffId, serviceId, clientId, timezone: 'Asia/Kolkata' };
}

export function headersFor(fixture: BookingFixture): Record<string, string> {
  return { authorization: `Bearer ${fixture.accessToken}`, 'x-business-id': fixture.businessId };
}
