const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const {
  buildInjectedConfig,
  injectConfig,
  patchDownloadUrl,
  patchDownload,
  patchProxy,
  patchReleaseSource
} = require('../../build/bin/patch-updater')

const root = path.resolve(__dirname, '../../..')
const readJson = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'))
const updateSource = readJson('src/app/common/update-source.json')
const mirrors = readJson('src/app/common/update-mirrors.json')
const original = fs.readFileSync(
  path.join(root, 'src/test/unit-ci/fixtures/updater-release-original.js'),
  'utf8'
)

test('update source config files stay in sync', () => {
  assert.deepEqual(
    readJson('src/client/common/update-source.json'),
    updateSource
  )
  assert.deepEqual(
    readJson('src/client/common/update-mirrors.json'),
    mirrors
  )
})

test('injected config resolves repository placeholders once', () => {
  const injected = buildInjectedConfig(updateSource, mirrors)
  assert.equal(injected.repository, 'xiaogui-li/electerm')
  assert.equal(injected.checksumApi, updateSource.checksumApi)
  assert.equal(
    injected.mirrors.github,
    'https://github.com/xiaogui-li/electerm/releases/download/{tag}/{file}'
  )
  assert.ok(!JSON.stringify(injected.mirrors).includes('{repository}'))
})

test('patch removes upstream hardcoding and accepts four segment tags', () => {
  const injected = buildInjectedConfig(updateSource, mirrors)
  const patched = patchReleaseSource(original, injected)
  assert.ok(!patched.includes('electerm/electerm/releases/download'))
  assert.ok(!patched.includes('https://electerm.org/sha256/'))
  assert.ok(patched.includes('4-segment') || patched.includes('(?:\\.\\d+)?'))
  assert.ok(patched.includes('UPDATE_SOURCE.checksumApi'))
  assert.ok(patched.includes('UPDATE_SOURCE.mirrors[mirror]'))
  assert.ok(patched.includes('release.assets || []'))
})

test('checksum API stays direct while asset download uses the proxy', () => {
  const injected = buildInjectedConfig(updateSource, mirrors)
  const patched = patchReleaseSource(original, injected)
  // The failing httpsAgent route is replaced by two dedicated clients.
  assert.ok(patched.includes('const http = createHttpClient(proxy, signal)'))
  assert.ok(patched.includes("require('axios').create({ proxy: false, timeout: 60000, signal })"))
  assert.ok(!patched.includes('https-proxy-agent\').HttpsProxyAgent'))
  // Checksum lookup goes direct to avoid GitHub API rate-limit 403 behind a
  // shared proxy exit; the large asset download still uses the proxy client.
  assert.ok(patched.includes("await httpDirect.get(checksumUrl, { responseType: 'json'"))
  assert.ok(patched.includes("await http.get(downloadUrl(tag, name, mirror), { responseType: 'stream' })"))
  // Helper is present with both proxy strategies.
  assert.ok(patched.includes('function createHttpClient (proxy, signal)'))
  assert.ok(patched.includes('function proxyConfigFromUrl (url)'))
  assert.ok(patched.includes('if (/^socks/i.test(proxy))'))
  assert.ok(patched.includes('httpsAgent: agent'))
  // URL parsing covers host/port/scheme and optional credentials.
  assert.ok(patched.includes('parsed.protocol.replace'))
  assert.ok(patched.includes('config.auth'))
})

test('proxy URL parser handles auth, default port and credentials', () => {
  const injected = buildInjectedConfig(updateSource, mirrors)
  const patched = patchReleaseSource(original, injected)
  // Extract the injected helper and run it in isolation.
  const start = patched.indexOf('function proxyConfigFromUrl (url) {')
  const end = patched.indexOf('\nfunction createHttpClient', start)
  const helperSrc = patched.slice(start, end)
  const proxyConfigFromUrl = new Function(helperSrc + '\nreturn proxyConfigFromUrl')() // eslint-disable-line no-new-func
  assert.deepEqual(proxyConfigFromUrl('http://127.0.0.1:7897'), {
    protocol: 'http', host: '127.0.0.1', port: 7897
  })
  assert.deepEqual(proxyConfigFromUrl('http://user:pass@proxy.local'), {
    protocol: 'http',
    host: 'proxy.local',
    port: 80,
    auth: { username: 'user', password: 'pass' }
  })
  assert.deepEqual(proxyConfigFromUrl('https://proxy.local:8443'), {
    protocol: 'https', host: 'proxy.local', port: 8443
  })
})

test('patch helpers fail loudly when upstream layout changes', () => {
  assert.throws(() => injectConfig('const a = 1', updateSource), /anchor/)
  assert.throws(() => patchDownloadUrl('const a = 1'), /downloadUrl/)
  assert.throws(() => patchDownload('const a = 1'), /tag regex/)
  assert.throws(() => patchProxy('const a = 1'), /proxy block/)
})
