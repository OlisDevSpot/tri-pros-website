import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- tests run on node:test via tsx; vitest is not installed
import { describe, it } from 'node:test'
import { pickPanelFigureSize } from './panel-figure-size'

describe('pickPanelFigureSize', () => {
  it('sets one figure large', () => {
    assert.equal(pickPanelFigureSize(['$211'], true), 'xl')
    assert.equal(pickPanelFigureSize(['$41,200'], false), 'xl')
  })

  it('steps a range down as its figures grow', () => {
    assert.equal(pickPanelFigureSize(['$292', '$383'], true), 'lg')
    assert.equal(pickPanelFigureSize(['$1,292', '$1,383'], true), 'md')
    assert.equal(pickPanelFigureSize(['$11,292', '$12,383'], true), 'sm')
  })

  it('steps a single cash price with cents down too', () => {
    assert.equal(pickPanelFigureSize(['$141,200.50'], false), 'xl')
    assert.equal(pickPanelFigureSize(['$1,141,200.50'], false), 'lg')
  })
})
