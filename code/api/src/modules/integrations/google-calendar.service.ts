import { OAuth2Client } from 'google-auth-library';
import { google, type calendar_v3 } from 'googleapis';
import { db } from '../../db/client.js';
import { env } from '../../config/env.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import { createModuleLogger } from '../../config/logger.js';
import { IntegrationCredentialsRepository } from './integration-credentials.repository.js';

const log = createModuleLogger('google-calendar');

export interface CalendarAppointmentDetails {
  appointmentId: string;
  startAt: Date;
  endAt: Date;
  timezone: string;
  summary: string;
  description?: string;
  location?: string;
}

/**
 * Thin wrapper around the Google Calendar v3 API for the "one calendar per
 * business" integration: the business owner connects a single Google
 * account in Settings, and every appointment (any staff member) is written
 * to that one calendar.
 *
 * Token lifecycle: we store only a long-lived refresh token (encrypted, see
 * IntegrationCredentialsRepository). A fresh access token is minted from it
 * on every call via OAuth2Client's built-in refresh-on-demand — simpler and
 * more robust than hand-rolling our own expiry tracking, at the cost of one
 * extra token-refresh round-trip per sync. Appointment create/cancel/
 * reschedule already go through the outbox's async dispatcher, not a
 * request/response path a user is waiting on, so that extra latency is free.
 */
export class GoogleCalendarService {
  private readonly credentialsRepo = new IntegrationCredentialsRepository(db);

