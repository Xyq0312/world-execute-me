# Mili《world.execute(me);》全曲（0–211.9 s）音频对齐报告 — ALIGN_AFTER

> **合并到成片的说明（lead，最终版）**：
> 1) `timeline_after.json` 的 123 行中，开头 L27 `I can give you` / L28 `all the` 已按最终显示合并为 1 行 `give you all the`（words/时间不变）；最终 `work/render/js/after/cues.js` 为 **122 行**（L01–L25 + 97 行），其余行结构不变。
> 2) 成片采用 `finalExe=206.00`、`musicEnd=207.18`（硬切/HOLD 起点；本报告中 musicEnd 的 207.18–207.27 为音乐实际衰减区间）；LOVE 段以 SECTIONS end=205.96 结束。
> 3) 最终 QA 后，大型中间产物（`models/`、`stems/`、`vocals_full*.wav`、`vocal_feats.npz`、`mix_feats.npz`、`.wav` 原始提取等）已清理；本报告、`timeline_after.json`、`cues_after.json`、`hard_points.csv`、`selfcheck.json`、`SCHEDULE_DRAFT.md`、全部脚本与日志保留，重跑脚本会按文中方法重建中间文件。


产物目录：`work/analysis/after/`。主交付：`timeline_after.json`（全曲 123 行）、`cues_after.json`（60 s 后精简 cues）、本报告、`SCHEDULE_DRAFT.md`、`selfcheck.json`。
范围：0–211.900 s（6357 帧 @30 fps；源 FLAC 211.906667 s）。时间均为秒，3 位小数；**60 s 前锁定旧 `work/analysis/timeline.json`**，60 s 后以本音频实测为准。

## 0. 先看结论

- **音频实际上在 ~207.2 s 结束**：vocal 止 207.12；mix 在 207.18–207.27 掉到 −35 dB 以下；207.5 s 为 −54 dBFS，之后 −65…−75 dBFS 底噪直到文件尾 211.907 s。**207.3–211.9 s（约 4.6 s）是静音/尾气，不是音乐**。
- **末次 EXECUTION = 206.00–207.14**（vocal stem：205.98 −53.5 dB → 206.02 −30.7 → 206.06 −14.4 → 206.14 −7.9；mix mid/hi 206.02 起；CTC large 206.06；LRC 206.42 晚 0.4 s）。
- **EXECUTION ×12 逐发实测**：**147.66**, 149.00, 149.92, 150.84, 151.76, 152.70, 153.62, 154.53, 155.47, 156.39, 157.31, 158.23。首发是**软起音**（vocal 147.68 −43 dB、mix 147.66 起；主元音 147.92–148.00；CTC 148.02 = 元音）；2–12 发为 base+large CTC 一致的词起点（差 ≤0.04 s），间隔 ≈0.92 s。第 12 发跨 158.23–159.04。
- **六数词实测**：EIN **159.08**, DOS **159.58**, TROIS **159.98**, NE **160.42**, FEM **160.90**, LIU **161.22**, EXECUTION **161.82**（能量谷 + CTC large；LRC 158.74/159.26/159.80/160.33/160.49/160.86/161.12 整体早 0.3–0.5 s 且 NE/FEM 挤在一起）。
- **副歌 1 硬点**：STIMULATIONS **61.86**（/s/ 61.86–61.94；CTC 62.12 = 元音）；SATISFACTION **65.78**（/s/ 65.76–65.84，hi −3.5 dB；CTC 65.83–65.87；LRC 64.84 早 0.9 s）；`If I can make you happy` **66.42**；`Then I can` **63.05**；`Then I can be your only` **63.76**；`EXECUTION`(happy) **69.65**；`SIMULATION` **73.18**。
- **LOVE（177.50–192.56）**：`I've studied` 177.50；`I've studied how to properly` 178.60（`I've studied` 在 177.50 与 178.60 **各唱一次**，共两遍）；`LO-O-OVE` 180.08；`Question me` 181.15；`Question me I can answer all` 182.17（Question me 两遍）；`LO-O-OVE` 184.23；`I know the algebraic expression of` 185.21；`LO-O-OVE` 187.90；`Though you are free` 188.59；`I am trapped` 190.10；`Trapped in` 190.94；`LO-O-OVE` 191.62（vocal 止 192.50）。
- **两个大器乐空档（vocal stem 实测近静音）**：133.6–147.6（8 小节，vocal 止 133.56，下一句 147.66）；192.56–206.00（13.4 s，vocal 静音、mix mid≈0.02、仅 low/鼓）。所以 `ILLEGAL ARGUMENTS → EXECUTION×12` 与 `LO-O-OVE → 末次 EXECUTION` 之间**没有**人声。
- **节拍**：全曲 **130.000 BPM 恒定**（period 0.4615521 s，offset 0.320 s，4/4）；459 拍（k=0..458，0.320–211.711）、115 重拍；7 个 64-beat 窗口拟合 BPM 129.893–130.048；kick 残差 std 7–12 ms → **无变速 / 无半拍段**。
- **60 s 后 98 个显示行（L26–L123）**，严格沿用 `work/render/js/after/cues.js` 的 LINES 显示分行与文本（逐行比对 0 处差异；id 顺延唯一；`cues.js` 里 L26 之后 id 全是 "L26" 的占位在本文件被改成 L26…L123；顺序/文本/索引一一对应）。

## 1. 交付物

| 文件 | 内容 |
|---|---|
| `timeline_after.json` | 主数据：`lines`（=旧 `lyrics` 别名，123 行，含 `id/start/end/text/words/keywords/confidence/note/sentence_id/source`）、`beats` 459、`downbeats` 115、`bpm/beat_period/beat_offset`、`accents` 977（kick 385/snare 229/hat 114/section 24/synth 16/vocal 209）、`energy`（=`energy_curve`，6358 点 @30 fps：times/rms/low/mid/high/combined）、`sections` 16、`t_if_can`、`key_moments`（=CUE，65 键 + executions/lefts）、`beat_fit`、`drum_timing`、`audio`、`residual_risks`、`notes` |
| `cues_after.json` | 60 s 后精简 cues：L25–L123（99 条）`{id,start,end,text,keywords,confidence}` + `key_moments`（与 cues.js CUE 同名 65 键）+ `executions`（13）+ `lefts`（6）+ `sections` + beat grid；`finalExe=206.00`, `musicEnd=207.27`, `silenceFrom=207.30` |
| `SCHEDULE_DRAFT.md` | 全曲结构、逐句排期表、硬点修正表、与 LRC 差异、证据等级 |
| `hard_points.csv` | cue → 时间 → 行 id/text（给合并用） |
| `selfcheck.json` | 自检结果（见 §7） |
| `whisper_full.json` | faster-whisper large-v3 全曲转写（**0–103.22 s**，25 段；CPU 时间预算所限在此停止；只作文本/粗时间先验） |
| `whisper_full_merged.json` | large-v3 0–103.22 s + small.en tail 尝试的说明（tail 幻觉，仅留档，**不可作时间依据**） |
| 音频（`work/render/audio/`） | `master_full.wav`（48 kHz / stereo / 24-bit，211.906667 s，61.0 MB）、`master_after60.wav`（同格式，60.000 s→尾，151.906667 s，43.7 MB） |
| 音频分析（本目录） | `master16k_mono.wav`、`master48k_mono.wav`、`vocals_full48k.wav`（0–65 s 旧 ft stem + 65–212 s 新 htdemucs single stem）、`vocals_full16k.wav`、`vocal_feats.npz`（2.5 ms hop 人声能量/高频/flux）、`mix_feats.npz`、`beats_energy.json`、`lines_after_sentences.json`、`forced_align_blocks_base.json`、`forced_align_blocks_large.json`（词级 CTC） |

