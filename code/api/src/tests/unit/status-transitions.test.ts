import { describe, it, expect } from 'vitest';
import { isValidStatusTransition } from '../../modules/appointments/status-transitions.js';

describe('isValidStatusTransition', () => {
  it('allows the normal forward lifecycle', () => {
    expect(isValidStatusTransition('pending', 'confirmed')).toBe(true);
    expect(isValidStatusTransition('confirmed', 'checked_in')).toBe(true);
    expect(isValidStatusTransition('checked_in', 'in_progress')).toBe(true);
    expect(isValidStatusTransition('in_progress', 'completed')).toBe(true);
  });

  it('allows cancellation from any active state', () => {
    expect(isValidStatusTransition('pending', 'cancelled')).toBe(true);
    expect(isValidStatusTransition('confirmed', 'cancelled')).toBe(true);
    expect(isValidStatusTransition('checked_in', 'cancelled')).toBe(true);
    expect(isValidStatusTransition('in_progress', 'cancelled')).toBe(true);
  });

  it('rejects transitions out of terminal states', () => {
    expect(isValidStatusTransition('completed', 'pending')).toBe(false);
    expect(isValidStatusTransition('cancelled', 'confirmed')).toBe(false);
    expect(isValidStatusTransition('no_show', 'completed')).toBe(false);
  });

  it('rejects skipping ahead in the lifecycle', () => {
    expect(isValidStatusTransition('pending', 'completed')).toBe(false);
    expect(isValidStatusTransition('pending', 'in_progress')).toBe(false);
  });

  it('rejects a no-op transition to the same status', () => {
    expect(isValidStatusTransition('confirmed', 'confirmed')).toBe(false);
  });

  it('allows marking a confirmed appointment as a no-show', () => {
    expect(isValidStatusTransition('confirmed', 'no_show')).toBe(true);
  });
});
