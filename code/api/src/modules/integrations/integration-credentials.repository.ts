import { and, eq } from 'drizzle-orm';
import type { Database } from '../../db/client.js';
import {
  integrationCredentials,
  type IntegrationCredential,
} from '../../db/schema/integrations.js';
import { encryptSecret, decryptSecret } from '../../common/security/encryption.js';

/** The provider identifier stored in integration_credentials.provider. */
export const GOOGLE_CALENDAR_PROVIDER = 'google_calendar';

/**
 * Decrypted shape of what we actually need to call the Calendar API again
 * later. The refresh token is the only thing that MUST survive — Google
 * revokes nothing by us caching an access token, so caching one here is a
 * minor optimization, not a correctness requirement; GoogleCalendarService
 * refreshes on demand regardless of what is cached.
 */
export interface GoogleCalendarCredentialPayload {
  refreshToken: string;
  /** The Google account email the business connected — shown in Settings. */
  connectedAccountEmail: string;
  /** Which calendar on that account appointments are written to. */
  calendarId: string;
}

export class IntegrationCredentialsRepository {
  constructor(private readonly db: Database) {}

  async getGoogleCalendar(businessId: string): Promise<
    (IntegrationCredential & { payload: GoogleCalendarCredentialPayload }) | undefined
  > {
    const [row] = await this.db
      .select()
      .from(integrationCredentials)
      .where(
        and(
          eq(integrationCredentials.businessId, businessId),
          eq(integrationCredentials.provider, GOOGLE_CALENDAR_PROVIDER),
          eq(integrationCredentials.isActive, true),
        ),
      )
      .limit(1);
    if (!row) return undefined;

    const payload = JSON.parse(decryptSecret(row.encryptedPayload)) as GoogleCalendarCredentialPayload;
    return { ...row, payload };
  }

  async upsertGoogleCalendar(
    businessId: string,
    payload: GoogleCalendarCredentialPayload,
  ): Promise<IntegrationCredential> {
    const encryptedPayload = encryptSecret(JSON.stringify(payload));
    const [row] = await this.db
      .insert(integrationCredentials)
      .values({ businessId, provider: GOOGLE_CALENDAR_PROVIDER, encryptedPayload, isActive: true })
      .onConflictDoUpdate({
        target: [integrationCredentials.businessId, integrationCredentials.provider],
        set: { encryptedPayload, isActive: true, updatedAt: new Date() },
      })
      .returning();
    if (!row) throw new Error('Failed to save Google Calendar credential');
    return row;
  }

  /**
   * Soft-disconnect: marks the credential inactive rather than deleting the
   * row, so a disconnect that races with an in-flight sync fails closed
   * (getGoogleCalendar's isActive filter stops matching) without losing the
   * audit trail of when a business was connected.
   */
  async deactivateGoogleCalendar(businessId: string): Promise<void> {
    await this.db
      .update(integrationCredentials)
      .set({ isActive: false, updatedAt: new Date() })
      .where(
        and(
          eq(integrationCredentials.businessId, businessId),
          eq(integrationCredentials.provider, GOOGLE_CALENDAR_PROVIDER),
        ),
      );
  }
}
