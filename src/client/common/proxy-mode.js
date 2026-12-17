/**
 * Proxy mode values shared by the settings UI and the proxy resolver.
 * 'none' keeps the historical direct connection, 'global' uses the manually
 * entered proxy URL and 'system' follows the operating system proxy.
 */

export const PROXY_MODE_NONE = 'none'
export const PROXY_MODE_GLOBAL = 'global'
export const PROXY_MODE_SYSTEM = 'system'

/**
 * Decide whether a saved config means "use the explicit global proxy URL".
 * Handles legacy configs that only carry the enableGlobalProxy boolean.
 *
 * @author xiaogui
 * @since 2026-12-17 13:15:00
 * @param {Object} config - The saved app config
 * @returns {boolean} Whether the manually entered proxy URL applies
 */
export function isGlobalProxyMode (config) {
  const mode = config && config.proxyMode
  if (mode === PROXY_MODE_GLOBAL) {
    return true
  }
  // Legacy installs have no proxyMode but an enabled boolean.
  return mode === undefined && !!(config && config.enableGlobalProxy)
}

/**
 * Whether the config asks for the operating system proxy.
 *
 * @author xiaogui
 * @since 2026-12-17 13:16:00
 * @param {Object} config - The saved app config
 * @returns {boolean} Whether to resolve the OS proxy
 */
export function isSystemProxyMode (config) {
  return !!(config && config.proxyMode === PROXY_MODE_SYSTEM)
}
