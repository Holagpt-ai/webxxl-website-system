import { isSeoAiExecutionEnabled } from '@/config/seo-backend'
import { prisma } from '@/lib/db'
import { denySeoAutoPublish } from '@/lib/platform/seo/ai-handoff'
import { requireManagedSiteInAccount } from '@/lib/platform/seo/site-scope'
import type { SeoResult } from '@/lib/platform/seo/types'

export const SEO_OPPORTUNITY_LIFECYCLE_ACTIONS = ['accept', 'dismiss', 'execute'] as const
export type SeoOpportunityLifecycleAction = (typeof SEO_OPPORTUNITY_LIFECYCLE_ACTIONS)[number]

export const SEO_LIFECYCLE_EVIDENCE_KIND = 'OPPORTUNITY_LIFECYCLE'
/** Dismissal is recorded as evidence because SeoOpportunityState has no DISMISSED value (no enum migration). */
export const SEO_LIFECYCLE_DISMISSED_STATE = 'DISMISSED'

const TERMINAL_STATES = new Set(['PUBLISHED', 'VERIFIED_OUTCOME'])

export function isSeoOpportunityLifecycleAction(value: unknown): value is SeoOpportunityLifecycleAction {
  return typeof value === 'string' && (SEO_OPPORTUNITY_LIFECYCLE_ACTIONS as readonly string[]).includes(value)
}

export type SeoOpportunityLifecycleOutcome = {
  opportunityId: string
  action: SeoOpportunityLifecycleAction
  state: string
  dismissed: boolean
  evidenceId: string | null
  replayed: boolean
  /** Execute prepares a draft only; it never edits or publishes the managed site. */
  siteMutationOccurred: false
}

async function findDismissalEvidence(input: {
  customerAccountId: string
  managedSiteId: string
  opportunityId: string
}) {
  return prisma.seoWorkEvidence.findFirst({
    where: {
      customerAccountId: input.customerAccountId,
      managedSiteId: input.managedSiteId,
      workKind: SEO_LIFECYCLE_EVIDENCE_KIND,
      resourceRef: input.opportunityId,
      state: SEO_LIFECYCLE_DISMISSED_STATE,
    },
    select: { id: true },
  })
}

