export const keepaliveModeValues: {
  inherit: 'inherit'
  on: 'on'
  off: 'off'
}

export function resolveKeepaliveStart (opts?: {
  tabKeepaliveEnabled?: boolean
  tabKeepaliveMode?: string
  globalDefault?: boolean
}): boolean

export function defaultKeepaliveMode (): string
