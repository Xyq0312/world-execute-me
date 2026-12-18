# v2 — VOLUMETRIC REBUILD · 制作手册 / Art direction & engine guide

> **v10 全片（0–213.4 s）**：片尾终帧延长 +1.5 s（211.9→213.4；seed/dome 微呼吸、尘埃/余烬慢漂、prompt 光标闪、LOOP 00/BEGIN AGAIN 轻脉冲；不淡黑、无新文案）；story/chrome/cues 改 213.4/6402；音频 = master_full 0–211.9 + 1.5 s 静音 = 213.4；全片 0–6401 单次连续渲染（0–90 同源重渲 + 90–213.4 + 延长；90.0 无拼接缝）。成片 `world.execute(me)_v10_full_213s_1080p30.mp4`（213.4 s / 6402 帧 / 406.7 MiB）；详见 `world.execute(me)_v10_full_213s_QA.md`。

> **v9 修复轮（只后 90 s）**：按用户新反馈去掉 p1 眼下巨大罩子（`trialArena.js` `drawGiant` 删 hood/robe/folds/sleeves/collar，保留 GOD 眼+天冠/光冕并加下层环/眼下 god-rays），重排眼↔处决装置；P4 起镜头拉远（r 12.8→15.4/f 1250→1460/轻侧移，dock≈(1130,505)、12 塔 x750–1475、前门当门框不挡 dock），取消 P4 底部巨带、左 `EXECUTION` 88–100px、动作安全区 x900–1600/y230–985 无 2D 文字；每发加粗红白束+白楔刃下劈+slash+双冲击环+碎屑+控红 wash，塔加粗加红/被击塔亮红。② P5 只修显示：`onlyexec.js` 删 `skipNear`，`drawBlades` 按 ME 球心真实深度分 back/front 两层（12 刀全画、前后自然遮挡无 pop）。③ 结尾重构：`loveB.js` 192.62–203.60 伴奏段倒流（LOVE→FRAGMENTS→ISOLATION→SWITCH→DIMENSION→WORLD→ORIGIN→白线→seed/riser）+ 203.60–205.96 FINAL STRIKE 起势（T−03→T−00、FINAL STRIKE→COMMIT，无 EXECUTION 早出）；`finale.js` 205.96–207.18 206.000 斩击 seed/断 riser + 206.08–206.90 TIME HELD + release；207.18–211.90 ENDING SUMMARY（线愈/种亮/dome 058%、WORLDS RETURNED 0k/07 + 7 行账本 + 00 ORIGIN、EXECUTION COMPLETE、prompt、`Switch on the power line.`、`And begin again.`）；`story.js` 末段 10 句。v9 只重渲后 90 s（`world.execute(me)_v9_after90_1080p30.mp4`）；0–90 与 loveA 177.46–192.62 不动；详见 `world.execute(me)_v9_after90_QA.md`。


> **v8 修订轮（只后 90 s）**：按用户 7 条反馈重做 90–211.9（0–90 不变）：`fragments.js` 125.62–125.86 裂心→(1190,216) 红眼缝 → `illegal.js` 接住睁大成巨眼；`trialArena.js`（新）+ `illegal.js` + `execution.js` 把 125.86–162.76 统一成 **3D 最高法庭→同场景 12 发处决→六语六门→13/13 红印**（取消独立轮盘；P3 更宏大：巨眼/柱廊/12 高塔/巨秤/巨阵）；`onlyexec.js` 整段重做（12 个蓝 YOU 副本被天罚处决→唯一 YOU→YOU BACK→ME 操控巨刃→红笼 TRAPPED）；`isolation.js` 重做为 ping 悲剧（38ms→0.124→0.389→1.24→3.9 LOSS→9.6 TIMEOUT→LINK DOWN）；`finale.js` STATE 19 改为 REWIND/CALLBACK（terminal→万物倒流 8 世界→FIRST LINE 白线→白奇点→seed+riser+58% 测地球→`Switch on the power line.`+prompt+`And begin again.`）；`story.js` 末段与 P5 对齐。v8 只重渲后 90 s（`world.execute(me)_v8_after90_1080p30.mp4`）；完整 v7 全片保留；详见 `world.execute(me)_v8_after90_QA.md`。

