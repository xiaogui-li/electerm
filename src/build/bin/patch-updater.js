/**
 * Patch the third-party @electerm/updater at build time so desktop upgrades
 * use this fork's release source and accept 4-segment tags.
 *
 * The updater package lives in node_modules and is reinstalled by prepare.js,
 * so the patch is reapplied on every build. Config values come from the
 * update-source.json parameter file and are injected as a literal, which keeps
 * the patched module self-contained inside app.asar.
 */

const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '../../..')
const UPDATE_SOURCE_FILE = path.join(ROOT, 'src/app/common/update-source.json')
const UPDATE_MIRRORS_FILE = path.join(ROOT, 'src/app/common/update-mirrors.json')
const UPDATER_RELEASE_FILE = path.join(
  ROOT,
  'work/app/node_modules/@electerm/updater/src/release.js'
)

/**
 * Merge the repository/checksum config with mirror templates and resolve
 * the {repository} placeholder before injection.
 *
 * @author xiaogui
 * @since 2026-12-07 16:16:20
 * @param {object} updateSource - Parsed update-source.json
 * @param {object} mirrors - Parsed update-mirrors.json
 * @returns {object} Config injected into the updater
 */
function buildInjectedConfig (updateSource, mirrors) {
  const repository = updateSource.repository
  const resolvedMirrors = Object.keys(mirrors).reduce((acc, key) => {
    acc[key] = mirrors[key].replace('{repository}', repository)
    return acc
  }, {})
  return {
    repository,
    checksumApi: updateSource.checksumApi,
    mirrors: resolvedMirrors
  }
}

/**
 * Insert the injected config constant after the require block.
 *
 * @author xiaogui
 * @since 2026-12-07 16:14:02
 * @param {string} source - Original release.js source
 * @param {object} updateSource - Parsed update-source.json
 * @returns {string} Source with the UPDATE_SOURCE constant inserted
 */
function injectConfig (source, updateSource) {
  const anchor = "const { pipeline } = require('stream/promises')"
  if (!source.includes(anchor)) {
    throw new Error('patch-updater: cannot find require anchor in release.js')
  }
  return source.replace(
    anchor,
    anchor + '\n\nconst UPDATE_SOURCE = ' + JSON.stringify(updateSource, null, 2)
  )
}

/**
 * Replace the upstream-hardcoded download URL builder with one driven by
 * update-source.json mirrors.
 *
 * @author xiaogui
 * @since 2026-12-07 16:14:29
 * @param {string} source - release.js source
 * @returns {string} Source with a config-driven downloadUrl
 */
function patchDownloadUrl (source) {
  const from = `function downloadUrl (tag, name, mirror) {
  const tail = tag + '/' + name
  const github = 'https://github.com/electerm/electerm/releases/download/' + tail
  switch (mirror) {
    case 'atomgit': return 'https://atomgit.com/electerm/electerm/releases/download/' + tail
    case 'r2': return 'https://r2.electerm.org/r/' + name
    case 'gh-proxy': return 'https://mirror.electerm.org/' + github
    case 'sourceforge': return 'https://master.dl.sourceforge.net/project/electerm.mirror/' + tail + '?viasf=1'
    default: return github
  }
}`
  const to = `function downloadUrl (tag, name, mirror) {
  const template = UPDATE_SOURCE.mirrors[mirror] || UPDATE_SOURCE.mirrors.github
  return template
    .replace('{repository}', UPDATE_SOURCE.repository)
    .replace('{tag}', tag)
    .replace('{file}', name)
}`
  if (!source.includes(from)) {
    throw new Error('patch-updater: downloadUrl block not found (upstream changed?)')
  }
  return source.replace(from, to)
}

/**
 * Replace the official checksum endpoint with the fork's GitHub Release API
 * digest lookup, and accept 4-segment tags.
 *
 * @author xiaogui
 * @since 2026-12-07 16:15:03
 * @param {string} source - release.js source
 * @returns {string} Source with config-driven checksum and 4-segment tag support
 */
function patchDownload (source) {
  const tagFrom = "if (!/^v\\d+\\.\\d+\\.\\d+$/.test(tag)) throw new Error('Invalid release tag')"
  const tagTo = "if (!/^v\\d+\\.\\d+\\.\\d+(?:\\.\\d+)?$/.test(tag)) throw new Error('Invalid release tag')"
  if (!source.includes(tagFrom)) {
    throw new Error('patch-updater: tag regex not found (upstream changed?)')
  }
  const next = source.replace(tagFrom, tagTo)

  const from = `  const atomgit = mirror === 'atomgit'
  const checksumUrl = atomgit ? downloadUrl(tag, 'checksum.json', mirror) : 'https://electerm.org/sha256/' + name + '.checksum'
  const { data: record } = await http.get(checksumUrl, { responseType: atomgit ? 'json' : 'text', maxContentLength: 1024 * 1024 })
  const fields = typeof record === 'string' && record.trim().split(/\\s+/)
  const digest = atomgit ? record?.[name] : fields?.length === 2 && fields[1] === name && fields[0]`
  const to = `  const checksumUrl = UPDATE_SOURCE.checksumApi
    .replace('{repository}', UPDATE_SOURCE.repository)
    .replace('{tag}', tag)
  const { data: release } = await http.get(checksumUrl, { responseType: 'json', maxContentLength: 8 * 1024 * 1024 })
  const asset = (release.assets || []).find(a => a.name === name)
  const digest = typeof asset?.digest === 'string' && asset.digest.startsWith('sha256:')
    ? asset.digest.slice(7)
    : ''`
  if (!next.includes(from)) {
    throw new Error('patch-updater: checksum block not found (upstream changed?)')
  }
  return next.replace(from, to)
}

/**
 * Apply every patch to a release.js source string.
 *
 * @author xiaogui
 * @since 2026-12-07 16:15:31
 * @param {string} source - Original release.js source
 * @param {object} updateSource - Parsed update-source.json
 * @returns {string} Fully patched source
 */
function patchReleaseSource (source, updateSource) {
  // JS normalizes line terminators inside source literals to LF, while a
  // Windows checkout can hand us a CRLF file. Normalize before matching so
  // the patch is independent of the host's line endings.
  const normalized = source.replace(/\r\n/g, '\n')
  return patchDownload(patchDownloadUrl(injectConfig(normalized, updateSource)))
}

/**
 * Read config and patch the installed updater inside work/app.
 *
 * @author xiaogui
 * @since 2026-12-07 16:15:52
 * @returns {string} Absolute path of the patched file
 */
function main () {
  const updateSource = JSON.parse(fs.readFileSync(UPDATE_SOURCE_FILE, 'utf8'))
  const mirrors = JSON.parse(fs.readFileSync(UPDATE_MIRRORS_FILE, 'utf8'))
  const injected = buildInjectedConfig(updateSource, mirrors)
  const original = fs.readFileSync(UPDATER_RELEASE_FILE, 'utf8')
  const patched = patchReleaseSource(original, injected)
  fs.writeFileSync(UPDATER_RELEASE_FILE, patched)
  return UPDATER_RELEASE_FILE
}

module.exports = {
  buildInjectedConfig,
  injectConfig,
  patchDownloadUrl,
  patchDownload,
  patchReleaseSource,
  main
}

if (require.main === module) {
  console.log('patched ' + main())
}
