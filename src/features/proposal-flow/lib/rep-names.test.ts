import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- tests run on node:test via tsx; vitest is not installed
import { describe, it } from 'node:test'
import { joinFirstNames, repsPhrase, repsVerb } from './rep-names'

const one = [{ name: 'Sean Phil', nickname: null }]
const two = [{ name: 'Sean Phil', nickname: null }, { name: 'Bar Abudi', nickname: null }]

describe('rep names', () => {
  it('names a rep by nickname when one is set, else by first name', () => {
    assert.equal(joinFirstNames([{ name: 'Michael Stone', nickname: 'Mike' }]), 'Mike')
    assert.equal(joinFirstNames([{ name: 'Michael Stone', nickname: '  ' }]), 'Michael')
    assert.equal(joinFirstNames([{ name: 'Michael Stone', nickname: 'Mike' }, { name: '  Bar   Abudi ', nickname: null }]), 'Mike and Bar')
    assert.equal(repsPhrase([{ name: 'Michael Stone', nickname: 'Mike' }], { sentenceStart: true }), 'Mike')
  })
  it('joins first names with and', () => {
    assert.equal(joinFirstNames(two), 'Sean and Bar')
    assert.equal(joinFirstNames(one), 'Sean')
    assert.equal(joinFirstNames([]), '')
  })
  it('falls back to the team when there are no reps', () => {
    assert.equal(repsPhrase([]), 'our team')
    assert.equal(repsPhrase([{ name: '  ', nickname: null }]), 'our team')
    assert.equal(repsPhrase(two), 'Sean and Bar')
  })
  it('capitalizes the team, never a name, at the start of a sentence', () => {
    assert.equal(repsPhrase([], { sentenceStart: true }), 'Our team')
    assert.equal(repsPhrase(one, { sentenceStart: true }), 'Sean')
  })
  it('agrees the verb with the reps', () => {
    assert.equal(repsVerb(one, 'prepares', 'prepare'), 'prepares')
    assert.equal(repsVerb(two, 'prepares', 'prepare'), 'prepare')
    assert.equal(repsVerb([], 'prepares', 'prepare'), 'prepares')
  })
})
