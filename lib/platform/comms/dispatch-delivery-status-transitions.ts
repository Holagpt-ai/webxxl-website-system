/** Delivery reconcile may advance dispatch status forward only; terminal states are immutable. */

const TERMINAL_DISPATCH_STATUSES = new Set(['DELIVERED', 'FAILED', 'CANCELLED'])

const DISPATCH_STATUS_RANK: Record<string, number> = {
  PREPARED: 0,
  BLOCKED: 0,
  AWAITING_WALLET: 1,
  DISPATCHING: 2,
  RECONCILIATION_REQUIRED: 3,
  ACCEPTED_BY_PROVIDER: 4,
  DELIVERED: 5,
  FAILED: 5,
  CANCELLED: 5,
}

export function isTerminalDispatchStatus(status: string): boolean {
  return TERMINAL_DISPATCH_STATUSES.has(status)
}

/**
 * Whether provider reconcile may change attempt.status from current → proposed.
 * Blocks stale downgrades and any mutation of terminal delivery outcomes.
 */
export function canApplyDeliveryReconcileStatusTransition(current: string, proposed: string): boolean {
  if (current === proposed) return true
  if (isTerminalDispatchStatus(current)) return false
  const currentRank = DISPATCH_STATUS_RANK[current] ?? -1
  const proposedRank = DISPATCH_STATUS_RANK[proposed] ?? -1
  if (currentRank < 0 || proposedRank < 0) return false
  return proposedRank >= currentRank
}