> **范围更新（v7 最终 · 全片 0–211.900 s）**：v6 的 0–90 s 保留，**90–211.9 s 全部按同一 3D 语言重做**（不再回退 v1）：`switch.js` 扩到 103.64（F→M 翻面 / WHATEVER 线框轮播 / AM–PM 浑天日晷 / SWITCH ROLE / S–M 天平 / 12 叶虹膜 ENTER / TRANCE 隧道；88.82–90.0 仍 v6 冻结；v7.1 只把 101.56–101.75 ENTER→TRANCE 的 bloom 化入隧道，消除单帧 dY 31.9）；`vibration.js`（两体共振/驻波/频谱墙→相位锁定→合球→COMPLETION→YOU 离开；v7.1 两体/波 BIG 1.10+前景 bokeh）；`isolation.js`（六次离开/空位/LOOKUP not found→ISOLATION）；`fragments.js`（64 玻璃瓦片环→扫描删除 38/64→26 片残裂心/缺口 YOU→DISHEARTENED）；`illegal.js`（GOD 巨眼+天平、FALSE/try-catch、ILLEGAL ARGUMENTS、God is always true、APPEAL: DENIED 红印、12 处决槽 ARMING 00→12、T−03→T−00）；`execution.js`（十二门断头台轮盘 12 发×4 阶段→六语红门 EIN/DOS/TROIS/NE/FEM/LIU→13/13 印章）；`onlyexec.js`（红 ouroboros/12 token/红丝、YOU 回场→ONLY YOU REJECTED→TRAPPED AH 闭环）；`loveA.js`（隐函数心形曲线→鼓胀 3D 心→8 题 ?→✓→公式→轨道→笼困，177.46–192.62）+ `loveB.js`（证明账本→Q.E.D. 印章→暖金 romance→Execution pending 倒数→collapse，192.62–205.96）+ `finale.js`（LAST EXECUTION 206.0→PROCESS TERMINATED/HOLD 207.18–211.9 不淡黑）；`story.js` 补 90–211.9 inner voice；`index.js` 不再回退 v1。**并加回用户点名的 boot 开场“球心单根电线 + 测地球生成过程”**：riser 从 bus tap 弯到 nucleus/seed（1.06→1.48 生长，电流上爬，3.12→3.88 淡出），dome 自下而上 1.96→3.08（前沿亮环/火花/逐边点亮/seed 搏动），其余 boot v6 保持（网络晚现、无两条 feed、无红、15.09 handoff 不变；`boot.js` 88,346 B 21:03:07）。0–90 其余 = v6（current/union 全屏 dizzy + 8 门近正圆时间走廊；v6 的 53.4 拉伸已修）。`v6`/`v5` 保留历史；v7 是最新。

> **范围更新（v6 最终）**：在 v5 90 s 基础上按反馈重做 49.3–55.3，**不新增段落**。`current.js`：dizzy 放大到近全屏（外环 ~1100–1200px、中心 ~1040,502、ME/YOU ~80/70px），push/roll/spin/呼吸加大（roll≤0.29、spin 1.20、camZ 10.95→8），仍为 9 闭合环+2 菱形门+3 连续螺旋带+ghost 的干净漏斗；`union.js`：AD→BC 整段重写为 **8 个等距同轴同心圆门**（每门 外环+内环+64 均匀刻度+锚点；2 条平行导轨；年号 1–2 枚、4 位；右上年计数器；52.85 提速→53.55 俯冲→54.70 零点门/反演/绿琥珀→54.77 B.C.→55.26 落稳），**无交叉螺旋/散射线/短碎片**；51.45–51.98 与 dizzy 交叉淡化 + 环由椭圆 0.69 “站正”到 **0.94 近正圆**（并收紧 25%），环心/外环与 dizzy 对齐（<1px），文字交接无叠字（51.65 干净）。其余保持 v5：`boot.js`（网络 ~1.0 起、无 feed/riser 弯线；删爱心/红刃；p7 清遗留）、`geometry.js`（5×5×4 立体线框晶格；相机锁死）、`stim.js`（calm variety 8 慢机位；EXECUTION 红 scythe）、`forms.js`（非静态全息虎斑猫）；`lib.js` VIG 随机 dither + `--disable-accelerated-2d-canvas` 去条纹；post scan 0。**90–211.9 s 仍未重做**（v2/index.js 90 s 后回退 v1；v1 完整成片保留）。

