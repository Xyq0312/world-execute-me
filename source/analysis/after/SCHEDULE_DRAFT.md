# SCHEDULE_DRAFT — Mili《world.execute(me);》全曲（0–211.9 s）句子排期与结构（v1，2026-12-17）

> 主交付：`timeline_after.json`（全曲 123 行，时间轴主数据） · `cues_after.json`（60 s 后面向画面的精简 cues）· `ALIGN_AFTER.md`（方法/证据/风险） · `selfcheck.json`（自检）
> 本文件：逐句排期 + 段落/能量节点 + 关键修正。所有时间 = 秒（音频实测，3 位小数）；0–60 s 锁定旧 `work/analysis/timeline.json`。

## 0. 结论速览
- 音频总长 211.906667 s；视频 211.900 s = 6357 帧 @30 fps。**音乐实际在 ~207.2 s 收尾；207.25–211.9 是 −54…−75 dBFS 的静音/底噪**（不是 music）。末次 EXECUTION：**206.00–207.14**（不是 LRC 的 206.42）。
- 节拍：**全曲 130.000 BPM 恒定**（period 0.4615521 s，offset 0.320 s），4/4；459 拍（k=0..458，0.320–211.711）、115 重拍；7 个 64-beat 窗口拟合 129.89–130.05 BPM；kick 残差 std 7–11 ms（全曲 8.65 ms，n=385；60+ 9.11 ms，n=259）——没有变速/半拍段。
- 人声/器乐：主唱 0–133.56；**133.6–147.6 纯器乐**（vocal stem 静音 8 小节）；147.66 起 EXECUTION×12；192.56–206.00 纯器乐（13.4 s，vocal stem 静音、mid≈0.02 低/中低 only）；206.00–207.12 末次 EXECUTION。
- 60 s 之后共 98 个显示行（L26–L123，严格沿用 cues.js 的显示分行，id 顺延唯一）；全曲共 123 行。前 60 s 的 25 行与旧 timeline 完全一致（L25 "If I can" 59.39，can@60.04）。

## 1. 段落结构（全曲 16 段，边界=音乐/能量/歌词实测；见 timeline_after.json.sections）

| id | 段落 | start | end | energy均值 | 说明 |
|---|---|---:|---:|---:|---|
| S01 | AWAKENING | 0.000 | 15.090 | 0.243 | 0-15: sparse vocal+synth; 0.180 first vocal, 0.320 first kick; 8 bars; drums drop at 14.17. |
| S02 | INSTRUMENTAL SIM | 15.090 | 29.861 | 0.444 | DROP 15.09: bass+synth+hat enter, no lead vocal (vocal stem near noise floor); 8 bars. |
| S03 | GEOMETRY | 29.861 | 44.630 | 0.352 | Vocal returns 29.88, bass out for 4 bars, bass returns 37.245; 8 bars. |
| S04 | CURRENT | 44.630 | 59.400 | 0.397 | New dense high-band/synth layer at 44.63; 8 bars; pre-drop riser 58.63; kick gap at 58.94. |
| S05 | STIMULATION | 59.400 | 74.168 | 0.611 | DROP 59.40 (with "If" vocal 59.39); chorus 1; 8 bars; combined energy peaks 1.0. |
| S06 | INSTANCE | 74.168 | 88.938 | 0.388 | Eggplant/tomato/tabby cat/only god couplets; 8 bars; low-band dips at bar 40 then returns. |
| S07 | SWITCH | 88.938 | 103.708 | 0.389 | Switch my gender / To F to M / ... / The trance, the trance; 8 bars; bass low. |
| S08 | VIBRATION | 103.708 | 118.477 | 0.473 | Chorus 2: VIBRATIONS -> COMPLETION -> six "left" -> ISOLATION; 8 bars. |
| S09 | FRAGMENTS | 118.477 | 133.247 | 0.504 | FRAGMENTS couplet, DISHEARTENED, Challenging your God / ILLEGAL ARGUMENTS; 8 bars; vocal ends 133.56. |
| S10 | INTERLUDE | 133.247 | 147.660 | 0.381 | 8-bar sparse instrumental break: no vocal (vocal stem silent 133.6-147.6), low-band/drums only, mid/high low. |
| S11 | EXECUTION | 147.660 | 162.800 | 0.388 | 12 EXECUTION from 147.66 (pickup before bar 80=148.02) to 158.23/159.04; EIN/DOS/TROIS/NE/FEM/LIU 159.08-161.54; 13th EXECUTION 161.82-162.75. |
| S12 | EXECUTION | 162.800 | 177.500 | 0.605 | Repeated If I can / Then I can couplets; EXECUTION hits 165.61, 169.32, 173.00; "We are trapped ah" to 177.22. |
| S13 | LOVE | 177.500 | 192.580 | 0.580 | I've studied / Question me / algebraic expression / Though you are free / I am trapped / Trapped in LO-O-OVE; high energy 0.56-0.64; vocal ends 192.50. |
| S14 | AFTERMATH | 192.580 | 206.000 | 0.281 | Instrumental outro groove: 13.4 s NO vocal (vocal stem silent 192.6-205.9), low-band/drums only, mid ~0.02 (music only). |
| S15 | FINAL EXECUTION | 206.000 | 207.180 | 0.319 | Final EXECUTION onset 206.00, vocal runs to 207.12; music fades out ~207.2. |
| S16 | TERMINATED | 207.180 | 211.900 | 0.003 | Silence / noise floor: vocal & music gone (-54 dB at 207.5, -65 dB later); trailing 4.7 s silence in the 211.907 s file. |

