import { isGlobalProxyMode } from './proxy-mode.js'

/**
 * Resolve the proxy URL used by SSH and SFTP connections. A bookmark proxy
 * always wins. The saved three-state proxyMode decides whether the global
 * URL applies: only global mode uses it, off and system modes stay direct
 * until system proxy is wired into the SSH transport.
 *
 * @author xiaogui
 * @since 2026-12-17 17:45:00
 * @param {Object} tab - The SSH bookmark or terminal tab
 * @param {Object} conf - The saved app config
 * @returns {string} Proxy URL, or an empty string for a direct connection
 */
export default function (tab, conf) {
  if (tab && typeof tab.proxy === 'string' && tab.proxy) {
    return tab.proxy
  }
  if (isGlobalProxyMode(conf) && conf && typeof conf.proxy === 'string' && conf.proxy) {
    return conf.proxy
  }
  return ''
}
