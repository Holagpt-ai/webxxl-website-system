import { randomUUID } from 'crypto'
import { isCommerceMockProvisioningEnabled, isCommerceProvisioningEnabled } from '@/config/commerce-backend'
import type { CommerceStore } from '@/lib/platform/commerce/store'
import type { OrderRecord, ProductRecord } from '@/lib/platform/commerce/types'

export type ManagedProvisioningExecutionOutcome =
  | { kind: 'MOCK_PREPARED'; externalResourceRef: string }
  | { kind: 'RECONCILIATION_REQUIRED'; reason: string }
  | { kind: 'DISABLED'; reason: string }

/**
 * Provider-neutral managed-service provisioning handoff.
 * Never marks hosting/domain/mailbox ACTIVE — only preparation or reconciliation.
 */
export async function executeManagedServiceProvisioning(
  store: CommerceStore,
  input: { order: OrderRecord; product: ProductRecord },
): Promise<ManagedProvisioningExecutionOutcome> {
  if (!isCommerceProvisioningEnabled()) {
    return { kind: 'DISABLED', reason: 'PROVISIONING_DISABLED' }
  }
  if (isCommerceMockProvisioningEnabled()) {
    const externalResourceRef = `mock_prov_${input.order.publicId}_${input.product.productKey.replace(/\./g, '_')}`
    const services = await store.listProjectServicesByOrder(input.order.id)
    const now = new Date()
    for (const service of services) {
      service.status = 'PREPARED'
      service.updatedAt = now
      await store.saveProjectService(service)
    }
    await store.appendAudit({
      id: `aud_prov_${randomUUID().replace(/-/g, '')}`,
      billingGroupId: input.order.billingGroupId,
      actorUserId: null,
      action: 'MANAGED_PROVISIONING_MOCK_PREPARED',
      entityType: 'CommerceOrder',
      entityId: input.order.id,
      metadata: {
        externalResourceRef,
        productKey: input.product.productKey,
        providerActive: false,
        liveProvider: false,
      },
      createdAt: now,
    })
    return { kind: 'MOCK_PREPARED', externalResourceRef }
  }
  return {
    kind: 'RECONCILIATION_REQUIRED',
    reason: 'Live hosting/domain/email provider is not authorized; reconciliation required before ACTIVE.',
  }
}