> 目标：以用户最喜欢的 18.7 s 世界镜头（发光线框球 + 透视地形 + 移动相机 + 深墨/终端绿/冷蓝 HUD）为视觉锚点，把整片重构成 **一个贯穿始终的三维“执行舱”**。不是重做时间——**复用 final refined cues（`../after/cues.js`）、歌词、鼓点能量、整片 HUD、音频**；只重做画面与动效。

用户原话要点：**更多三维场景；画面衔接更顺畅；表现力更丰富；后续节奏更快（尤其 EXECUTION 不能只是台账格子）；修复冗余线段；动效更灵动；长段无歌词不要空等，要写表演；看到炫技。**

## 0. 不可妥协的底线

1. **歌词/关键词完整、准时、可读**：`LINES` / `CUE` / `SECTIONS` 原样使用（`./cues.js` 重新导出 = 最终精修时间轴）。每句每个词都要出现；句首/关键词不早于 cue；首字在 cue 后一帧内开始建立（ease-out）；不要改时间轴。
2. **HUD 由 `main.js` 统一绘制**（`./chrome.js`），场景**不要**自己画 HUD/时间尺/图例/top-left 身份。给 HUD 留出：顶部 0–95 px，底部 990–1080 px；左上 overline 在 y≈202；歌词列 x≈148–820；底部大字带 y≈748–990（若用 `bandKeyword`）。
3. **色彩**：深墨 `#050A08`、终端绿 `#8BF0AE`、冷蓝 `#8DB6F2`、暖白 `#F4F0E4`、琥珀 `#F2B45F`；红 `#FF6F5E`（`RED.main`）只允许在 ILLEGAL（125.86+）/ EXECUTION 语义段使用。无洋红/彩虹；无大面积白闪。
4. **确定性**：禁止 `Math.random()`、`Date.now()`、`performance.now()`、外部图片/视频/字体/网络请求。全部由 `t` 决定；hash 噪声用 `hash1`。
5. **性能**：单帧尽量 < 25 ms（1080p，Canvas2D）。每帧线条/粒子总数控制在 ~1500 条线段 + ~300 粒子内；避免每帧 new 大量大数组；不要用 `ctx.filter` / `shadowBlur`。
6. **清洁**：只改你拥有的文件；不要动 `engine3d.js / index.js / main.js / chrome.js / cues.js / _placeholder.js / ../after/* / ../world.js`。若引擎缺能力，自己写局部 helper 或消息 lead。
7. **冗余线段 = 禁止**：每一条线必须属于一个可读的结构（球体经纬、轨道、地面网格、波形、光刃、束缚环、刻度、引线、粒子轨迹）。不要“为了满”画随机椭圆/乱线/重复同心圆/无意义坐标轴/漂浮公式。宁可少而准、形体大而清晰，再用**光影、相机、运动、粒子**做丰富度。全屏最多 1 个主形体 + 1 个次级结构 + 1 组环境（地面/尘埃）+ 必要的少量读数。
8. **转场**：场景由 `index.js` 按时间硬切。每个模块在 `[start,end)` 内：
   - 开头 0–0.25 s 就要有运动/构图（不要黑屏或静止入场）；最好承接上一幕的形体/方向。
   - 结尾 0.15–0.35 s 主动收束（形体收拢/相机冲向中心/亮线划过/颜色转到下一幕基调），不要拖到硬切时静止或空场。
   - 利用 `energyAt(t)`、`pulseAt(t, ...)`、`ACCENTS_SORTED`（`k === 'kick' | 'snare' | 'vocal' | ...`）做真拍点；`CUE` 是硬点。看 `../after/cues.js` 的 `CUE`、`LINES`、`SECTIONS`。

