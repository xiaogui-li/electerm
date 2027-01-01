#!/usr/bin/env bash
# 上传构建产物到自有仓库 Release，带重试以规避 GitHub API 偶发 500/并发冲突
#
# 依赖环境变量: GH_TOKEN, TAG, REPO
# 用法: upload-release-assets.sh <file1> [file2 ...]
#
# @author xiaogui
# @since 2027/01/02 05:50:00

set -euo pipefail

if [ "$#" -eq 0 ]; then
  echo "::error::没有可上传的产物" >&2
  exit 1
fi

for i in 1 2 3; do
  if gh release upload "$TAG" "$@" -R "$REPO" --clobber; then
    exit 0
  fi
  echo "::warning::第 $i 次上传失败，5 秒后重试"
  [ "$i" -eq 3 ] && exit 1
  sleep 5
done
