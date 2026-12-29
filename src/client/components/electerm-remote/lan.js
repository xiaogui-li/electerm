import { DEFAULT_PORTS, parseQuickConnect } from '../../common/parse-quick-connect.js'

export { isRemoteLanAddress as isLanAddress } from '../../common/parse-quick-connect.js'
export const remotePort = DEFAULT_PORTS['electerm-remote']

/**
 * Parse an Electerm Remote quick connect link into bookmark form values.
 * @author xiaogui
 * @since 2026-12-29 11:07:32
 * @param {string} str - quick connect string
 * @returns {{host: string, port: number, password?: string}|null} fields or null
 */
export function parseRemoteBookmarkLink (str) {
  const parsed = parseQuickConnect(str)
  if (!parsed || parsed.type !== 'electerm-remote') {
    return null
  }
  const result = { host: parsed.host, port: parsed.port }
  if (parsed.password !== undefined) {
    result.password = parsed.password
  }
  return result
}
