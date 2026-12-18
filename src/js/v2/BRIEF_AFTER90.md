# v7 — AFTER 90 s / FULL FILM BRIEF (90.000 → 211.900 s)

用户已确认 v6 的 0–90 s（全屏 dizzy / 8 门时间走廊 / 浅色近正圆 / 全屏静默）与整体审美方向，说：
> “ok 没毛病，就继续按照这个风格和完成度把后面的都做完，子agent找high就行，然后就是，后面最高潮的部分，必须好好做，你记住你要对标的是 gpt astra6.3，仔细打磨，期待你的作品”

所以：**0–90 s 冻结不动**；90.000–211.900 s 全部按 v6 的 3D  volumetric 语言重做。**不新增/删减歌词时间**，用 `after/cues.js`。**最高潮 = STATE 14–16（ILLEGAL → EXECUTION / COUNT TO SIX → ONLY EXECUTION）与 18–19（END OF LINE → PROCESS TERMINATED）**，要当成全片的高光来打磨，不能只是“2D 表格/文字”。

## 0. 必读

- `work/render/js/v2/BRIEF_AFTER90.md`（本文件）
- `work/render/js/v2/engine3d.js`、`neural.js`、`lib.js`、`../after/common.js`、`../after/cues.js`
- v6 现有模块当作风格基准：`boot.js`（prelude/记忆）、`geometry.js`（DIMENSION/线框晶格）、`current.js`+`union.js`（dizzy/时间门走廊）、`stim.js`（三体/EXECUTION 红 scythe）、`forms.js`（全息标本）、`switch.js`（F/M 装置，88.82–90.0）。
- **v1 旧稿**仅作内容/歌词结构参考（`after/switch.js`、`vibration.js`、`loss.js`、`fragments.js`、`illegal.js`、`execution.js`、`aftermath.js`、`love.js`、`finale.js`；旧全片 QA：`world.execute(me)_full_QA.md` §3）。**不要照搬它们的 2D 图表/线稿观感**；要用 3D 体积、深度、镜头、粒子、光。
- 抽帧：`node work\render\stills_v2.mjs <times...>`（已带 `--disable-accelerated-2d-canvas`，无行纹；`$env:OUT='work/review/v7/<name>'; $env:QUALITY='jpg'`）。`stage_v2.html` 已通过 `v2/index.js` 分派到各新模块；占位文件（vibration/isolation/fragments/illegal/execution/onlyexec/loveA/loveB/finale）目前暂时调用 v1，交付时会被各自 owner 替换。
- **不要改**：`index.js`、`story.js`、`chrome.js`、`main.js`、`lib.js`、`engine3d.js`、`neural.js`、`after/*`、`render_v6` 等共享/他人文件。只改自己名下的文件（+ 自己的 `work/review/v7/<name>/`）。需要共享 helper 找 lead。
- 结果 **不要跑全片渲染/编码**；lead 统一做。可以跑抽帧、必要时小范围逐帧检查。

## 1. 全片结构（SECTIONS / 时长 / 歌词）

