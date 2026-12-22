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
// Upstream 6.8.6 bundles the updater into the staged app with Rolldown, so
// there is no standalone work/app/node_modules/@electerm/updater any more.
// Patch the installed package in the root node_modules *before* bundleApp runs,
// so the bundled code already carries the fork's release source and 4-segment
// tag support.
const UPDATER_RELEASE_FILE = path.join(
  ROOT,
  'node_modules/@electerm/updater/src/release.js'
)
const UPDATER_ORIGINAL_BACKUP = path.join(ROOT, '.local/updater-release-original.js')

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
 * Split the updater's HTTP clients so only the large asset download goes
 * through the configured proxy, while the small GitHub API checksum lookup
 * always goes direct. api.github.com allows only 60 unauthenticated requests
 * per hour per source IP; when a shared proxy exit is used that quota is
 * exhausted quickly and the checksum call fails with 403, aborting the whole
 * upgrade ("Request failed with status code 403"). The asset download itself
 * is a plain redirect to a CDN and works fine through the proxy.
 *
 * HTTP/HTTPS proxies use axios' native `proxy` config (the old httpsAgent
 * route also fails CONNECT against some Clash/Mihomo proxies). SOCKS proxies
 * keep an agent because axios' native proxy config cannot handle them.
 *
 * @author xiaogui
 * @since 2026-12-17 15:10:00
 * @param {string} source - release.js source after the other patches
 * @returns {string} Source with a proxy-aware axios factory
 */
function patchProxy (source) {
  const from = `  let agent
  if (proxy) {
    const Agent = /^socks/.test(proxy) ? require('socks-proxy-agent').SocksProxyAgent : require('https-proxy-agent').HttpsProxyAgent
    agent = new Agent(proxy)
  }
  const http = require('axios').create({ proxy: false, httpsAgent: agent, timeout: 60000, signal })`
  const to = `  // Checksum API is rate-limited per IP on api.github.com (60/h). Always
  // fetch it direct so a shared proxy exit cannot turn it into a 403.
  const httpDirect = require('axios').create({ proxy: false, timeout: 60000, signal })
  const http = createHttpClient(proxy, signal)`
  if (!source.includes(from)) {
    throw new Error('patch-updater: proxy block not found (upstream changed?)')
  }

  // Route the checksum GET through the direct client. This line is produced
  // by patchDownload(), so patchProxy must run after it.
  const checksumFrom = 'await http.get(checksumUrl, { responseType: \'json\', maxContentLength: 8 * 1024 * 1024 })'
  const checksumTo = 'await httpDirect.get(checksumUrl, { responseType: \'json\', maxContentLength: 8 * 1024 * 1024 })'
  if (!source.includes(checksumFrom)) {
    throw new Error('patch-updater: checksum request line not found (upstream changed?)')
  }

  // Insert the helper right before `async function download`.
  const helperAnchor = 'async function download (options, dir, progress) {'
  const helper = `function proxyConfigFromUrl (url) {
  const parsed = new URL(url)
  const config = {
    protocol: parsed.protocol.replace(':', ''),
    host: parsed.hostname,
    port: Number(parsed.port) || (parsed.protocol === 'https:' ? 443 : 80)
  }
  if (parsed.username || parsed.password) {
    config.auth = {
      username: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password)
    }
  }
  return config
}

function createHttpClient (proxy, signal) {
  if (!proxy) {
    return require('axios').create({ proxy: false, timeout: 60000, signal })
  }
  if (/^socks/i.test(proxy)) {
    const agent = new (require('socks-proxy-agent').SocksProxyAgent)(proxy)
    return require('axios').create({ proxy: false, httpsAgent: agent, timeout: 60000, signal })
  }
  const config = proxyConfigFromUrl(proxy)
  return require('axios').create({ proxy: config, timeout: 60000, signal })
}

${helperAnchor}`
  if (!source.includes(helperAnchor)) {
    throw new Error('patch-updater: download function anchor not found (upstream changed?)')
  }
  return source
    .replace(from, to)
    .replace(checksumFrom, checksumTo)
    .replace(helperAnchor, helper)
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
  const patched = patchDownload(patchDownloadUrl(injectConfig(normalized, updateSource)))
  return patchProxy(patched)
}

/**
 * Read config and patch the installed updater in the root node_modules.
 *
 * The source is cached on first run so repeated builds always patch the
 * pristine upstream copy, never the already-patched output (idempotent).
 *
 * @author xiaogui
 * @since 2026-12-07 16:15:52
 * @since 2026-12-22 10:05:00
 * @returns {string} Absolute path of the patched file
 */
function main () {
  const updateSource = JSON.parse(fs.readFileSync(UPDATE_SOURCE_FILE, 'utf8'))
  const mirrors = JSON.parse(fs.readFileSync(UPDATE_MIRRORS_FILE, 'utf8'))
  const injected = buildInjectedConfig(updateSource, mirrors)
  const current = fs.readFileSync(UPDATER_RELEASE_FILE, 'utf8')
  let original
  if (fs.existsSync(UPDATER_ORIGINAL_BACKUP)) {
    original = fs.readFileSync(UPDATER_ORIGINAL_BACKUP, 'utf8')
  } else {
    original = current
    fs.mkdirSync(path.dirname(UPDATER_ORIGINAL_BACKUP), { recursive: true })
    fs.writeFileSync(UPDATER_ORIGINAL_BACKUP, original)
  }
  const patched = patchReleaseSource(original, injected)
  fs.writeFileSync(UPDATER_RELEASE_FILE, patched)
  return UPDATER_RELEASE_FILE
}

module.exports = {
  buildInjectedConfig,
  injectConfig,
  patchDownloadUrl,
  patchDownload,
  patchProxy,
  patchReleaseSource,
  main
}

if (require.main === module) {
  console.log('patched ' + main())
}
