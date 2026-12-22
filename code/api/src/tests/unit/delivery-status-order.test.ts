import { describe, it, expect } from 'vitest';
import { isForwardDeliveryTransition } from '../../modules/marketing/delivery-status-order.js';

describe('isForwardDeliveryTransition', () => {
  it('allows the normal forward lifecycle', () => {
    expect(isForwardDeliveryTransition('queued', 'processing')).toBe(true);
    expect(isForwardDeliveryTransition('processing', 'sent')).toBe(true);
    expect(isForwardDeliveryTransition('sent', 'delivered')).toBe(true);
    expect(isForwardDeliveryTransition('delivered', 'read')).toBe(true);
  });

  it('rejects an out-of-order status that would downgrade the message', () => {
    expect(isForwardDeliveryTransition('delivered', 'sent')).toBe(false);
    expect(isForwardDeliveryTransition('read', 'delivered')).toBe(false);
    expect(isForwardDeliveryTransition('sent', 'queued')).toBe(false);
  });

  it('rejects a duplicate status update (no-op)', () => {
    expect(isForwardDeliveryTransition('sent', 'sent')).toBe(false);
  });

  it('always allows a terminal failed/cancelled status regardless of current state', () => {
    expect(isForwardDeliveryTransition('delivered', 'failed')).toBe(true);
    expect(isForwardDeliveryTransition('queued', 'cancelled')).toBe(true);
    expect(isForwardDeliveryTransition('read', 'failed')).toBe(true);
  });

  it('rejects an unrecognized status', () => {
    expect(isForwardDeliveryTransition('sent', 'bogus-status')).toBe(false);
  });
});
