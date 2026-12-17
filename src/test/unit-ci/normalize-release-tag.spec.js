/**
 * Release tag normalization for update checks. Both upstream three-segment
 * tags and fork four-segment tags must survive, and invalid version text must
 * be rejected so a bad source never produces a bogus update prompt.
 */

const { before, describe, test } = require('node:test')
const assert = require('node:assert/strict')

let normalizeReleaseTag

before(async () => {
  const mod = await import('../../client/common/normalize-release-tag.js')
  normalizeReleaseTag = mod.default
})

describe('normalizeReleaseTag', () => {
  test('accepts three-segment upstream versions', () => {
    assert.equal(normalizeReleaseTag('6.6.6'), 'v6.6.6')
    assert.equal(normalizeReleaseTag('v6.6.6'), 'v6.6.6')
  })

  test('accepts four-segment fork versions', () => {
    assert.equal(normalizeReleaseTag('6.6.6.1'), 'v6.6.6.1')
    assert.equal(normalizeReleaseTag('v6.6.6.2'), 'v6.6.6.2')
    assert.equal(normalizeReleaseTag('6.3.6.2'), 'v6.3.6.2')
  })

  test('trims surrounding whitespace', () => {
    assert.equal(normalizeReleaseTag('  6.6.6.1  '), 'v6.6.6.1')
  })

  test('rejects invalid version text', () => {
    assert.equal(normalizeReleaseTag(''), '')
    assert.equal(normalizeReleaseTag('latest'), '')
    assert.equal(normalizeReleaseTag('6.6'), '')
    assert.equal(normalizeReleaseTag('6.6.6.1.2'), '')
    assert.equal(normalizeReleaseTag('6.6.6-rc1'), '')
  })

  test('rejects non-string values', () => {
    assert.equal(normalizeReleaseTag(undefined), '')
    assert.equal(normalizeReleaseTag(null), '')
    assert.equal(normalizeReleaseTag(6), '')
  })
})