| STATE | 时间 | 名称 | 关键歌词 / 关键词（`cues.js` 精确） |
|---|---|---|---|
| 10 | 88.82–103.64 | SWITCH / TRANCE | L50 Switch my gender 88.86/89.40/89.82（**88.82–90.0 已定稿**）；L51 To F to M 90.45（F 90.72 / M 91.74）；L52 And then do whatever 92.2；L53 From AM to PM 94.1（AM 94.66 / PM 95.38）；L54 Oh my switch role 95.72；L55 To S to M 97.93（S 98.65 / M 99.28）；L56 So we can enter 99.45；L57 The trance, the trance 101.59 |
| 11 | 103.64–111.03 | VIBRATION / COMPLETION | L58 If I can 103.68；L59 If I can feel your 104.39；L60 VIBRATIONS 106.06；L61 Then I can 107.41；L62 Then I can finally be 108.37；L63 COMPLETION 110.39 |
| 12 | 111.03–118.52 | ISOLATION / LEFT BEHIND | L64 Though you have left 111.07；L65–L68 You have left 112.49 / 113.43 / 114.36 / 115.26；L69 You have left me in 116.2；L70 ISOLATION 117.64 |
| 13 | 118.52–125.86 | FRAGMENTS / DISHEARTENED | L71 If I can 118.56；L72 If I can erase all the pointless 119.5；L73 FRAGMENTS 121.66；L74 Then maybe 122.2；L75 Then maybe you won't leave me so 123.11；L76 DISHEARTENED 125.15 |
| 14 | 125.86–147.62 | ILLEGAL ARGUMENTS / EXCEPTION | L77 Challenging your God 125.89；L78 You have made some 129.08；L79 ILLEGAL ARGUMENTS 131.5 / 132.64；**133.6–147.62 是 14 s 器乐高潮**：控告/称量/判定/12 槽武装/倒数 T−3→0，直接接到 EXECUTION |
| 15 | 147.62–162.76 | EXECUTION / COUNT TO SIX | L80–L91 **12 发 EXECUTION**，约 147.66 起每 ~0.92 s 一发；L92–L97 EIN / DOS / TROIS / NE / FEM / LIU 159.08–161.82；L98 EXECUTION 161.82–162.8（第 13 发/合并） |
| 16 | 162.76–177.46 | EXECUTION / ONLY EXECUTION | L99 If I can 162.8；L100 If I can give them all the 163.78；L101 EXECUTION 165.61；L102 Then I can 166.2；L103 Then I can be your only 167.4；L104 EXECUTION 169.32；L105 If I can have you back 170.25；L106 I will run the 172.03；L107 EXECUTION 173.0；L108 Though we are trapped 173.89；L109 We are trapped ah 175.28–177.5 |
| 17A | 177.46–192.62 | LOVE / PROOF OF FEELING (I) | L110 I've studied 177.5；L111 I've studied how to properly 178.6；L112 LO-O-OVE 180.08；L113 Question me 181.15；L114 Question me I can answer all 182.17；L115 LO-O-OVE 184.23；L116 I know the algebraic expression of 185.21；L117 LO-O-OVE 187.9；L118 Though you are free 188.59；L119 I am trapped 190.1；L120 Trapped in 190.94；L121 LO-O-OVE 191.62；**boundary 192.62** |
| 17B | 192.62–205.96 | LOVE / PROOF OF FEELING (II) | 器乐 192.62–205.96：Q.E.D. / 证明收束 / “Execution pending.” / 倒数 → 接 final EXECUTION；**是情绪主高潮之一** |
| 18 | 205.96–207.18 | EXECUTION / END OF LINE | L122 EXECUTION 206.0；最后一次红色执行；音乐 ~207.2 结束 |
| 19 | 207.18–211.90 | PROCESS TERMINATED / HOLD | 硬切到终结状态并保持到最后一帧；不淡黑；PROCESS TERMINATED / HOLD |

`cues.js` 的 `LINES` 是唯一时间权威；**所有歌词/关键词/大字都用 `lineOf()` / `LINES`，不要硬编码 cue 时间**。每个模块只画自己的 `[T0, T1)`；边界帧不能重叠/留空。

## 2. 美学 / 统一规则（沿用 v6）

