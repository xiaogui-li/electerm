/**
 * Proxy mode decision: the settings UI stores a three-state proxyMode, while
 * older configs only carry enableGlobalProxy. These helpers are the single
 * source of truth for getProxySetting, so the upgrade path never silently
 * drops a working proxy.
 */

const { before, describe, test } = require('node:test')
const assert = require('node:assert/strict')

let isGlobalProxyMode
let isSystemProxyMode

before(async () => {
  const mod = await import('../../client/common/proxy-mode.js')
  isGlobalProxyMode = mod.isGlobalProxyMode
  isSystemProxyMode = mod.isSystemProxyMode
})

describe('proxy mode decision', () => {
  test('explicit global mode uses the entered URL', () => {
    assert.equal(isGlobalProxyMode({ proxyMode: 'global', proxy: 'http://x:1' }), true)
    assert.equal(isSystemProxyMode({ proxyMode: 'global' }), false)
  })

  test('system mode does not use the entered URL', () => {
    assert.equal(isSystemProxyMode({ proxyMode: 'system' }), true)
    assert.equal(isGlobalProxyMode({ proxyMode: 'system', proxy: 'http://x:1' }), false)
  })

  test('off mode is direct', () => {
    assert.equal(isGlobalProxyMode({ proxyMode: 'none' }), false)
    assert.equal(isSystemProxyMode({ proxyMode: 'none' }), false)
  })

  test('legacy config with enabled boolean maps to global mode', () => {
    assert.equal(isGlobalProxyMode({ enableGlobalProxy: true, proxy: 'http://x:1' }), true)
    assert.equal(isGlobalProxyMode({ enableGlobalProxy: false, proxy: 'http://x:1' }), false)
  })

  test('missing config is treated as direct', () => {
    assert.equal(isGlobalProxyMode(undefined), false)
    assert.equal(isSystemProxyMode(null), false)
  })
})
