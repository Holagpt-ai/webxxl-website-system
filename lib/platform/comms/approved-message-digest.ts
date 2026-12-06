import { createHash } from 'node:crypto'
import type { CrmConsentChannel } from '@prisma/client'

export type ApprovedMessageMaterial = {
  channel: CrmConsentChannel
  body?: string
  subject?: string
  html?: string
}

/** Digest of the actual message body/subject/html — independent of contentVersion metadata. */
export function hashApprovedMessageMaterial(input: ApprovedMessageMaterial): string {
  const normalized =
    input.channel === 'SMS'
      ? { channel: 'SMS', body: (input.body ?? '').trim() }
      : {
          channel: 'EMAIL',
          subject: (input.subject ?? '').trim(),
          html: (input.html ?? '').trim(),
        }
  return createHash('sha256').update(JSON.stringify(normalized)).digest('hex')
}

export function messageMaterialMatchesDigest(
  digest: string | null | undefined,
  input: ApprovedMessageMaterial,
): boolean {
  if (!digest?.trim()) return false
  return hashApprovedMessageMaterial(input) === digest.trim()
}