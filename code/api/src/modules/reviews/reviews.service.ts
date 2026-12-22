import { db } from '../../db/client.js';
import { ReviewsRepository } from './reviews.repository.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';

export class ReviewsService {
  private readonly repo = new ReviewsRepository(db);

  async list(businessId: string) {
    return this.repo.list(businessId);
  }

  async get(businessId: string, id: string) {
    const row = await this.repo.findById(businessId, id);
    if (!row) throw AppError.notFound(ERROR_CODES.NOT_FOUND, 'Review not found');
    return row;
  }

  async summary(businessId: string) {
    return this.repo.summary(businessId);
  }

  async reply(businessId: string, id: string, businessReply: string) {
    await this.get(businessId, id);
    const updated = await this.repo.reply(businessId, id, businessReply);
    if (!updated) throw AppError.notFound(ERROR_CODES.NOT_FOUND, 'Review not found');
    return updated;
  }
}
