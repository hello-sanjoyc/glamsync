const STATUS_ORDER = ['queued', 'processing', 'sent', 'delivered', 'read'];

/**
 * Returns whether a provider delivery-status update represents forward
 * progress and should be applied. `failed` and `cancelled` are terminal and
 * always applied; otherwise a status is only applied if it is strictly
 * later in the delivery lifecycle than the current one, so an out-of-order
 * or duplicate webhook event can never downgrade message state.
 */
export function isForwardDeliveryTransition(currentStatus: string, newStatus: string): boolean {
  if (newStatus === 'failed' || newStatus === 'cancelled') return true;

  const currentIndex = STATUS_ORDER.indexOf(currentStatus);
  const newIndex = STATUS_ORDER.indexOf(newStatus);
  if (newIndex === -1) return false;
  return newIndex > currentIndex;
}
