import type { ZohoSignerStatus } from '@/shared/services/providers/zoho-sign/types'

// Signer statuses arrive one per role, so the first match is the only one.
export function hasSignerSigned(signers: readonly ZohoSignerStatus[] | undefined, role: 'Contractor' | 'Homeowner'): boolean {
  return signers?.find(signer => signer.role === role)?.status === 'SIGNED'
}