- **深墨底** `#050A08`；主色 终端绿 `#8BF0AE` / 冷蓝 `#8DB6F2` / 暖白 `#F4F0E4` / 琥珀 `#F2B45F` / 受控红 `#FF6F5E`。**红只在 STATE 14–16 与 18**（EXCEPTION/EXECUTION/EOL）；STATE 10–13、17 无红（17 用暖白/琥珀/蓝；19 以干净绿/白/金收束）。但 69.65 的 STIM EXECUTION 先例保留。
- **ME = 绿圆/球/环；YOU = 蓝方/立方/环**；琥珀=爱/暖/催眠；白=结果/终局；红=异常/处决。
- **3D 是硬要求**：体积、真实空间、镜头（orbitCam / dolly / roll / 浅景深），有前后景、深度雾、光晕、粒子、闪烁、束光、投影、反射；不要平面表格/线稿/剪贴画/纯 2D 卡片。可以用 3D 线框、点阵、环面、丝带、球形笼、隧道、透镜、火焰、悬挂重物、断片、晶格等。**避免**：杂乱的螺旋线团、随机散射线、无意义短弧、满屏叠字；一个镜头里要有清晰主体与留白。
- **版式**（全片一致，模块不要画 chrome/story）：左上角 overline（x150,y202 附近，可用 `overline(ctx, code, label, alpha, color, rightLabel)`）；**歌词列 x≈148–820**（用 common `drawLyric`/`lyricBacking`）；**底部大字 band**（Bodoni，y≈760–950；关键词如 VIBRATIONS / COMPLETION / ISOLATION / FRAGMENTS / DISHEARTENED / ILLEGAL ARGUMENTS / EXECUTION / LO-O-OVE）；readout 仪器小字放在左侧 y≈640–760 或右侧 x≈1580–1830；**顶部中央 y24–80 是 lead 的 INNER VOICE，保持干净**；顶部 HUD、底部 0–212 尺标由 chrome 画，不要覆盖（留出 y<95 与 y>985 的安全带；大主体 y≈100–950、x≈840–1520 为主，可延伸到左右但别跟歌词打架）。
- 字体：`Instrument Serif`（歌词/旁白）、`Bodoni Moda`（大字）、`IBM Plex Mono`/`Inter`（仪器）。可参考 v6 `stim.js`/`forms.js`/`switch.js` 的 `mono/tracked/overline/drawLyric` 用法。
- 模块只画场景 + 歌词大字/关键词/读数和 overline；`main.js` 随后画 chrome + story。**不要**画 HUD、时间码、尺标、story。
- **没有随机**：`Math.random / Date.now / performance.now / 计时器 / 网络` 一律不用；用确定性 `hash1`/`sin`/t。save/restore 必须平衡；pageerror 0。
- **无扫描线 / 无横向条纹**；不要建 2px 行/条纹层。预览用 `stills_v2.mjs`（已带软件 Canvas 2D flag）。
- **故事**：lead 会为 90–212 新写 inner-voice 行（不要自己画 story）；情绪弧：奉献→共振/完成→被抛弃/隔离→碎心→非法/受审→处决（最高潮）→“爱”的证明→最后一次执行→终止/保持。

## 3. 分镜 / 设计建议（可自由发挥，但必须达到“电影感、3D、有主体、有节奏、清楚”）

### 10 · SWITCH / TRANCE 90.0–103.64（owner: forms-switch-dev；文件 `switch.js` + `vibration.js`）
- **88.82–90.0 必须逐像素/逐行为与 v6 一致**（F/M 装置、`Switch my gender`、FORM LOCKED、F 100/M 000、CONTINUES ▸ STATE 10 / TRANCE）。`T1` 改为 103.64。
- 90.45 `To F to M`：从 F 锁定态**反转/翻面**到 M（F/M 双极陀螺、极板翻转、F/M 大字母）；92.2 `And then do whatever`：自改造滑杆/形态选择；94.1 `From AM to PM`：**半日盘/昼夜钟** AM→PM（3D 日晷/轨道）；95.72 `Oh my switch role`：角色旋钮/多面体；97.93 `To S to M`：S/M 极/主从切换；99.45 `So we can enter` → 101.59 `The trance, the trance`：**催眠同心隧道/螺旋镜廊**（干净、规则，可承接 v6 时间门走廊语言但换为琥珀/紫? 不要紫色；琥珀+蓝+绿），收束到 103.64。
- 避免沿用 v1 的 2D 开关面板；做 3D 极性陀螺/自改造台；F/M 灯、极轴、ring、粒子；节奏上 90–100 是“玩法/自信”，101.6–103.6 进入 trance 的下沉。

### 11 · VIBRATION / COMPLETION 103.64–111.03（owner: forms-switch-dev；`vibration.js`）
- 103.68 `If I can` / 104.39 `feel your` / **106.06 VIBRATIONS** / 107.41 `Then I can` / 108.37 `finally be` / **110.39 COMPLETION**。
- 3D 共振：ME 绿球与 YOU 蓝立方两端起振（驻波、环绕、相干波形、频谱柱/3D 弦、同心振动环）；105–107 振幅增大、相位接近；107.4–110.3 相位锁定 → 两个环/两个体合为一个完整圆/球；110.39 COMPLETION 全亮；**留一点不安的偏心/残留**（v1 有）→ 接 111.03 ISOLATION（YOU 离开）。
- 色彩：绿/蓝/白为主，暖白/一点琥珀；无红。

