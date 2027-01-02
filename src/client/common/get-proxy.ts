import { isGlobalProxyMode } from './proxy-mode.js'

interface ProxySettings {
  proxy?: unknown
  enableGlobalProxy?: boolean
  proxyMode?: unknown
}

/**
 * Resolve the proxy URL used by SSH and SFTP connections. A bookmark proxy
 * always wins. The saved three-state proxyMode decides whether the global
 * URL applies: only global mode uses it, off and system modes stay direct
 * until system proxy is wired into the SSH transport.
 */
export default function getProxy<T extends object, Config extends object> (tab: T & ProxySettings, conf: Config & ProxySettings): string {
  if (tab && typeof tab.proxy === 'string' && tab.proxy) {
    return tab.proxy
  }
  if (isGlobalProxyMode(conf) && conf && typeof conf.proxy === 'string' && conf.proxy) {
    return conf.proxy
  }
  return ''
}
