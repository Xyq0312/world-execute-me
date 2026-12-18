# Mili《world.execute(me);》前 60 s 音频事件表 — 对齐报告

产物：`work/analysis/timeline.json`（主交付）、本报告、以及 `work/analysis/` 下可复现脚本/中间特征。
范围：0.000–60.000 s；帧率 30 fps（1 帧 = 33.333 ms；±1 帧 = ±33 ms）；时间全部秒，3 位小数。

## 0. 先看结论

- **节拍**：130 BPM（拟合 129.996 BPM），拍周期 **0.4615521 s**，拍点相位 `beat_offset = 0.320 s`（锚在 kick 峰值/瞬态中心；kick 25% 起音平均早 14 ms）。4/4，重拍每 4 拍。
- **段落**（实测，按 8 小节 = 32 拍对齐）：`0.000–15.090` 唤醒/创建；`15.090–29.861` 器乐模拟展开；`29.861–44.630` 几何测量；`44.630–59.400` 电流/时空/融合；`59.400–60.000` 进入 “If I can…” 的抬升段（仅 0.6 s 在窗口内，继续到 60 s 之后）。
- **两处重要修正**：
  1. **`If I can` 的实际人声起点是 59.390 s，不是 58.96 s。** 58.96–59.37 是句间空白；58.73–58.93 是第二个 `deeply` 的 “-ly”。59.39 的 /ɪ/ 起音与 59.400 的新层/重拍同时发生。
  2. 官方实际歌词是 **“If I can, if I can, give you all the STIMULATIONS”**，没有 “live”；`STIMULATIONS` 始于 **61.860 s**（已放 `post_60_preview`，超出 0–60 主体）。
- **精度声明**：句首与多数关键词有直接能量/擦音/谐波证据，估计误差在 ±1 帧内；`AC`（A 46.36 vs 对齐器 46.55）、`A.D.` 的 A、以及若干**句内功能词**（尤其 L05/L07/L11/L13/L21/L22）无法保证 ±1 帧，已在 JSON 中用较低 `confidence` 标注。详见 §8。

## 1. 数据与总流程

| 步骤 | 做法 | 产物 |
|---|---|---|
| 输入 | 原 FLAC（192 kHz，211.9 s）；已有 48 kHz 抽取 `first65.wav`（65.000 s，stereo）。保留原文件未动。 | `first65.wav` |
| 源分离 | 在 `work/analysis/.venv-demucs` 安装 torch 2.5.1+cpu / torchaudio 2.5.1 / demucs 4.0.1；`htdemucs_ft` 4-model bag，CPU，65 s 输入，4 stems。 | `stems/htdemucs_ft/{vocals,drums,bass,other}.wav`（44.1 kHz/16-bit）；`vocals48k.wav`、`vocals16k.wav` |
| 人声精细起点 | 分离人声轨 48 kHz STFT（win 1024 / n_fft 2048 / hop 120 ≈ 2.5 ms）；70–300、300–3500、3500–12000 Hz 带能量；80-mel superflux；RMS 20 ms 包络；局部谷值→持续上升点；擦音/爆破音用高频带+flux 定位，元音起点用 mid 带跳变定位 | `_vocal_onset_feats.npz`, `_vocal_onsets.txt` |
| 强制对齐交叉核对 | 同一人声轨上跑三套独立 CTC 对齐：`WAV2VEC2_ASR_BASE_960H`（字符级）、`WAV2VEC2_ASR_LARGE_960H`（字符级）、`MMS_FA`（音素/字符级）；按句窗对齐官方歌词 | `forced_align_vocals.json`, `forced_align_large.json`, `forced_align_mms.json` |
| ASR 初值/对照 | 已有 faster-whisper large-v3（`whisper_large_v3.json`, `whisper_65s.json`）；另在分离人声上重跑 60 s 版本 | `whisper_vocals60.json` |
| 节拍/鼓点 | 分离鼓轨：35–130 Hz Hilbert 包络找 kick 峰；1.2–5 kHz 找 clap/snare 带峰；7–15 kHz 找 accent hat；对 126 个 kick 峰做稳健线性回归；4/4 重拍相位由和声根音 + backbeat 共同判定 | `_kick_fit.npz`, `_accent_probe.txt`, `timeline.json` |
| 能量曲线 | 原混音（非 stems）30 fps，1801 点；RMS 40 ms 窗；STFT 4096 点三频带；每通道 2–99 百分位归一化；weighted combined | `timeline.json.energy_curve` |

**为什么用分离人声轨**：原混音里 300–3500 Hz 乐器（合成器/贝斯泛音）和鼓的瞬态会污染人声带能量。Demucs 人声轨在器乐段（15–29.5 s）RMS 仅 −44.7 dB，而人声段 −24.1/−19.8/−19.2/−17.0 dBFS（0–15 / 29.5–44 / 44–59.4 / 59.4–65 s），提供了约 20 dB 的隔离度；因此句首的 RMS 上升/谐波出现可作为强证据。反过来说，分离不能保证 100% 干净：29.5–29.8 s 的 riser 会漏进 vocal stem（见 L09），必须结合原混音频谱判断。

**Whisper 的角色**：只用于确定歌词文本、候选窗口和交叉对照；**没有**用 Whisper 时间作为最终起点。25 个句首中，Whisper 有 20 个早于实测（差值 final−Whisper 平均 +0.132 s；最大 +0.43 s：L17/L25；L09 +0.32 s），3 个明显偏晚（L05 −0.12、L06 −0.15、L04/L18/L22 略早 0.02–0.05 s）。Whisper 在句间静音时倾向把起始标在上一句末尾/更早，所以不能直接用于画面卡点。