### 12 · ISOLATION / LEFT BEHIND 111.03–118.52（owner: cur-union-dev；`isolation.js`）
- `Though you have left` + 5× `You have left` + `You have left me in` + **ISOLATION**。
- 3D：YOU（蓝立方/蓝环）一次次后退/淡出/留下 ghost 空位（六次 “left” 像六次失联）；绿色 ME 环/球在空轨道上自转、搜索弧；大留白、冷蓝黑；`not found`/`searching` 读数；最后只剩 ME 环 + 空位 → 118.52 fragments。
- 不要只是 2D 圆圈；做空心环、轨道、失重粒子、逐渐熄灭的光。

### 13 · FRAGMENTS / DISHEARTENED 118.52–125.86（owner: cur-union-dev；`fragments.js`）
- `If I can erase all the pointless…` → **FRAGMENTS** → `Then maybe…` → **DISHEARTENED**。
- 3D：ME 环/球裂成碎片（碎片带厚度/反射）；扫描/删除一部分（完整度下降 %）；碎片在空间中重组成残缺的心形/裂心（3D 心表面/弧壳），中间缺口是 YOU；`MISSING: YOU`；125.15 DISHEARTENED；末帧停在未合拢的裂心/碎片 → 125.86 ILLEGAL。
- 色彩绿/蓝/白，冷；无红；情绪最低点。

### 14 · ILLEGAL ARGUMENTS / EXCEPTION 125.86–147.62（owner: stim-dev；`illegal.js`）——**高潮前的 22 s 大 build**
- 125.89 `Challenging your God` / 129.08 `You have made some` / **131.5 ILLEGAL ARGUMENTS** / 133.6–147.62 器乐。
- 设计建议：3D 法庭/天平/巨眼/“GOD” 实体 vs 机器；错误异常开始（红从 125.86 起合法）；`try/catch`/`false`/`IllegalArgumentException`；`God is always true.`；`APPEAL: DENIED`；**12 个处决槽逐个亮起**（与 execution 12 发对应）、T−3→0 倒计时、机械臂/闸刀上升、地面红纹/警报；到 147.62 全部武装、屏息待发。要有节奏层次：控告→错误→否认→武装→倒数，越来越紧；不要从头到尾一个机位/一个密度。**必须和 `execution.js` 的 12 槽/红色视觉接上**（见 §4 handoff）。
- 无扫描线；不要满屏乱线；红是语义色（错误/受审/处决），可用得比之前重，但构图要清楚、有设计。

### 15 · EXECUTION / COUNT TO SIX 147.62–162.76（owner: **exec-dev**；`execution.js`）——**全片第一最高潮**
- 147.66 起 12 发 `EXECUTION`（约每 0.92 s）：**COUNT TO SIX** = 3×4 或 2×6 的处决序列；EIN/DOS/TROIS/NE/FEM/LIU（159.08–161.82）；第 13 发 161.82 合并/终局。
- 用户说“最高潮部分必须好好做、对标 gpt astra6.3”：**不能只是 3D 台账/文字格子**。要 3D 处决场：12 个物理/几何“gate/guillotine/ledger/token”装置、沉重闸刀/激光/红色光刃、每发落点有重量（下压、冲击、抖动、粒子、冲击波、rec）；大数字/计数、六语大字、红色累积；镜头随每发推拉/环绕/俯冲；节奏由 12 拍驱动；最后一发把全场收成红色终局印章/球。歌词大字/readout 按 cues；红主色；不要每发都一个样子（至少 3–4 个视觉阶段/层次，前 6 发 vs 后 6 发 vs 六语 vs 终局）；但必须清楚“第几发/总数 12”。
- 可以保留 v1 的“3×4 台账/EIN–LIU/温度/脉冲/处决闸刀”思想，但做成 3D 电影化装置与空间；每发可以记录一个“tick”、12 个红格/槽/刃逐步填满。
- 162.76 交界：最后一发（161.82–162.8）的红色结果延续到 `onlyexec.js`（162.76 起）——给清楚 end state（见 §4）。

