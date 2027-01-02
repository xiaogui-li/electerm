export const sftpFollowStates: {
  off: 'off'
  pending: 'pending'
  on: 'on'
}

export function resolveSftpFollowState (opts?: {
  enabled?: boolean
  cwd?: string
}): 'off' | 'pending' | 'on'