## 1. 舞台 / 渲染

- `work\render\stage_v2.html` + `js/v2/main.js`：1920×1080 Canvas2D → 现有 `Post`（bloom 0.60 / grain / CA / scan / vignette）→ 编码输出。
- `chrome.js`：全曲 HUD；前 60 s 的 STATE 映射为 00 BOOT / 01 SIMULATION / 02 GEOMETRY / 03 CURRENT / 04 UNION；60+ 沿用 08–19。
- `index.js` 调度（硬边界）：
  - `0–15.09` boot（**新 3D 开场**）
  - `15.09–29.86` **保留现有 `../world.js`**（用户最爱的 18.7 s 世界；不改）
  - `29.86–44.37` geometry（新 3D）
  - `44.37–51.58` current（新 3D）
  - `51.58–60.00` union（新 3D）
  - `60.00–74.12` stim
  - `74.12–88.82` forms
  - `88.82–103.64` switch
  - `103.64–111.03` vibration
  - `111.03–118.52` loss
  - `118.52–125.86` fragments
  - `125.86–147.62` illegal
  - `147.62–162.76` execution
  - `162.76–177.46` aftermath
  - `177.46–205.96` love
  - `205.96–211.90` finale
- 每个模块导出约定函数（见各自 brief），签名 `(ctx, t)`，内部 `ctx.save()/restore()` 平衡，不改全局 ctx 状态（composite/alpha/lineDash 等每段恢复）。不要调用 `drawChromeFull`。

### 快速抽帧
```powershell
Set-Location 'C:\Users\Administrator\Desktop\项目\worldExecute（me）'
$env:OUT='work/review/v2/<your-name>'; $env:QUALITY='jpg'
node work\render\stills_v2.mjs 61.0 62.0 63.3 65.9 66.5 69.8 70.5 73.3
```
（一次 6–12 个时刻；脚本会打印 pageerror/console error。全片 211.9 s，抽帧只需要改时间不重跑任何分析。）想看运动感：在同一秒附近多抽 3–5 帧（如 `147.68 147.75 147.85 148.0 148.15`），或写临时脚本用 Playwright 连拍（不必须）。重资源任务请限制 2 并发、低优先级。

## 2. `engine3d.js` API（从 `./engine3d.js` 导入）

```js
import { orbitCam, makeCamera, shakeCam, V3, rotX, rotY, rotZ,
  line3, poly3, glowPoly3, glow3, mesh3, cube3, sphere3, ring3, torus3,
  grid3, ribbon3, dust3, burst3, plane3, label3, depthFade,
  W, H, COL, TAU, PI, clamp, lerp, smooth, rgba } from './engine3d.js';
```

- **相机**：`orbitCam({target:[0,0,0], r:8, azim:0.5, elev:0.25, f:1250, cx:1110, cy:470, roll:0, near:2.2, far:24})` → cam；`cam.project(P) -> [sx,sy,z] | null`。自己算相机位置用 `makeCamera({pos,target,f,cx,cy,roll})`。`shakeCam(cam, t, amp, seed)` 做冲击抖动。
- **线条**：`line3(ctx,cam,A,B,{color,alpha,width,fade,fogMin})`；`poly3(ctx,cam,pts,{color,alpha,width,closed,fade,fogMin,dash})`；`glowPoly3`（粗软底 + 亮芯，适合主轮廓/波形）；`mesh3(ctx,cam,verts,edges,opts)`。
- **形体**：
  - `sphere3(ctx,cam,center,r,{color,alpha,width,lat,lon,seg,ry,rx,tilt,halo,highlight,rimAlpha})`
  - `ring3(ctx,cam,{c,r,normal,spin,arc,color,alpha,width,ticks,tickLen,halo})`
  - `torus3(ctx,cam,{c,R,r,ry,rx,color,alpha,width,seg,tube})`
  - `cube3(ctx,cam,center,half,{color,alpha,width,fill,fillAlpha})`
  - `grid3(ctx,cam,{y,x0,x1,z0,z1,nx,nz,color,alpha,width,yFn})`（透视地面/起伏地形）
  - `ribbon3(ctx,cam,pts,width,{color,alpha,core,coreAlpha,fill})`（3D 中心线 → 屏幕空间辉光带；适合正弦/心形/轨道轨迹）
  - `plane3(ctx,cam,[4 corners],{fill,fillAlpha,stroke,strokeAlpha})`（半透明 3D 平面）
