import {
  createNeutralDnsProvider,
  createNeutralDomainRegistrarProvider,
  createNeutralEmailProvider,
  createNeutralHostingProvider,
} from '@/lib/infrastructure/providers/neutral-contracts'
import type { DnsProvider, DomainRegistrarProvider, EmailProvider, HostingProvider } from '@/lib/infrastructure/providers/types'

export function getHostingProvider(providerId: string): HostingProvider {
  return createNeutralHostingProvider(providerId || 'manual')
}

export function getDomainRegistrarProvider(providerId: string): DomainRegistrarProvider {
  return createNeutralDomainRegistrarProvider(providerId || 'manual')
}

export function getDnsProvider(providerId: string): DnsProvider {
  return createNeutralDnsProvider(providerId || 'manual')
}

export function getEmailProvider(providerId: string): EmailProvider {
  return createNeutralEmailProvider(providerId || 'manual')
}