保留未动：`work/analysis/timeline.json`、`work/render/js/` 旧文件、根目录成片/QA。**未修改** `work/render/js/after/cues.js`（由 lead 合并）。

## 2. 方法（全部脚本在 `work/analysis/after/`，可复现）

### 2.1 源与母带
- 源：`音源/Mili - world.execute (me) ;.flac`（192 kHz/24-bit，211.906667 s）。
- `ffmpeg -i src -ar 48000 -ac 2 -c:a pcm_s24le master_full.wav`；`-ss 60` 同法导出 `master_after60.wav`（151.906667 s，起点精确到 60.000 s）；另导出 16k/48k mono 供分析。
- 尾静音（实测 48 kHz mono RMS，0.5 s 窗）：207.0 −18.4 dB，207.5 −54.2 dB，208.0 −66.2 dB，210.0 −67.0 dB，211.5 −75.3 dB。**音乐 end 取 207.18（energy 过零/阈值），207.27 后仅尾音；207.3 起视为静音**。

### 2.2 Whisper（仅先验，不作时间）
- `transcribe_full.py`：faster-whisper **large-v3**，CPU int8，`language=en, beam_size=8, temperature=0, word_timestamps=True, condition_on_previous_text=True, vad_filter=False`，`initial_prompt`=全曲官方歌词（仅拼写先验）。
- 模型缓存：`models/large-v3-local`（直接从 hf-mirror curl 3.09 GB，绕开 huggingface_hub 卡 0 MB 的问题）。运行至 **103.22 s**（CPU 14 线程满载、用户机卡顿，lead 在 23:09:55 终止）后写 `whisper_full.json`（25 段，0–103.22）。
- 尾段（103–212）用 `small.en` 尝试：整段 tail（`transcribe_tail.py`）出现大面积跳过（103–130/155–181 未出）与 EXECUTION 循环幻觉；10 s 分块（`transcribe_chunks.py`）在 103–133 可用但只跑到一半被停 → 全部**丢弃**，仅留 `whisper_full_merged.json` 说明。**最终时间不取 Whisper**（large 的已知偏差：句首平均早 0.10–0.44 s，例如 If (L25) 58.96 vs 59.39、EXECUTION(happy) 69.30 vs 69.65、SIMULATION 72.86 vs 73.18；但 large 对 103.22 前的歌词文本/段落边界判断可靠，用于核对文本与"没有漏句"）。

### 2.3 人声分离（低资源、单模型）
- 第 1 次 `htdemucs_ft`（4 模型并行）90 s 后被 lead 因用户机卡顿终止（未出 stem）；**没有重启 ft**。
- 随后只用 **单模型 `htdemucs`** 对 `master_after60.wav`（152 s）分离：`OMP_NUM_THREADS=2`、BelowNormal 优先级、`--jobs 1`，耗时 **82.6 s**（`run_demucs_low.py`），输出 `stems/htdemucs/{vocals,drums,bass,other}.wav`（44.1 kHz/16-bit stereo；人声 resample 到 48 k mono）。CPU 峰值约 55%，未影响用户。
- 合并人声轨 `vocals_full48k.wav`：**0–65 s 用上一轮 `htdemucs_ft` 的 `vocals48k.wav`（质量更好）**，65–211.9067 s 用新 single stem（60 s 起点 skip 5 s 拼接）。0–60 s 的 65 s 旧 stem 与旧时间轴一致。
- 实测：vocal stem 在 133.6–147.6 s、192.6–205.9 s 能量 < −50 dB（静音/底噪），故这两段**确认无人声**；`voiced segments (db40 > −30, gap<0.1)`：59.38–134.14、147.90–192.73、206.02–207.12。

### 2.4 强制对齐（Wav2Vec2 base + large，块级）
- 不用 torchaudio pipelines（下载慢），用 `transformers`：`facebook/wav2vec2-base-960h` 与 `facebook/wav2vec2-large-960h-lv60-self`，从 modelscope 镜像直下（`models/wav2vec2-*`）；`Wav2Vec2ForCTC` + `torchaudio.functional.forced_align`（字符级 CTC Viterbi，blank=pad=0），自写分词（空格 token `|`，`'` 保留，`-` 作音节分隔）。
- **块级对齐** `ctc_blocks.py`：把连续几句合成一块（B1…B9，60.28–74.12 / 73.95–88.99 / 88.72–103.55 / 103.44–118.42 / 118.34–133.60 / 147.40–162.25 / 162.30–177.25 / 177.02–192.80 / 205.70–207.70），避免逐句小窗把相邻句/领字带偏。早先逐句 pass1（`forced_align_base_mix_pass1.json`、`forced_align_base_vocal_pass1.json`）因窗口污染不可用，仅留档。
- **对齐文本必须与真实演唱一致**（这是本轮最关键的发现之一）：
  - `If I can, if I can give you all the STIMULATIONS`（L26 含第二次 If I can）；
  - `Then I can, then I can be your only SATISFACTION`（L28 含第二次 Then I can）；
  - 副歌 3 同理：`If I can, if I can give them all the EXECUTION`、`Then I can, then I can be your only EXECUTION`（L67/L68，初版漏了重复的 If I can/Then I can，CTC 词序错位；补上后 base/large 一致：IF2 163.78、I 164.21、CAN 164.36）；
  - LOVE：`I've studied, I've studied how to properly LO-O-OVE`、`Question me, Question me I can answer all LO-O-OVE`（L73/L74，各重复两次；初版漏重复导致 STUDIED 占 1.2 s）；
  - `If I'm the only god`（singular；CTC 探针 GOD conf 0.73 vs GODS 0.55，取 god）；
  - `LO-O-OVE` 用 `LO-O-OVE`（`-`→音节间空格，对齐成 LO O OVE）。
