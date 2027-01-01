/**
 * 一键构建 Windows NSIS 安装包与 Linux amd64/arm64 deb 包
 *
 * 由脚本位置定位项目根目录，所有路径均由项目根目录与 WSL 挂载规则动态推导。
 * 无可用 WSL 发行版时仅构建 Windows 安装包并给出提示。
 *
 * @author xiaogui
 * @since 2027/01/02 00:21:15
 */

const { execFileSync, spawnSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '../../..')
const distro = process.env.ELECTERM_WSL_DISTRO || 'Ubuntu-24.04'
const wslUser = process.env.ELECTERM_WSL_USER || ''

/**
 * 将 Windows 项目根目录转换为 WSL 内的挂载路径
 *
 * @author xiaogui
 * @since 2027/01/02 00:21:16
 * @param {string} winRoot Windows 侧项目根目录
 * @returns {string} WSL 内的挂载路径
 */
function toWslPath (winRoot) {
  const drive = winRoot[0].toLowerCase()
  const rest = winRoot.slice(2).replace(/\\/g, '/')
  return `/mnt/${drive}${rest}`
}

/**
 * 读取本机已安装的 WSL 发行版名称列表
 *
 * @author xiaogui
 * @since 2027/01/02 00:21:17
 * @returns {string[]} 发行版名称列表
 */
function listWslDistros () {
  try {
    const buf = execFileSync('wsl.exe', ['--list', '--quiet'], {
      stdio: ['ignore', 'pipe', 'pipe']
    })
    const text = buf.includes(0) ? buf.toString('utf16le') : buf.toString('utf8')
    return text.replace(/\0/g, '').split(/\r?\n/).map(s => s.trim()).filter(Boolean)
  } catch (e) {
    return []
  }
}

/**
 * 在项目根目录执行本地命令并透传输出
 *
 * @author xiaogui
 * @since 2027/01/02 00:21:18
 * @param {string} cmd 待执行命令
 * @param {object} env 附加环境变量
 * @returns {void} 无返回值
 */
function runLocal (cmd, env = {}) {
  const r = spawnSync(cmd, {
    cwd: root,
    env: { ...process.env, ...env },
    stdio: 'inherit',
    shell: true
  })
  if (r.status !== 0) {
    throw new Error(`命令执行失败: ${cmd}`)
  }
}

/**
 * 在 WSL 发行版内执行 bash 命令
 *
 * @author xiaogui
 * @since 2027/01/02 00:21:19
 * @param {string} script WSL 内执行的 bash 命令
 * @returns {void} 无返回值
 */
function runWsl (script) {
  const args = ['-d', distro]
  if (wslUser) {
    args.push('-u', wslUser)
  }
  args.push('--', 'bash', '-lc', script)
  const r = spawnSync('wsl.exe', args, { cwd: root, stdio: 'inherit' })
  if (r.status !== 0) {
    throw new Error(`WSL 命令执行失败: ${script}`)
  }
}

/**
 * 构建 Windows x64 NSIS 安装包
 *
 * @author xiaogui
 * @since 2027/01/02 00:21:20
 * @returns {void} 无返回值
 */
function buildWindows () {
  runLocal('npm run b')
  runLocal('node src/build/bin/patch-semver-four-part.js')
  runLocal('node src/build/bin/build-win-nsis', { WORKFLOW_NAME: 'win-nsis' })
}

/**
 * 在 WSL 内构建两个架构的 Linux deb 包并汇总到项目 dist 目录
 *
 * @author xiaogui
 * @since 2027/01/02 00:21:21
 * @returns {void} 无返回值
 */
function buildLinux () {
  const wslRoot = toWslPath(root)
  const script = `${wslRoot}/src/build/bin/build-all-wsl.sh`
  runWsl(`bash '${script}' '${wslRoot}'`)
}

/**
 * 总入口：Windows 侧构建完成后按需触发 WSL 侧构建
 *
 * @author xiaogui
 * @since 2027/01/02 00:21:22
 * @returns {void} 无返回值
 */
function main () {
  if (process.platform !== 'win32') {
    throw new Error('本入口用于 Windows 侧运行，Linux 环境请直接执行 src/build/bin/build-all-wsl.sh')
  }
  buildWindows()
  if (listWslDistros().includes(distro)) {
    buildLinux()
  } else {
    console.log(`未检测到 WSL 发行版 ${distro}，跳过 Linux deb 构建`)
    console.log('可通过 ELECTERM_WSL_DISTRO 与 ELECTERM_WSL_USER 指定发行版与用户')
  }
  const dist = path.join(root, 'dist')
  console.log('产物目录:', dist)
  for (const name of fs.readdirSync(dist)) {
    console.log('  -', name)
  }
}

main()