### 16 · EXECUTION / ONLY EXECUTION 162.76–177.46（owner: **onlyexec-dev**；`onlyexec.js`）——**第二最高潮**
- `If I can give them all the EXECUTION → Then I can be your only → EXECUTION → If I can have you back → I will run the → EXECUTION → Though we are trapped / We are trapped ah`。
- 3D：12 枚 execution tokens/红刃环绕一个中心环，逐渐合成“ONLY EXECUTION”的红色项圈/ouroboros（首尾相吞的环）；YOU 幽灵蓝立方短暂回场（希望）→ 又被红环/笼条收拢；绿 ME 球在中心；`ONLY YOU`/`ONLY EXECUTION` 二选一；红色 ouroboros/笼闭合；175.28 `We are trapped ah` 时完全被困；177.46 切 LOVE（红→暖白/琥珀/蓝，情绪急转）。
- 需要 3D 环面/蛇形/链条/笼；2–3 个镜头层次；红+绿+蓝；不要 2D 图标。

### 17A · LOVE / PROOF OF FEELING (I) 177.46–192.62（owner: geom-dev；`loveA.js`）——**情绪主高潮前半**
- `I've studied how to properly LO-O-OVE` → `Question me` → `I know the algebraic expression of LO-O-OVE` → `Though you are free / I am trapped / Trapped in LO-O-OVE`。
- 3D：心形的隐函数曲面 `(x²+y²−1)³−x²y³=0`（可 3D 提升/加厚/玻璃/线框）、考试/方程式/答卷（question me / answer all）、`LO-O-OVE` 大字；色调暖白+琥珀+蓝（无红）；从“学习/答卷”到“心形几何”到“被爱困住”的转折（YOU 自由/ME 被困：蓝立方飘走、金/白环/笼包住 ME）；188.59 后情绪拉高；191.62 `LO-O-OVE` → 192.62 交 loveB（器乐）。
- 要漂亮、浪漫、几何；不要 2D 便利贴/表格式试卷；可以做 3D 心曲面 + 发光轨道 + 手写/公式粒子。

### 17B · LOVE / PROOF OF FEELING (II) 192.62–205.96（owner: boot-dev；`loveB.js`）——**情绪主高潮后半 / 器乐 13.3 s**
- 器乐：192.62–205.96；`Q.E.D.`、证明收束、`Execution pending.`、倒数 → 205.96 `EXECUTION` 前夜。
- 设计建议：3D 心形/环面/证明图（切线/隐函数/几何证明/印章 Q.E.D.）在暖白+金+蓝中慢慢变大/旋转/被光包住；`Though you are free` 回响（YOU 蓝立方在远处）；196–201 最漂亮、最浪漫的“proof of feeling”；201.6 后转 `Execution pending.` 倒数/红兆/阴影；205.96 切 finale 的 LAST EXECUTION；**不能只是静态心**：要有镜头推进/环绕、粒子/光、层次变化；情绪由暖到不安。
- 具体可参考 `world.execute(me)_full_QA.md` 的 17 段与 v1 `love.js` 后半；但做成 3D。

### 18–19 · END OF LINE 205.96–207.18 + PROCESS TERMINATED / HOLD 207.18–211.90（owner: **lead**；`finale.js`）
- L122 `EXECUTION` 206.0；最后一次红白处决；音乐 ~207.2 止；207.18 硬切到终结状态；**不淡黑、保持到 211.9**；PROCESS TERMINATED / HOLD；ME 环 + 离场 YOU（FREE）/ `> world.execute(me);` 停止光标 / `one world. two bodies. one finished line.` / `EXECUTION COMPLETE`；与开头 boot 首尾呼应。不要画 stop 黑场；最后帧是干净终局 tableau。

## 4. Handoff 契约（lead 会逐帧查边界；请写出你的 end state 给下一棒）