- 交叉验证：base/large 对全部 54 句首词的平均绝对差 0.077 s / 0.058 s，中位差 0.037 / 0.013 s（见 §7）。逐词表 `forced_align_blocks_base.json` / `_large.json`。
- 词表探针 `probe_words.py` 用于歧义文本比较（mean token conf）：SATISFACTION 0.149 vs SOLACE 0.228（模型听感偏向 "solace"，但官方/多源歌词为 SATISFACTION，且时长 65.78–66.40 可容纳 4 音节，保留 SATISFACTION 并标风险）；`OH MY SWITCH ROLE` 0.147 vs `I WILL SWITCH MY ROLE` 0.230（→ 见 §6 L45）；`IF I CAN MAKE YOU HAPPY` 0.338 vs `IF I CAN I CAN MAKE YOU HAPPY` 0.379（→ 见 §6 L29）；`THE EXECUTION` 69.61 vs 全句重对齐 `I WILL RUN THE EXECUTION` 69.87（说明 EXECUTION 起点 69.63–69.65 稳）。

### 2.5 声学 onset 精修（vocal-stem 2.5 ms 包络 + 高频）
- `vocal_features.py`：STFT win 1024 / nfft 2048 / hop 120（2.5 ms）；vocal band 200–5000 Hz RMS dB（20/40 ms 平滑）、70–300/300–3500/3500–12000 带、40-mel superflux、hi-band 平滑。`mix_features.py` 同参对原混音（35–130/300–3500/3500–12000 + flux）。
- 原则：**CTC 词起点一般落在元音/音节核上，辅音前导（/s/ /f/ /ʃ/ /t/ /k/ /ð/）会晚 0.03–0.15 s；Whisper 常早 0.1–0.4 s**。句首/关键词最终时 = 在 CTC 起点附近（−0.45…+0.1 s）由人声能量谷→上升点与 hi-band 擦音/爆破起点判定；有明确擦音（STIMULATIONS 61.86、SATISFACTION 65.76、SIMULATION 73.18、VIBRATIONS 106.06、EXECUTION 首音、ISOLATION 117.64 等）以擦音为起点；纯元音起始（If 等）用能量上升沿；CTC 只作锚（±0.3 s 内）。
- `onset_probe.py` 自动给出每句首/关键词的谷值/onset/高频峰，供人工取舍；最终 overrides 硬编码在 `build_final.py`（`OV`/`SENT_END`/`CUE`），每个覆盖行在 `note` 里写明依据（base、large、能量/hi 数值、LRC、Whisper）。未覆盖的词按 large CTC 词起点，末词终 = `SENT_END`（取 CTC 词末或能量收尾）。
- **显示分行**：`lines` = 旧 L01–L25 + L26–L123（cues.js 的 98 条子行，文本逐字一致）。每行 `words` 为对应句词表的子区间（起点=句词起点；末词 end=下一词起点/句末），`keywords` = 行内大写强调词（无强调时取首词）；"ILLEGAL ARGUMENTS" 两个词、EXECUTION 每行一个、LO-O-OVE 单词等。三个重复段（EXECUTION×12、I've studied×2、Question me×2）的重复词分别落行（L81–L92 每发一行；L111 与 L112 两次 I've studied；L114 与 L115 两次 Question me）。
- 句末/行末：显示行 end 取下一显示行 start（当间隔 ≤0.5 s，实现无缝覆盖）；有器乐间隙处取末词 end+0.06（如 ILLEGAL ARGUMENTS 133.62、LO-O-OVE 192.56）；末行 end=207.14。

### 2.6 节拍 / 鼓 / 能量
- `beats_energy.json` ← `analyze_full.py`（drums stem 60–212 用新 htdemucs single；0–60 沿用旧 ft 分析）。
  - kick：35–130 Hz Hilbert 包络逐拍（±70/80 ms）取峰，阈值 0.28×p95；60+ 检出 **259** 个（329 拍中），0–60 旧 126 个 → 385。残差（峰−网格）：60+ mean −3.46 ms / std 9.11 / max 34.84（p95 20.38）；0–60 mean −0.54 / std 7.25 / max 22.95；全曲 −2.50 / 8.65 / 34.84 → 全部 <1 帧（33.3 ms）除单点 34.8 ms（≈1.05 帧，150.8 附近）。
  - snare：1.2–5 kHz 带峰，奇数拍=backbeat 2/4 + 强偶数拍 fill；旧 64 + 新 165 = 229；60+ mean −18.15 / std 7.29 / max 30.39（高频瞬态先于 kick 峰，正常）。hat：7–15 kHz 强 hit；旧 23 + 新 91 = 114；60+ mean −12.60 / std 17.20。snare/hat 是带能量近似，不是独立鼓谱。
  - accents 总数 977 = kick 385 + snare 229 + hat 114 + section 24 + synth 16 + vocal 209（旧 271 + 新 706）。每条 `{t, s, k, strength, kind, beat_index?, tag?, note?}`（`s`=`strength`，`k`=`kind`）。
- **全曲 130 BPM 验证**：固定网格 0.320+k×0.4615521 对全部 459 拍；每 64 拍窗口对实际 kick 峰做线性拟合 → BPM 130.048/130.003/130.020/129.893/130.020/130.014/129.973，offset 0.319–0.321，std 5.3–11.6 ms；**没有任何窗口偏离 130 BPM** → 全曲恒定 130 BPM、4/4、无变速/半拍。kick 起音（25% 上升）平均比峰早 ~14 ms（旧分析），要严格贴鼓皮攻击用 beat−0.014。
- **能量曲线**（`energy`）：原混音 48k mono，30 fps，t=i/30，i=0..6357（0–211.9，**6358 点**）；RMS 40 ms 居中；4096-pt STFT（hop=1600）功率和：low 40–160、mid 300–3500、high 4000–12000；每通道 **全曲** 2–99 百分位 robust 归一化；`combined=0.45*rms+0.20*low+0.20*mid+0.15*high` 再 0–100 归一化。**与旧 0–60 曲线差异仅来自归一化范围**（全曲 vs 仅前 60 s），相对形状一致；`index_rule: i=round(t*30)`。
- 段落能量（combined 均值，全曲归一化）：S01 .243 / S02 .444 / S03 .352 / S04 .397 / **S05 .611** / S06 .388 / S07 .389 / S08 .473 / S09 .504 / S10 .381 / S11 .388 / **S12 .605** / **S13 .580** / S14 .281 / S15 .319 / S16 .003。S05 峰值在 59.40（old 报告 1.0 是旧归一化）。

