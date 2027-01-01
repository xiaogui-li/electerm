/**
 * 为本地 electron-builder 依赖补充四位版本号校验支持
 *
 * app-builder-lib 使用 semver 校验版本号时会拒绝四段版本号，
 * 本脚本仅改写 node_modules 内的运行文件，不改动入库配置。
 *
 * @author xiaogui
 * @since 2027/01/02 00:28:53
 */

const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '../../..')
const FOUR_PART = /^\d+\.\d+\.\d+\.\d+$/

/**
 * 按文本对修补单个依赖文件
 *
 * @author xiaogui
 * @since 2027/01/02 00:28:54
 * @param {string} relPath 相对项目根的待修补文件路径
 * @param {Array<[string, string]>} replacements 待替换文本对
 * @returns {boolean} 是否已处于修补完成状态
 */
function patchFile (relPath, replacements) {
  const file = path.join(root, relPath)
  let content = fs.readFileSync(file, 'utf8')
  let changed = false
  let ok = true
  for (const [from, to] of replacements) {
    if (content.includes(to) || content.includes(from)) {
      if (content.includes(from)) {
        content = content.replace(from, to)
        changed = true
      }
    } else {
      ok = false
    }
  }
  if (changed) {
    fs.writeFileSync(file, content)
  }
  return ok
}

/**
 * 执行四位版本号兼容补丁
 *
 * @author xiaogui
 * @since 2027/01/02 00:21:12
 */
function main () {
  const re = FOUR_PART.toString()
  const ok1 = patchFile('node_modules/app-builder-lib/out/util/normalizePackageData.js', [
    ['if (!semver.valid(data.version, loose)) {', `if (!${re}.test(data.version) && !semver.valid(data.version, loose)) {`],
    ['data.version = semver.clean(data.version, loose);', `if (!${re}.test(data.version)) data.version = semver.clean(data.version, loose);`]
  ])
  const ok2 = patchFile('node_modules/app-builder-lib/out/appInfo.js', [
    ['const prereleaseInfo = (0, semver_1.prerelease)(this.version);', `const prereleaseInfo = ${re}.test(this.version) ? null : (0, semver_1.prerelease)(this.version);`]
  ])
  console.log('四位版本号补丁:', ok1, ok2)
}

module.exports = { main }

if (require.main === module) {
  main()
}
