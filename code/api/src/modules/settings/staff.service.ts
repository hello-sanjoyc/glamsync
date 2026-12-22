import { db } from '../../db/client.js';
import { StaffRepository } from './staff.repository.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import type {
  CreateStaffBody,
  UpdateStaffBody,
  SetWorkingHoursBody,
  SetBreaksBody,
  CreateTimeOffBody,
} from './staff.schema.js';
import type { Staff } from '../../db/schema/staff.js';

export class StaffService {
  private readonly repo = new StaffRepository(db);

  async create(businessId: string, input: CreateStaffBody): Promise<Staff> {
    return this.repo.create({
      businessId,
      displayName: input.displayName,
      email: input.email,
      phone: input.phone,
      designation: input.designation,
      avatarUrl: input.avatarUrl,
      bio: input.bio,
      isBookable: input.isBookable ?? true,
    });
  }

  async get(businessId: string, id: string): Promise<Staff> {
    const row = await this.repo.findById(businessId, id);
    if (!row) throw AppError.notFound(ERROR_CODES.STAFF_NOT_FOUND, 'Staff member not found');
    return row;
  }

  async list(businessId: string): Promise<Staff[]> {
    return this.repo.list(businessId);
  }

  async update(businessId: string, id: string, input: UpdateStaffBody): Promise<Staff> {
    await this.get(businessId, id);
    const updated = await this.repo.update(businessId, id, input);
    if (!updated) throw AppError.notFound(ERROR_CODES.STAFF_NOT_FOUND, 'Staff member not found');
    return updated;
  }

  async remove(businessId: string, id: string): Promise<void> {
    await this.get(businessId, id);
    await this.repo.remove(businessId, id);
  }

  async getWorkingHours(businessId: string, staffId: string) {
    await this.get(businessId, staffId);
    return this.repo.getWorkingHours(staffId);
  }

  async setWorkingHours(businessId: string, staffId: string, input: SetWorkingHoursBody) {
    await this.get(businessId, staffId);
    for (const wh of input.workingHours) {
      if (wh.startLocalTime >= wh.endLocalTime) {
        throw AppError.badRequest(
          ERROR_CODES.VALIDATION_ERROR,
          'Working hour start time must be before end time',
        );
      }
    }
    await this.repo.setWorkingHours(
      businessId,
      staffId,
      input.workingHours.map((wh) => ({
        weekday: wh.weekday,
        startLocalTime: wh.startLocalTime,
        endLocalTime: wh.endLocalTime,
        effectiveFrom: wh.effectiveFrom ?? null,
        effectiveUntil: wh.effectiveUntil ?? null,
      })),
    );
    return this.repo.getWorkingHours(staffId);
  }

  async getBreaks(businessId: string, staffId: string) {
    await this.get(businessId, staffId);
    return this.repo.getBreaks(staffId);
  }

  async setBreaks(businessId: string, staffId: string, input: SetBreaksBody) {
    await this.get(businessId, staffId);
    await this.repo.setBreaks(businessId, staffId, input.breaks);
    return this.repo.getBreaks(staffId);
  }

  async listTimeOff(businessId: string, staffId: string) {
    await this.get(businessId, staffId);
    return this.repo.listTimeOff(staffId);
  }

  async createTimeOff(businessId: string, staffId: string, input: CreateTimeOffBody) {
    await this.get(businessId, staffId);
    const startsAt = new Date(input.startsAt);
    const endsAt = new Date(input.endsAt);
    if (endsAt <= startsAt) {
      throw AppError.badRequest(ERROR_CODES.VALIDATION_ERROR, 'endsAt must be after startsAt');
    }
    return this.repo.createTimeOff({ businessId, staffId, startsAt, endsAt, reason: input.reason });
  }

  async removeTimeOff(businessId: string, staffId: string, timeOffId: string): Promise<void> {
    await this.get(businessId, staffId);
    await this.repo.removeTimeOff(businessId, staffId, timeOffId);
  }
}
