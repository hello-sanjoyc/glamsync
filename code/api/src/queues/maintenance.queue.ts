import { getQueue } from './queue-client.js';
import { QUEUE_NAMES } from './queue-names.js';

export function getDataMaintenanceQueue() {
  return getQueue(QUEUE_NAMES.DATA_MAINTENANCE);
}
