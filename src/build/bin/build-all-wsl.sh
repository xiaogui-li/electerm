#!/bin/bash
# 在 WSL 内构建 Linux amd64 与 arm64 deb 包
#
# 用法: bash src/build/bin/build-all-wsl.sh [Windows项目根在WSL的挂载路径]
# 环境变量: ELECTRON_MIRROR electron 与头文件镜像地址
#           WORKFLOW_NAME 发布通道名称
#
# @author xiaogui
# @since 2027/01/02 00:21:25

set -euo pipefail

WSL_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
WIN_ROOT="${1:-}"
APP_HOME="${HOME}/electerm"
ELECTRON_VER="$(node -p "require('${WSL_ROOT}/package.json').devDependencies.electron")"
export ELECTRON_MIRROR="${ELECTRON_MIRROR:-https://npmmirror.com/mirrors/electron/}"
export WORKFLOW_NAME="${WORKFLOW_NAME:-linux-deb-tar}"

# 从 Windows 侧同步源码到 WSL 的 ext4 家目录
sync_source () {
  if [ -z "$WIN_ROOT" ]; then
    return 0
  fi
  rsync -a --exclude=node_modules --exclude=work --exclude=dist \
    --exclude=build-output --exclude=build-output-2 --exclude=.workbuddy \
    "$WIN_ROOT/" "$APP_HOME/"
}

# 安装依赖并编译前端资源
install_and_compile () {
  cd "$APP_HOME"
  git config core.autocrlf true
  npm i --legacy-peer-deps --no-audit --no-fund
  npm run b
  node src/build/bin/patch-semver-four-part.js
}

# 构建 amd64 deb 包
build_amd64_deb () {
  cd "$APP_HOME"
  ./node_modules/.bin/electron-builder --linux deb --x64
}

# 确保 aarch64 交叉编译器可用
ensure_aarch64_toolchain () {
  if command -v aarch64-linux-gnu-gcc >/dev/null 2>&1; then
    return 0
  fi
  if ! sudo -n true >/dev/null 2>&1; then
    echo "缺少 aarch64 交叉编译器，请先执行: sudo apt-get install -y gcc-aarch64-linux-gnu g++-aarch64-linux-gnu"
    exit 1
  fi
  sudo -n apt-get update -qq
  sudo -n apt-get install -y -qq gcc-aarch64-linux-gnu g++-aarch64-linux-gnu
}

# 交叉编译 arm64 原生模块并移除宿主架构二进制
#
# @author xiaogui
# @since 2027/01/02 00:38:58
prepare_arm64_modules () {
  local pty_dir="${APP_HOME}/work/app/node_modules/node-pty"
  local serial_dir="${APP_HOME}/work/app/node_modules/@serialport/bindings-cpp"
  local headers_dir="${APP_HOME}/.cache/electron-headers/${ELECTRON_VER}"
  if [ ! -d "${headers_dir}/include/node" ]; then
    mkdir -p "$headers_dir"
    curl -fLsS -o /tmp/electron-headers.tar.gz \
      "${ELECTRON_MIRROR}/v${ELECTRON_VER}/node-v${ELECTRON_VER}-headers.tar.gz"
    tar -xzf /tmp/electron-headers.tar.gz -C "$headers_dir" --strip-components=1
  fi
  (
    cd "$pty_dir"
    env CC=aarch64-linux-gnu-gcc CXX=aarch64-linux-gnu-g++ AR=aarch64-linux-gnu-ar \
      CC_target=aarch64-linux-gnu-gcc CXX_target=aarch64-linux-gnu-g++ \
      npm_config_arch=arm64 npm_config_target_arch=arm64 \
      "${APP_HOME}/node_modules/.bin/node-gyp" rebuild \
      --arch=arm64 --target="${ELECTRON_VER}" --nodedir="${headers_dir}"
  )
  readelf -h "${pty_dir}/build/Release/pty.node" | grep -q 'AArch64'
  rm -f "${serial_dir}/build/Release/bindings.node"
  cd "$APP_HOME"
  node -e "
    const fs = require('fs')
    const p = 'electron-builder.json'
    const data = JSON.parse(fs.readFileSync(p, 'utf8'))
    data.npmRebuild = false
    fs.writeFileSync(p, JSON.stringify(data, null, 2))
  "
}

# 构建 arm64 deb 包并汇总产物
build_arm64_deb () {
  cd "$APP_HOME"
  ./node_modules/.bin/electron-builder --linux deb --arm64
  git checkout -- package-lock.json
  if [ -n "$WIN_ROOT" ] && [ -d "$WIN_ROOT/dist" ]; then
    cp -f dist/*.deb "$WIN_ROOT/dist/"
  fi
}

sync_source
install_and_compile
build_amd64_deb
ensure_aarch64_toolchain
prepare_arm64_modules
build_arm64_deb