## 2. 逐句人声起点（最终表）

`c` = 综合置信度（0–1）；`lead` = 起点是否包含辅音前导（若 `true`，该时刻是擦音/爆破音/响辅音起始，元音可能晚 20–150 ms）；“依据”里的对齐器数字是强制对齐的**词起点**（它们通常落在元音/音节核上，不等同于声学起点）。

| ID | 歌词 | 起点–终点 | c | lead | 起点依据 |
|---|---|---|---:|---|---|
| L01 | Switch on the power line | 0.180–1.820 | .88 | 是 | 人声轨 0.175 起 /s/ 擦音；0.19 谐波出现；kick 0.318–0.329。Whisper 0.00；w2v2 0.24（元音）。 |
| L02 | Remember to put on PROTECTION | 1.920–3.880 | .82 | 是 | “line” 尾在 1.90 衰减；1.91–1.93 新 /r/ 起音、1.96 元音；对齐器 1.96。 |
| L03 | Lay down your pieces | 4.000–5.270 | .90 | 是 | 3.68–3.88 是 PROTECTION 尾；4.00 新 /l/ 起音、4.04 元音；对齐器 4.00–4.02。 |
| L04 | And let's begin OBJECT CREATION | 5.290–7.360 | .80 | 是 | 5.27 谷→5.29 上升；对齐器 And 5.32。 |
| L05 | Fill in my data parameters | 7.440–9.910 | .68 | 是 | 7.42–7.48 /f/ 噪声、7.48 元音跳变；对齐器 7.40–7.44；Whisper 7.58 偏晚。 |
| L06 | INITIALIZATION | 10.250–11.120 | .82 | 否 | 前句 sibilant 尾至 10.17；10.245–10.26 元音跳变 −14→−9 dB；对齐器 10.26–10.29；Whisper 10.40 偏晚。 |
| L07 | Set up our new world | 11.280–12.950 | .62 | 是 | /s/ 高频峰 11.28–11.38，元音 11.40；对齐器 11.34（元音）；内部词 tentative。 |
| L08 | And let's begin the SIMULATION | 12.970–14.600 | .80 | 是 | 12.93 谷→12.97 起音；对齐器 13.04。SIMULATION 的 /s/ 13.94 → 元音 14.00。 |
| L09 | If I'm a set of points | 29.880–31.380 | .78 | 否 | 29.5–29.8 是 riser 漏音，无稳定谐波；29.86–29.90 谐波+能量跳变 −15.6→−7.4 dB；对齐器 29.89–29.93。Whisper 29.56 错。 |
| L10 | Then I will give you my DIMENSION | 31.440–33.250 | .86 | 是 | flux 31.445；对齐器 31.43–31.45；Whisper 31.34。 |
| L11 | If I'm a circle | 33.600–34.920 | .72 | 否 | I 33.62/F 33.75 字符对齐；33.51 高频是 DIMENSION 尾；Whisper 33.38 错。 |
| L12 | Then I will give you my CIRCUMFERENCE | 35.140–37.250 | .86 | 是 | 35.13 谷→35.14 上升；对齐器 35.12–35.17。 |
| L13 | If I'm a sine wave | 37.280–38.720 | .72 | 否 | 对齐器 37.28–37.34；37.19–37.25 高频是 CIRCUMFERENCE 尾；Whisper 37.24。 |
| L14 | Then you can sit on all my TANGENTS | 38.820–40.860 | .87 | 是 | flux 38.828；对齐器 38.82–38.84。 |
| L15 | If I approach infinity | 40.880–42.440 | .70 | 否 | TANGENTS 止于 40.86；40.88 高频+mid 新起音；对齐器不一致（40.76/41.00，见 §3）。 |
| L16 | Then you can be my LIMITATIONS | 42.520–44.250 | .84 | 是 | 42.16–42.44 是 infinity 的 “-ty”；42.52 新 /ð/ 起音、42.55 元音；对齐器 42.52。 |
| L17 | Switch my current | 44.390–45.980 | .86 | 是 | LIMITATIONS 尾 44.25–44.37 衰减；44.39 /s/ 擦音起、44.43 元音；对齐器 44.51–44.55；Whisper 43.96 早 0.43 s。 |
| L18 | To AC to DC | 46.200–47.860 | .74 | 是 | To /t/ 46.20；AC A 46.36/C 46.50；to 47.10；DC D 47.38/C 47.52。 |
| L19 | And then blind my vision | 47.870–49.620 | .78 | 是 | DC 元音止 47.84；And 47.87–47.89；then 48.06；blind 48.32；my 48.79；vision 49.24（对齐器 49.24–49.26）。 |
| L20 | So dizzy so dizzy | 49.820–51.520 | .90 | 是 | 49.82 /s/ 擦音（hi 34）→49.93 元音；50.15 dizzy；50.75 第二遍 /s/；51.09 第二遍 dizzy。 |
| L21 | Oh we can travel | 51.580–53.300 | .74 | 否 | 51.58 元音起（对齐器 51.64）；内部 we/can/travel tentative。 |
| L22 | To A.D. to B.C. | 53.550–55.220 | .76 | 是 | To /t/ 53.55；A.D. 53.89；to 54.49；B.C. 54.77；C /s/ 54.89。 |
| L23 | And we can unite | 55.260–57.040 | .80 | 是 | B.C. 尾止 55.22；55.26 起音；we 55.67；can 56.08；unite 56.64。 |
| L24 | So deeply so deeply | 57.210–58.930 | .88 | 是 | 57.21 /s/（hi 32）→57.33 元音；deeply1 57.52；so2 /s/ 58.09；deeply2 58.46。 |
| L25 | If I can | 59.390–60.300 | .80 | 否 | **59.39** /ɪ/ 起音（−23.8→−16.6 dB）；/f/ 59.66–59.84；I 59.86；can 60.04（略过 60.0）。58.96–59.37 空白；58.73–58.93 是 deeply2 的 “-ly”。 |

