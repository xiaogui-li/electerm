/**
 * System proxy resolution: Electron's resolveProxy rule string -> agent URL.
 * A desktop VPN usually only touches the OS proxy store, which node's own
 * requests cannot see, so this is what makes 'system' proxy mode actually
 * route background requests (update check, widget registry, updater).
 */

const { describe, test } = require('node:test')
const assert = require('node:assert/strict')
const Module = require('node:module')

let resolveResult = 'DIRECT'

// Electron is not available in unit-ci; inject a minimal session stub before
// loading the module so resolveProxy returns a controlled rule string.
const originalLoad = Module._load
Module._load = function (request, parent, isMain) {
  if (request === 'electron') {
    return {
      session: {
        defaultSession: {
          resolveProxy: async () => resolveResult
        }
      }
    }
  }
  return originalLoad(request, parent, isMain)
}

const systemProxy = require('../../app/lib/system-proxy')

Module._load = originalLoad

const { ruleToUrl, getSystemProxy, PROBE_URL } = systemProxy

describe('system-proxy ruleToUrl', () => {
  test('maps a plain HTTP proxy rule', () => {
    assert.equal(ruleToUrl('PROXY 127.0.0.1:7897'), 'http://127.0.0.1:7897')
  })

  test('maps SOCKS5 and SOCKS4 rules', () => {
    assert.equal(ruleToUrl('SOCKS5 127.0.0.1:1080'), 'socks5://127.0.0.1:1080')
    assert.equal(ruleToUrl('SOCKS4 10.0.0.1:1080'), 'socks4://10.0.0.1:1080')
  })

  test('maps uppercase HTTPS proxy rule to http agent', () => {
    assert.equal(ruleToUrl('HTTPS proxy.example.com:8080'), 'http://proxy.example.com:8080')
  })

  test('returns empty for DIRECT, empty and malformed rules', () => {
    assert.equal(ruleToUrl('DIRECT'), '')
    assert.equal(ruleToUrl(''), '')
    assert.equal(ruleToUrl('   '), '')
    assert.equal(ruleToUrl('GARBAGE'), '')
    assert.equal(ruleToUrl(null), '')
  })
})

describe('system-proxy getSystemProxy', () => {
  test('returns empty string when system is DIRECT', async () => {
    resolveResult = 'DIRECT'
    assert.equal(await getSystemProxy(), '')
  })

  test('picks the first usable rule from a fallback list', async () => {
    resolveResult = 'PROXY 127.0.0.1:7897; DIRECT'
    assert.equal(await getSystemProxy(), 'http://127.0.0.1:7897')
  })

  test('skips DIRECT entries and finds the proxy', async () => {
    resolveResult = 'DIRECT; SOCKS5 127.0.0.1:1080'
    assert.equal(await getSystemProxy(), 'socks5://127.0.0.1:1080')
  })

  test('probe url points at the fork update source', () => {
    assert.match(PROBE_URL, /gitee\.com\/li-zeye\/electerm/)
  })
})