- **粒子/光**：`dust3(ctx,cam,t,{n,spread,center,color,alpha,size,drift,seed})`；`burst3(ctx,cam,origin,{n,radius,progress,color,alpha,size,seed,gravity})`（0→1 放射，适合命中/碎裂）；`glow3(ctx,cam,P,radius,color,alpha)`（3D 点辉光）。
- **标注**：`label3(ctx,cam,P,'TEXT',{dx,dy,color,alpha,size,align})` 少量使用（≤4 个/帧），给关键 3D 点做引线标签；不要堆参数表。
- **注意**：`poly3` 会按段做深度衰减；`cam.near` 之前自动裁剪；`f` 越大越“长焦”。`orbitCam` 默认 `cx=1110, cy=470` 适合右侧主形体；全幅构图用 `cx=960`。

### 2D 复用（从 `../after/common.js` 导入）
`base(ctx,t,{grid,warm,danger})`（画墨底 + 暗角 + 点阵；3D 场景建议 `grid:0.35–0.5`）、`overline(ctx,code,label,alpha,color,rightLabel)`（x=150,y=202）、`drawLyric(ctx,t,id,opts)` / `drawLyricGroup`、`bandKeyword(ctx,t,{...})`、`softGlow`、`lyricBacking`、`note`、`readoutRow`、`RED`、`kickPulse`。
如果自绘歌词，必须逐词用 `LINES[i].words[].start/end`、完整显示、不早于 cue；风格保持 Instrument Serif 斜体 + 少量彩色高亮 + 干净左边距。底部大字用 Bodoni Moda（`displayWord` 或 `bandKeyword`），不要和歌词/底部 HUD 重叠。优先直接调用 `drawLyric`（位置统一，省 QA）。
查看现有 v1 模块（`../after/*.js`、`../opening.js`、`../measure.js`、`../current.js`、`../union.js`、`../world.js`）只作**文本内容/歌词/读数/时间点参考**；**不要照搬其 2D 版式**。

## 3. 视觉语言（v2 的统一“炫技”配方）

