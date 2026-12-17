#!/usr/bin/env bash
# 无头 Chrome 跑回归测试：起本地静态服务器 → 打开 test/regress.html → 读取结果
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${PORT:-8765}"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
[ -x "$CHROME" ] || CHROME="$(command -v google-chrome || command -v chromium || true)"
[ -n "$CHROME" ] || { echo "找不到 Chrome，可设置 CHROME=/path/to/chrome"; exit 2; }

python3 -m http.server "$PORT" --bind 127.0.0.1 --directory "$ROOT" >/dev/null 2>&1 &
SRV=$!
PROFILE="$(mktemp -d)"
trap 'rc=$?; kill $SRV 2>/dev/null; wait $SRV 2>/dev/null || true; rm -rf "$PROFILE"; exit $rc' EXIT
for _ in $(seq 1 50); do curl -s -o /dev/null "http://127.0.0.1:$PORT/" && break; sleep 0.1; done

DOM="$("$CHROME" --headless=new --disable-gpu --no-first-run --user-data-dir="$PROFILE" \
  --virtual-time-budget=600000 --timeout=600000 --dump-dom \
  "http://localhost:$PORT/test/regress.html" 2>/dev/null)"

python3 - "$DOM" <<'PY'
import html, re, sys
d = sys.argv[1]
t = re.search(r'<title>(.*?)</title>', d, re.S)
r = re.search(r'<pre id="result"[^>]*>(.*?)</pre>', d, re.S)
print(html.unescape(r.group(1)) if r else '没有拿到结果')
sys.exit(0 if t and t.group(1).startswith('PASS') else 1)
PY