**能量节点**（30 fps 全曲归一化 `energy.combined`，6358 点 t=i/30；0–60 数值与旧 60s-only 归一化略有差异，形状一致）：
- 章节均值 combined：AWAKENING 0.0–15.1=0.24；INSTRUMENTAL SIM 15.1–29.9=0.44；GEOMETRY 29.9–44.6=0.35；CURRENT 44.6–59.4=0.40；STIMULATION 59.4–74.2=0.61；INSTANCE 74.2–88.9=0.39；SWITCH 88.9–103.7=0.39；VIBRATION 103.7–118.5=0.47；FRAGMENTS 118.5–133.2=0.50；INTERLUDE 133.2–147.7=0.38；EXECUTION 147.7–162.8=0.39；EXECUTION 162.8–177.5=0.60；LOVE 177.5–192.6=0.58；AFTERMATH 192.6–206.0=0.28；FINAL EXECUTION 206.0–207.2=0.32；TERMINATED 207.2–211.9=0.00
- 关键帧：59.40=0.982（全局峰值附近）; 58.94=0.3（pre-drop 谷）; 74.17=0.5; 88.94=0.588; 103.71=0.709; 118.48=0.763; 133.25=0.722; 148.02=0.373; 162.80=0.959; 177.56=0.602; 192.33=0.52; 206.00=0.219; 207.30=0.016; 211.90=0.0
- Drop/层次节点：0.175/0.18 人声起；0.32 首拍；15.09 drop_1（器乐满编，vocal 静音）；29.86 人声回归+bass out；37.24 bass 回归；44.63 drop_3；**59.40 drop_5 副歌 1**；74.17 有机段（low 短暂抽空）；88.94 SWITCH；103.71 副歌 2；118.48 FRAGMENTS；133.25 器乐间奏；**147.66 EXECUTION×12**（首拍在 148.02）；162.80 副歌 3；177.50 LOVE；192.58 AFTERMATH 器乐尾奏；206.00 末次 EXECUTION；207.18–207.27 音乐结束。

## 2. 60 s 后逐句排期（显示分行 = cues.js 结构；完整词级/关键词见 timeline_after.json.words/keywords）