## 3. 硬点证据表（最终值 vs 先验/模型）

| 项目 | 最终 | base CTC | large CTC | LRC 先验 | 声学依据（vocal stem，除注明） | 判断 |
|---|---:|---:|---:|---:|---|---|
| STIMULATIONS | **61.86** | 62.12 | 62.14 | 61.86 | /s/ 61.86–61.94（hi 峰 61.90，old ft）；vowel 61.95；CTC 62.12=元音 | 强（旧 ft 分析+本轮复现） |
| If2 / I / can / give / you / all / the | 60.33 / 60.77 / 60.95 / 61.21 / 61.42 / 61.62 / 61.76 | （L26 整句 IF 60.40） | （IF 60.40） | 60.33 / 60.77 / 60.95 / 61.21 / 61.42 / 61.62 / 61.76 | 旧 ft 能量瓣（60.34 起音、60.77/60.95/61.22…）+ CTC 后半 61.22/61.48/61.76/61.88 | 强（前 4 词）/ 中（all/the） |
| Then I can | **63.05** | 63.08 | 63.16 | 63.05 | 谷 63.02–63.04、/ð/ 63.04–63.10、vowel 63.12–63.30；I 63.40（Whisper）、can 63.58（hi /k/ 63.62–66） | 中（±0.05） |
| Then I can be your only | **63.76** | 64.03 | 64.03 | 63.78 | 谷 63.70–74、hi /ð/ 63.76（−5.7）、vowel 63.78；CTC 把整句起点放在 64.03（晚 0.27） | 中 |
| SATISFACTION | **65.78** | 65.83 | 65.87 | 64.84 | /s/ 65.76–65.84（hi −3.6/−4.1/−4.4），db 低至 −24（清擦音）；vowel 65.86；CTC 65.83–65.87；LRC 早 0.9 s | 中强（起点）；内部 sac 音节 ±0.1–0.2 |
| If I can make you happy | **66.42** | 66.89 (If) | 66.89 | 66.43 | 谷 66.42–66.46（−17.6/−19.7）、rise 66.48；If 长元音至 66.9；CTC I 66.89, can 67.41, make 67.71, you 67.95, happy 68.15–68.51 | 起点中（±0.06）；文案/内词弱（见 §6） |
| I will run the EXECUTION | 68.68 / 68.85 / 69.11 / 69.35 / **69.65** | I 68.71, … THE 69.57, EXE 69.83 | I 68.69, WILL 68.85, RUN 69.11, THE 69.35, EXE 69.63 | 68.29/68.44…/69.63 | 谷 68.64、rise 68.68（I）；/ks/ hi 69.68–69.80、vowel 69.80；Whisper EXE 69.30 早 | 强（EXE 69.65） |
| Though we are trapped | **70.42** | 70.50 | 70.53 | 70.42 | 谷 70.40（−11.2）、/ð/ 70.42–48、vowel 70.52；Whisper 70.24 早；trapped end 71.86 | 中 |
| In this strange strange / SIMULATION | 71.94 / 72.10 / 72.32 / 72.78 / **73.18** | 71.94… SIM 73.22 | 71.94… SIM 73.24 | 71.49/72.55 | CTC base/large 一致；SIMULATION /s/ 73.1x；LRC 72.55 早 0.65 s | 中强 |
| If I'm an eggplant | 74.15 | 74.23 | 74.15 | 74.13 | CTC large | 中强 |
| Then I will give you my / NUTRIENTS | 75.72 / **77.13** | 75.77 / 77.29 | 75.77 / 77.17 | 75.47 / 77.08 | 谷 75.70、/ð/ 75.74、vowel 75.78；NUTRIENTS CTC 77.13–17 | 中 |
| If I'm a tomato / ANTIOXIDANTS | 77.95 / **80.68** | 77.97 / 80.68 | 77.95 / 80.68 | 77.88 / 80.27 | CTC；LRC ANTIOXIDANTS 早 0.4 s | 强 |
| If I'm a tabby cat | **81.60** | 81.64 | 81.64 | 81.32 | ANTIOXIDANTS sibilant 81.51–55；I'm 82.04（large 82.10）, a 82.38, tabby 82.48, cat 82.80–83.02 | 中（起点 ±0.05） |
| Then I will purr for your / ENJOYMENT | 83.03 / 84.58 | 83.14 / 84.60 | 83.16 / 84.58 | 82.93 / 84.55 | 谷 83.00、/ð/ 83.04–08、vowel 83.16；CTC | 中（起点） |
| If I'm the only god / EXISTENCE | 85.34 / **88.35** | 85.36 / 88.35 | 85.34 / 88.35 | 85.34 / 87.47 | CTC 两模型一致；EXISTENCE 88.35–88.87；LRC 早 0.88 | 强 |
| Switch my gender | **88.86** | 88.88 | 88.90 | 88.83 | /s/ 88.74–88.80（与前词 EXISTENCE −ence 的 /s/ 相连）；88.86 后 vowel 稳；CTC 88.88–90 | 中强 |
| To F to M | 90.45 / 90.72 / 91.46 / 91.74 | 90.46/90.76/91.44/91.68 | 90.48/91.24/91.46/91.96 | 90.15–92.0 | 谷 90.42、rise 90.46；F/M 是拖长音，内词 ±0.15 | 起点强；内词弱 |
| And then do whatever | 92.20 | 92.24 | 92.20 | 92.03 | CTC | 中 |
| From AM to PM | **94.10** | 94.12 | 94.14 | 93.63 | 谷 94.08 −27、/f/ hi 94.12、vowel 94.20；Whisper 93.92（早 0.18）；LRC 早 0.5 | 强 |
| Oh my switch role | **95.72** | 95.98 | 95.70 | 95.52 | 谷 95.68、rise 95.75；SWITCH /s/ 96.19–96.27；ROLE 97.25（CTC）；**或为 "I will switch my role"**（见 §6） | 起点中；文案弱 |
| To S to M / So we can enter | 97.93 / 99.45 | 97.91 / 99.49 | 97.93 / 99.55 | 97.40 / 99.29 | S 98.65、to 98.85、M 99.28；So /s/ 99.45–99.53、vowel 99.57；CTC | 中强 |
| The trance, the trance | 101.59 | 101.59 | 101.59 | 101.14 | CTC 两模型一致（101.59/101.79/102.51/102.73）；LRC 早 0.45 | 强 |
| If I can (L49) | **103.68** | 103.78 | 103.80 | 103.54 | 谷 103.59–63、rise 103.67–71；CTC 103.78=元音 | 中强 |
| If I can feel your / VIBRATIONS | **104.39** / **106.06** | IF 104.76, VIB 106.06 | IF 104.72, VIB 106.48 | 104.32 / 105.93 | L49 之后 dip 104.35→hi 104.39；VIBRATIONS 强 onset 106.06（db −10.9→−3.5）；base 106.06 vs large 106.48 | 中（VIB 强） |
| Then I can / Then I can finally be / COMPLETION | 107.41 / 108.37 / **110.39** | 107.42 / 108.37 / 110.39 | 107.41 / 108.37 / 110.39 | 107.25 / 107.78 / 109.91 | CTC 两模型一致；VIBRATIONS 尾 sibilant 107.06–14；LRC COMPLETION 早 0.48 | 强 |
| Though you have left | **111.07** | 111.09 | 111.07 | 110.96 | CTC；energy dip 111.06 | 强 |
| You have left ×4 | **112.49, 113.43, 114.36, 115.26** | 112.41, 113.35, 114.27, 115.22 | 112.49, 113.43, 114.36, 115.26 | 112.03, 113.10, 114.16, 114.96 | CTC 两模型等间隔 ~0.94 s；能量谷 112.30/112.82/113.70/114.10/115.04 支持；LRC 不规则且早 0.35–0.45 | 强 |
| You have left me in / ISOLATION | **116.20** / **117.64** | 116.14 / 117.66 | 116.22 / 117.64 | 116.04 / 117.09 | 116.04 hi 是前词 /f/ 尾，vowel 116.20；ISOLATION hi /s/ 117.72；CTC 117.64；LRC 早 0.55 | 强 |
| If I can / If I can erase all the pointless / FRAGMENTS | 118.56 / 119.50 / **121.66** | 118.56 / 119.48 / 121.66 | 118.56 / 119.50 / 121.66 | 118.42 / 119.22 / 120.84 | CTC 一致；LRC FRAGMENTS 早 0.82 | 强 |
| Then maybe / Then maybe you won't leave me so | 122.20 / 123.11 | 122.19 / 123.11 | 122.20 / 123.11 | 121.91 / 122.97 | CTC 一致 | 强 |
| DISHEARTENED | **125.15** | 125.13 | 125.15 | 124.57 | hi 124.83、谷 124.87、rise 124.90；CTC 125.13–15；LRC 早 0.58 | 强 |
| Challenging your God | **125.89** | 125.89 | 125.89 | 125.91 | CTC 一致；GOD 127.73–128.58 | 强 |
| You have made some | **129.08** | 129.07 | 129.09 | 128.03 | CTC 一致；能量谷 128.65/rise 128.67 提示或为 128.70（见 §6） | 中（±0.35） |
| ILLEGAL ARGUMENTS | **131.50** / 132.64 | 131.56 / 132.60 | 131.52 / 132.64 | 131.50 / — | ILLEGAL 谷 131.32、rise 131.37（probe）；CTC 131.52；ARGUMENTS CTC 132.64；结束 133.56 | 中强 |
| EXECUTION ×12 | **147.66**, 149.00, 149.92, 150.84, 151.76, 152.70, 153.62, 154.53, 155.47, 156.39, 157.31, 158.23 | 148.06, 149.00, 149.92, 150.84, 151.76, 152.70, 153.62, 154.54, 155.47, 156.39, 157.31, 158.23 | 148.02, 149.00, 149.92, 150.84, 151.76, 152.70, 153.62, 154.53, 155.47, 156.39, 157.31, 158.23 | 147.57, 148.35, 149.42, 150.49, 151.55, 152.34, 153.16, 154.22, 155.02, 156.08, 156.88, 157.93 | 首发：vocal 147.64 −52→147.68 −43→147.92 −22→147.96 −12.9→148.00 −9.6；mix mid/hi 147.66 起；主元音 147.92–148.00；CTC 148.02=元音。2–12：CTC 等间隔 0.92 s，能量谷/峰匹配；第 12 发 158.23–159.04 | 强（2–12 发 ±0.04）；首发为软起音（±0.06） |
| EIN / DOS / TROIS / NE / FEM / LIU / EXECUTION | **159.08 / 159.58 / 159.98 / 160.42 / 160.90 / 161.22 / 161.82** | 159.17 / 159.53 / 159.95 / 160.45 / 160.87 / 161.35 / 161.51 | 159.11 / 159.55 / 159.97 / 160.47 / 160.89 / 161.39 / 161.89 | 158.74 / 159.26 / 159.80 / 160.33 / 160.49 / 160.86 / 161.12 | 能量谷：159.04–06、159.42–52、159.94、160.30–38、160.70–86、161.18、161.58–80；瓣：159.08–38/159.58–90/159.98–160.26/160.42–66/160.90–161.14/161.22–54/161.82–162.75；CTC 大体重合 | 强（EIN/DOS/TROIS/FEM）；中强（NE/LIU 短，±0.04） |
| If I can / If I can give them all the / EXECUTION (chorus 3) | **162.80** / **163.78** / **165.61** | 162.86 / 163.80 / 165.62 | 162.86 / 163.78 / 165.60 | 163.00 / 164.06 / 164.86 | 能量：谷 162.75、rise 162.79–83（If1）；IF2 163.78（lab）；GIVE 164.62、THEM 164.82、ALL 165.16、THE 165.30、EXECUTION 165.61（/ks/ 165.72）；重复 "If I can" 已按官方文本 | 强 |
| Then I can / Then I can be your only / EXECUTION | 166.20 / 167.40 / **169.32** | 166.18 / 167.40 / 169.32 | 166.48 / 167.40 / 169.34 | 165.65 / 166.98 / 168.85 | base/large 一致处多（I 167.00, CAN 167.12, THEN 167.40, ONLY 168.88, EXE 169.32）；THEN/YOUR 等 base vs large 差 0.2–0.3；取 base | 中 |
| If I can have you back | **170.25** | 170.22 | 170.25 | 169.92 | CTC；能量 probe 169.84/169.92（或与 EXECUTION 尾重叠） | 中（±0.15） |
| I will run the / EXECUTION | 172.03 / **173.00** | 172.11 / 172.99 | 172.07 / 173.01 | 171.78 / 172.84 | 谷 171.92–96、rise 172.00–04；EXECUTION /ks/ 173.08–12、vowel 173.20；LRC EXE 早 0.16 | 中强 |
| Though we are trapped | **173.89** | 173.57 | 173.89 | 173.91 | large=173.89 与 LRC 一致；base 173.57 偏早 | 中（±0.1） |
| We are trapped ah | 175.28 / 175.55 / 175.68 / **176.75** | …AH 177.03 | …AH 176.75 | 174.98 | large：TRAPPED 175.69–176.45、AH 176.75–177.25；能量 176.65–177.25 持续 −5…−8 dB，支持 AH 176.75（base 177.03 晚） | 中 |
| I've studied | **177.50** | 177.60 | 177.58 | 177.14 | 谷 177.45、rise 177.48；studied 177.94；LRC 早 0.36 | 中强 |
| I've studied how to properly / LO-O-OVE | **178.60** / **180.08** | 178.60 / 180.38 | 178.60 / 180.34 | 178.21 / 180.06 | 重复 I've studied：178.60/178.90；how 179.37、to 179.62、properly 179.83；LO-O-OVE 谷 180.03–07、rise 180.11；CTC 180.34=元音 | 中强 |
| Question me / Question me I can answer all / LO-O-OVE | **181.15** / **182.17** / **184.23** | 181.21 / 182.17 / 184.23 | 181.21 / 182.17 / 184.23 | 180.86 / 181.95 / 184.07 | 谷 181.15、rise 181.17；重复 Question：182.17/182.87；I 183.11, can 183.31, answer 183.65, all 184.07；LO-O-OVE 184.23（CTC 两模型） | 中强 |
| I know the algebraic expression of / LO-O-OVE | **185.21** / **187.90** | 185.23 / 187.73 | 185.21 / 187.93 | 184.88 / 187.53 | I 185.21…；LO-O-OVE 谷 187.87、rise 187.90（large 187.93；base 187.73 偏早） | 中强 |
| Though you are free | **188.59** | 188.57 | 188.59 | 188.60 | CTC；valley 188.56、rise 188.60 | 强 |
| I am trapped | **190.10** | 190.14 | 190.10 | 189.66 | CTC（I 190.10, am 190.28, trapped 190.49）；LRC 早 0.44 | 中 |
| Trapped in / LO-O-OVE | 190.94 / **191.62** | 190.92 / 191.62 | 190.94 / 191.64 | 190.72 / 191.51 | CTC 两模型一致；LO-O-OVE 191.62–192.50 | 强 |
| 末次 EXECUTION | **206.00** | 206.19 | 206.06 | 206.42 | vocal 205.98 −53.5→206.02 −30.7→206.06 −14.4→206.14 −7.9；mix 206.02 起；CTC large 206.06；vocal 止 207.12；LRC 晚 0.4 | 强 |
| musicEnd / 静音 | **207.267**（30fps RMS<0.03 阈值；207.18 后已 < −35 dB，207.5 −54 dB）/ 207.3 起静音 | — | — | 207.45 | mix RMS：207.0 −18.4、207.5 −54.2、208.0 −66.2 dB；vocal 止 207.12 | 强 |

