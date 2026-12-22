import { db } from '../../db/client.js';
import { BusinessesRepository } from './businesses.repository.js';
import { MembershipsRepository } from './memberships.repository.js';
import { services } from '../../db/schema/services.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import { slugify, generateSuffix } from '../../common/utils/slug.js';
import { eq } from 'drizzle-orm';
import type {
  OnboardingBusinessBody,
  OnboardingServicesBody,
  OnboardingAvailabilityBody,
} from './onboarding.schema.js';

export class OnboardingService {
  private readonly businessesRepo = new BusinessesRepository(db);
  private readonly membershipsRepo = new MembershipsRepository(db);

  async getStatus(userId: string, businessId: string) {
    await this.assertOwnership(userId, businessId);
    const business = await this.businessesRepo.findById(businessId);
    if (!business) throw AppError.notFound();

    const existingServices = await db.select().from(services).where(eq(services.businessId, businessId));

    return {
      businessId: business.id,
      businessName: business.name,
      onboardingCompletedAt: business.onboardingCompletedAt,
      steps: {
        business: Boolean(business.city || business.description || business.phone),
        services: existingServices.length > 0,
        availability: false,
      },
      // Address fields — used by the onboarding / studio-details edit form
      phone: business.phone ?? null,
      address: business.address ?? null,
      city: business.city ?? null,
      state: business.state ?? null,
      postalCode: business.postalCode ?? null,
      countryId: business.countryId ?? null,
    };
  }

  async updateBusiness(userId: string, businessId: string, input: OnboardingBusinessBody) {
    await this.assertOwnership(userId, businessId);
    return this.businessesRepo.update(businessId, input);
  }

  async updateServices(userId: string, businessId: string, input: OnboardingServicesBody) {
    await this.assertOwnership(userId, businessId);

    const created = [];
    for (const service of input.services) {
      const baseSlug = slugify(service.name) || 'service';
      const slug = `${baseSlug}-${generateSuffix(4)}`;
      const [row] = await db
        .insert(services)
        .values({
          businessId,
          name: service.name,
          slug,
          durationMinutes: service.durationMinutes,
          priceMinor: service.priceMinor,
        })
        .returning();
      if (row) created.push(row);
    }

    return created;
  }

  async updateAvailability(userId: string, businessId: string, _input: OnboardingAvailabilityBody) {
    await this.assertOwnership(userId, businessId);
    // Staff-specific working hours are configured once staff profiles exist (Phase 4).
    // Business-level default hours are recorded against business settings in Phase 4/5.
    return { acknowledged: true };
  }

  async complete(userId: string, businessId: string) {
    await this.assertOwnership(userId, businessId);
    await this.businessesRepo.markOnboardingComplete(businessId);
    return this.businessesRepo.findById(businessId);
  }

  private async assertOwnership(userId: string, businessId: string): Promise<void> {
    const membership = await this.membershipsRepo.findActive(businessId, userId);
    if (!membership) {
      throw AppError.forbidden(ERROR_CODES.BUSINESS_ACCESS_DENIED, 'You do not have access to this business');
    }
  }
}
