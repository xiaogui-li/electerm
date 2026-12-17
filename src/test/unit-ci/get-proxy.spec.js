/**
 * SSH/SFTP proxy resolution: a bookmark proxy always wins, the three-state
 * proxyMode decides whether the global URL applies, and off/system modes stay
 * direct. Legacy configs with only enableGlobalProxy remain compatible.
 */

const { before, describe, test } = require('node:test')
const assert = require('node:assert/strict')

let getProxy

before(async () => {
  const mod = await import('../../client/common/get-proxy.js')
  getProxy = mod.default
})

describe('getProxy three-state resolution', () => {
  test('bookmark proxy wins over every global mode', () => {
    const tab = { proxy: 'socks5://127.0.0.1:1080' }
    assert.equal(getProxy(tab, { proxyMode: 'global', proxy: 'http://x:1' }), 'socks5://127.0.0.1:1080')
    assert.equal(getProxy(tab, { proxyMode: 'none', proxy: 'http://x:1' }), 'socks5://127.0.0.1:1080')
    assert.equal(getProxy(tab, { proxyMode: 'system', proxy: 'http://x:1' }), 'socks5://127.0.0.1:1080')
  })

  test('global mode uses the entered URL', () => {
    assert.equal(getProxy({}, { proxyMode: 'global', proxy: 'http://127.0.0.1:7897' }), 'http://127.0.0.1:7897')
  })

  test('off mode is direct and never uses the stale URL', () => {
    assert.equal(getProxy({}, { proxyMode: 'none', proxy: 'http://127.0.0.1:7897' }), '')
  })

  test('system mode is direct and never uses the entered URL', () => {
    assert.equal(getProxy({}, { proxyMode: 'system', proxy: 'http://127.0.0.1:7897' }), '')
  })

  test('legacy config with enabled boolean still maps to global', () => {
    assert.equal(getProxy({}, { enableGlobalProxy: true, proxy: 'http://x:1' }), 'http://x:1')
    assert.equal(getProxy({}, { enableGlobalProxy: false, proxy: 'http://x:1' }), '')
  })

  test('mixed stale legacy flag with explicit off mode stays direct', () => {
    assert.equal(getProxy({}, { proxyMode: 'none', enableGlobalProxy: true, proxy: 'http://x:1' }), '')
  })

  test('missing or empty config is direct', () => {
    assert.equal(getProxy({}, {}), '')
    assert.equal(getProxy(undefined, undefined), '')
    assert.equal(getProxy({ proxy: '' }, { proxyMode: 'global', proxy: 123 }), '')
  })
})
