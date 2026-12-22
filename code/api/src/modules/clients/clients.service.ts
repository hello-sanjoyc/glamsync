import { db } from '../../db/client.js';
import { ClientsRepository } from './clients.repository.js';
import { normalizePhone } from '../../common/utils/phone.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import type { CreateClientBody, UpdateClientBody, ListClientsQuery } from './clients.schema.js';
import type { Client } from '../../db/schema/clients.js';

export class ClientsService {
  private readonly repo = new ClientsRepository(db);

  async create(businessId: string, input: CreateClientBody): Promise<Client> {
    const normalizedPhone = input.phone ? normalizePhone(input.phone) : undefined;

    if (normalizedPhone) {
      const existing = await this.repo.findByPhone(businessId, normalizedPhone);
      if (existing) {
        throw AppError.conflict(ERROR_CODES.CONFLICT, 'A client with this phone number already exists');
      }
    }

    return this.repo.create({
      businessId,
      fullName: input.fullName,
      email: input.email,
      normalizedPhone,
      countryCode: input.countryCode,
      dateOfBirth: input.dateOfBirth,
      anniversaryDate: input.anniversaryDate,
      gender: input.gender,
      preferredContactChannel: input.preferredContactChannel,
      notes: input.notes,
      preferences: input.preferences,
      allergies: input.allergies,
      tags: input.tags ?? [],
    });
  }

  async get(businessId: string, id: string): Promise<Client> {
    const client = await this.repo.findById(businessId, id);
    if (!client) throw AppError.notFound(ERROR_CODES.CLIENT_NOT_FOUND, 'Client not found');
    return client;
  }

  async list(businessId: string, query: ListClientsQuery) {
    const offset = (query.page - 1) * query.limit;
    const { rows, total } = await this.repo.list(businessId, {
      search: query.search,
      tag: query.tag,
      offset,
      limit: query.limit,
    });
    return { rows, total, page: query.page, limit: query.limit };
  }

  async update(businessId: string, id: string, input: UpdateClientBody): Promise<Client> {
    await this.get(businessId, id);

    const normalizedPhone = input.phone ? normalizePhone(input.phone) : undefined;
    if (normalizedPhone) {
      const existing = await this.repo.findByPhone(businessId, normalizedPhone);
      if (existing && existing.id !== id) {
        throw AppError.conflict(ERROR_CODES.CONFLICT, 'A client with this phone number already exists');
      }
    }

    const updated = await this.repo.update(businessId, id, {
      ...input,
      ...(normalizedPhone ? { normalizedPhone } : {}),
    });
    if (!updated) throw AppError.notFound(ERROR_CODES.CLIENT_NOT_FOUND, 'Client not found');
    return updated;
  }

  async remove(businessId: string, id: string): Promise<void> {
    await this.get(businessId, id);
    await this.repo.softDelete(businessId, id);
  }

  async getStatistics(businessId: string, id: string) {
    await this.get(businessId, id);
    return this.repo.getStatistics(businessId, id);
  }
}
