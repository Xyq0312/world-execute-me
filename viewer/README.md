# viewer/ — LOCAL CINEMA

`world.execute(me);` 的本地影院页：打开就能看 v10 全片（或在线流 Release 成片），带章节、胶片带、运行/下载说明。

```
npm run view     # → http://127.0.0.1:4173/  (302 → /viewer/)   ← 本页
npm run fetch    # 下载 406.7 MB 成片 → film/film.mp4（可选，离线用）
```

也可由任意静态服务器以仓库根为 web root 提供（`/viewer/` 为页面路径）；GitHub Pages 上即 `https://xyq0312.github.io/world-execute-me/`。

## 文件

| 文件 | 说明 |
|---|---|
| `index.html` | 页面结构：hero + 播放器 + 17 章节 + 介绍/关键数据 + 胶片带 + 运行/下载 + 版权页脚 |
| `viewer.css` | 全部样式（片子的同一套色板与字体；无外部 CDN；含 1440×900 / 390×844 响应式与 `prefers-reduced-motion` 降级） |
| `viewer.js` | 播放器逻辑：片源探测与回退、进度/音量/静音/全屏、章节高亮与跳转、键盘、联系表放大、复制命令、Media Session |
| `favicon.svg` | `● >_` 提示符图标 |
| `poster.jpg` / `contact.jpg` | 首屏海报（终帧）与全片联系表（354 帧） |

字体来自 `../src/fonts/*.ttf`（Instrument Serif / IBM Plex Mono / Inter），不引任何 CDN、字体服务或跟踪脚本。

## 片源：本地优先 → Release 在线流

1. **本地**：`/film.mp4`（`npm run view` 从 `film/film.mp4` 以 Range 200/206 流式提供；`npm run fetch` 负责下载）。
   - 在 `npm run view` 的服务器下先问 `/health`（`film.exists`），避免无意义的 404；
   - 其他静态服务器（如 `python -m http.server`）则依次探测 `/film.mp4`、`../film/film.mp4`、`../film.mp4`；
   - GitHub Pages 不会带 `film/*.mp4`（`.gitignore`）→ 直接走在线流。
2. **在线回退**：未找到本地成片时，`<video>` 直接播 GitHub Release 资产
   `https://github.com/Xyq0312/world-execute-me/releases/download/v10.0/world.execute.me._v10_full_213s_1080p30.mp4`
   （Release 页面：`https://github.com/Xyq0312/world-execute-me/releases/tag/v10.0`）。
3. **两者都失败**：画面内显示 `NO SIGNAL / 未找到成片`，给出 `npm run fetch` 三步提示 + RETRY + Release 链接；来源行同步变红。

来源状态会实时显示：`● LOCAL · film.mp4` / `○ ONLINE · RELEASE` / `✕ NO SIGNAL`，以及
`正在播放：本地 film.mp4（…）· 可离线` / `未找到本地成片 → GitHub Release 在线流（下载后可离线）`。

## 操作

- 播放/暂停：`PLAY FILM`（hero 或画面中央）、底部 ▶/⏸、点击画面、`Space`（焦点不在按钮/输入框时）。
- 进度：拖动或点击进度条；章节刻度（16 个）随进度点亮。`←` / `→` ±5 s，`Home` / `End` 首尾。
- 音量：滑杆、静音按钮、`M`。全屏：按钮或 `F`（`#screen` 整块全屏：画面 + 控制条）。
- 章节：列表（桌面）/ 横向滚动 chips（手机）点击跳转并高亮当前段；播放中自动跟随。`#chNow` 显示 `◆ 13 · ONLY EXECUTION` 之类当前章节。
- 胶片带：滚动查看；点击或回车打开 `<dialog>` 放大（Esc / 点击遮罩关闭）。
- 终端块：`COPY ALL` / `COPY CLONE`（剪贴板 + toast 反馈）。

## 无障碍 / 性能

- 语义化 `header/main/section/footer`、`h1→h2→h3`、按钮均有文字或 `aria-label`、当前章节 `aria-current="true"`、进度/音量 `aria-valuetext`、来源行 `aria-live="polite"`、错误面板 `role="alert"`、skip link、`:focus-visible` 绿色描边；键盘可完成播放/章节/放大/复制。
- 无自动播放；`prefers-reduced-motion: reduce` 下关闭平滑滚动、光标闪烁与过渡。
- 无第三方请求（仅本地资源；在线流时才会访问 `github.com` / `release-assets.githubusercontent.com`）。页面在本地成片时完全离线可用。
- 章节跳转时会顺带把画面滚回视野（若画面不在视口内）；桌面/手机一致。

## 备注

- 章节时间以成片为准：`0, 15.09, 29.86, 44.37, 51.58, 60, 74.12, 88.82, 103.64, 111.03, 118.52, 125.86, 147.62, 162.76, 177.46, 205.96, 207.18`，总长 `213.4 s / 6402 帧 / 30 fps`。
- 页面上显示的 `T+ mm:ss.mmm` / `FR nnnn / 6402` 与片子 chrome 的读数口径一致（`T+` 取当前时间、`FR` 取 `floor(t·30)`）。
- 视频只做播放，不改画面内已有的大字；本页文字都在播放器 UI 与页面内容区，不叠在画面上。
