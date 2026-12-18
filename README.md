# world.execute(me);

### Mili — *world.execute(me);* · fan-made procedural 3D film

**0:00 → 3:33.4 · 1920×1080 · 30 fps · 6402 frames · one unbroken render.**

一首歌，一整个被造出来、又一件件收回去的世界。

这不是 MV 剪辑，也不是素材拼贴：整部片由一套可复现的程序化 3D 源码逐帧渲染——点、线、隐函数心形、晶格、时间门、巨眼法庭、12 座处决门、血月与红笼、倒流的七个世界——全部是代码算出来的；从 *Switch on the power line* 到最后一帧 *And begin again.*，**0–213.4 s 是一次连续渲染**。

> **Fan-made / 非官方作品。** 原曲与演唱：**Mili — *world.execute(me);***；本片为粉丝二创视觉，与 Mili 及权利方无关联、未获背书。代码以 MIT 开源；音频、成片与角色/歌曲相关素材仅作粉丝作品，版权归原权利方；如权利人要求将下架。

![world.execute(me); — v10 终帧：Switch on the power line. / And begin again.](docs/media/poster.jpg)

---

## 直接看 / Watch

> **▶ 在线影院（无需 clone、手机也能看）**：[**xyq0312.github.io/world-execute-me**](https://xyq0312.github.io/world-execute-me/) — GitHub Pages 上的本地影院页，直接在线流 Release 成片（含章节/进度/全屏/下载）；打开就是页面，不用装任何东西。离线/本地版见下表。


| 方式 | 适合 | 怎么做 |
|---|---|---|
| **⓪ 在线影院（GitHub Pages）** | 最快，手机/别人直接打开链接 | [**xyq0312.github.io/world-execute-me**](https://xyq0312.github.io/world-execute-me/) — 页面内直接流 Release 成片 |
| **① GitHub Release 成片** | 下载到本地 | [**打开 Release v10.0**](https://github.com/Xyq0312/world-execute-me/releases/tag/v10.0) → 下载 `world.execute.me._v10_full_213s_1080p30.mp4`（Release 资产名把空格/括号规整为点；406.7 MiB，213.4 s，1080p30，H.264/AAC，faststart） |
| **② 本地影院（推荐 clone 后）** | 想离线看、看起来像一个小影院 | `npm install` → `npm run view`（未下载成片时会直接在线流 Release；`npm run fetch` 可存到本地离线看） |
| **③ 源码实时渲染器** | 不下载 400 MB 也想“直接看”，想拖时间轴 | `npm install` → `npm run studio` → 浏览器里**实时运行整部片的源码**（不是放视频），可播放/暂停/拖动/章节跳转；需要一次点击启用声音 |
| **④ 重新渲染 MP4** | 想改参数/重出片 | `npm run render`（默认整片 6402 帧 → `out/…mp4`；约 10–15 分钟，2 workers；先看 [依赖](#重新渲染-mp4--render)） |
| **⑤ 只看图** | 快速浏览 | [全片联系表（354 帧）](docs/media/contact_sheet.jpg) · [QA](docs/QA_v10.md) |

**要求**：Node.js ≥ 20（建议 22/24）+ npm；一个现代浏览器（Chrome / Edge / Firefox / Safari）；实时渲染器与播放器不需要 GPU；重新渲染需要 Playwright（Chromium 或本机 Edge/Chrome）与 ffmpeg（`ffmpeg-static` 会随 `npm install` 安装）。

### 一键脚本（Windows / macOS / Linux）

装好 Node 后，在仓库目录直接双击或运行：

- `view.bat` / `view.command` / `view.sh` —— 本地影院（首次会自动 `npm install`；未下载成片时在线流 Release）
- `studio.bat` / `studio.command` / `studio.sh` —— 源码实时渲染器（真正的程序化实时画面）
- `render.bat` / `render.sh` —— 重新渲染整片 MP4（见下文依赖）

> 也可以手动：`npm install` → `npm run view` / `npm run studio` / `npm run fetch` / `npm run render`。
> 端口：本地影院 `4173`（被占则 +1），实时渲染器 `4174`（被占则 +1）；不会碰其他服务。

---

## 片子是什么 / What is this

**v10 全片 = 213.4 s / 6402 帧**：0–90 s 的生成、变形与相爱；90–211.9 s 的 v9 重构；片尾再 **延长 1.5 s** 的终帧停留（211.9–213.4，让观众反应一下）。全片单次连续渲染，音频是连续母带 + 1.5 s 静音。

按影片 HUD 的实际章节（`STATE 00–04` + `STATE 08–19`，共 17 章）的一次旅程：

| 时间 | 状态 | 画面 |
|---|---|---|
| 0:00–0:15 | 00 BOOT / OBJECT CREATION | 电源线、BUS、seed、riser、测地球与第一个世界 |
| 0:15–0:30 | 01 WORLD / SIMULATION | 世界球、轨道、线与点 |
| 0:30–0:44 | 02 GEOMETRY / TANGENTS | 点集、圆、正弦波、渐近线、极限 |
| 0:44–0:52 | 03 CURRENT / SWITCH | 开关电流、AC/DC、盲视、晕眩 |
| 0:52–1:00 | 04 UNION / DEEP | 八门时间走廊、A.D.→B.C.、深度 |
| 1:00–1:14 | 08 STIMULATION | 刺激、满足、快乐、EXECUTION、TRAPPED AH |
| 1:14–1:29 | 09 INSTANCE / ORGANIC FORMS | 茄子、猫、养分、抗氧化、ENJOYMENT |
| 1:29–1:44 | 10 SWITCH / TRANCE | F→M、WHATEVER、AM/PM、SWITCH ROLE、S→M、ENTER、TRANCE |
| 1:44–1:51 | 11 VIBRATION / COMPLETION | 两体共振、驻波、合球、COMPLETION |
| 1:51–1:59 | 12 ISOLATION / LEFT BEHIND | 六次 `left` = 六次 PING：38ms→0.124→0.389→1.24→3.9(LOSS)→9.6(TIMEOUT)→LINK DOWN |
| 1:59–2:06 | 13 FRAGMENTS / DISHEARTENED | 64 瓦片环→扫描删除→裂心→(1190,216) 红眼缝过渡 |
| 2:06–2:28 | 14 ILLEGAL ARGUMENTS / EXCEPTION | GOD 巨眼/天冠/巨秤/12 高门法庭；Challenging God → ILLEGAL → APPEAL: DENIED → 12 槽 ARMING → T−03→T−00 |
| 2:28–2:43 | 15 EXECUTION / COUNT TO SIX | **同一法庭**里 12 发处决（Rounds 01–12，红白束+白楔刃+冲击环）→ 六语 EIN/DOS/TROIS/NE/FEM/LIU → 13/13 红印 |
| 2:43–2:57 | 16 EXECUTION / ONLY EXECUTION | 12 个蓝 YOU 副本被天罚处决 → 只剩你 01/01 → YOU BACK → ME 绿色操控线驱动巨刃 → 红笼 TRAPPED AH |
| 2:57–3:26 | 17 LOVE / PROOF OF FEELING | 隐函数心形→鼓胀 3D 心→代数表达式→Q.E.D.→proof of feeling→trapped in love |
| 3:26–3:27 | 18 EXECUTION / END OF LINE | 206.000 最后一次 `EXECUTION`：巨刃斩 seed/断 riser → TIME HELD 00.00 → release |
| 3:27–3:33.4 | 19 PROCESS TERMINATED / HOLD（ENDING SUMMARY / REWIND） | 192.62–203.6 在纯伴奏里万物倒流（LOVE→FRAGMENTS→ISOLATION→SWITCH→DIMENSION→WORLD→ORIGIN→白线→seed）→ 203.6 起势 → 206.000 斩击 → 207.18–211.9 片尾总结（7 行账本/EXECUTION COMPLETE/prompt/`Switch on the power line.`/`And begin again.`）→ **211.9–213.4 终帧多停 1.5 s**（光标闪/微呼吸/余烬，不淡黑） |

> 注：上表按影片 HUD 的真实章节编号整理：00–04 是前奏五幕（原 v6 幕名/编号与 v2 HUD 略有差异，以 v2 HUD 为准），08–19 是后十二段；HUD 编号没有 05–07。完整逐段设计/QA 见 [docs/QA_v10.md](docs/QA_v10.md)。

---

## 本地影院 / `npm run view`

```bash
npm install        # 只装播放器不需要浏览器驱动；npm install 会把 playwright/ffmpeg-static 也装好（供 render 用）
npm run view       # 起本地播放器（默认 http://127.0.0.1:4173），自动打开浏览器
```

- 播放器会先找本地 `/film.mp4`（由 `npm run fetch` 下载）；**没有本地成片时自动回退到 GitHub Release 在线流**（需要联网）。
- 想离线看：`npm run fetch`（下载 406.7 MiB 到 `film/film.mp4`，SHA-256 校验 `8aca5cfb…ea100f`），之后断网也能看。Release 资产实际文件名为 `world.execute.me._v10_full_213s_1080p30.mp4`（GitHub 会把空格/括号替换为点）；本地保存统一叫 `film/film.mp4`。
- 功能：播放/暂停、拖动进度、章节跳转、音量/静音、全屏；键盘 `Space` 播放/暂停、`←/→` ±5 s、`F` 全屏、`M` 静音。
- 也可以直接把 Release 的 MP4 下载下来用任意播放器看；或直接打开 Release 页面。

> 不想用本地服务器？也可以直接双击 `viewer/index.html` 看页面，但成片路径/章节联动以 `npm run view` 为准（浏览器对 `file://` 的视频/字体加载有限制；本地服务器最稳）。

---

## 源码实时渲染器 / `npm run studio`

```bash
npm install
npm run studio     # 起 http://127.0.0.1:4174 ，打开 /studio.html?preview=1&play=1
```

**这不是“播放视频”**：浏览器实时执行 `src/js/` 的全部程序化 3D 代码（Canvas 2D 逐帧 + 后处理 + chrome + story），音频由 `src/audio/master_v10_full.m4a` 同步；可以播放/暂停/拖动到任意时间（例如 150.86 s 的 P4 处决、206.4 s 的 TIME HELD、211.8 s 的终帧）与章节跳转。

- 首次进入有 **PLAY LIVE** 覆盖层：浏览器音频策略要求一次点击；点一下即可带声播放。
- 想直接看 `stage_v2.html?preview=1` 也可以（同一引擎的裸预览页）；`studio.html` 是它的影院式外壳。
- 实时渲染对 CPU 有要求（全屏 1920×1080 程序化绘制）；笔记本上如果不够流畅，用 `npm run view` 看预渲染成片，或 `npm run render` 离线出片。

---

## 重新渲染 MP4 / `render`

```bash
npm install
npx playwright install chromium     # 或 npm run setup:browser；本机已有 Edge/Chrome 时可跳过
npm run render                      # 默认整片 0–6402 帧 → out/world.execute(me)_v10_full_213s_1080p30.mp4
```

- 依赖：`playwright`（Chromium；也会尝试本机 `msedge`/`chrome`）、`ffmpeg-static`（`npm install` 自动装；也可 `FFMPEG_PATH` 指定/用 PATH 的 ffmpeg）、Node ≥ 20。
- 与发布成片同参数：1920×1080 / 30 fps / H.264 High@4.2 / `slow` / CRF 15 / AAC 320 kbps / faststart / 6402 帧 / 213.4 s。
- 常用参数：

```bash
node renderer/render.mjs --start 2700 --end 2706 --workers 1 --out out/_smoke.mp4   # 0.2 s 小样（音频自动从 90.0 s 切）
node renderer/render.mjs --workers 2                                               # 整片
node renderer/render.mjs --start 0 --end 900 --no-encode                            # 只渲帧（out/frames）
node renderer/render.mjs --encode-only --out out/film.mp4                           # 用已有帧编码
```

  `--workers N`（默认 2）、`--crf 15`、`--out <path>`、`--keep-frames`（默认出片后清帧；整片临时帧约 19 GB）、`--step 1`、`--no-encode`、`--encode-only`。完整说明/排错见 [docs/TOOLS.md](docs/TOOLS.md)。
- 耗时参考（2 workers，本机）：整片约 10–15 分钟（v6 0–90 段较慢、后段更重）；输出约 406.7 MiB。
- 渲染是**确定性**的：同一 t 输出同一帧；`0–90` 与 `90–213.4` 是同一连续 `renderAt` 流程，不存在拼接。

---

## 技术一览 / How it works

- **引擎**：纯 Canvas 2D（`src/js/lib.js`、`post.js`、`engine3d.js`、`neural.js`、`forms.js`、`world.js`、`boot.js`…）+ 自有 3D 投影/深度排序/线框/粒子/glow/软阴影/后处理；**无 WebGL、无外部图形库、无运行期网络**。
- **结构**：`src/js/v2/index.js` 按时间分派 `boot / current / union / geometry / stim / forms / switch / vibration / isolation / fragments / illegal + trialArena / execution / onlyexec / loveA / loveB / finale`；`chrome.js`（HUD/时间码/进度/幕刻度）、`story.js`（inner voice）、`after/cues.js`（**唯一时间/歌词/能量源**，由 `source/analysis/` 的对齐脚本生成）。
- **确定性**：固定种子；无 `Math.random` / `Date.now` / 计时器 / 网络；Playwright 逐帧 `renderAt(t)` + 截图；ffmpeg 编码。
- **v10 的「延长」**：`finale.js` `T_END=213.40`；`alive` 门控让 ≤211.88 与 v9 逐帧一致，211.9 后只加微呼吸/光标/余烬；`story.js` 末句、`chrome.js`（FULL_DURATION=213.4 / FULL_FRAMES=6402）、`after/cues.js`（DURATION/FRAMES）同步；音频 = 完整母带 + 1.5 s 静音。
- **v10 的「合成全片」**：`0–6401` 帧单次连续渲染（0–90 由冻结的 v6/v7 模块重渲；90–213.4 为 v9+延长）；**不是两段视频硬拼**；0–90 唯一可见变化是 HUD 的总时长/帧数（`213.400 s` / `6402`）。
- **QA**：6402 帧 signalstats；122 行歌词首现延迟 3.3–33.3 ms（**0 行 >1 帧**）；|ΔY| mean 0.31 / max 17.35 @29.87（0–90 既有 cut）；延长段 |ΔY| ≤0.21；音频 r 0.999503 / lag 0；faststart；解码 0 错；90.0 处 89.97→90.00 dRGB 0.00；暗部行纹检查通过。详见 [docs/QA_v10.md](docs/QA_v10.md)。
- **成片指纹**：`426,452,495 B`（406.7 MiB）· MD5 `B3761B10B49E47F8E460247EB9112194` · SHA-256 `8aca5cfbc4149f95c5d4fc59cc55832af25d75a669ff5a1c738d2dc049ea100f` · 213.400 s / 6402 帧。

### 仓库结构

```
.
├─ src/                     # 影片本体（完整可运行源码）
│  ├─ js/v2/                # 20 个 STATE 的渲染模块 + main/index/story/chrome
│  ├─ js/after/             # cues（时间/歌词/能量）、common、旧版辅助
│  ├─ js/*.js               # lib / post / engine3d / world / boot / forms …
│  ├─ fonts/                # Instrument Serif / Bodoni Moda / IBM Plex Mono / Inter (+ OFL)
│  ├─ audio/                # master_v10_full.m4a（213.4 s, AAC 320k；成片音轨母带压缩）
│  ├─ stage_v2.html         # 渲染/裸预览页（?render=1 / ?preview=1）
│  └─ studio.html           # 源码实时渲染器（npm run studio）
├─ viewer/                  # 本地影院页（npm run view）
├─ renderer/render.mjs      # 本地渲染器 CLI（npm run render）
├─ tools/                   # view / fetch / studio 服务器与下载器
├─ docs/                    # QA、TOOLS、截图/联系表
├─ source/                  # 分析/对齐脚本、旧渲染脚本、QA 脚本（可复现 cues 与 QA）
├─ view.bat|.sh|.command …  # 一键启动脚本
├─ package.json / package-lock.json
├─ LICENSE                  # MIT（代码）
└─ NOTICE.md                # 第三方素材/版权说明
```

**整个项目代码**：影片引擎 `src/js/**`（约 2 MB / 30+ 模块）、渲染/服务器 `renderer/`、`tools/`、`viewer/`、`src/stage_v2.html`、`src/studio.html`；歌词对齐/节拍/能量分析脚本与数据在 `source/analysis/`；质量检查脚本与报告在 `source/qa/`、`docs/QA_v10.md`；历史渲染脚本在 `source/legacy_render/`。原始 FLAC、分离人声、逐帧 PNG、历史成片、审核静帧、中间缓存等**不在仓库**（体积/版权原因；成片在 Release，原始音源请自备）。

---

## 版本

| 版本 | 内容 |
|---|---|
| v1–v6 | 从程序化几何/世界/形态到 90 s 初版；v6 = 90 s 定稿 |
| v7 | 全片 0–211.9 s（v6 0–90 + 3D 重建 90–211.9）；v7.1 修 101.6 闪切 |
| v8 | 按反馈重做 P1→P2、P3/P4/P7、P5 ONLY EXECUTION、P6 ping、片尾 REWIND |
| v9 | 去掉 GOD 眼下罩子、P4 拉远/字幕让位、P5 球前刀深度遮挡修复；倒流移到 192.56–206.0 伴奏段、206.000 斩击 + TIME HELD、207.18–211.9 片尾总结 |
| **v10** | **片尾延长 +1.5 s（211.9→213.4）+ 全片单次连续渲染（0–213.4 s / 6402 帧）+ GitHub 本地影院/实时渲染器/重新渲染** |

详细变更/数字见 [docs/QA_v10.md](docs/QA_v10.md)；工具用法见 [docs/TOOLS.md](docs/TOOLS.md)。

---

## 致谢与声明 / Credits & notice

- **Original song**: Mili — *world.execute(me);*（音乐、演唱、原歌词版权归 Mili / 其权利方）。本仓库不含原始 FLAC/分离音源；仅含为粉丝影片混音的成片音轨（`master_v10_full.m4a`，320 kbps AAC）与成片（Release）。
- **Fan narration / inner voice**: 本片 `story.js` 的内句为粉丝二创旁白，不是官方歌词；歌词显示以官方歌词为准（时间轴由 `source/analysis/` 对齐）。
- **Fonts**: Instrument Serif, Bodoni Moda, IBM Plex Mono, Inter — 各自 SIL Open Font License；见 `src/fonts/OFL.txt`。
- **Code**: MIT © 2026 Xyq0312（见 [LICENSE](LICENSE)）。MIT 仅覆盖代码；**音频、成片、歌词、字体及歌曲相关素材不在 MIT 授权范围内**，仅作非商业粉丝作品展示；如权利人要求，将立即下架。
- 本片与 Mili、其厂牌/版权方无任何关联、未获背书；不用于商业用途。

*If you are a rights holder and want this fan work removed, please open an issue or contact the repository owner; it will be taken down promptly.*

---

**v10.0 · 2026-12-18 · 213.4 s / 6402 frames · 406.7 MiB · [Release](https://github.com/Xyq0312/world-execute-me/releases/tag/v10.0) · [Source](https://github.com/Xyq0312/world-execute-me)**