说明：`end` 是该句最后一个人声/音节的大致收尾（下一句起始或能量明显回落），用于排程，不是严格 phonetic offset；关键词的 `end` 同理，取下一个词起始。

### 2.1 关键词独立时间点

完整 53 条见 `timeline.json.keywords`。关键项：

| 关键词 | 起点 | 置信度 | 辅音前导 | 备注 / 子音起点 |
|---|---:|---:|---|---|
| PROTECTION | 3.330 | .79 | 是 | /pr/ 3.33；tec 3.50；tion 3.66–3.88；Whisper 3.18 早。 |
| OBJECT CREATION | 6.600 | .83 | 是 | OBJECT 6.600；CREATION 6.950（/k/ 6.95，元音 7.08）。 |
| INITIALIZATION | 10.250 | .80 | 否 | 元音起；对齐器 10.26–10.29。 |
| SIMULATION | 13.940 | .80 | 是 | **/s/ 13.94**；元音 14.00；对齐器 14.12 是元音；Whisper 13.96 接近。 |
| DIMENSION | 32.840 | .83 | 是 | /d/ 32.83，元音 32.87；对齐器 32.84–32.88。 |
| CIRCUMFERENCE | 36.510 | .85 | 是 | /s/ 36.51–36.62；对齐器 36.51–36.59；Whisper 36.40。 |
| TANGENTS | 40.500 | .85 | 是 | /t/ 40.50；/dʒ/ 40.64–40.70；对齐器 40.46–40.50。 |
| LIMITATIONS | 43.640 | .78 | 是 | /l/ 43.64，元音 43.72；对齐器 43.63–43.75。 |
| Switch my current | 44.390 | .85 | 是 | /s/ 44.39；Switch 44.39–45.07；my 45.07；current 45.48。 |
| AC | 46.360 | .70 | 否 | A 46.36；C 46.50（/s/）；见 §8 风险。 |
| DC | 47.380 | .80 | 是 | D 47.38；C 47.52（/s/）。 |
| blind | 48.320 | .82 | 是 | /b/ 48.32；Whisper 47.96 早。 |
| vision | 49.240 | .85 | 是 | /v/ 49.24；对齐器 49.24–49.26。 |
| So dizzy (1) | 49.820 | .91 | 是 | /s/ 49.82；dizzy1 50.15。 |
| So dizzy (2) | 50.750 | .90 | 是 | /s/ 50.75；dizzy2 51.09。 |
| Oh we can travel | 51.580 | .75 | 否 | travel 52.85。 |
| A.D. | 53.890 | .72 | 否 | A 53.89；D 54.07；A 起点 ±30 ms。 |
| B.C. | 54.770 | .80 | 是 | B 54.77；C 54.89（/s/）。 |
| unite | 56.640 | .80 | 否 | 56.64–57.04；对齐器 56.66。 |
| deeply (1) | 57.520 | .86 | 是 | /d/ 57.52；-ly 57.79–57.97。 |
| deeply (2) | 58.460 | .86 | 是 | /d/ 58.46；-ly 58.73–58.93。 |
| If I can | 59.390 | .78 | 否 | If=59.39（/f/ 59.66–59.84）；I=59.86；can=60.04；**实际起点 59.39，不是 58.96**。 |
| STIMULATIONS（post-60） | 61.860 | .78 | 是 | /s/ 61.86–61.94；vowel 61.95；Whisper 61.90、FMV LRC 61.91；超出 0–60。 |

其他被点名的起点：`Remember` 1.920、`Lay` 4.000、`Fill` 7.440、`Set` 11.280、`And`(L04) 5.290、`And`(L08) 12.970、`If I'm a set of points` 29.880、`Then I will give you my DIMENSION` 31.440（DIMENSION 32.840）、`If I'm a circle` 33.600、`Then I will give you my CIRCUMFERENCE` 35.140（CIRCUMFERENCE 36.510）、`If I'm a sine wave` 37.280、`Then you can sit on all my TANGENTS` 38.820（TANGENTS 40.500）、`If I approach infinity` 40.880、`Then you can be my LIMITATIONS` 42.520（LIMITATIONS 43.640）。

## 3. 交叉验证：Whisper vs 三套强制对齐 vs 声学

完整对照表由 `make_cross_table.py` 生成（43 行）。关键行（秒；`–` 表示该对齐器/词表未给出）。说明：base/large/MMS 三列是直接按**提示中的旧歌词**（含 “live”）对齐的原始结果；59.4 s 之后用修正歌词重跑的结果单独在 §3 第 3 条说明（IF 59.52–59.56、I 59.91–59.93、CAN 60.07–60.23、第二遍 IF 60.43–60.59、STIMULATIONS 62.10–62.38，仍受四连音漂移影响）。