| id | start–end | 文本 | c | 关键词起点 |
|---|---|---:|---:|---|
| L26 | 60.330–61.210 | If I can | 0.86 | I@60.77 |
| L27 | 61.210–61.620 | I can give you | 0.86 | — |
| L28 | 61.620–61.860 | all the | 0.86 | — |
| L29 | 61.860–63.050 | STIMULATIONS | 0.86 | STIMULATIONS@61.86 |
| L30 | 63.050–63.760 | Then I can | 0.68 | I@63.40 |
| L31 | 63.760–65.780 | Then I can be your only | 0.66 | I@63.94 |
| L32 | 65.780–66.420 | SATISFACTION | 0.66 | SATISFACTION@65.78 |
| L33 | 66.420–68.680 | If I can make you happy | 0.62 | I@66.89 |
| L34 | 68.680–69.650 | I will run the | 0.80 | I@68.68 |
| L35 | 69.650–70.420 | EXECUTION | 0.80 | EXECUTION@69.65 |
| L36 | 70.420–71.940 | Though we are trapped | 0.74 | — |
| L37 | 71.940–73.180 | In this strange strange | 0.82 | — |
| L38 | 73.180–74.150 | SIMULATION | 0.82 | SIMULATION@73.18 |
| L39 | 74.150–75.720 | If I'm an eggplant | 0.86 | — |
| L40 | 75.720–77.130 | Then I will give you my | 0.85 | I@76.11 |
| L41 | 77.130–77.955 | NUTRIENTS | 0.85 | NUTRIENTS@77.13 |
| L42 | 77.955–79.430 | If I'm a tomato | 0.86 | — |
| L43 | 79.430–80.680 | Then I will give you | 0.85 | I@79.80 |
| L44 | 80.680–81.600 | ANTIOXIDANTS | 0.85 | ANTIOXIDANTS@80.68 |
| L45 | 81.600–83.030 | If I'm a tabby cat | 0.82 | — |
| L46 | 83.030–84.580 | Then I will purr for your | 0.86 | I@83.50 |
| L47 | 84.580–85.345 | ENJOYMENT | 0.86 | ENJOYMENT@84.58 |
| L48 | 85.345–86.760 | If I'm the only god | 0.86 | — |
| L49 | 86.760–88.350 | Then you're the proof of my | 0.86 | — |
| L50 | 88.350–88.860 | EXISTENCE | 0.86 | EXISTENCE@88.35 |
| L51 | 88.860–90.450 | Switch my gender | 0.82 | — |
| L52 | 90.450–92.202 | To F to M | 0.72 | F@90.72, M@91.74 |
| L53 | 92.202–94.100 | And then do whatever | 0.82 | — |
| L54 | 94.100–95.720 | From AM to PM | 0.80 | AM@94.66, PM@95.38 |
| L55 | 95.720–97.930 | Oh my switch role | 0.68 | — |
| L56 | 97.930–99.450 | To S to M | 0.78 | S@98.65, M@99.28 |
| L57 | 99.450–101.589 | So we can enter | 0.82 | — |
| L58 | 101.589–103.680 | The trance, the trance | 0.84 | — |
| L59 | 103.680–104.390 | If I can | 0.68 | I@104.03 |
| L60 | 104.390–106.060 | If I can feel your | 0.74 | I@105.12 |
| L61 | 106.060–107.410 | VIBRATIONS | 0.74 | VIBRATIONS@106.06 |
| L62 | 107.410–108.367 | Then I can | 0.70 | I@107.93 |
| L63 | 108.367–110.389 | Then I can finally be | 0.78 | I@108.87 |
| L64 | 110.389–111.070 | COMPLETION | 0.78 | COMPLETION@110.39 |
| L65 | 111.070–112.490 | Though you have left | 0.82 | — |
| L66 | 112.490–113.430 | You have left | 0.80 | — |
| L67 | 113.430–114.360 | You have left | 0.80 | — |
| L68 | 114.360–115.260 | You have left | 0.80 | — |
| L69 | 115.260–116.200 | You have left | 0.80 | — |
| L70 | 116.200–117.640 | You have left me in | 0.82 | — |
| L71 | 117.640–118.560 | ISOLATION | 0.82 | ISOLATION@117.64 |
| L72 | 118.560–119.500 | If I can | 0.78 | I@119.00 |
| L73 | 119.500–121.660 | If I can erase all the pointless | 0.82 | I@119.92 |
| L74 | 121.660–122.200 | FRAGMENTS | 0.82 | FRAGMENTS@121.66 |
| L75 | 122.200–123.110 | Then maybe | 0.80 | — |
| L76 | 123.110–125.150 | Then maybe you won't leave me so | 0.74 | — |
| L77 | 125.150–125.890 | DISHEARTENED | 0.74 | DISHEARTENED@125.15 |
| L78 | 125.890–129.080 | Challenging your God | 0.72 | — |
| L79 | 129.080–131.500 | You have made some | 0.72 | — |
| L80 | 131.500–133.620 | ILLEGAL ARGUMENTS | 0.72 | ILLEGAL@131.50, ARGUMENTS@132.64 |
| L81 | 147.660–149.000 | EXECUTION | 0.86 | EXECUTION@147.66 |
| L82 | 149.000–149.920 | EXECUTION | 0.86 | EXECUTION@149.00 |
| L83 | 149.920–150.840 | EXECUTION | 0.86 | EXECUTION@149.92 |
| L84 | 150.840–151.760 | EXECUTION | 0.86 | EXECUTION@150.84 |
| L85 | 151.760–152.700 | EXECUTION | 0.86 | EXECUTION@151.76 |
| L86 | 152.700–153.620 | EXECUTION | 0.86 | EXECUTION@152.70 |
| L87 | 153.620–154.530 | EXECUTION | 0.86 | EXECUTION@153.62 |
| L88 | 154.530–155.470 | EXECUTION | 0.86 | EXECUTION@154.53 |
| L89 | 155.470–156.390 | EXECUTION | 0.86 | EXECUTION@155.47 |
| L90 | 156.390–157.310 | EXECUTION | 0.86 | EXECUTION@156.39 |
| L91 | 157.310–158.230 | EXECUTION | 0.86 | EXECUTION@157.31 |
| L92 | 158.230–159.080 | EXECUTION | 0.86 | EXECUTION@158.23 |
| L93 | 159.080–159.580 | EIN | 0.70 | EIN@159.08 |
| L94 | 159.580–159.980 | DOS | 0.70 | DOS@159.58 |
| L95 | 159.980–160.420 | TROIS | 0.70 | TROIS@159.98 |
| L96 | 160.420–160.900 | NE | 0.70 | NE@160.42 |
| L97 | 160.900–161.220 | FEM | 0.70 | FEM@160.90 |
| L98 | 161.220–161.820 | LIU | 0.70 | LIU@161.22 |
| L99 | 161.820–162.800 | EXECUTION | 0.70 | EXECUTION@161.82 |
| L100 | 162.800–163.780 | If I can | 0.72 | I@163.30 |
| L101 | 163.780–165.610 | If I can give them all the | 0.72 | I@164.21 |
| L102 | 165.610–166.200 | EXECUTION | 0.72 | EXECUTION@165.61 |
| L103 | 166.200–167.400 | Then I can | 0.68 | I@167.00 |
| L104 | 167.400–169.320 | Then I can be your only | 0.68 | I@167.68 |
| L105 | 169.320–170.250 | EXECUTION | 0.68 | EXECUTION@169.32 |
| L106 | 170.250–172.030 | If I can have you back | 0.80 | I@170.66 |
| L107 | 172.030–173.000 | I will run the | 0.76 | I@172.03 |
| L108 | 173.000–173.890 | EXECUTION | 0.76 | EXECUTION@173.00 |
| L109 | 173.890–175.280 | Though we are trapped | 0.72 | — |
| L110 | 175.280–177.500 | We are trapped ah | 0.72 | — |
| L111 | 177.500–178.600 | I've studied | 0.74 | — |
| L112 | 178.600–180.080 | I've studied how to properly | 0.74 | — |
| L113 | 180.080–181.150 | LO-O-OVE | 0.74 | LO-O-OVE@180.08 |
| L114 | 181.150–182.170 | Question me | 0.74 | — |
| L115 | 182.170–184.230 | Question me I can answer all | 0.74 | I@183.11 |
| L116 | 184.230–185.210 | LO-O-OVE | 0.74 | LO-O-OVE@184.23 |
| L117 | 185.210–187.900 | I know the algebraic expression of | 0.74 | I@185.21 |
| L118 | 187.900–188.590 | LO-O-OVE | 0.74 | LO-O-OVE@187.90 |
| L119 | 188.590–190.100 | Though you are free | 0.74 | — |
| L120 | 190.100–190.940 | I am trapped | 0.72 | I@190.10 |
| L121 | 190.940–191.620 | Trapped in | 0.72 | — |
| L122 | 191.620–192.560 | LO-O-OVE | 0.72 | LO-O-OVE@191.62 |
| L123 | 206.000–207.140 | EXECUTION | 0.88 | EXECUTION@206.00 |

