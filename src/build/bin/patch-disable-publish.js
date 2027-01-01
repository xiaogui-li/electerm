/**
 * 强制禁用 electron-builder 自动发布（仅改 node_modules，不改动入库配置）
 *
 * 主库 build-* 脚本调用 electron-builder 时未带 --publish never，
 * 在 CI 下会隐式触发 GitHub 发布（要求 GH_TOKEN 且解析 package.json.repository）。
 * 本补丁在 PublishManager 构造阶段统一将发布策略置为 never，
 * 使所有平台构建只产出安装包，发版与上传统一由 workflow 的 gh release 控制。
 *
 * @author xiaogui
 * @since 2027/01/02 03:38:00
 */

const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '../../..')
const file = path.join(root, 'node_modules/app-builder-lib/out/publish/PublishManager.js')
const MARK = 'fork: publish disabled'
const anchor = 'constructor(packager, publishOptions, cancellationToken = packager.cancellationToken) {'

const src = fs.readFileSync(file, 'utf8')
if (src.includes(MARK)) {
  console.log('禁用自动发布补丁: 已应用')
} else if (!src.includes(anchor)) {
  throw new Error('禁用自动发布补丁: 未找到 PublishManager 构造函数锚点')
} else {
  const patched = src.replace(
    anchor,
    `${anchor}\n        publishOptions.publish = "never"; // ${MARK}`
  )
  fs.writeFileSync(file, patched)
  console.log('禁用自动发布补丁: 已应用')
}
