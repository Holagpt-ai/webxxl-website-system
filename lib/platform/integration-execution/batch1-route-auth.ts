import { isCommsBackendEnabled } from '@/config/comms-backend'
import { isSocialMarketingEnabled } from '@/config/social-marketing'
import { requireCustomerMembership } from '@/lib/portal/authz'
import {
  evaluateIncludedFreeAccessForAccount,
  throwIncludedFreeAccessDecision,
} from '@/lib/platform/open001/included-free-access'
import { loadSubscriberEvidenceForAccount } from '@/lib/platform/open001/load-subscriber-evidence'
import { SOCIAL_INCLUDED_FREE_ENTITLEMENT_KEYS } from '@/lib/platform/open001/module-api-gate'

export class Batch1IntegrationApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code = 'DENIED',
  ) {
    super(message)
    this.name = 'Batch1IntegrationApiError'
  }
}

function entitlementAllowed(
  entitlementKey: string,
  customerAccountId: string,
  evidence: Awaited<ReturnType<typeof loadSubscriberEvidenceForAccount>>,
): boolean {
  if (evidence.loadOutcome !== 'ok' || evidence.customerAccountId !== customerAccountId) {
    return false
  }
  const decision = evaluateIncludedFreeAccessForAccount({
    entitlementKey,
    customerAccountId,
    evidence,
  })
  return 'allowed' in decision && decision.allowed === true
}

/** Batch 1 operational summary — communications or social marketing entitlement. */
export async function requireBatch1OperationalApiActor() {
  if (!isCommsBackendEnabled() && !isSocialMarketingEnabled()) {
    throw new Batch1IntegrationApiError(
      503,
      'Batch 1 operational providers require communications or social marketing backend',
      'NOT_CONFIGURED',
    )
  }

  const portal = await requireCustomerMembership()
  const evidence = await loadSubscriberEvidenceForAccount(portal.customerAccount.id)
  if (evidence.loadOutcome !== 'ok' || evidence.customerAccountId !== portal.customerAccount.id) {
    throw new Batch1IntegrationApiError(
      503,
      'Website subscription eligibility cannot be verified for this account.',
      'SUBSCRIPTION_EVIDENCE_UNAVAILABLE',
    )
  }

  const commsEntitled =
    isCommsBackendEnabled() &&
    entitlementAllowed('core.communications', portal.customerAccount.id, evidence)
  const socialEntitled =
    isSocialMarketingEnabled() &&
    SOCIAL_INCLUDED_FREE_ENTITLEMENT_KEYS.every((key) =>
      entitlementAllowed(key, portal.customerAccount.id, evidence),
    )

  if (!commsEntitled && !socialEntitled) {
    throwIncludedFreeAccessDecision(
      evaluateIncludedFreeAccessForAccount({
        entitlementKey: 'core.communications',
        customerAccountId: portal.customerAccount.id,
        evidence,
      }),
      Batch1IntegrationApiError,
    )
  }

  return {
    userId: portal.id,
    customerAccountId: portal.customerAccount.id,
    membershipRole: portal.membership.role,
  }
}