> 注：EXECUTION ×12 拆为 12 个显示行 L81–L92（每行一个独立 start：147.66, 149.00, 149.92, 150.84, 151.76, 152.70, 153.62, 154.53, 155.47, 156.39, 157.31, 158.23）。L93–L99 = EIN/DOS/TROIS/NE/FEM/LIU/EXECUTION（159.08, 159.58, 159.98, 160.42, 160.90, 161.22, 161.82）。

## 3. 硬点修正表（cue → 时间；同时见 hard_points.csv）

| cue | t | 对应行 | 备注 |
|---|---:|---|---|
| handoff | 60.000 | — |  |
| stim | 61.860 | L29 STIMULATIONS | STIMULATIONS /s/ 61.86–61.94（旧 ft 分析；新 CTC 62.12=元音） |
| satisfaction | 65.780 | L32 SATISFACTION | /s/ 65.76–65.84；CTC 65.83–87；LRC 64.84 早 0.9 s |
| happy | 66.420 | L33 If I can make you happy | 谷 66.42–46→rise 66.48；CTC "If" 66.89=长 If 元音；±0.1–0.2 s |
| exeHappy | 69.650 | L35 EXECUTION | EXECUTION (/ks/ 69.68–80；vowel 69.80)；large 69.63 |
| trapped | 70.420 | L36 Though we are trapped | Though 70.42；LRC 70.42 / Whisper 70.24 |
| strange | 71.940 | L37 In this strange strange | In this strange strange；SIMULATION 73.18 |
| sim2 | 73.180 | L38 SIMULATION | CTC 73.20–24；LRC 72.55 早 0.65 s |
| forms | 74.150 | L39 If I'm an eggplant | ≈LRC 74.13 |
| nutrients | 77.130 | L41 NUTRIENTS | CTC 77.17；LRC 77.08 |
| tomato | 77.955 | L42 If I'm a tomato | CTC 77.95；LRC 77.88 |
| antioxidants | 80.680 | L44 ANTIOXIDANTS | LRC 80.27 早 0.4 s |
| tabby | 81.600 | L45 If I'm a tabby cat | 前词 sibilant 81.51–55 后；CTC 81.64 |
| enjoyment | 84.580 | L47 ENJOYMENT | CTC 84.58 |
| god | 85.345 | L48 If I'm the only god | CTC 85.34 |
| existence | 88.350 | L50 EXISTENCE | CTC 88.35 |
| switch | 88.860 | L51 Switch my gender | sibilant 88.74–80；EXISTENCE 尾同带 /s/ |
| gender | 88.860 | L51 Switch my gender |  |
| fToM | 90.450 | L52 To F to M | To=90.45（F 90.72, to 91.46, M 91.74 估计） |
| amPm | 94.100 | L54 From AM to PM | From 94.10（LRC 93.63 早 0.5 s；Whisper 93.92） |
| role | 95.720 | L55 Oh my switch role | Oh 95.72（CTC large 95.70 / base 95.98）；音频或为 "I will switch my role" |
| sToM | 97.930 | L56 To S to M | To 97.93；M 99.28 |
| trance | 101.589 | L58 The trance, the trance | The 101.59（CTC） |
| vibIf | 103.680 | L59 If I can | If 103.68（谷 103.59–67→rise 103.71；CTC 103.78–80） |
| vibrations | 106.060 | L61 VIBRATIONS | 106.06（强 onset；base CTC 106.06；large 106.48 晚） |
| thenCanV | 107.410 | L62 Then I can | Then 107.41（CTC）；I 107.93, can 108.07 |
| completion | 110.389 | L64 COMPLETION | CTC 110.39 |
| left | 111.070 | L65 Though you have left | Though 111.07 |
| leftMe | 116.200 | L70 You have left me in | You 116.20（LRC 116.04 是前词 /f/ 尾） |
| isolation | 117.640 | L71 ISOLATION | 117.64（hi /s/ 117.72） |
| fragIf | 118.560 | L72 If I can | If 118.56 |
| fragments | 121.660 | L74 FRAGMENTS | CTC 121.66 |
| maybe | 122.200 | L75 Then maybe | Then 122.20 |
| disheartened | 125.150 | L77 DISHEARTENED | CTC 125.15（hi 124.83） |
| challenge | 125.890 | L78 Challenging your God | Challenging 125.89 |
| madeSome | 129.080 | L79 You have made some | You 129.08（能量谷 128.65→可能 128.70，±0.35 s） |
| illegal | 131.500 | L80 ILLEGAL ARGUMENTS | ILLEGAL 131.50（ARGUMENTS 132.64） |
| exeStart | 147.660 | L81 EXECUTION | 首发 onset 147.66（主元音 147.92–148.00；CTC 148.02；LRC 147.57） |
| ein | 159.080 | L93 EIN | 能量 onset 159.08（CTC 159.11；LRC 158.74 早） |
| dos | 159.580 | L94 DOS | 159.58（CTC 159.55） |
| trois | 159.980 | L95 TROIS | 159.98（CTC 159.97） |
| ne | 160.420 | L96 NE | 160.42（能量；CTC 160.47） |
| fem | 160.900 | L97 FEM | 160.90（CTC 160.89） |
| liu | 161.220 | L98 LIU | 161.22（能量；CTC 161.39=元音） |
| aftermath | 162.800 | L100 If I can | If 162.80（能量 162.79–83；CTC 162.86） |
| exeOnly | 163.780 | L101 If I can give them all the | 第二组 If 163.78（I 164.21, can 164.36）；EXECUTION 165.61 |
| haveBack | 170.250 | L106 If I can have you back | If 170.25（CTC；能量/ LRC 169.92；±0.15 s） |
| trapped2 | 173.890 | L109 Though we are trapped | Though 173.89（large 173.89 / base 173.57） |
| trappedAh | 175.280 | L110 We are trapped ah | We 175.28；AH 176.75 |
| love | 177.500 | L111 I've studied | I've studied 177.50（谷 177.45→onset 177.48；CTC 177.58） |
| loveProper | 178.600 | L112 I've studied how to properly | I've 178.60（二次）；studied 178.90, how 179.37, to 179.62, properly 179.83 |
| love1 | 180.080 | L113 LO-O-OVE | 能量谷 180.03–07→onset 180.11；CTC 180.34–38 |
| question | 181.150 | L114 Question me | Question 181.15（CTC 181.21） |
| answerAll | 182.170 | L115 Question me I can answer all | 第二组 Question 182.17；I 183.11, can 183.31, answer 183.65, all 184.07 |
| love2 | 184.230 | L116 LO-O-OVE | LO-O-OVE 184.23（CTC base+large） |
| algebraic | 185.210 | L117 I know the algebraic expression of | I 185.21 ... of 187.79 |
| love3 | 187.900 | L118 LO-O-OVE | LO-O-OVE 187.90（能量 onset；CTC large 187.93, base 187.73） |
| free | 188.590 | L119 Though you are free | Though 188.59 |
| iAmTrapped | 190.100 | L120 I am trapped | I 190.10, am 190.28, trapped 190.49 |
| trappedIn | 190.940 | L121 Trapped in | Trapped 190.94, in 191.44 |
| love4 | 191.620 | L122 LO-O-OVE | LO-O-OVE 191.62（base+large） |
| finalExe | 206.000 | L123 EXECUTION | 206.00（vocal 205.98 −53.5→206.02 −30.7→206.06 −14.4；CTC large 206.06；LRC 206.42 晚 0.4 s） |
| musicEnd | 207.267 | — | 207.267（RMS<0.03；207.18 后 < −35 dB 尾音；207.5 −54 dB） |