- **一个连续的舱室**：深墨空间 + 透视地面/网格 + 中央发光“体”（球/晶体/环/心脏/笼/刃阵）。让“体”在整片里变形：world(球) → 几何(点云/环/波) → current(电弧/等离子球) → union(两体融合) → stim(双螺旋/脉冲体) → forms(全息标本) → switch(极性晶体/陀螺) → vibration(驻波弦) → loss(分离的环/蓝方块) → fragments(碎裂环/心) → illegal(审判眼/门) → execution(刃阵/核心) → aftermath(衔尾环/笼) → love(心形/笼) → finale(单环/核心)。
- **相机表演**：每拍都在动。慢镜头长 orbit / dolly-in / 推拉变焦；命中时短促 snap-zoom + shake + 冲击波；不要连续 ≥0.6 s 的静止画面。无歌词段（133.6–147.6、192.6–206.0、15.09–29.86 的 world 等）写“机械表演”：装配、旋转、扫描、裂解、装填、充能、脉冲、倒数；每一两秒换一个动作/机位。
- **3D 层次**：前景粒子/光晕、中景主体、远景网格/星尘；明暗对比与景深；可以半透明体积（`plane3`/多次描边/径向渐变）和加色 `lighter` 光效（必须 `save/restore`）。
- **动效词汇**：拉伸/挤压、环绕、螺旋、爆散、汇聚、切片、扫描线、相位波、连线电弧、轨道卫星、数字/文字抛入、快门式切镜、沿轨飞行、径向冲击波。每个 cue 至少一个明确动作，不是“换个颜色”。
- **文字**：歌词可读；大字可以 3D 透视/倾斜/放大/分层逐字进入（仍须清晰完整、不早于 cue、≤1 帧开始），并配 3D 光/粒子。读数尽量变成了 3D 物体旁的锚定标签（少量），而不是大表格。
- **节奏**：前 60s 逐句有轻快变化、每 2–4 句一个机位/形体小转折；60–88 有机/标本段相对明亮好奇；88–118 开关/振动/失去逐渐冷；118–125 碎片裂解；125–147 逐步蓄压、133.6 后提速；147–163 **最快最狠**；163–177 余波/闭环；177–206 爱/证明/尾奏（有呼吸但不停滞）；206–212 终局干净收束。
- **EXECUTION 特别要求**（147.62–162.76）：**绝不能是 3×4 表格**。建议：中央核心 + 12 把红/白刃或 12 道门沿轨道依次砸下/切过；每一发有独立机位/角度/冲击符号；红色冲击波 + 粒子爆裂 + 核心裂缝 + 相机震动；12 发之间镜头快速环绕/推近，不重复同一构图。六数词：六根语言碑/六个立方体在轨道上依次点亮（EIN/DOS/TROIS/NE/FEM/LIU）；第 13 发 = 六碑合一/核心坍缩/超新星红环。要有可读的 01/12…12/12 或环上刻度，但别用大表格。命中瞬间不能变成空白/噪点；大字/EXECUTION 仍必须清晰。控制亮度，避免全屏白闪。
- **Love / finale 特别要求**：3D 心形（参数曲线/曲面）生长、轨道公式/证明线、考试不是平面试卷而是悬浮晶体/全息试卷、手铐=闭合环/链；尾奏三镜要给相机运动与粒子；末次 EXECUTION 206.0 用重冲击 + 坍缩/切开；207.18 切到终局：单环/核 + YOU 方块飞离 + 停止的 prompt + 大字 `EXECUTION COMPLETE`；保持到 211.9，不淡出。终局文字必须完整清晰（可沿用 v1 文案）。

## 4. 时间/内容参考

- 歌词、关键词、精确时间：`../after/cues.js`（`LINES`, `CUE`, `SECTIONS`, `ACCENTS_SORTED`, `energyAt`, `pulseAt`）。`lineOf('L35')` 等。
- 前 60 s 旧 CUE（若需要）：`../timeline.js` 的 `CUE` / `SECTION`；但**歌词逐词仍以 `LINES` 为准**。
- 全曲结构/证据：`work/analysis/after/ALIGN_AFTER.md`；v1 QA：根目录 `world.execute(me)_full_QA.md`；v1 每幕实现可读 `../after/*.js`（了解必须出现的词/读数/计数）。
- 已有音频/时序无需重跑。不得改动 `work/render/audio/*`、`work/analysis/after/*`。

## 5. 交付 / 评审

1. 只写你名下的模块文件；可在 `work/review/v2/<name>/` 留抽检图与 `NOTES.md`（列：设计一句话、每幕关键动作、抽检时刻、已知问题、重点重看）。
2. 每个 cue/关键词至少抽 1 帧；每个转场/边界抽前后各 1–2 帧；自己先看并修：叠字、裁切、全黑/过曝、歌词不全、没有运动、冗余线、性能。
3. 完成后消息 lead：哪些文件、抽了哪些时刻、已修什么问题、残余风险。Lead 会统一联调整片、修跨幕衔接。
