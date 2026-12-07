import type { PrismaClient } from '@prisma/client'
import { prisma as defaultPrisma } from '@/lib/db'
import { evaluateAiToolInvocation } from '@/lib/platform/ai-tools/policy'
import { getAiTool } from '@/lib/platform/ai-tools/registry'
import type { AiToolGrant, AiToolInvocationRequest } from '@/lib/platform/ai-tools/types'
import { authorizeCustomerAiToolCall } from '@/lib/platform/customer-ai-workforce/execution-gateway'
import type { CustomerAiStore } from '@/lib/platform/customer-ai-workforce/store'

export type ToolRuntimeMode = 'READ_ONLY' | 'PREPARATION_ONLY' | 'APPROVAL_REQUIRED' | 'PROHIBITED'

export function classifyToolRuntimeMode(toolKey: string): ToolRuntimeMode {
  const tool = getAiTool(toolKey)
  if (!tool || !tool.enabled || tool.approvalPolicy === 'ALWAYS_DENY' || tool.riskLevel === 4) {
    return 'PROHIBITED'
  }
  if (tool.approvalPolicy === 'REQUIRED' || tool.riskLevel >= 1) {
    return 'APPROVAL_REQUIRED'
  }
  return 'READ_ONLY'
}

export type InvokeApprovedToolInput = {
  customerAccountId: string
  managedSiteId?: string | null
  actorId: string
  actorType: 'USER' | 'AGENT'
  toolKey: string
  requestId: string
  approvalId?: string | null
  inputHash: string
  grants: AiToolGrant[]
  employeeId?: string
  customerAiStore?: CustomerAiStore
}

export async function invokeRegisteredToolRead(
  db: PrismaClient,
  input: InvokeApprovedToolInput,
): Promise<
  | { ok: true; mode: ToolRuntimeMode; data: Record<string, unknown> }
  | { ok: false; code: string; message: string }
> {
  const mode = classifyToolRuntimeMode(input.toolKey)
  if (mode === 'PROHIBITED') {
    return { ok: false, code: 'POLICY_BLOCKED', message: 'Tool is prohibited' }
  }
  if (mode === 'APPROVAL_REQUIRED' && !input.approvalId) {
    return { ok: false, code: 'APPROVAL_REQUIRED', message: 'Approval required before tool execution' }
  }

  const request: AiToolInvocationRequest = {
    actorId: input.actorId,
    actorType: input.actorType,
    customerAccountId: input.customerAccountId,
    managedSiteId: input.managedSiteId ?? undefined,
    toolKey: input.toolKey,
    requestId: input.requestId,
    approvalId: input.approvalId ?? undefined,
    inputHash: input.inputHash,
  }
  const decision = evaluateAiToolInvocation(request, input.grants)
  if (decision.decision !== 'ALLOWED') {
    return { ok: false, code: 'FORBIDDEN', message: decision.denialReason ?? 'Tool denied' }
  }

  if (input.employeeId && input.customerAiStore) {
    const auth = await authorizeCustomerAiToolCall(input.customerAiStore, {
      employeeId: input.employeeId,
      customerAccountId: input.customerAccountId,
      toolKey: input.toolKey,
      accessMode: 'READ',
    })
    if (!auth.ok) {
      return { ok: false, code: auth.error ?? 'FORBIDDEN', message: auth.message ?? 'Tool authorization denied' }
    }
  }

  await db.agentToolInvocation.create({
    data: {
      actorId: input.actorId,
      actorType: input.actorType,
      customerAccountId: input.customerAccountId,
      managedSiteId: input.managedSiteId ?? null,
      toolKey: input.toolKey,
      requestId: input.requestId,
      approvalId: input.approvalId ?? null,
      inputHash: input.inputHash,
      decision: 'ALLOWED',
    },
  })

  if (input.toolKey === 'crm.contacts.search' || input.toolKey === 'customerAi.crm.contacts.read') {
    const contacts = await db.crmContact.findMany({
      where: { customerAccountId: input.customerAccountId },
      take: 25,
      select: {
        id: true,
        givenName: true,
        familyName: true,
        preferredName: true,
        organizationName: true,
      },
    })
    return { ok: true, mode, data: { contacts, synthesis: 'SERVER_QUERY' as const } }
  }
  if (input.toolKey === 'projects.readMilestones') {
    const milestones = await db.project.findMany({
      where: { customerAccountId: input.customerAccountId },
      take: 10,
      select: { id: true, name: true, status: true },
    })
    return { ok: true, mode, data: { projects: milestones, synthesis: 'SERVER_QUERY' as const } }
  }
  if (input.toolKey === 'seo.readSnapshot') {
    const profiles = await db.seoSiteProfile.findMany({
      where: { customerAccountId: input.customerAccountId },
      take: 5,
      select: { id: true, managedSiteId: true },
    })
    return { ok: true, mode, data: { seoProfiles: profiles, synthesis: 'SERVER_QUERY' as const } }
  }
  if (input.toolKey === 'wallet.readAuthorizedBalance') {
    return {
      ok: true,
      mode,
      data: { balanceRead: 'PREPARATION_ONLY', customerAccountId: input.customerAccountId },
    }
  }

  const tool = getAiTool(input.toolKey)
  return {
    ok: true,
    mode: mode === 'READ_ONLY' ? 'PREPARATION_ONLY' : mode,
    data: {
      toolKey: input.toolKey,
      domain: tool?.domain ?? 'other',
      synthesis: 'PREPARATION_ONLY' as const,
      message: 'Tool registered; no direct mutation path in this execution mode',
    },
  }
}

export async function invokeRegisteredToolReadDefault(
  input: InvokeApprovedToolInput,
): Promise<
  | { ok: true; mode: ToolRuntimeMode; data: Record<string, unknown> }
  | { ok: false; code: string; message: string }
> {
  return invokeRegisteredToolRead(defaultPrisma, input)
}