> 表中 base/large CTC 列是**句首词**（或该关键词）的 CTC 起点（base/large 两句首词均值在 `selfcheck.json`）。LRC 列取 `lrc_prior_from_cues.json` 的显示行 start。

## 4. 节拍 / 能量 / 段落（数字）

- **拍点**：459 拍 `t_k=0.320+k×0.4615521`（k=0..458；0.320, 0.782, 1.243, … 211.711）；重拍 k≡0 mod 4 → 115 个（0.320, 2.166, …, 210.786）。0–60 的 130 拍与旧 `timeline.json.beats` 逐点一致（max diff 0）。
- **全曲恒定**：7 个 64-beat 窗口拟合（`beat_fit.tempo_windows_64beats`）：

| 窗口（time） | n kicks | BPM | offset | 残差 std |
|---|---:|---:|---:|---:|
| 0.320–29.859 | 58 | 130.048 | 0.320 | 5.34 ms |
| 29.859–59.399 | 62 | 130.003 | 0.319 | 7.96 ms |
| 59.399–88.938 | 63 | 130.020 | 0.319 | 6.94 ms |
| 88.938–118.477 | 62 | 129.893 | 0.320 | 11.60 ms |
| 118.477–148.017 | 65 | 130.020 | 0.319 | 7.52 ms |
| 148.017–177.556 | 62 | 130.014 | 0.319 | 7.33 ms |
| 177.556–207.095 | 59 | 129.973 | 0.321 | 8.71 ms |

