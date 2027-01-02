const { test } = require('node:test')
const assert = require('node:assert/strict')

test('main process and client agree on supported quality options', async () => {
  const main = require('../../app/common/remote-quality')
  const client = await import('../../client/components/electerm-remote/quality.js')
  for (const key of ['resolutions', 'frameRates', 'defaultResolution', 'defaultFrameRate']) {
    assert.deepEqual(main[key], client[key], key)
  }
  assert.deepEqual(main.normalizeQuality({}), client.normalizeQuality({}))
  assert.deepEqual(main.normalizeQuality({ resolution: 'bogus', frameRate: 120 }), client.normalizeQuality({ resolution: 'bogus', frameRate: 120 }))
})

test('capture constraints follow resolution and frame rate', async () => {
  const { captureConstraints, normalizeQuality } = await import('../../client/components/electerm-remote/quality.js')
  assert.deepEqual(captureConstraints(), {
    video: { frameRate: { ideal: 30, max: 30 }, width: { ideal: 1920 }, height: { ideal: 1080 } },
    audio: false
  })
  assert.deepEqual(captureConstraints({ resolution: '720p', frameRate: 60 }), {
    video: { frameRate: { ideal: 60, max: 60 }, width: { ideal: 1280 }, height: { ideal: 720 } },
    audio: false
  })
  assert.deepEqual(captureConstraints({ resolution: 'auto', frameRate: 15 }), {
    video: { frameRate: { ideal: 15, max: 15 } },
    audio: false
  })
  assert.deepEqual(normalizeQuality({ resolution: '540p', frameRate: 15 }), { resolution: '540p', frameRate: 15 })
})

test('encoder settings raise bitrate and keep frame rate for 60 fps', async () => {
  const { encodingParameters } = await import('../../client/components/electerm-remote/quality.js')
  assert.deepEqual(encodingParameters({ resolution: '1080p', frameRate: 60 }), {
    maxBitrate: 16000000,
    maxFramerate: 60,
    degradationPreference: 'maintain-framerate',
    contentHint: 'motion'
  })
  assert.deepEqual(encodingParameters({ resolution: '1080p', frameRate: 30 }), {
    maxBitrate: 8000000,
    maxFramerate: 30,
    degradationPreference: 'balanced',
    contentHint: 'detail'
  })
  assert.deepEqual(encodingParameters({ resolution: '540p', frameRate: 15 }), {
    maxBitrate: 1000000,
    maxFramerate: 15,
    degradationPreference: 'balanced',
    contentHint: 'detail'
  })
  assert.equal(encodingParameters({ resolution: 'auto', frameRate: 60 }).maxBitrate, 20000000)
})

test('savePreferences persists quality settings', async t => {
  const Module = require('node:module')
  const load = Module._load
  let saved
  t.mock.method(Module, '_load', function (name, ...args) {
    if (name === 'electron') return { powerMonitor: { getSystemIdleState: () => 'active' } }
    if (name === './key-bind') return { setRemoteFocus () {} }
    if (name === './last-state') return { read: async () => ({}), set: (key, value) => { saved = { key, value } } }
    return load.call(this, name, ...args)
  })
  const { dispatch } = require('../../app/lib/remote-desktop')
  await dispatch({ owner: () => ({}), authorizedOwners: () => [] }, 'doc', 'savePreferences', null, {
    host: '3.2.25.226', port: 7443, autoStart: true, resolution: '720p', frameRate: 60
  })
  assert.deepEqual(saved, {
    key: 'remoteHost',
    value: {
      network: 'lan',
      customServer: '',
      host: '3.2.25.226',
      port: 7443,
      autoStart: true,
      resolution: '720p',
      frameRate: 60
    }
  })
})
