#!/usr/bin/env bash
# 打包上传包：合规扫描 dist/ → 重新生成 tool.zip
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/dist"

bad=0
check() { if grep -rnE "$2" --include='*.js' --include='*.html' . ; then echo "✗ $1"; bad=1; fi; }
check '禁止 eval / new Function'        '\beval\s*\(|new Function\s*\('
check '禁止 WebAssembly / iframe'        'WebAssembly|<iframe'
check '禁止外部网络请求'                 'https?://|fetch\(|XMLHttpRequest|WebSocket'
check '禁止行内事件'                     '<[^>]+ on[a-z]+='
check '禁止内联脚本'                     '<script(>| [^>]*>)[^<]+'
[ "$bad" = 0 ] || { echo "合规扫描未通过，未打包"; exit 1; }

rm -f "$ROOT/tool.zip"
zip -rqX "$ROOT/tool.zip" . -x '.*' -x '*/.*'
echo "✓ 已生成 tool.zip：$(unzip -l "$ROOT/tool.zip" | tail -1 | awk '{print $2" 个文件，解压后 "$1" 字节"}')，压缩后 $(wc -c < "$ROOT/tool.zip" | tr -d ' ') 字节"
