#!/usr/bin/env bash
# 把本仓库注册为 Agent Skill（仅创建 skill 目录软链）。
# 不会写入 ~/.local/bin，也不会修改 PATH 或系统目录。
# 用法: ./scripts/install.sh [--install|--uninstall]
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MODE="${1:---install}"

case "$MODE" in
  --install|install|"") MODE="install" ;;
  --uninstall|uninstall) MODE="uninstall" ;;
  -h|--help|help)
    echo "用法: $0 [--install|--uninstall]"
    echo "仅管理 skill 目录软链；不会安装任何文件到 ~/.local/bin 或 PATH。"
    exit 0
    ;;
  *)
    echo "未知参数: $MODE" >&2
    echo "用法: $0 [--install|--uninstall]" >&2
    exit 2
    ;;
esac

chmod +x "$ROOT/bin/wechat-filehelper.mjs" "$ROOT/wechat-filehelper" 2>/dev/null || true

CUSTOM_SKILL_DIR="${WECHAT_FILEHELPER_SKILL_DIR:-}"
TARGETS=()
if [ -n "$CUSTOM_SKILL_DIR" ]; then
  TARGETS+=("$CUSTOM_SKILL_DIR")
else
  TARGETS+=(
    "$HOME/.agents/skills/wechat-filehelper"
    "$HOME/.config/opencode/skills/wechat-filehelper"
  )
fi

if [ "$MODE" = "install" ]; then
  for target in "${TARGETS[@]}"; do
    if [ -L "$target" ]; then
      current="$(readlink "$target" 2>/dev/null || true)"
      if [ "$current" != "$ROOT" ]; then
        echo "跳过: $target 已是指向其他位置的软链 ($current)" >&2
        continue
      fi
    elif [ -e "$target" ]; then
      echo "跳过: $target 已存在且不是软链，请先自行确认后移除" >&2
      continue
    fi
    mkdir -p "$(dirname "$target")"
    ln -sfn "$ROOT" "$target"
    echo "Skill: $target -> $ROOT"
  done
  echo
  echo "未安装到 ~/.local/bin。直接运行:"
  echo "  $ROOT/wechat-filehelper login"
  echo
  echo "卸载 skill 软链: $0 --uninstall"
  exit 0
fi

# uninstall: 只删除明确指向本仓库的软链，不删除普通文件/目录
for target in "${TARGETS[@]}"; do
  if [ -L "$target" ]; then
    current="$(readlink "$target" 2>/dev/null || true)"
    if [ "$current" = "$ROOT" ]; then
      rm "$target"
      echo "已移除: $target"
    else
      echo "跳过: $target 指向其他位置 ($current)" >&2
    fi
  elif [ -e "$target" ]; then
    echo "跳过: $target 不是软链，未删除" >&2
  else
    echo "无需处理: $target 不存在"
  fi
done

# 如曾用旧版脚本安装过 ~/.local/bin 软链，仅当它指向本仓库时清理
legacy="$HOME/.local/bin/wechat-filehelper"
if [ -L "$legacy" ]; then
  legacy_dest="$(readlink "$legacy" 2>/dev/null || true)"
  if [ "$legacy_dest" = "$ROOT/bin/wechat-filehelper.mjs" ]; then
    rm "$legacy"
    echo "已移除旧版 CLI 软链: $legacy"
  else
    echo "跳过: $legacy 指向其他位置 ($legacy_dest)" >&2
  fi
fi
