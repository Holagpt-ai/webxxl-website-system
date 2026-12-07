import type {
  DnsProvider,
  DomainRegistrarProvider,
  EmailProvider,
  HostingProvider,
  ProviderCapabilityResult,
} from '@/lib/infrastructure/providers/types'

const notConfigured = (): Promise<ProviderCapabilityResult> =>
  Promise.resolve({ ok: false, error: 'not_configured' })

const readOnlyReconcile = (): Promise<ProviderCapabilityResult> =>
  Promise.resolve({ ok: false, error: 'read_only' })

export function createNeutralHostingProvider(id: string): HostingProvider {
  return {
    id,
    fetchServiceInfo: readOnlyReconcile,
    checkServiceStatus: readOnlyReconcile,
    requestProvisioning: notConfigured,
    requestRenewal: notConfigured,
    synchronize: readOnlyReconcile,
  }
}

export function createNeutralDomainRegistrarProvider(id: string): DomainRegistrarProvider {
  return {
    id,
    fetchDomainInfo: readOnlyReconcile,
    requestRegistration: notConfigured,
    requestTransfer: notConfigured,
    requestRenewal: notConfigured,
    synchronize: readOnlyReconcile,
  }
}

export function createNeutralDnsProvider(id: string): DnsProvider {
  return {
    id,
    fetchDnsRecords: notConfigured,
    requestModification: notConfigured,
    synchronize: readOnlyReconcile,
  }
}

export function createNeutralEmailProvider(id: string): EmailProvider {
  return {
    id,
    fetchMailboxInfo: readOnlyReconcile,
    requestSetup: notConfigured,
    requestMailboxAddition: notConfigured,
    requestRenewal: notConfigured,
    synchronize: readOnlyReconcile,
  }
}