| 项目 | 最终 | Whisper-65 | w2v2-base | w2v2-large | MMS_FA |
|---|---:|---:|---:|---:|---:|
| Switch | 0.18 | 0.00 | 0.22 | 0.24 | 0.22 |
| Remember | 1.92 | 1.84 | 1.96 | 1.96 | 1.96 |
| PROTECTION | 3.33 | 3.18 | 3.33 | 3.33 | 3.25 |
| Lay | 4.00 | 3.90 | 4.02 | 3.88 | 4.00 |
| OBJECT | 6.60 | 6.28 | 6.61 | 6.61 | 6.57 |
| Fill | 7.44 | 7.56 | 7.64 | 7.44 | 7.42 |
| INITIALIZATION | 10.25 | 10.40 | 10.29 | 10.29 | 10.26 |
| Set | 11.28 | 11.16 | 11.34 | 11.36 | 11.34 |
| SIMULATION | 13.94 | 13.96 | 14.12 | 14.12 | 14.13 |
| If (L09) | 29.88 | 29.56 | 29.93 | 29.89 | 29.91 |
| DIMENSION | 32.84 | 32.76 | 32.88 | 32.88 | 32.84 |
| CIRCUMFERENCE | 36.51 | 36.40 | 36.52 | 36.59 | 36.51 |
| TANGENTS | 40.50 | 40.32 | 40.50 | 40.46 | 40.48 |
| If (L15) | 40.88 | 40.82 | 40.78 | 40.76 | 41.00 |
| Then (L16) | 42.52 | 42.26 | 42.52 | 42.52 | 42.18 |
| LIMITATIONS | 43.64 | 43.56 | 43.63 | 43.75 | 43.70 |
| Switch (L17) | 44.39 | 43.96 | 44.53 | 44.51 | 44.55 |
| AC | 46.36 | 46.22 | 46.57 | 46.55 | 46.53 |
| DC | 47.38 | 47.12 | 47.40 | 47.42 | 47.36 |
| blind | 48.32 | 47.96 | 48.33 | 48.35 | 48.29 |
| vision | 49.24 | 48.84 | 49.26 | 49.26 | 49.22 |
| So1 / dizzy1 | 49.82 / 50.15 | 49.58 / 49.88 | 49.86 / 50.17 | 49.44 / 49.68 | 49.86 / 50.13 |
| So2 / dizzy2 | 50.75 / 51.09 | 50.52 / 50.80 | 50.79 / 51.12 | 50.43 / 51.10 | 50.87 / 51.08 |
| Oh | 51.58 | 51.38 | 51.64 | 51.62 | 51.64 |
| A.D. / B.C. | 53.89 / 54.77 | 53.58 / 54.50 | 53.97 / 54.79 | 53.94 / 54.79 | 53.89 / 54.76 |
| unite | 56.64 | 56.18 | 56.66 | 56.66 | 56.66 |
| So1 / deeply1 (L24) | 57.21 / 57.52 | 57.08 / 57.26 | 57.26 / 57.53 | 57.30 / 57.55 | 57.26 / 57.51 |
| So2 / deeply2 (L24) | 58.09 / 58.46 | 57.94 / 58.16 | 58.17 / 58.35 | 58.19 / 58.44 | 58.17 / 58.46 |
| If (L25) | 59.39 | 58.96 | 59.91 | 59.56 | 59.48 |

**规律与取舍**

1. **Whisper 倾向于早**：它把句首标在上句尾音或空白处，不能作为 onset。典型：Switch 0.00→0.18；If (L09) 29.56→29.88（riser 误当人声）；Switch (L17) 43.96→44.39；If (L25) 58.96→59.39。少数句 Whisper 偏晚（Fill、INITIALIZATION），也不能照抄。
2. **wav2vec2/MMS 也不是声学 onset**：它们把词起点放在元音/音节核上，擦音前导（/s/, /f/, /ʃ/, /t/, /p/）会被漏到后面：SIMULATION 14.12（实际 /s/ 13.94）、Switch 44.53（/s/ 44.39）、DIMENSION 32.88（/d/ 32.83）、TANGENTS 40.46–40.50、CIRCUMFERENCE 36.51–36.59（与声学一致）。因此**辅音前导的起点用声学高频带/flux 修正**，不能直接用对齐器。
3. **对齐器之间也会互相矛盾**，此时以声学证据裁决：
   - **L09 If**（base 29.93 / large 29.89 / MMS 29.91）三套一致，Whisper 29.56 是 riser 漏音 → 29.88。频谱 29.5–29.8 只有宽带 riser、无稳定谐波；29.86 后才出现谐波堆与 mid 跳变。
   - **L15 If**：base/large 40.76–40.78，MMS 41.00，实测声学 40.88（40.86 TANGENTS 结束，40.88 高频+mid 新起音，41.04–41.12 /f/，41.14 才 “I”）。三套对齐器都受相邻句窗重叠影响，取声学 40.88。
   - **L16 Then**：base/large 42.52，MMS 42.18（误把 infinity 尾 “-ty” 当 Then），Whisper 42.26；42.16 是 /t/ 爆破+强 hi（“-ty”），42.52 才是 /ð/ 起音 → 42.52。
   - **L20 So dizzy**：large 49.44/49.68/50.43/51.10 是整句错位；base/MMS 49.86/50.17/50.79/51.12 与频谱 /s/ 擦音（49.82、50.75）和 /d/ 起音（50.15、51.09）吻合 → 取 49.82/50.15/50.75/51.09。
   - **L24 deeply2**：Whisper 58.16 早；base 58.35 vs large/MMS 58.44/58.46；声学 58.43 谷→58.46 /d/ 起音，取 58.46。
   - **L25 If**：Whisper 58.96；base 59.91；large 59.56；MMS 59.48；用修正歌词 “IF I CAN IF I CAN GIVE YOU ALL THE STIMULATIONS” 重跑 base/large 得 IF 59.52–59.56。全部都在 59.39 之后 0.1–0.5 s；声学 59.39 是唯一的新谐波/能量跳变，故取 59.39。此句不能用任何单一模型值。
   - **STIMULATIONS**：三套用错误歌词（“If I can live…”）时给出 62.10–62.38；修正歌词后 base/large 仍因四连音漂移给出 62.10–62.38，MMS 未重跑。声学在 61.86–61.94 有明确 /s/ 擦音（hi=31，mid 降至 28），61.95 元音；Whisper 61.90、FMV LRC 61.91 均支持 → 61.86。这是“擦音先于对齐器元音”的又一例。