**executions（13）**：147.66, 149.00, 149.92, 150.84, 151.76, 152.70, 153.62, 154.53, 155.47, 156.39, 157.31, 158.23, 161.82

**lefts（6）**：111.07, 112.49, 113.43, 114.36, 115.26, 116.20

## 4. 与 LRC 先验的主要差异（必须覆盖 cues.js 的地方）
- EXECUTION×12：LRC 147.57/148.35/149.42/150.49/151.55/152.34/153.16/154.22/155.02/156.08/156.88/157.93 → 实测 **147.66**, 149.00, 149.92, 150.84, 151.76, 152.70, 153.62, 154.53, 155.47, 156.39, 157.31, 158.23（等间隔 ≈0.92 s；LRC 把首发/第二发挤在一起然后漂移）。
- 六数词：LRC 158.74/159.26/159.80/160.33/160.49/160.86/161.12 → 实测 **159.08/159.58/159.98/160.42/160.90/161.22/161.82**（整体晚 0.3–0.5 s；NE 不是 160.33 而是 160.42，FEM 160.90，LIU 161.22）。
- 末次 EXECUTION：LRC 206.42 → **206.00**；musicEnd 207.45 → **207.267**（RMS<0.03 阈值；207.18 后已 < −35 dB 尾音，207.5 −54 dB）；207.3–211.9 静音。
- 副歌 1：SATISFACTION LRC 64.84 → **65.78**；Then I can be your only LRC 63.78 → **63.76**；If I can make you happy LRC 66.43 → **66.42**（起点接近但内部词不同）；EXECUTION 69.63 → **69.65**；SIMULATION 72.55 → **73.18**。
- 副歌 2：If I can 103.54 → **103.68**；If I can feel your 104.32 → **104.39**；VIBRATIONS 105.93 → **106.06**；Then I can 107.25 → **107.41**；COMPLETION 109.91 → **110.39**（+0.48）；left 110.96 → **111.07**；You have left ×4=**112.49/113.43/114.36/115.26**（LRC 112.03/113.10/114.16/114.96）；leftMe 116.04 → **116.20**；ISOLATION 117.09 → **117.64**。
- 副歌 3：aftermath 163.00 → **162.80**；exeOnly 164.06 → **163.78**（二次 If I can）；EXECUTION(happy) 165.6x；haveBack 169.92 → **170.25**；trapped2 173.91 → **173.89**；trappedAh 174.98 → **175.28**。
- LOVE：love 177.14 → **177.50**；loveProper 178.21 → **178.60**；love1 180.06 → **180.08**；question 180.86 → **181.15**；answerAll 181.95 → **182.17**；love2 184.07 → **184.23**；algebraic 184.88 → **185.21**；love3 187.53 → **187.90**；free 188.6 → **188.59**；iAmTrapped 189.66 → **190.10**；trappedIn 190.72 → **190.94**；love4 191.51 → **191.62**。
- 有机段：ANTIOXIDANTS 80.27→**80.68**；tabby 81.32→**81.60**；enjoyment 84.55→**84.58**；god 85.34→85.34；existence 87.47→**88.35**。SWITCH：amPm 93.63→**94.10**；role 95.52→**95.72**；sToM 97.4→**97.93**；trance 101.14→**101.59**。FRAGMENTS：fragIf 118.42→**118.56**；disheartened 124.57→**125.15**；challenge 125.91→**125.89**；madeSome 128.03→**129.08**；illegal 131.5→**131.50**。

