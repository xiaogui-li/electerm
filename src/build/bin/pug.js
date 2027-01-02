// build html
/**
 * build common files with react module in it
 */
const fs = require('fs')
const pug = require('pug')
const { resolve, dirname } = require('path')
const pack = require('../../../package.json')
const rendererAssets = require('./renderer-assets')

const entryPug = resolve(
  __dirname,
  '../../../src/client/views/index.pug'
)
const targetFilePath = resolve(
  __dirname,
  '../../../work/app/assets/index.html'
)
const pugContent = fs.readFileSync(entryPug, 'utf-8')
const defaultAIPreset = {
  baseURLAI: 'https://ai.electerm.org/api/ai',
  apiPathAI: '/chat/completions',
  requiresApiKey: true,
  modelAI: 'free',
  authHeaderNameAI: 'Authorization: Bearer',
  id: 'ai.electerm.org',
  nameAI: 'ai.electerm.org',
  siteUrl: 'https://ai.electerm.org?utm=electerm'
}

// const AIDisclamer = 'AI-generated terminal commands can be inaccurate or unsafe, be careful'

// constants.js reads packInfo at module top level, before basic.js has run
// window.pre = {...}. The runtime window.pre.packInfo fallback is therefore
// always undefined in the statically built html. Inject the FULL package.json
// into window.et so `typeof window.et.packInfo === 'undefined'` is false and the
// fallback is never evaluated. It must be the complete manifest, not a trimmed
// subset: error-wrapper.jsx reads packInfo.bugs.url and info-modal.jsx reads
// author/homepage/releases/docsLink/sponsorLink, all of which crashed with
// "Cannot read properties of undefined (reading 'url')" when only a few fields
// were injected.
const packInfo = pack

const data = {
  version: pack.version,
  siteName: pack.name,
  isDev: false,
  defaultAIPreset,
  packInfo
}

const manifest = resolve(dirname(targetFilePath), '.vite/manifest.json')
const htmlContent = pug.render(pugContent, {
  filename: entryPug,
  ...data,
  ...rendererAssets(JSON.parse(fs.readFileSync(manifest, 'utf8'))),
  _global: data
})

// Rolldown executes shared chunks before basic.js, but window.pre is defined in
// src/client/common/pre.ts which basic.js imports. Several modules read window.pre
// at module top level (fetch-from-server, fs, transfer, ...), so they crash with
// "Cannot read properties of undefined" before pre.ts ever runs. Inline the
// runtime half of pre.ts as a synchronous script in the head, guarded so it is
// a no-op when the preload api is absent (e.g. plain web builds).
// Keep this in sync with src/client/common/pre.ts whenever its runtime changes.
const preInit = `if (window.api && !window.pre) {
  const { runSync, ipcOnEvent, ipcOffEvent, runGlobalAsync, getZoomFactor, setZoomFactor } = window.api
  const props = runSync('getConstants')
  props.versions = JSON.parse(props.versions)
  window.pre = {
    requireAuth: runSync('shouldAuth'),
    readClipboard: () => runSync('readClipboard'),
    writeClipboard: str => runSync('writeClipboard', str),
    resolve: (...args) => runSync('resolve', ...args),
    join: (...args) => runSync('join', ...args),
    basename: (...args) => runSync('basename', ...args),
    showItemInFolder: href => runSync('showItemInFolder', href),
    ...props,
    ipcOnEvent,
    ipcOffEvent,
    getZoomFactor,
    setZoomFactor,
    openExternal: url => runSync('openExternal', url),
    osInfo: () => runSync('osInfo'),
    runGlobalAsync,
    runSync
  }
  const path = { resolve: window.pre.resolve, join: window.pre.join, basename: window.pre.basename }
  window.reqs = { path }
  function require (name) { return window.reqs[name] }
  require.resolve = name => name
  window.require = require
}`