→ 均 ≈130.00、无累积漂移、无半拍/变速。
- **鼓残差**：见 §2.6 / `timeline_after.json.beat_fit` / `drum_timing`。snare/hat 为带能量近似；kick 最可靠。60+ 有 70 拍无 kick（间奏/停顿/切分；如 133.25–147.5 间奏、192.6–205.9 尾奏里的空拍）。**空缺拍**未逐一列出（beat 列表仍给全 459 拍，网格不受影响）。
- **段落表**见 `SCHEDULE_DRAFT.md §1` / `timeline_after.json.sections`（16 段，含 energy/energy_peak/rms/low/mid/high 均值 + evidence）。段界：0.000/15.090/29.861/44.630/59.400/74.168/88.938/103.708/118.477/133.247/147.660/162.800/177.500/192.580/206.000/207.180/211.900。
- **能量曲线**：见 §2.6；`energy` 与 `energy_curve` 为同一对象（6358 点）。`rms/low/mid/high/combined` 均 0–1。旧 `audio_data.js` 的读取方式（`ENERGY[i]`、i=round(t*30)）仍适用，但 0–60 的数值因全曲归一化略有变化（例如旧 0–60 的 combined 0.149 在旧归一化下=0.243 新归一化；绝对形状不变）。

## 5. 60 s 后歌词文本核实（与官方先验/Whisper 的差异）

