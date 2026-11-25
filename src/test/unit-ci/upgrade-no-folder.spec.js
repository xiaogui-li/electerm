/**
 * The in-app upgrade must launch the installer without also revealing the
 * temp folder in File Explorer. Upstream 6.6.6 replaced the old downloader
 * with @electerm/updater, which launches the installer itself; what is left
 * to pin down is that the main process has no stale listener that would pop
 * a File Explorer window over the install wizard.
 *
 * The module pulls in electron, so the behaviour is pinned on its source
 * instead of imported at runtime.
 */
const { describe, test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const ROOT = path.join(__dirname, '..', '..', '..')
const ipc = fs.readFileSync(
  path.join(ROOT, 'src/app/lib/ipc.js'),
  'utf8'
)

describe('in-app upgrade installer launch', () => {
  test('the main process no longer handles a showFileInFolder message', () => {
    assert.ok(
      !ipc.includes('showFileInFolder'),
      'no stale listener for the removed message'
    )
  })

  test('the main process no longer imports shell just for that listener', () => {
    assert.ok(!ipc.includes('shell.showItemInFolder'))
  })
})