## 5. 证据等级 / 残余风险（详见 ALIGN_AFTER.md §6 与 timeline_after.json.residual_risks）
- 强（±1–2 帧）：STIMULATIONS 61.86、SWITCH/So/EXECUTION 首音、VIBRATIONS 106.06、ISOLATION 117.64、EXECUTION×12 的 2–12 发（CTC base/large 一致）、六数词（能量谷+CTC）、LOVE 各句（CTC+能量）、finalExe 206.00、musicEnd。
- 中（±0.05–0.15 s）：多数句首；L34/L36/L37/L38/L40 等句首用能量谷/擦音修正 vs CTC；L69、L70、L71。
- 弱/不确定（±0.15–0.35 s）：L27–L28 内部词、L29 内部词（文字/切分不确定：Whisper "But surely, I can make you happy"；CTC 探针略偏 "If I can, I can make you happy"）；L45 文本（"Oh my switch role" vs 音频像 "I will switch my role"）；L64 start（128.70 vs 129.08）；L67/L68 内 I/CAN/YOUR（base vs large 差 0.2–0.3 s）；L42 F/M。

## 6. 文件
- 主数据：`timeline_after.json` · 精简：`cues_after.json` · 方法：`ALIGN_AFTER.md` · 自检：`selfcheck.json` · 硬点表：`hard_points.csv` · Whisper：`whisper_full.json`（large-v3 0–103.22 s）+ `whisper_full_merged.json`（含 tail 尝试说明）
- 脚本：`transcribe_full.py`, `transcribe_tail.py`, `transcribe_chunks.py`, `ctc_blocks.py`, `ctc_align_full.py`, `probe_words.py`, `onset_probe.py`, `vocal_features.py`, `mix_features.py`, `analyze_full.py`, `make_lines.py`, `build_final.py`, `selfcheck.py`, `run_demucs_low.py`