- **重复句**（已用 CTC 重跑确认，歌词文本以官方为准）：`If I can, if I can give you all the STIMULATIONS`；`Then I can, then I can be your only SATISFACTION`；`If I can, if I can give them all the EXECUTION`；`Then I can, then I can be your only EXECUTION`；`I've studied, I've studied how to properly LO-O-OVE`；`Question me, Question me I can answer all LO-O-OVE`。
- Whisper large-v3（0–103.22 s）的**文本错听**（官方文本为准）：`If I can live, I can give you all the simulations`（实为 If I can, if I can give you all the STIMULATIONS）；`only solace`（SATISFACTION）；`But surely, I can make you happy`（If I can make you happy）；`set on all my engines`（sit on all my TANGENTS）；`unwind my vision`（blind）；`Oh boy`（Oh we can travel）；`AD to BC`（A.D. to B.C.）；`purify your enjoyment`（purr for your ENJOYMENT）；`I will switch my role`（见下）。官方文本 + CTC 对齐 + 时长一致 → 采用官方文本。
- `god` 单数：`If I'm the only god`（CTC 探针 GOD 0.73 vs GODS 0.55）；`Challenging your God` 同。
- `EIN / DOS / TROIS / NE / FEM / LIU`：六个都实测（`NE`、`LIU` 有独立能量瓣，约 0.24–0.32 s；CTC 也各给一词）。
- **未确认/可能不同**：
  - **"Oh my switch role" vs "I will switch my role"**：官方 wiki 与题面为 "Oh my switch role"；但 Whisper large-v3 听成 "I will switch my role"，CTC 文本探针 `I WILL SWITCH MY ROLE` 0.230 > `OH MY SWITCH ROLE` 0.147，能量在 95.23–95.59（PM 延音）后 95.75/95.91 两个短瓣、96.20 sibilant、96.79 强瓣、97.25 瓣（= my/role）与 5 词切分吻合。**本时间轴显示文本保留官方 "Oh my switch role"**（与 cues.js 一致）；但若画面想按实际发音上字幕，可考虑 "I will switch my role"，其词时：I 95.72 / will 95.91 / switch 96.20 / my 96.79 / role 97.25。`key_moments.role`（行起点）不受影响。
  - **"If I can make you happy"**：Whisper "But surely, I can make you happy"（66.18 起）；CTC 探针 `IF I CAN I CAN MAKE YOU HAPPY` 0.379 ≥ `IF I CAN MAKE YOU HAPPY` 0.338。可能实际唱了两次 "I can"（"If I can, I can make you happy"）或 "If I can, if I can make you happy"。当前按官方一次 "If I can" 对齐：If 66.42–66.89（拖长），I 66.89，can 67.41，make 67.71，you 67.95，happy 68.15–68.52。**句首 66.42 与整句范围 66.42–68.52 可用；内部词/文案不确定**。
  - `SATISFACTION`：模型听感偏 "solace"（见 §2.4），但官方/多源歌词为 SATISFACTION，保留。
  - `I've studied` 重复两遍、`Question me` 重复两遍：官方文本里是两行（"I've studied / I've studied how to properly..."），已按两次对齐并分别给出 L111/L112、L114/L115。

## 6. 自检（`selfcheck.py` → `selfcheck.json`；`ok: true`，0 errors）

- **结构**：lines 123（L01–L123 唯一、连续）；L01–L25 的 start/end/text 与旧 timeline **逐项一致**；cues_after 99 条（L25–L123）与 timeline 的 start/end/text 逐条一致；key_moments 65 键全部等于对应行的 start（按重复行就近匹配）；executions[13] = L81–L92 + L99 的 start；lefts[6] = L65–L70 的 start；words 397 / keywords 155 / accents 977 / sections 16 / energy 6358；行与词单调、无重叠、在界内；`cues.js` 的 123 条显示文本与 timeline L01–L123 逐行 0 差异。
- **与 CTC 对照（54 个句首词）**：final − base：mean −0.046 s，mean|Δ| 0.077 s，median 0.037 s，max 0.47 s；final − large：mean −0.056 s，mean|Δ| 0.058 s，median 0.013 s，max 0.47 s。**>0.2 s 的偏差 5 个，全部是主动的声学覆盖**：L28 Then −0.265（63.76 vs 64.03）、L29 If −0.47（66.42 vs 66.89）、L50 If −0.332（104.39 vs 104.72）、L65 EXECUTION −0.36（147.66 vs 148.02）、L68 Then −0.283（166.20 vs 166.48）。其余 49 句首与 large 差 ≤0.2 s（多数 ≤0.06 s）。
- **声学 sanity（169 个新行首+强调关键词起点）**：用 vocal stem 40 ms dB 包络检查：`final − 自动能量上升沿`（自动法会在前词余音里取到更早的谷，因此偏负）mean +0.177、median +0.235、p95 +0.338、max +0.343 s；**早于自动上升沿 >40 ms 的只有 L99 (EXECUTION@161.82 vs auto 161.862，−42 ms，属于阈值噪声/可接受)**。`db(start−60 ms) > −16 且高于 start 处`（前词余音仍强、可能"早"）47 处——绝大多数是连续演唱中前词尾音/拖音（如 L26 60.33 前面是旧 can 的尾音，属 0–60 旧值；L30 63.05 前是 STIMULATIONS 的 sibilant），不是提前；`开始处 db < −22`（静音起点）22 处——均为 /s/ /f/ 等清擦音起始（如 SATISFACTION 65.78、EXECUTION 147.66）或软起音，属预期；`开始处已在元音峰` 81 处——多为 CTC 元音起点或词中；`谷在 0.25 s 前` 52 处（连续演唱无静音）。
- **"不早于音频 cue" 的保守判断**：句首/关键词不早于其声学能量上升沿（唯一例外 L99 −42 ms）；有擦音前导的均取擦音起点；纯元音/软起音起点有谷值/上升沿或 CTC 兜底。**没有任何起点早于前一句末尾**。最晚偏差集中在明文标注的弱项（§7）。
- **错词/漏句**：无漏句（98 个显示行 + 25 旧行；官方歌词所有句、12 发 EXECUTION、6 数词、13 个 EXECUTION 词、6 个 left、4 个 LOVE 全部覆盖）；文本 0 处与 cues.js 显示行不一致。**注意**：文本沿用官方/cues.js（含 "Oh my switch role"、"If I can make you happy"），与"实际听觉可能的变体"见 §5/§7。

## 7. 残余风险（诚实清单；同 `timeline_after.json.residual_risks`）

