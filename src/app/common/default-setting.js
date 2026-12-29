/**
 * default setting
 */

module.exports = exports.default = {
  hotkey: 'Control+2',
  sshReadyTimeout: 50000,
  scrollback: 3000,
  scrollOnEraseInDisplay: false,
  restoreSessionOnStart: false,
  onStartSessions: [],
  fontSize: 16,
  fontFamily: 'Maple Mono, mono, courier-new, courier, monospace',
  execWindows: 'System32/WindowsPowerShell/v1.0/powershell.exe',
  execMac: 'zsh',
  execLinux: 'bash',
  execWindowsArgs: [],
  execMacArgs: [],
  execLinuxArgs: [],
  enableGlobalProxy: false,
  proxyMode: 'none',
  disableConnectionHistory: false,
  disableTransferHistory: false,
  terminalBackgroundImagePath: '',
  terminalBackgroundCoverMode: false,
  terminalBackgroundFilterOpacity: 1,
  terminalBackgroundFilterBlur: 0,
  terminalBackgroundFilterBrightness: 1,
  terminalBackgroundFilterGrayscale: 0,
  terminalBackgroundFilterContrast: 1,
  rendererType: 'dom',
  terminalType: 'xterm-256color',
  keepaliveCountMax: 10,
  saveTerminalLogToFile: false,
  checkUpdateOnStart: true,
  cursorBlink: false,
  cursorStyle: 'block',
  useSystemTitleBar: false,
  opacity: 1,
  defaultEditor: '',
  terminalWordSeparator: './\\()"\'-:,.;<>~!@#$%^&*|+=[]{}`~ ?',
  confirmBeforeExit: false,
  // upstream default, kept so an upstream sync does not lose the key
  initDefaultTabOnStart: true,
  // fork: open a default tab on start only when the user asks for it.
  // The upstream switch above defaults to true, which opened a local
  // terminal on every start and made an empty "open bookmarks on startup"
  // selection look broken - the window came up with a terminal instead of
  // the blank welcome page.
  startWithDefaultTab: false,
  // fork: start every new session with the session heartbeat (the heart icon
  // in the session toolbar) already on. The upstream code has no such switch
  // - the heartbeat is runtime state that every new tab starts without, so
  // the user has to click the icon once per tab.
  defaultKeepalive: false,
  // fork: interval of the session heartbeat (the '\n' written to the pty
  // to reset bash's TMOUT), in milliseconds. Kept separate from the upstream
  // transport-level keepaliveInterval above.
  sessionKeepaliveInterval: 60000,
  screenReaderMode: false,
  autoRefreshWhenSwitchToSftp: false,
  addTimeStampToTermLog: false,
  keepaliveInterval: 10000,
  backspaceMode: '^?',
  shiftEnterMode: '\\n',
  sftpFileSizeUnit: 'si',
  showHiddenFilesOnSftpStart: true,
  moveLocalFilesToTrash: true,
  terminalInfos: [
    'uptime',
    'cpu',
    'mem',
    'activities',
    'network',
    'disks'
  ],
  remoteMonitorBarEnabled: false,
  remoteMonitorBarItems: [
    'hostname',
    'cpu',
    'cpuHistory',
    'memory',
    'upload',
    'download',
    'uptime',
    'users',
    'disks'
  ],
  filePropsEnabled: [
    'name',
    'size',
    'modifyTime'
  ],
  hideIP: false,
  dataSyncSelected: 'all',
  sessionLogPath: '',
  sshSftpSplitView: false,
  showCmdSuggestions: false,
  restoreTerminalSessionOnReload: false,
  startDirectoryLocal: '',
  terminalDownloadDirectory: '',
  allowMultiInstance: false,
  disableDeveloperTool: false,
  dragDropBehavior: 'ask',
  switchTabOnHover: false,
  tabSwitchingOrder: 'sequential',
  tabDoubleClickAction: 'duplicate',
  autoDistributeTabsWhenLayoutChange: false,
  disableShortcutBar: false,
  terminalBell: 'tabIcon',
  agentCompletionNotification: true,
  agentNotificationSound: true,
  onlyShowTitleInTab: false,
  unseenTabOutput: 'temporary',
  disableConfirmForLargeClipboardContent: false,
  doubleClickToOpenBookmark: false,
  leftSideBarIcons: [
    'bookmarks',
    'quickConnect',
    'remoteHost',
    'setting',
    'settingSync',
    'widgets'
  ]
}
