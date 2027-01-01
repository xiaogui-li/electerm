/**
 * 为 legacy 兼容包切换降级依赖树（Electron 22 / Vite 4 / electron-builder 26.0.20）
 *
 * 主库 win7-tar / mac-10 / linux-legacy / linux-arm 等 workflow 均使用同一套
 * 降级依赖来产出老系统兼容包；集中到此脚本，避免多处重复。
 * 仅修改 CI runner 工作区内的 package.json 与 package-lock.json，不入库。
 *
 * @author xiaogui
 * @since 2027/01/02 03:45:00
 */

const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '../../..')
const pkgPath = path.join(root, 'package.json')
const lockPath = path.join(root, 'package-lock.json')
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))

pkg.devDependencies.electron = '22.3.27'
pkg.devDependencies['electron-builder'] = '26.0.20'
pkg.devDependencies['@electron/rebuild'] = '3.7.2'
pkg.dependencies['node-pty'] = '1.1.0-beta14'
pkg.dependencies.serialport = '13.0.0'
pkg.devDependencies.vite = '4'
delete pkg.devDependencies.rolldown
pkg.devDependencies['@vitejs/plugin-react'] = '4.7.0'
pkg.devDependencies.glob = '^13.0.6'
delete pkg.overrides['minimatch@10']
delete pkg.overrides['@electron/universal']
delete pkg.overrides.stylus

if (process.env.LEGACY_ROBOTJS_PREBUILD === '1') {
  delete pkg.allowScripts['robotjs@' + pkg.dependencies.robotjs]
  pkg.dependencies.robotjs =
    'https://github.com/electerm/robotjs-prebuild/releases/download/v0.9.1-legacy.1/robotjs-0.9.1-legacy.1.tgz'
  pkg.allowScripts[pkg.dependencies.robotjs] = false
}

fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n')
if (fs.existsSync(lockPath)) fs.unlinkSync(lockPath)
console.log('legacy 依赖树已切换: electron', pkg.devDependencies.electron,
  '/ electron-builder', pkg.devDependencies['electron-builder'])
