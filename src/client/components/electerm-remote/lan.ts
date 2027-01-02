import { DEFAULT_PORTS, parseQuickConnect } from '../../common/parse-quick-connect.ts'

export { isRemoteLanAddress as isLanAddress } from '../../common/parse-quick-connect.ts'
export const remotePort = DEFAULT_PORTS['electerm-remote']

/**
 * Parse an electerm-remote quick connect link into bookmark fields.
 * Used by the remote bookmark parser in the settings/bookmark form.
 */
export function parseRemoteBookmarkLink (str: string) {
  const parsed = parseQuickConnect(str)
  if (!parsed || parsed.type !== 'electerm-remote') {
    return null
  }
  const result: { host: string, port: number, password?: string } = {
    host: String(parsed.host),
    port: Number(parsed.port)
  }
  if (parsed.password !== undefined) {
    result.password = String(parsed.password)
  }
  return result
}
