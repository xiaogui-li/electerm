const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const {
  buildInjectedConfig,
  injectConfig,
  patchDownloadUrl,
  patchDownload,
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

test('patch helpers fail loudly when upstream layout changes', () => {
  assert.throws(() => injectConfig('const a = 1', updateSource), /anchor/)
  assert.throws(() => patchDownloadUrl('const a = 1'), /downloadUrl/)
  assert.throws(() => patchDownload('const a = 1'), /tag regex/)
})
