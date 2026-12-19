import type { ProposalLockSignals } from './proposal-lock'
import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- tests run on node:test via tsx; vitest is not installed
import { describe, it } from 'node:test'
import { getMoveForwardRefusal, getProposalLockState, getProposalSettlement, isProposalFrozen } from './proposal-lock'

function signals(overrides: Partial<ProposalLockSignals> = {}): ProposalLockSignals {
  return { status: 'sent', contractEnvelopeId: null, contractSentAt: null, contractSignedAt: null, contractDeclinedAt: null, ...overrides }
}

describe('the proposal lock ladder', () => {
  it('leaves an open proposal unlocked and unsettled', () => {
    assert.equal(getProposalLockState(signals()), 'unlocked')
    assert.equal(getProposalSettlement(signals()), null)
    assert.equal(getMoveForwardRefusal(signals()), null)
  })

  it('locks through the envelope tiers while the proposal is still open', () => {
    assert.equal(getProposalLockState(signals({ contractEnvelopeId: 'e' })), 'draft-locked')
    assert.equal(getProposalLockState(signals({ contractEnvelopeId: 'e', contractSentAt: '2026-01-01' })), 'inflight-locked')
    assert.equal(getMoveForwardRefusal(signals({ contractEnvelopeId: 'e', contractSentAt: '2026-01-01' })), null)
  })

  it('settles as approved by hand, with no envelope at all', () => {
    const approved = signals({ status: 'approved' })
    assert.equal(getProposalSettlement(approved), 'approved')
    assert.equal(getProposalLockState(approved), 'terminal-locked')
    assert.equal(getMoveForwardRefusal(approved), 'approved')
  })

  it('settles as approved by signature, and says signed', () => {
    const signed = signals({ contractEnvelopeId: 'e', contractSentAt: '2026-01-01', contractSignedAt: '2026-01-02' })
    assert.equal(getProposalSettlement(signed), 'approved')
    assert.equal(getMoveForwardRefusal(signed), 'signed')
  })

  it('freezes a proposal declined by hand, the same as one whose contract was declined', () => {
    const byHand = signals({ status: 'declined' })
    const byContract = signals({ contractEnvelopeId: 'e', contractSentAt: '2026-01-01', contractDeclinedAt: '2026-01-02' })
    for (const declined of [byHand, byContract]) {
      assert.equal(getProposalSettlement(declined), 'declined')
      assert.equal(getProposalLockState(declined), 'terminal-locked')
      assert.equal(isProposalFrozen(declined), true)
      assert.equal(getMoveForwardRefusal(declined), 'declined')
    }
  })

  it('reads an approval over an earlier decline stamp', () => {
    assert.equal(getProposalSettlement(signals({ status: 'approved', contractDeclinedAt: '2026-01-02' })), 'approved')
  })
})
