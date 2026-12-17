/**
 * app upgrade
 */

import { refsStatic } from '../components/common/ref'
import {
  isGlobalProxyMode,
  isSystemProxyMode
} from '../common/proxy-mode'

export default Store => {
  Store.prototype.onCheckUpdate = (isManual = false) => {
    refsStatic.get('upgrade')?.appUpdateCheck(isManual)
  }

  /**
   * Resolve the proxy URL for background requests (update check, widget
   * registry, desktop updater). Supports three modes: direct, an explicit
   * global proxy URL, and the operating system proxy resolved in the main
   * process. Async because the system-mode lookup crosses IPC.
   *
   * @author xiaogui
   * @since 2026-12-17 13:10:00
   * @returns {Promise<string>} Proxy URL, or an empty string for direct access
   */
  Store.prototype.getProxySetting = async function () {
    const config = window.store.config || {}
    if (isSystemProxyMode(config)) {
      try {
        return await window.pre.runGlobalAsync('getSystemProxy') || ''
      } catch {
        return ''
      }
    }
    if (!isGlobalProxyMode(config)) {
      return ''
    }
    return typeof config.proxy === 'string' ? config.proxy : ''
  }
}
