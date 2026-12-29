/**
 * local locale patch
 *
 * The upstream language pack lives in the npm package
 * @electerm/electerm-locales, so texts introduced by fork-only features can
 * never reach it. This module overlays a few extra keys onto the loaded
 * language map, so window.translate keeps resolving them without touching
 * the upstream package.
 *
 * @author xiaogui
 * @since 2026-11-17 09:08:30
 */

const zhCn = {
  onStartBookmarksDesc: '勾选的书签会在启动时自动打开；一个都不勾选时，启动后停留在空白页，不会自动打开任何标签页',
  startWithDefaultTab: '启动时打开默认选项卡',
  startWithDefaultTabDesc: '没有勾选任何启动书签时生效；勾选了书签就只打开书签',
  startupBookmarkMissing: '启动书签已失效，已跳过',
  startupBookmarkAllMissing: '启动书签全部失效，未打开任何标签页',
  startupBookmarkAllMissingWithTab: '启动书签全部失效，已打开默认选项卡',
  // the heart icon in the session toolbar. No upstream language pack has a
  // "keepalive" key, so the tooltip used to show the bare key.
  keepalive: 'Keepalive',
  // fork: the session heartbeat (the heart icon), not the transport probe
  defaultKeepalive: '默认开启 Keepalive',
  defaultKeepaliveDesc: '新开的标签页默认打开会话心跳（工具栏里的心形图标），省得每个标签页都点一次；与上面的「Keepalive 间隔」不是一回事，后者是 SSH 传输层探活',
  sessionKeepaliveInterval: '会话心跳间隔',
  sessionKeepaliveIntervalDesc: '防止服务器 TMOUT 超时断开',
  keepaliveMode: 'Keepalive 模式',
  keepaliveModeInherit: '跟随全局设置',
  keepaliveModeOn: '总是开启',
  keepaliveModeOff: '总是关闭',
  // the SFTP follow toggle can be on while the shell never reports its
  // working directory, so the icon needs a text of its own for that state
  sftpFollowSshPending: 'SFTP 路径跟随已开启，正在等待终端上报当前目录；若一直不变，说明 shell integration 没生效',
  sftpFollowSshNotWorking: 'SFTP 路径跟随已开启，但终端没有上报当前目录，路径不会自动跟随',
  remotePasswordLength: '固定密码长度需为 12–256 个字符',
  remoteQuickConnectParse: '解析快速连接',
  remoteQuickConnectPlaceholder: '粘贴 electerm-remote://:密码@主机:端口 后点击解析',
  remoteQuickConnectInvalid: '无法解析快速连接，请检查格式（仅支持 electerm-remote:// 链接）',
  remoteQuickConnectFilled: '已回填主机、端口与密码',
  remoteQuality: '画质',
  remoteResolution: '清晰度',
  remoteFrameRate: '帧率',
  remoteQualityHint: '画质与帧率在下次开始共享时生效；60 fps 需要主机 CPU 与局域网带宽支持'
}

const enUs = {
  onStartBookmarksDesc: 'The selected bookmarks open on start; with nothing selected the app stays on the blank welcome page and opens no tab',
  startWithDefaultTab: 'open default tab when app start',
  startWithDefaultTabDesc: 'Applies only when no startup bookmark is selected; with bookmarks selected, only they open',
  startupBookmarkMissing: 'A startup bookmark no longer exists and was skipped',
  startupBookmarkAllMissing: 'All startup bookmarks are gone, no tab was opened',
  startupBookmarkAllMissingWithTab: 'All startup bookmarks are gone, a default tab was opened',
  keepalive: 'Keepalive',
  defaultKeepalive: 'enable keepalive by default',
  defaultKeepaliveDesc: 'New tabs start with the session heartbeat (the heart icon in the toolbar) already on, so it does not have to be clicked per tab. This is not the "Keepalive interval" above - that one is the SSH transport level probe',
  sessionKeepaliveInterval: 'Session heartbeat interval',
  sessionKeepaliveIntervalDesc: 'Prevents server TMOUT timeout disconnect',
  keepaliveMode: 'keepalive mode',
  keepaliveModeInherit: 'follow the global setting',
  keepaliveModeOn: 'always on',
  keepaliveModeOff: 'always off',
  sftpFollowSshPending: 'SFTP path follow is on, waiting for the terminal to report its current directory; if it stays like this, the shell integration did not activate',
  sftpFollowSshNotWorking: 'SFTP path follow is on, but the terminal is not reporting its current directory, so the path will not follow',
  remotePasswordLength: 'Use a password with 12 to 256 characters.',
  remoteQuickConnectParse: 'parse quick connect',
  remoteQuickConnectPlaceholder: 'Paste electerm-remote://:password@host:port and click parse',
  remoteQuickConnectInvalid: 'Could not parse the link (only electerm-remote:// is supported)',
  remoteQuickConnectFilled: 'Host, port and password filled',
  remoteQuality: 'video quality',
  remoteResolution: 'resolution',
  remoteFrameRate: 'frame rate',
  remoteQualityHint: 'Applies on the next share; 60 fps requires host CPU and LAN bandwidth'
}

// languages without a local translation fall back to English: a readable
// sentence is better than the raw key leaking into the UI
const patch = {
  zh_cn: zhCn,
  zh_tw: zhCn,
  en_us: enUs
}

/**
 * Overlay the local texts onto every language of the given language map.
 * Existing upstream translations are never overwritten.
 * @author xiaogui
 * @since 2026-12-29 12:05:25
 * @param {object} langMap the language map loaded from the upstream package
 * @returns {object} the same langMap, patched in place
 */
export function applyLocalePatch (langMap) {
  if (!langMap) {
    return langMap
  }
  Object.keys(langMap).forEach(id => {
    const lang = langMap[id]?.lang
    if (!lang) {
      return
    }
    const add = patch[id] || patch.en_us
    Object.keys(add).forEach(key => {
      if (!lang[key]) {
        lang[key] = add[key]
      }
    })
  })
  return langMap
}
