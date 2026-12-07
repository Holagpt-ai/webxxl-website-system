import { randomUUID } from 'node:crypto'

/** Collision-resistant ids compatible with Prisma text primary keys. */
export function newAiWorkforcePreparationId(): string {
  return `aiw_${randomUUID().replace(/-/g, '')}`
}

export function newAiWorkforceApprovalId(): string {
  return `aiw_apr_${randomUUID().replace(/-/g, '')}`
}