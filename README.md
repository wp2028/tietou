# 铁头小虎

原创像素风横版闯关小游戏（小红书小工具）。原生 JS + Canvas，无依赖、无构建步骤；画面和音乐全部由程序实时生成。

## 目录

```
dist/            发布源码（即上传包内容）
  index.html     入口，按顺序 defer 加载下列脚本
  style.css      外壳、虚拟手柄、横竖屏布局
  js/boot.js     启动保护：脚本出错或 9 秒未启动时提示“重新载入”
  js/art.js      像素图绘制（ART）
  js/art2.js     更多精灵与背景
  js/audio.js    WebAudio 实时合成音乐与音效（SND）
  js/levels.js   关卡数据：胡同口、防空洞、屋顶、古庙及二周目（LV、瓦片常量 T）
  js/game.js     核心：状态机、物理、敌人、计分、流程（GAME.step / GAME.render）
  js/main.js     主循环、键盘/触屏/手柄输入、存档、平台能力适配
listing/         上架材料：封面、图标、上架信息.md
test/            本地测试（不进上传包）
scripts/         测试与打包脚本
tool.zip         上传包（由 scripts/pack.sh 从 dist/ 生成）
```

## 本地运行

```bash
python3 -m http.server 8765
```

- 普通浏览器：<http://localhost:8765/dist/>
- 模拟小红书容器（存档、胶囊避让、发笔记等）：<http://localhost:8765/test/mock.html>

键盘：方向键 / WASD 移动，Z 或空格 跳（A），X 或 Shift 跑/扔（B），Enter 开始，C 选择。

## 测试

```bash
./scripts/test.sh
```

脚本会启动本地服务器，用无头 Chrome 打开 `test/regress.html`，运行 36 项回归检查（包括 15 万帧随机输入），全部通过时退出码为 0。
也可以直接在浏览器里打开 <http://localhost:8765/test/regress.html>，结果会显示在右上角。

| 文件 | 作用 |
| --- | --- |
| `test/xhs-mock.js` | 模拟 `window.xhs.miniTool` 容器 API |
| `test/harness.js` | 接管 rAF，提供逐帧驱动 `TT.*` 与关卡总览 `OV.show()` |
| `test/regress.js` | 回归用例 `REGRESS()` |
| `test/regress-runner.js` | 等游戏启动后加载上面两个文件并运行 |
| `test/save_server.py` | 把页面生成的 PNG 保存到 `listing/`（制作封面用，监听 8766，只接受来自 localhost:8765 的请求） |

可以设置环境变量 `PORT`（默认 8765）和 `CHROME`（Chrome 可执行文件路径）。

## 打包上传

```bash
./scripts/pack.sh
```

脚本先对 `dist/` 做合规扫描（eval / new Function、WebAssembly、iframe、外部网络请求、行内事件、内联脚本），通过后重新生成 `tool.zip`。**修改 `dist/` 后记得重新打包**，再按 `listing/上架信息.md` 上传。

## 兼容性约定

- 脚本保持 ES2017 语法（对应 Chrome / WebView 61）
- CSS 不使用 gap、clamp、:has、aspect-ratio 等新特性
- 平台能力全部按客户端版本检测，不支持时自动降级