- 每个模块严格 `[T0, T1)`；`T0` 首帧要能接住上一模块末帧，`T1-1/30` 末帧要给下一模块留状态；**不要硬切到完全无关的背景**（除非是设计好的戏剧性 cut，需在 NOTES 说明）。 
- 具体：
  * `switch.js` 88.82–90.0 **冻结**；90.0 状态 F 锁定 → 90.45–92.2 翻成 M（F→M），继续。103.64 接 `vibration.js`（同一 owner，内部衔接）。
  * `vibration.js` 111.03 末：完整合环/COMPLETION 后 YOU 开始离去/光空；`isolation.js` 111.03 起接“Though you have left”。
  * `isolation.js` 118.52 末：ME 残环 + 空位；`fragments.js` 118.52 起接“If I can erase…”。
  * `fragments.js` 125.86 末：残缺裂心/MISSING YOU；`illegal.js` 125.86 起“Challenging your God”（可以戏剧性转红/受审，但要给出连续感）——请与 `stim-dev` 对齐首帧（`work/review/v7/illegal/NOTES.md` 里写）。
  * `illegal.js` 147.62 末：12 槽全武装/红倒数到 0；`execution.js` 147.62 起接第 1 发 EXECUTION。两个 owner 互看抽帧，统一“12 槽/红/数字/倒数”语言。 
  * `execution.js` 162.76 末：第 13 发/红印章/最终 count to six；`onlyexec.js` 162.76 起接“If I can give them all the…”。请对齐红环/12 枚 token 状态。 
  * `onlyexec.js` 177.46 末：红 ouroboros/cage 闭合（We are trapped ah 结束）；`loveA.js` 177.46 起“I've studied…”（红→暖白/琥珀/蓝的转场请设计好，可以 0.15–0.3s 光/色切换）。 
  * `loveA.js` 192.62 末：`Trapped in` 收束/L-O-V-E 环；`loveB.js` 192.62 起器乐（同主题延续；两 owner 对齐心形/椭圆轨道状态）。 
  * `loveB.js` 205.96 末：`Execution pending.` 倒数到 0/心环收束；`finale.js` 205.96 起 LAST EXECUTION。 
  * `finale.js` 207.18 起 HOLD 到 211.9 最后一帧。
- 边界审片：抽 `T0-0.1, T0, T0+0.1, T1-0.1, T1-1/30, T1+0.033`（下一模块首帧）。写 `work/review/v7/<your-name>/NOTES.md`：设计、歌词时间表、每段镜头/动作、handoff 参数、抽帧路径、残余风险。

## 5. 交付 / 审片

- 文件写 `work/render/js/v2/`（按上表 owner file）；**只改自己的文件**；不要改 index/story/chrome/main/lib/engine3d/neural/after/*；需要额外 helper 可放自己模块里或找 lead 协调。
- 抽帧放 `work/review/v7/<your-name>/`：至少每 0.5 s 一帧（高潮段 0.25–0.4 s 一帧）+ 边界帧；做 1–2 张 contact sheet 自查；全帧看（不要只看局部）。
- 自检：`node --check <file>`；pageerror 0；无 `Math.random/Date.now/performance.now`；save/restore 平衡；无红线/无扫描线；歌词/大字/关键词时间按 cues；不要压 top story y24–80、底部 HUD y>985；不要覆盖 chrome。
- **先交可运行第一版**：大模块 ~30–40 分钟；交后 lead 审图会打回；必须准备 1–2 轮迭代。**最高潮 14–16 与 17B 请多花时间**，它是用户最在意的部分（“对标 gpt astra6.3、仔细打磨”）。
- 回报：文件、mtime、关键帧路径、每段设计一句话、handoff、残余风险。

## 6. 当前磁盘状态（20:50）
- v6 0–90 已定稿；`v2/index.js` 已接入 90+ 新模块；占位文件（vibration/isolation/fragments/illegal/execution/onlyexec/loveA/loveB/finale）目前调用 v1 旧稿，**由各 owner 替换**。
- `switch.js` 仍只画 88.82–90.0；forms-switch-dev 需把它扩到 103.64（保留 88.82–90 原样）并写 vibration.js。
- `story.js` 仍只到 90.0；lead 会补 90–211.9 inner voice。
- `render_v6.mjs` 仍是 0–90；lead 会写 `render_v7.mjs`（0–211.9, master_full.wav, 6357 帧）。
- 旧 v1 全片 `world.execute(me)_full_1080p30.mp4` / `_full_contact_sheet.png` 可作内容参考。