1. **L27–L28 内部词**（63.05–66.40）：快唱段。行首 63.05/63.76 与 SATISFACTION 起点 65.78 有能量/hi 证据；但 I/can/be/your/only 的词界为能量+节拍推断，±0.1–0.2 s。LRC 这些行（尤其 SATISFACTION 64.84、Then I can be your only 63.78）**不可用**。
2. **L29 文案/内词**：见 §5；句首 66.42 ±0.06；若实际为 "If I can, if I can make you happy"，词位会不同。
3. **L45 文案**："Oh my switch role" vs "I will switch my role"；行起点 95.72 稳，role 词位 97.25（官方切分）或 96.79（按 5 词实际）。
4. **L28/L29/L50/L65/L68 与 CTC 的偏差为有意 acoustic 覆盖**（见 §6）。
5. **L42 "F"/"M"**：拖长音，内词 ±0.15；行首 90.45 稳。
6. **L64 "You have made some"**：CTC 129.08；能量谷/上升沿在 128.65–128.67，可能实际从 128.70 开始（−0.38 s）。保守取 129.08（不早于元音），风险 ±0.35。
7. **L68 "Then I can" / "Then I can be your only"**：base vs large 在 THEN（166.18 vs 166.48）、I/CAN/YOUR 等上差 0.2–0.3 s；取 base；±0.15–0.2。
8. **L69 "If I can have you back"**：CTC 170.25；能量/ LRC 提示 169.92；可能 EXECUTION 尾与 If 重叠；±0.15。
9. **L71 "Though we are trapped"**：large/LRC 173.89 vs base 173.57；取 173.89（±0.1）。
10. **L72 "AH"**：large 176.75 vs base 177.03；能量支持 large；±0.1。
11. **EXECUTION×12 首发**：147.66 为软起音起点；若视觉要"字首主元音"用 147.92–148.02（CTC）；两者差 0.26–0.36 s。2–12 发 ±0.04。
12. **六数词 NE / LIU**：短（0.24–0.32 s），±0.04；EIN/DOS/TROIS/FEM 更稳。
13. **L73–L78 LOVE 内词**：base/large 大体一致（≤0.05–0.1 s），但 L74/L75 的部分功能词（ME/I/CAN/ALL/OF/TO）可能 ±0.05–0.1；LO-O-OVE 起点 180.08/184.23/187.90/191.62 有能量或 CTC 支撑。
14. **snare/hat 为频带近似**（非独立鼓谱），hat 的 60+ 均值 −12.6 ms/std 17.2 ms（阈值 0.70×p95 为设计选择）；kick 可靠。`accents` 中 new section/synth 事件是按能量+段落人工定义（非自动检测）。
15. **Whisper 未覆盖 103–212**：只对 0–103 有 large-v3 文本/粗时间；103 之后文本靠官方先验 + CTC + 能量。tail 的 small.en 结果已弃用。
16. **未做人类听审**：全部为信号+模型交叉。若需最后 1–2 帧级调校，建议试听抽检：SATISFACTION 65.78、`If I can make you happy` 66.42、Oh my switch role 95.72、EXECUTION 首发 147.66、EIN 159.08、NE 160.42、LO-O-OVE 180.08、final EXE 206.00。
17. 时长/帧：`duration` 取 211.900（6357 帧）；音频 211.906667（多 6.7 ms）。`duration_audio` 单列。`master_after60.wav` 151.906667 s（起点 60.000 样本级精确）。
18. 能量归一化范围换成全曲（0–211.9）而非旧 0–60；若某些 0–60 视觉用绝对阈值（非相对），需按旧 `energy_curve` 复算。

## 8. 复现命令（PowerShell，在项目根目录；`.venv-audio` 已装 torch 2.16 CPU / torchaudio / transformers / demucs 4.1）

```powershell
$b = "work/analysis/after"
# 1) 母带
ffmpeg -y -i "音源/Mili - world.execute (me) ;.flac" -ar 48000 -ac 2 -c:a pcm_s24le work/render/audio/master_full.wav
ffmpeg -y -ss 60 -i "音源/Mili - world.execute (me) ;.flac" -ar 48000 -ac 2 -c:a pcm_s24le work/render/audio/master_after60.wav
ffmpeg -y -i work/render/audio/master_full.wav -ac 1 -ar 16000 -c:a pcm_s16le "$b/master16k_mono.wav"
ffmpeg -y -i work/render/audio/master_full.wav -ac 1 -ar 48000 -c:a pcm_s24le "$b/master48k_mono.wav"
# 2) 人声 stem（单模型、2 线程、BelowNormal；82.6 s）
work/analysis/.venv-audio/Scripts/python.exe "$b/run_demucs_low.py"   # 输出 stems/htdemucs/{vocals,drums,bass,other}.wav
# 3) 特征 + 能量/鼓/拍
work/analysis/.venv-audio/Scripts/python.exe "$b/vocal_features.py"
work/analysis/.venv-audio/Scripts/python.exe "$b/mix_features.py"
work/analysis/.venv-audio/Scripts/python.exe "$b/analyze_full.py" --drums "$b/stems/htdemucs/drums.wav" --out "$b/beats_energy.json"
# 4) 句子表 + CTC（base & large；各 ~11 s / 27 s）
work/analysis/.venv-audio/Scripts/python.exe "$b/make_lines.py"
work/analysis/.venv-audio/Scripts/python.exe "$b/ctc_blocks.py" --model "$b/models/wav2vec2-base-960h" --audio "$b/vocals_full16k.wav" --out "$b/forced_align_blocks_base.json"
work/analysis/.venv-audio/Scripts/python.exe "$b/ctc_blocks.py" --model "$b/models/wav2vec2-large-960h-lv60-self" --audio "$b/vocals_full16k.wav" --out "$b/forced_align_blocks_large.json"
# 5) 生成/自检/文档
work/analysis/.venv-audio/Scripts/python.exe "$b/build_final.py"
work/analysis/.venv-audio/Scripts/python.exe "$b/selfcheck.py"
work/analysis/.venv-audio/Scripts/python.exe "$b/make_docs.py"
```
（`analyze_full.py` 参数名是 `--drums`；上面手滑多写了一个 `-`，实际为 `--drums`。）
Whisper：`transcribe_full.py` 用 `models/large-v3-local`（large-v3 int8，0–103.22 s 后停止）；`transcribe_tail.py`/`transcribe_chunks.py` 为已弃用的 small.en tail 尝试。

## 9. 环境 / 资源记录
- 新增安装（`.venv-audio`）：`torch 2.16.0+cpu`、`torchaudio 2.11.1+cpu`、`demucs 4.1.0`（+einops/julius/lameenc/safetensors/sphn）、`transformers 5.27.1`。
- 模型：`models/large-v3-local`（3.09 GB，hf-mirror curl）、`models/small-en-local`（461 MB）、`models/wav2vec2-base-960h`（360 MB）、`models/wav2vec2-large-960h-lv60-self`（1.20 GB），`models/torch/hub/checkpoints`（htdemucs 80 MB + ft 4×80 MB）。
- 资源控制：Whisper large-v3 14 线程跑 0–103.22 s 后被 lead 终止；htdemucs_ft 4 并发第一次被 lead 终止（未用）；之后只跑 1 个单模型 htdemucs（2 线程 BelowNormal，82.6 s）、CTC base/large（2 线程，各 ~11 / 27 s）、能量/特征 numpy（2 线程，~20 s）。最终无长驻后台进程。
- **未修改** `work/render/js/` 任何旧文件；`work/render/js/after/cues.js` 未动（lead 合并）；根目录成片/QA 未动。仅新增 `work/render/audio/master_full.wav`、`master_after60.wav`。
