const { test } = require('node:test')
const assert = require('node:assert/strict')

test('parseRemoteBookmarkLink fills host, port and password from a remote quick connect link', async () => {
  const { parseRemoteBookmarkLink } = await import('../../client/components/electerm-remote/lan.js')
  assert.deepEqual(
    parseRemoteBookmarkLink('electerm-remote://:HW58l2at_hxl77V2@3.2.25.226:7443'),
    { host: '3.2.25.226', port: 7443, password: 'HW58l2at_hxl77V2' }
  )
  assert.deepEqual(
    parseRemoteBookmarkLink('electerm-remote://3.2.25.226:7443'),
    { host: '3.2.25.226', port: 7443 }
  )
  assert.deepEqual(
    parseRemoteBookmarkLink('electerm-remote://:secret@10.0.0.1'),
    { host: '10.0.0.1', port: 7443, password: 'secret' }
  )
})

test('parseRemoteBookmarkLink rejects invalid or non-remote links', async () => {
  const { parseRemoteBookmarkLink } = await import('../../client/components/electerm-remote/lan.js')
  for (const value of [
    '', '   ', null, undefined,
    'electerm-remote://:secret@999.1.1.1:7443',
    'ssh://root:pass@3.2.25.226:22',
    'electerm-remote://:secret@3.2.25.226:0',
    'electerm-remote://:secret@3.2.25.226:7443/user'
  ]) {
    assert.equal(parseRemoteBookmarkLink(value), null, String(value))
  }
})
