/**
 * app upgrade
 */

import { refsStatic } from '../components/common/ref'
import {
  isGlobalProxyMode,
  isSystemProxyMode
} from '../common/proxy-mode.js'

export default {
  onCheckUpdate (isManual = false) {
    refsStatic.get('upgrade')?.appUpdateCheck(isManual)
  },

  async getProxySetting (): Promise<string> {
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
