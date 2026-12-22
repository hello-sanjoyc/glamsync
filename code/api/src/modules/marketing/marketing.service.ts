import { db } from '../../db/client.js';
import { MarketingRepository } from './marketing.repository.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import type { CreateCampaignBody, UpdateCampaignBody } from './marketing.schema.js';

export class MarketingService {
  private readonly repo = new MarketingRepository(db);

  async list(businessId: string) {
    return this.repo.list(businessId);
  }

  async get(businessId: string, id: string) {
    const row = await this.repo.findById(businessId, id);
    if (!row) throw AppError.notFound(ERROR_CODES.NOT_FOUND, 'Campaign not found');
    return row;
  }

  async create(businessId: string, createdBy: string, body: CreateCampaignBody) {
    return this.repo.create({
      businessId,
      createdBy,
      name: body.name,
      channel: body.channel,
      subject: body.subject,
      body: body.body,
      scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : undefined,
    });
  }

  async update(businessId: string, id: string, body: UpdateCampaignBody) {
    await this.get(businessId, id);
    const updated = await this.repo.update(businessId, id, {
      name: body.name,
      channel: body.channel,
      subject: body.subject,
      body: body.body,
      status: body.status,
      scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : undefined,
    });
    if (!updated) throw AppError.notFound(ERROR_CODES.NOT_FOUND, 'Campaign not found');
    return updated;
  }

  async remove(businessId: string, id: string): Promise<void> {
    await this.get(businessId, id);
    await this.repo.remove(businessId, id);
  }
}