  get isConfigured(): boolean {
    return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.INTEGRATION_ENCRYPTION_KEY);
  }

  /** Builds the consent-screen URL for the Settings "Connect" button. */
  buildAuthUrl(redirectUri: string, state: string): string {
    this.assertConfigured();
    const client = this.newOAuthClient(redirectUri);
    return client.generateAuthUrl({
      access_type: 'offline',
      scope: ['https://www.googleapis.com/auth/calendar.events'],
      state,
      // Forces Google to issue a refresh token even on a re-connect by the
      // same account — unlike the login flow's 'select_account', omitting
      // this can silently return no refresh token if the business already
      // granted access once before.
      prompt: 'consent',
    });
  }

  /**
   * Exchanges the authorization code, resolves which calendar + account was
   * granted, and stores the encrypted credential. Returns the connected
   * account's email for the Settings UI to display.
   */
  async connect(code: string, redirectUri: string, businessId: string): Promise<{ connectedAccountEmail: string }> {
    this.assertConfigured();
    const client = this.newOAuthClient(redirectUri);

    let tokens;
    try {
      ({ tokens } = await client.getToken(code));
    } catch (err) {
      log.error({ err, businessId }, 'google_calendar.connect.token_exchange_failed');
      throw AppError.unauthorized(ERROR_CODES.INVALID_CREDENTIALS, 'Failed to connect Google Calendar');
    }

    if (!tokens.refresh_token) {
      // Should not happen with prompt=consent, but Google's behavior here
      // has historically been inconsistent enough to guard explicitly.
      throw AppError.badRequest(
        'GOOGLE_CALENDAR_NO_REFRESH_TOKEN',
        'Google did not grant offline access. Please try connecting again.',
      );
    }

    client.setCredentials(tokens);
    const oauth2 = google.oauth2({ auth: client, version: 'v2' });
    const { data: profile } = await oauth2.userinfo.get();
    if (!profile.email) {
      throw AppError.unauthorized(ERROR_CODES.INVALID_CREDENTIALS, 'Google account has no accessible email');
    }

    // Writing to 'primary' keeps this simple and matches what a business
    // owner expects: appointments land on the calendar they already use.
    await this.credentialsRepo.upsertGoogleCalendar(businessId, {
      refreshToken: tokens.refresh_token,
      connectedAccountEmail: profile.email,
      calendarId: 'primary',
    });

    return { connectedAccountEmail: profile.email };
  }

  async disconnect(businessId: string): Promise<void> {
    await this.credentialsRepo.deactivateGoogleCalendar(businessId);
  }

  async getStatus(
    businessId: string,
  ): Promise<{ connected: boolean; connectedAccountEmail?: string }> {
    const credential = await this.credentialsRepo.getGoogleCalendar(businessId);
    if (!credential) return { connected: false };
    return { connected: true, connectedAccountEmail: credential.payload.connectedAccountEmail };
  }

  /**
   * Creates a calendar event for a newly booked (or just-confirmed)
   * appointment. Returns the Google event id to persist on the appointment
   * row, or undefined if the business has not connected Calendar — callers
   * treat that as a normal, silent no-op, not an error.
   */
  async createEvent(
    businessId: string,
    details: CalendarAppointmentDetails,
  ): Promise<string | undefined> {
    const session = await this.resolveSession(businessId);
    if (!session) return undefined;

    const { calendar, calendarId } = session;
    const { data } = await calendar.events.insert({
      calendarId,
      requestBody: this.toEventBody(details),
    });
    return data.id ?? undefined;
  }

  /** Moves an existing calendar event to the appointment's new time. */
  async updateEvent(
    businessId: string,
    googleEventId: string,
    details: CalendarAppointmentDetails,
  ): Promise<void> {
    const session = await this.resolveSession(businessId);
    if (!session) return;

    const { calendar, calendarId } = session;
    await this.withMissingEventTolerance(googleEventId, () =>
      calendar.events.update({
        calendarId,
        eventId: googleEventId,
        requestBody: this.toEventBody(details),
      }),
    );
  }

  /** Removes a cancelled appointment's calendar event. */
  async deleteEvent(businessId: string, googleEventId: string): Promise<void> {
    const session = await this.resolveSession(businessId);
    if (!session) return;

    const { calendar, calendarId } = session;
    await this.withMissingEventTolerance(googleEventId, () =>
      calendar.events.delete({ calendarId, eventId: googleEventId }),
    );
  }

  // ── Internals ────────────────────────────────────────────────────────────

  private assertConfigured(): void {
    if (!this.isConfigured) {
      throw AppError.serviceUnavailable(
        ERROR_CODES.SERVICE_UNAVAILABLE,
        'Google Calendar integration is not configured',
      );
    }
  }

  private newOAuthClient(redirectUri: string): OAuth2Client {
    return new OAuth2Client(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET, redirectUri);
  }

  /**
   * Resolves an authenticated Calendar client for a business, or undefined
   * if it has never connected one. On a revoked/expired refresh token
   * (Google returns invalid_grant), the credential is deactivated so the
   * business shows as disconnected in Settings instead of the dispatcher
   * retrying a doomed call forever.
   */
  private async resolveSession(
    businessId: string,
  ): Promise<{ calendar: calendar_v3.Calendar; calendarId: string } | undefined> {
    if (!this.isConfigured) return undefined;

    const credential = await this.credentialsRepo.getGoogleCalendar(businessId);
    if (!credential) return undefined;

    const client = new OAuth2Client(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET);
    client.setCredentials({ refresh_token: credential.payload.refreshToken });

    try {
      await client.getAccessToken();
    } catch (err) {
      log.warn(
        { err, businessId, event: 'google_calendar.refresh_token_invalid' },
        'Google Calendar refresh token no longer valid; disconnecting',
      );
      await this.credentialsRepo.deactivateGoogleCalendar(businessId);
      return undefined;
    }

    return {
      calendar: google.calendar({ version: 'v3', auth: client }),
      calendarId: credential.payload.calendarId,
    };
  }

  private toEventBody(details: CalendarAppointmentDetails): calendar_v3.Schema$Event {
    return {
      summary: details.summary,
      description: details.description,
      location: details.location,
      start: { dateTime: details.startAt.toISOString(), timeZone: details.timezone },
      end: { dateTime: details.endAt.toISOString(), timeZone: details.timezone },
      extendedProperties: { private: { glamsyncAppointmentId: details.appointmentId } },
    };
  }

  /**
   * Google returns 404 for an update/delete against an event id that no
   * longer exists — e.g. the owner deleted it by hand in Google Calendar.
   * That is a legitimate, expected drift between the two systems, not a
   * failure the outbox dispatcher's retry/dead-letter path should chew on.
   */
  private async withMissingEventTolerance(
    googleEventId: string,
    fn: () => Promise<unknown>,
  ): Promise<void> {
    try {
      await fn();
    } catch (err) {
      const status = (err as { code?: number; response?: { status?: number } })?.code
        ?? (err as { response?: { status?: number } })?.response?.status;
      if (status === 404 || status === 410) {
        log.info(
          { googleEventId, event: 'google_calendar.event_already_gone' },
          'Calendar event no longer exists; treating as already synced',
        );
        return;
      }
      throw err;
    }
  }
}