4. **Whisper 文本错误**：65 s 版本把 `If I can, if I can` 听成 “If I can live, I can”，把 `Oh` 听成 “although”，把 `blind` 听成 “unwind”，把 `sit on all my TANGENTS` 听成 “set on all my engines”。这些已按官方歌词（Genius / FMV LRC / Mili Wiki）校正；歌词内容不是凭记忆。参考：[Genius](https://genius.com/Mili-jpn-worldexecuteme-lyrics)、[FMV LRC](https://megalobiz.com/lrc/234549/fmv-world-execute-me-mili)、[Mili Wiki](https://mili.wiki.gg/wiki/World.execute(me);)、[SongLyrics](https://www.songlyrics.com/mili-jpn/world-executeme-lyrics/)。

## 4. 节拍网格

### 4.1 参数

- **BPM**：129.996（DAW 实际应为 130 BPM；拟合周期 0.4615521 s；60/0.4615521 = 129.99616）。
- **beat_offset**：0.320 s（kick 峰/瞬态中心网格；见下）。
- **拍点**：`t_k = 0.320 + k × 0.4615521`，k = 0…129；0–60 s 共 **130 拍**：0.320, 0.782, 1.243, 1.705, 2.166, …, 58.937, 59.399, 59.860。
- **拍号**：**4/4**，重拍每 4 拍（33 个）：`0.320 + n × 1.8462084`。
- 33 个实测重拍（按网格）：
  `0.320, 2.166, 4.012, 5.859, 7.705, 9.551, 11.397, 13.243, 15.090, 16.936, 18.782, 20.628, 22.475, 24.321, 26.167, 28.013, 29.859, 31.706, 33.552, 35.398, 37.244, 39.090, 40.937, 42.783, 44.629, 46.475, 48.321, 50.168, 52.014, 53.860, 55.706, 57.552, 59.399`。
  JSON 的 `sections` 用工程边界 15.090 / 29.861 / 44.630 / 59.400（与网格重拍差 1–2 ms，均 <0.1 帧；29.861 也不是笔误：相邻实测 kick 峰在 29.852，边界取在抬升处 29.861，听感上与画面一致）。
- **4/4 与重拍相位的独立依据**：
  1. **和声根音**（bass 逐拍 FFT）：15.09 起每 4 拍换根音：k=32 D → k=36 B♭ → k=40 G → k=44 A → k=48 D → …，4 小节（16 拍）一循环；32 拍一个大段。根音变化点与 `k mod 4 = 0` 完全一致（如 15.09 D、16.94 B♭、18.78 G、20.63 A、22.48 D）。这是重拍相位最硬的证据（比单纯 kick 四拍循环更能区分第 1 拍与第 3 拍）。
  2. **backbeat**：分离鼓轨 1.2–5 kHz 能量在奇数 k（第 2、4 拍）显著高于偶数 k（如 k37 −32.0 vs k38 −41.0 dB），且 7–15 kHz 同样呈奇拍偏高，符合 2/4 拍 clap/snare 的 backbeat 布局。
  3. **段落长度**：15.09→29.86→44.63→59.40 均为 32 拍（8 小节），与 8 小节乐句吻合；0.320 为首拍，前 2 拍（14.17/14.63）鼓停、只剩 synth/riser，正好是 8 小节末尾的 2 拍 break。
- **为什么不是 130.81**：librosa 默认 beat_track 给出的 130.81 BPM 来自 onset 包络自相关，与全曲 126 个 kick 峰线性回归不符；0.4615521 s 的残差 std 仅 7.2 ms，若用 130.81 在 60 s 内会漂移约 1.5 拍，故排除。`audio_features.json` 的 beats 是 librosa 的近似值，**本表不采用**。

### 4.2 与真实鼓点的偏差

| 事件 | 定义 | n | 平均残差（实测峰−网格） | 残差 std | 最大 |
|---|---|---:|---:|---:|---:|
| kick | 35–130 Hz Hilbert 包络局部峰；每拍取 ±70/80 ms 内峰；≥0.45 记有效 | 126 | −0.54 ms | 7.23 ms | 22.6 ms |
| clap/snare | 1.2–5 kHz 带能量峰；取奇数 k（2/4 拍） | 61 | −16.5 ms | 6.68 ms | 29.6 ms |
| accent hat | 7–15 kHz 带能量峰；仅取 ≥0.045 的强高频 hit | 23 | −14.2 ms | 6.45 ms | 29.0 ms |

- kick 峰拟合（`_beat_fit.py`，126 个有效 kick）：`offset = 0.31946 s`, `period = 0.4615521 s`，`bpm = 129.99616`；网格用 0.320 只引入 +0.54 ms 偏差。kick 的**起音**（35–130 Hz 包络升至局部峰 25%）平均在峰前 **14 ms**（0.305 s vs 0.319 s）；如果画面要严格贴“鼓皮击中/低频起音”，用 `beat − 0.014 s`；如果贴“peak/瞬态中心”，用表中拍点。二者差不到半帧，任选其一都可，但全片要一致。
- 所有 kick 残差 <1 帧（22.6 ms < 33.3 ms）；clap/snare 与 hat 峰系统性早 ~15 ms，这是高频瞬态先于低频峰的正常现象（也说明网格锚在 kick 峰，不是高频）。
- **空缺拍**：k=30（14.167）、k=31（14.628）无 kick（2 拍 break）；k=124（57.552）无 kick；k=127（58.937，pre-drop）无 kick。其余 126 拍均有 kick。k=125（58.014）有 kick（59.86 之后 60.32 已出窗）。
- **备注**：clap/snare 与 hat 是从分离鼓轨的多频带能量推断，不是人工逐个标注的独立鼓样本；本曲鼓组较简洁，鼓轨主要表现为四拍 kick + 每拍宽带噪声/hat + 2/4 拍增强的 clap/snare。若画面只吃节拍脉冲，用 kick 列表足够；`snare` accents 用来做反拍/切分。

## 5. 段落与母题变奏

### 5.1 段落能量（来自 `energy_curve`，0–1；原混音归一化）

| 段落 | 名称 | combined 均值 | low | mid | high | 判断依据 |
|---|---|---:|---:|---:|---:|---|
| 0.000–15.090 | 唤醒 / 创建 | .149 | .131 | .064 | .052 | 0.175 人声/前导；0.320 首拍；8 小节指令句；14.17/14.63 鼓停。人声 0–15 RMS −24.1 dB。 |
| 15.090–29.861 | 器乐模拟展开 | .408 | .203 | .463 | .347 | 15.09 起 synth/other 从 −44→−18 dB，hat/bass 进入；人声轨 −44.7 dB（近噪声底）；8 小节无主唱。 |
| 29.861–44.630 | 几何测量 | .279 | .180 | .234 | .137 | 29.86 人声回来（stems：vocal −19.8 dB），bass 前 4 小节退出（−15→−38 dB），37.245 bass 回归（−16 dB），40.94 进 infinity 句；8 小节。 |
| 44.630–59.400 | 电流 / 时空 / 融合 | .344 | .192 | .406 | .175 | 44.63 新密集合成/高频层进入；人声 −19.2 dB；8 小节；4 小节的第二半 52.015。 |
| 59.400–60.000 | 副歌抬升（If I can…） | .595 | .233 | .834 | .675 | 59.40 新层进入，combined 于 59.40 达 1.0（全局峰值）；人声 “If” 同刻 59.39；仅取前 0.6 s，之后 STIMULATIONS 61.86。 |

> 注意：0–15 的 low/mid/high 均值看起来低，是因为该段只录了人声+轻合成器、没有 15.09 后那种满编鼓/贝斯；这不是“人声小”。实测人声轨在 0–15 的 RMS（−24.1 dB）与 44–59.4（−19.2 dB）只差 5 dB，而 15–29.5 是 −44.7 dB。能量曲线的 `combined` 是 30 fps 相对值，适合做脉冲/明暗，不是绝对 SPL。

关键帧采样（`combined`）：0.000=0.000；0.175=0.036；0.320=0.757；7.705=0.784；15.090=0.732；22.475=0.704；29.861=0.596；37.245=0.837；44.630=0.870；52.015=0.545；58.940=0.259（pre-drop 谷）；59.400=1.000；60.000=0.336。

### 5.2 母题/变奏点（重拍对齐）

| 时间 | 类型 | 依据 |
|---:|---|---|
| 0.320 | 首拍 | 第一个 kick + bass D + 人声起于 0.180（pickup）；8 小节段起点。 |
| 7.705 | 4 小节 / 半段 | 第 5 小节 downbeat（实际 Fill 在 7.44 先起，属于 pickup）；进入 “Fill / data / Initialization / Set up” 4 句。 |
| 15.090 | 8 小节 / drop | 器乐段；其他 stem 能量从 −44→−18 dB；鼓回归。 |
| 22.475 | 4 小节 | 器乐段第二半；踩镲/高频更亮、kick 稍轻（k48 midhi −29.7 vs k47 −33.0；kick −16.6 vs −13）；和声回到 D。 |
| 29.861 | 8 小节 / 人声回归 | 主唱+几何段；bass OUT。 |
| 33.553 | 2 小节 | circle / circumference 句对；bass 仍 out。 |
| 37.245 | 4 小节 / bass 回归 | sine wave / tangents 句对；bass 从 −38→−16 dB，能量 0.837。 |
| 40.938 | 2 小节 | infinity / limitations 句对；snare fill 于 40.94。 |
| 44.630 | 8 小节 / drop | 电流段；新高频层；能量 0.870。 |
| 52.015 | 4 小节 | 电流段第二半；和声回到 D；“Oh we can travel” pickup 始于 51.58。 |
| 59.400 | 8 小节 / drop | 新层 + 全局能量峰值 + 第一声 “If”（59.39）。 |

`cuts_suggested`（JSON）：硬切 0.320 / 15.090 / 29.861 / 37.245 / 44.630 / 59.400；次级 7.705 / 22.475 / 33.553 / 40.938 / 52.015；break 14.170 / 58.940。14.170–15.090 是 2 拍 kick 空缺，仅有 riser/合成器，适合作为第 1 段到 drop 的过渡；58.94 是 1 拍 kick 空缺，随后 59.40 drop。

## 6. 能量曲线

- 文件：`timeline.json.energy_curve`。
- 采样：30 fps，`times[i] = i/30`，i=0…1800，共 **1801** 点（0.000…60.000）。
- 来源：**原混音** `first65.wav`（不是 stems，避免分离把能量重新分配），mono。
- 通道：`rms`（40 ms 居中窗 RMS）；`low` 40–160 Hz；`mid` 300–3500 Hz；`high` 4000–12000 Hz（后三者 4096 点 STFT 功率和，1/30 s 一帧）。
- 归一化：每通道用 0–60 s 内的 2–99 百分位做 robust min–max，clip 到 0–1。`combined = 0.45*rms + 0.20*low + 0.20*mid + 0.15*high`，再归一化。
- 曲线可直接按帧索引：`i = round(t*30)`；`times[i]` 与 `i/30` 的 3 位舍入一致。
- 特点：0–15 段 combined 均值仅 0.149（稀疏编曲，不是没人声）；15.09 跳到 ~0.4；29.86 回落到 ~0.28（bass 抽掉）；37.245 回升；44.63 再抬升；59.40 至 1.0；58.94 有明显 pre-drop 谷（0.259）。`low` 在 15–44 持续高（bass+kick）；`mid` 在 59.4 后达到 0.83 均值，反映新层/人声/合成器。

## 7. Accents / 鼓点事件

`timeline.json.accents` 共 **271** 条，按时间排序，`strength` 0–1，`kind` ∈ {kick, snare, hat, synth, section, vocal}：

- **kick 126 条**：每个检测到的 kick 的实际低频包络峰时刻（不是网格拍点），strength = 0.62 + 0.36×(峰值/最大峰值)。包含 15–30 s 每一拍、drop 后的密集脉冲；空缺 k=30/31/124/127 不列。
- **snare 64 条**：1.2–5 kHz 带峰；奇数 k（2/4 拍）全部 + 少量偶数拍强 fill（如 20.15、21.07、21.53、28.45、29.39、33.09…）。strength 0.35–1；`note` 说明是 band-based clap/snare。注意这 64 条里可能有 hi-hat/open-hat 的贡献，不是 isolated snare hits。
- **hat 23 条**：7–15 kHz 强 hit（>0.045），做 accent/open-hat 用；不是全部 hi-hat 谱。
- **section 12 条**：lead-in 0.175、首拍 0.318、break 14.170、riser 14.170、drop 15.090、riser 29.390、drop 29.861、sub 40.938、drop 44.630、sub 52.015、riser 58.630、drop 59.400；`tag` = lead_in/drum_break/riser/drop_1/sub_section/drop_2_vocal/drop_3/drop_4 等。
- **synth 6 条**：15.090 layer_in、22.475 motif（perc 变亮）、29.861 bass_out、37.245 bass_return、44.630 layer_in、59.400 layer_in。
- **vocal 40 条**：句首 + 关键词/重音（PROTECTION、OBJECT CREATION、INITIALIZATION、SIMULATION、DIMENSION、CIRCUMFERENCE、TANGENTS、LIMITATIONS、Switch my current、AC、DC、blind、vision、So dizzy ×2、A.D.、B.C.、unite、deeply ×2、If I can…），`tag` 为名称。
- **推荐画面脉冲**：用 kick 做每拍/每小节的律动；用 section/drop 做切镜；用 snare 奇数拍做反拍闪烁；用 `vocal` 做歌词高亮/卡点。若只要“强重音”，过滤 `strength >= 0.85` 或 `kind in {section,synth,vocal}` 即可。
- 14–30 s 器乐段的显著事件：15.090 drop；每拍 kick（126 中的 k32–k63 段）；22.475 变奏；29.390 clap/snare fill + riser；29.861 人声回+drop；此外 21.07、21.53、25.70、28.45、29.39 等 midhi 峰为较强 fill/反拍。段间：14.17/14.63 两拍停鼓；58.94 一拍停鼓；59.40 drop；`9–13s` 的 16 拍连续 kick 无空缺。

## 8. 已知不确定性 / 残余风险

1. **“±1 帧”不是全表保证**。可保证/高置信（约 ±1 帧，≤33 ms）的是：带明显静音间隙/擦音前导的句首和关键词，例如 Switch、Remember、Lay、PROTECTION、OBJECT、INITIALIZATION、SIMULATION、If I'm a set of points、DIMENSION、CIRCUMFERENCE、TANGENTS、LIMITATIONS、Switch my current、blind、vision、So dizzy ×2、deeply ×2、If I can。它们有三类证据交叉：vocal-stem 能量/谐波、原混音高频/flux、至少一套对齐器/Whisper 的边界吻合。
2. **AC 最不确定**：A 46.36 依据是“to 元音 46.26–46.50 + C 的 /s/ 从 46.50–46.52 抬起”；三套 CTC 都把 A 放在 46.53–46.57、C 放到 46.67–46.69。可能真实 A 起音在 46.40–46.50，或对齐器更对。保守范围 **46.36–46.55**；若画面必须更稳，可用 46.45 作为折中（但这会把误差摊到 ±0.09 s ≈ 2.7 帧）。JSON 中 `AC.confidence=0.70` 并给出 `sub_onsets`、`note`。
3. **A.D. 的 A**：53.89（能量/MMS 53.89）vs 对齐器 53.97；范围 ±30 ms；D 54.07 较稳。B.C. 的 B 54.77、C 54.89 较稳。
4. **句内功能词**：`on/the/power/line`（L01）、`in/my/data/parameters`（L05）、`up/our/new/world`（L07）、`I'm/a/circle`（L11）、`I'm/a/sine/wave`（L13）、`we/can/travel`（L21）、`To`（L22）等是按能量音节+对齐器推断的，**低置信**，可能偏 1–4 帧；JSON 里这些词的 `confidence` 只在 line 级给（整句 c 低）并通过 `note` 提示。句首本身是稳的。
5. **If I can / STIMULATIONS**：核心修正是 If=59.39（不是 58.96）。If 的元音 /ɪ/ 起点 ±1 帧；/f/、I、can、第二遍 If I can、give you all the 的词界为中等置信（±2–3 帧）。`STIMULATIONS` 起点 61.86 是强 /s/ 证据（±1 帧），但其后音节边界未细分；且它超出 60 s，仅作 preview。`If I can` 的 `can` 起于 60.04（略超 60），JSON 保留整句 `end=60.300`，并在 L25 标 `crosses_60: true`；若校验严格要求歌词全部 <60，请只取 `If`/`I` 或将 `end` clip 到 60.000。
6. **源分离**：htdemucs_ft 是 4-model CPU 推理，可能有 10–30 ms 的时域泄漏/平滑；所以“声学 onset”通常取到擦音/能量开始后 0–15 ms，与真正的声带起始可能差 1 帧以内。人声轨在 29.5–29.8 处把 riser 漏进来；15.0–15.5 的 “simulation” 尾音也有残响。我们用原混音/频谱排除了 riser。
7. **节拍/重拍**：BPM/相位残差很小（kick std 7 ms），但“拍点 = kick 峰”比“拍点 = 鼓皮起音”晚约 14 ms；如果画面以 kick 峰为准用表中值，以起音为准减 0.014 s。段边界 29.861/37.245 与邻近实测 kick 峰差 9–10 ms（仍 <1 帧）；`sections` 用工程边界、`downbeats` 用网格，二者差 1–2 ms。4/4 由和声+backbeat 判定，不是 3/4 或 6/8。
8. **clap/snare 与 hat 分类**：没有独立 snare 轨；1.2–5 kHz 与 7–15 kHz 频带能量受 kick 点击/噪声/合成器影响，`snare` 事件是“反拍带峰”的近似，不应作为鼓谱 ground truth；kick 最可靠。
9. **能量曲线**：相对归一化（0–1）是基于 0–60 s 的 robust percentile；若换素材/换片段范围，数值会变。`combined` 权重是设计选择（0.45/0.20/0.20/0.15），不是物理声压；`low` 含 bass 与 kick，`mid` 含人声+合成器，`high` 含 hat/擦音+高频合成器。
10. **未做主观听审**：本流程是信号处理+模型交叉；没有人类逐句听审。对于 1 帧级同步，建议渲染前抽检：L01（0.18）、SIMULATION（13.94）、L17（44.39）、AC（46.36）、L20（49.82/50.75）、L25（59.39）与 STIMULATIONS（61.86）——这些是节奏/能量最容易“看出来”的卡点。

## 9. 文件与复现

主要产物：

- `work/analysis/timeline.json` — 主交付（含所有字段）
- `work/analysis/ALIGN_REPORT.md` — 本报告
- `work/analysis/stems/htdemucs_ft/{vocals,drums,bass,other}.wav` — Demucs 分离
- `work/analysis/vocals48k.wav`, `vocals16k.wav` — 重采样人声轨
- `work/analysis/forced_align_vocals.json` / `forced_align_large.json` / `forced_align_mms.json` — 三套 CTC 对齐
- `work/analysis/whisper_65s.json`, `whisper_large_v3.json`, `whisper_vocals60.json` — Whisper
- 脚本：`build_timeline.py`（重建 JSON）、`validate_timeline.py`（一致性校验）、`forced_align_ctc.py`、`forced_align_mms.py`、`_align_tail_test.py`（修正歌词尾段测试）、`_vocal_onsets.py`、`_beat_fit.py`、`_accent_probe.py`、`make_cross_table.py`、`_plot_vocal.py`（诊断图）
- 中间特征：`_vocal_onset_feats.npz`, `_kick_fit.npz`, `_bar_feats.npz`, `_drums_env.npz`, `_build.log`
- 诊断图：`diag_*.png`, `_spec_*.png`, `_drums_*.png`；人声轨与混音可进一步试听复核。
- 独立环境：`work/analysis/.venv-demucs`（torch/torchaudio CPU + demucs + soundfile + scipy + matplotlib；未改动 `.venv-audio`）。

复现命令（在项目根目录，PowerShell）：

```powershell
# 1) 重建并用已有中间结果
.venv-audio/Scripts/python.exe work/analysis/build_timeline.py
.venv-audio/Scripts/python.exe work/analysis/validate_timeline.py

# 2) 可选：重跑分离（约 2 分钟 CPU；模型缓存在 work/analysis/.cache/torch）
$env:TORCH_HOME = (Join-Path (Get-Location) 'work/analysis/.cache/torch')
work/analysis/.venv-demucs/Scripts/python.exe -m demucs --name htdemucs_ft `
  --out (Join-Path (Get-Location) 'work/analysis/stems') --filename '{stem}.wav' `
  --device cpu --jobs 4 (Join-Path (Get-Location) 'work/analysis/first65.wav')

# 3) 可选：重跑对齐器（已缓存模型；需 TORCH_HOME）
work/analysis/.venv-demucs/Scripts/python.exe work/analysis/forced_align_ctc.py --audio work/analysis/vocals48k.wav --out work/analysis/forced_align_vocals.json --model WAV2VEC2_ASR_BASE_960H
work/analysis/.venv-demucs/Scripts/python.exe work/analysis/forced_align_ctc.py --audio work/analysis/vocals48k.wav --out work/analysis/forced_align_large.json --model WAV2VEC2_ASR_LARGE_960H
work/analysis/.venv-demucs/Scripts/python.exe work/analysis/forced_align_mms.py --audio work/analysis/vocals48k.wav --out work/analysis/forced_align_mms.json
```

校验结果：`validate_timeline.py` → `OK errors [] count 0 warnings []`；25 句、117 词、53 关键词、130 拍、33 重拍、1801 能量点、271 accents；所有时间 3 位小数；句/词/重音单调无重叠（L25 的 `can` 60.04 与 `end` 60.30 有意越过 60.0，已标 `crosses_60`）。
