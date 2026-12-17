/**
 * Resolve the operating system proxy through Electron's own resolver and
 * turn its rule string into a URL that axios/https-proxy-agent understand.
 *
 * Electron's resolveProxy returns strings such as:
 *   DIRECT
 *   PROXY 127.0.0.1:7897
 *   SOCKS5 127.0.0.1:1080
 *   PROXY host:port; DIRECT            (fallback rules)
 * A desktop VPN usually only configures the system proxy, which node's own
 * request stack cannot see; going through Electron keeps fork builds aligned
 * with whatever the user configured globally.
 */

const { session } = require('electron')

// A stable target that always exists; the resolver only needs an URL to
// decide which rule applies, it does not make any network request.
const PROBE_URL = 'https://gitee.com/li-zeye/electerm/raw/gh-pages/version.html'

/**
 * Convert one Electron proxy rule to an agent URL.
 *
 * @author xiaogui
 * @since 2026-12-17 13:05:00
 * @param {string} rule - A single rule like "PROXY host:port" or "SOCKS5 host:port"
 * @returns {string} An agent URL, or an empty string when the rule is DIRECT/invalid
 */
function ruleToUrl (rule) {
  const match = /^(PROXY|SOCKS5|SOCKS4|HTTPS?)\s+([^\s;]+)/i.exec(String(rule || '').trim())
  if (!match) {
    return ''
  }
  const [, scheme, address] = match
  const protocol = /^SOCKS5/i.test(scheme)
    ? 'socks5'
    : /^SOCKS4/i.test(scheme)
      ? 'socks4'
      : 'http'
  return protocol + '://' + address
}

/**
 * Resolve the system proxy for the probe URL and return the first usable
 * agent URL. Returns an empty string when the system is set to DIRECT or the
 * resolver is unavailable (e.g. web-only builds).
 *
 * @author xiaogui
 * @since 2026-12-17 13:06:00
 * @returns {Promise<string>} Proxy URL such as "http://127.0.0.1:7897", or ""
 */
async function getSystemProxy () {
  try {
    const rules = await session.defaultSession.resolveProxy(PROBE_URL)
    for (const part of String(rules || '').split(';')) {
      const url = ruleToUrl(part)
      if (url) return url
    }
  } catch {
    // resolveProxy can throw before the session is ready; treat as direct.
  }
  return ''
}

module.exports = {
  getSystemProxy,
  ruleToUrl,
  PROBE_URL
}
