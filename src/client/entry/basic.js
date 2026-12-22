/**
 * init app data then write main script to html body
 */
import '../css/basic.styl'
import '../css/mobile.styl'
import '../common/pre'
import { installDesktopCommon } from './desktop-common.js'
import { installSessionPort } from './session-port.js'
import { applyLocalePatch } from '../common/locale-patch'

installSessionPort(window)
installDesktopCommon(window)
const { isDev } = window.et
// packInfo is injected into window.et by the build (see build/bin/pug.js).
// Older runtimes only had it on window.pre; keep that as a fallback.
const { version } = window.et.packInfo || window.pre.packInfo

async function loadWorker () {
  return new Promise((resolve) => {
    const url = !isDev ? `js/worker-${version}.js` : 'js/worker.js'
    window.worker = new window.Worker(url)
    function onInit (e) {
      if (!e || !e.data) {
        return false
      }
      const {
        action
      } = e.data
      if (action === 'worker-init') {
        window.worker.removeEventListener('message', onInit)
        resolve(1)
      }
    }
    window.worker.addEventListener('message', onInit)
  })
}

async function load () {
  window.capitalizeFirstLetter = (string) => {
    return string.charAt(0).toUpperCase() + string.slice(1)
  }
  function loadScript () {
    const rcs = document.createElement('script')
    const url = !isDev ? `js/electerm-${version}.js` : 'js/electerm.js'
    rcs.src = url
    rcs.type = 'module'
    document.body.appendChild(rcs)
  }
  let { language, lang } = window.pre.runSync('getLocale')
  window.initLanguage = language
  // fork-only texts are overlaid onto the active dictionary so window.translate
  // resolves them without touching the upstream language pack
  const patchLocale = ({ language: id, lang: dict }) => {
    return applyLocalePatch({ [id]: { lang: dict } })[id].lang
  }
  lang = patchLocale({ language, lang })
  // Settings can change before a reload. Keep just the current dictionary
  // and only cross IPC when the requested language changes.
  window.getLang = (id = window.store?._config.language || window.initLanguage) => {
    if (id !== language) {
      const next = window.pre.runSync('getLocale', id)
      language = next.language
      lang = patchLocale(next)
    }
    return lang
  }
  window.translate = txt => {
    const lang = window.getLang()
    const str = (lang && lang[txt]) || txt
    return window.capitalizeFirstLetter(str)
  }
  // Hosts using network sockets still need their worker initialized before
  // the app bundle runs. Desktop handles both control and data through IPC.
  const workerReady = window.et.openCommonChannel && window.et.openSessionSocket ? null : loadWorker()
  loadScript()
  await workerReady
}

// window.addEventListener('load', load)
load()