// window.translate is cached at module top level in 18+ chunks (var yW =
// window.translate), all of which execute before basic.js defines it. That
// leaves yW === undefined and the first translation call throws
// "yW is not a function". Initialize the whole translate chain synchronously
// in the head, right after window.pre, so every chunk sees a real function.
// Keep the exact same logic as src/client/entry/basic.js load() and the fork
// locale overlay from src/client/common/locale-patch.js.
const translateInit = `
if (!window.translate) {
  window.capitalizeFirstLetter = (string) => string.charAt(0).toUpperCase() + string.slice(1)
  var __forkZh = {
    onStartBookmarksDesc: '勾选的书签会在启动时自动打开；一个都不勾选时，启动后停留在空白页，不会自动打开任何标签页',
    startWithDefaultTab: '启动时打开默认选项卡',
    startWithDefaultTabDesc: '没有勾选任何启动书签时生效；勾选了书签就只打开书签',
    startupBookmarkMissing: '启动书签已失效，已跳过',
    startupBookmarkAllMissing: '启动书签全部失效，未打开任何标签页',
    startupBookmarkAllMissingWithTab: '启动书签全部失效，已打开默认选项卡',
    keepalive: 'Keepalive',
    defaultKeepalive: '默认开启 Keepalive',
    defaultKeepaliveDesc: '新开的标签页默认打开会话心跳（工具栏里的心形图标），省得每个标签页都点一次；与上面的「Keepalive 间隔」不是一回事，后者是 SSH 传输层探活',
    sessionKeepaliveInterval: '会话心跳间隔',
    sessionKeepaliveIntervalDesc: '防止服务器 TMOUT 超时断开',
    keepaliveMode: 'Keepalive 模式',
    keepaliveModeInherit: '跟随全局设置',
    keepaliveModeOn: '总是开启',
    keepaliveModeOff: '总是关闭',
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
  var __forkEn = {
    onStartBookmarksDesc: 'The selected bookmarks open on start; with nothing selected the app stays on the blank welcome page and opens no tab',
    startWithDefaultTab: 'open default tab when app start',
    startWithDefaultTabDesc: 'Applies only when no startup bookmark is selected; with bookmarks selected, only they open',
    startupBookmarkMissing: 'A startup bookmark no longer exists and was skipped',
    startupBookmarkAllMissing: 'All startup bookmarks are gone, no tab was opened',
    startupBookmarkAllMissingWithTab: 'All startup bookmarks are gone, a default tab was opened',
    keepalive: 'Keepalive',
    defaultKeepalive: 'enable keepalive by default',
    defaultKeepaliveDesc: 'New tabs start with the session heartbeat (the heart icon) already on, so it does not have to be clicked per tab. This is not the "Keepalive interval" above - that one is the SSH transport level probe',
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
  var __forkPatch = { zh_cn: __forkZh, zh_tw: __forkZh, en_us: __forkEn }
  var __applyForkPatch = function (id, lang) {
    var add = __forkPatch[id] || __forkEn
    Object.keys(add).forEach(function (key) {
      if (!lang[key]) lang[key] = add[key]
    })
    return lang
  }
  var __initLocale = (window.pre && window.pre.runSync('getLocale')) || {}
  var __language = __initLocale.language || 'en_us'
  var __lang = __applyForkPatch(__language, __initLocale.lang || {})
  window.initLanguage = __language
  window.getLang = (id = (window.store && window.store.config && window.store.config.language) || window.initLanguage) => {
    if (id !== __language) {
      var next = (window.pre && window.pre.runSync('getLocale', id)) || {}
      __language = next.language || id
      __lang = __applyForkPatch(__language, next.lang || {})
    }
    return __lang
  }
  window.translate = txt => {
    var lang = window.getLang()
    var str = (lang && lang[txt]) || txt
    return window.capitalizeFirstLetter(str)
  }
}`

const finalHtml = htmlContent.replace('/*__PRE_INIT__*/', preInit + '\n' + translateInit)
fs.writeFileSync(targetFilePath, finalHtml, 'utf8')
