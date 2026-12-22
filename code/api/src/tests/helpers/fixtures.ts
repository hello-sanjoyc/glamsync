import { randomUUID } from 'node:crypto';

export function uniqueEmail(prefix: string): string {
  return `${prefix}.${randomUUID()}@test.glamsync.local`;
}