export async function applySeoOpportunityLifecycle(input: {
  customerAccountId: string
  actorUserId: string
  managedSiteId: string
  opportunityId: string
  action: SeoOpportunityLifecycleAction
  reason?: string
}): Promise<SeoResult<SeoOpportunityLifecycleOutcome>> {
  if (input.action === 'execute' && !isSeoAiExecutionEnabled()) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'SEO_AI_EXECUTION_ENABLED is false' }
  }

  const site = await requireManagedSiteInAccount({
    siteId: input.managedSiteId,
    customerAccountId: input.customerAccountId,
  })
  if (!site.ok) return site

  const opportunity = await prisma.seoOpportunity.findFirst({
    where: {
      id: input.opportunityId,
      customerAccountId: input.customerAccountId,
      managedSiteId: site.value.id,
    },
  })
  if (!opportunity) return { ok: false, code: 'NOT_FOUND', message: 'Opportunity not found' }

  const scope = {
    customerAccountId: input.customerAccountId,
    managedSiteId: site.value.id,
    opportunityId: opportunity.id,
  }
  const dismissal = await findDismissalEvidence(scope)

  if (input.action === 'dismiss') {
    if (dismissal) {
      return {
        ok: true,
        value: {
          opportunityId: opportunity.id,
          action: 'dismiss',
          state: opportunity.state,
          dismissed: true,
          evidenceId: dismissal.id,
          replayed: true,
          siteMutationOccurred: false,
        },
      }
    }
    if (TERMINAL_STATES.has(opportunity.state)) {
      return { ok: false, code: 'CONFLICT', message: 'Published opportunities cannot be dismissed' }
    }
    const evidence = await prisma.seoWorkEvidence.create({
      data: {
        customerAccountId: input.customerAccountId,
        managedSiteId: site.value.id,
        workKind: SEO_LIFECYCLE_EVIDENCE_KIND,
        resourceRef: opportunity.id,
        state: SEO_LIFECYCLE_DISMISSED_STATE,
        observedAt: new Date(),
        detail: {
          actorUserId: input.actorUserId,
          previousState: opportunity.state,
          reason: input.reason?.slice(0, 500) ?? null,
        },
      },
    })
    return {
      ok: true,
      value: {
        opportunityId: opportunity.id,
        action: 'dismiss',
        state: opportunity.state,
        dismissed: true,
        evidenceId: evidence.id,
        replayed: false,
        siteMutationOccurred: false,
      },
    }
  }

  if (dismissal) {
    return { ok: false, code: 'CONFLICT', message: 'Opportunity was dismissed' }
  }

  if (input.action === 'accept') {
    let nextState: 'RECOMMENDED_ACTION' | 'APPROVED'
    if (opportunity.state === 'OBSERVED_FINDING') nextState = 'RECOMMENDED_ACTION'
    else if (opportunity.state === 'AWAITING_APPROVAL') nextState = 'APPROVED'
    else if (opportunity.state === 'RECOMMENDED_ACTION' || opportunity.state === 'APPROVED') {
      return {
        ok: true,
        value: {
          opportunityId: opportunity.id,
          action: 'accept',
          state: opportunity.state,
          dismissed: false,
          evidenceId: null,
          replayed: true,
          siteMutationOccurred: false,
        },
      }
    } else {
      return { ok: false, code: 'CONFLICT', message: `Cannot accept opportunity in state ${opportunity.state}` }
    }
    return transitionWithEvidence({ input, opportunity, nextState, evidenceState: 'ACCEPTED', scope })
  }

  // execute: AI-assisted draft preparation only. Never marks published (requires approved ManagedSiteChange).
  const publishGuard = denySeoAutoPublish({
    opportunityState: opportunity.state,
    hasApprovedManagedSiteChange: false,
    agentToolGrantApproved: false,
  })
  if (!publishGuard.ok) return publishGuard
  if (opportunity.state !== 'RECOMMENDED_ACTION' && opportunity.state !== 'APPROVED') {
    return { ok: false, code: 'CONFLICT', message: `Cannot execute opportunity in state ${opportunity.state}` }
  }
  const nextState = opportunity.state === 'RECOMMENDED_ACTION' ? 'DRAFT_PREPARED' : 'APPROVED'
  return transitionWithEvidence({ input, opportunity, nextState, evidenceState: 'EXECUTION_DRAFT_PREPARED', scope })
}

async function transitionWithEvidence(args: {
  input: { actorUserId: string; customerAccountId: string; action: SeoOpportunityLifecycleAction; reason?: string }
  opportunity: { id: string; state: string }
  nextState: 'RECOMMENDED_ACTION' | 'APPROVED' | 'DRAFT_PREPARED'
  evidenceState: string
  scope: { customerAccountId: string; managedSiteId: string; opportunityId: string }
}): Promise<SeoResult<SeoOpportunityLifecycleOutcome>> {
  const { input, opportunity, nextState, evidenceState, scope } = args
  const evidence = await prisma.$transaction(async (tx) => {
    // Compare-and-set on the observed state so concurrent actors cannot skip a step.
    const updated = await tx.seoOpportunity.updateMany({
      where: {
        id: opportunity.id,
        customerAccountId: scope.customerAccountId,
        managedSiteId: scope.managedSiteId,
        state: opportunity.state as never,
      },
      data: { state: nextState },
    })
    if (updated.count !== 1) return null
    return tx.seoWorkEvidence.create({
      data: {
        customerAccountId: scope.customerAccountId,
        managedSiteId: scope.managedSiteId,
        workKind: SEO_LIFECYCLE_EVIDENCE_KIND,
        resourceRef: opportunity.id,
        state: evidenceState,
        observedAt: new Date(),
        detail: {
          actorUserId: input.actorUserId,
          action: input.action,
          previousState: opportunity.state,
          nextState,
          reason: input.reason?.slice(0, 500) ?? null,
        },
      },
    })
  })
  if (!evidence) {
    return { ok: false, code: 'CONFLICT', message: 'Opportunity state changed concurrently' }
  }
  return {
    ok: true,
    value: {
      opportunityId: opportunity.id,
      action: input.action,
      state: nextState,
      dismissed: false,
      evidenceId: evidence.id,
      replayed: false,
      siteMutationOccurred: false,
    },
  }
}
