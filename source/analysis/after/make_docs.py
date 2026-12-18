"""Generate SCHEDULE_DRAFT.md, hard_points.csv, whisper_full_merged.json from the final timeline."""
import json, csv
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent
TL = json.loads((ROOT / 'timeline_after.json').read_text(encoding='utf-8'))
CU = json.loads((ROOT / 'cues_after.json').read_text(encoding='utf-8'))
SC = json.loads((ROOT / 'selfcheck.json').read_text(encoding='utf-8'))
OLD = json.loads((ROOT.parent / 'timeline.json').read_text(encoding='utf-8'))
lines = TL['lines']; km = CU['key_moments']; sections = TL['sections']

# ---- hard points csv ----
with open(ROOT / 'hard_points.csv', 'w', newline='', encoding='utf-8-sig') as f:
    w = csv.writer(f)
    w.writerow(['cue', 't', 'line_id', 'line_text', 'line_start'])
    by_start = {}
    for l in lines: by_start.setdefault(l['start'], []).append(l)
    for k in ['stim', 'satisfaction', 'happy', 'exeHappy', 'trapped', 'strange', 'sim2', 'forms', 'nutrients', 'tomato', 'antioxidants', 'tabby', 'enjoyment', 'god', 'existence',
              'switch', 'fToM', 'amPm', 'role', 'sToM', 'trance', 'vibIf', 'vibrations', 'thenCanV', 'completion', 'left', 'leftMe', 'isolation', 'fragIf', 'fragments', 'maybe',
              'disheartened', 'challenge', 'madeSome', 'illegal', 'exeStart', 'ein', 'dos', 'trois', 'ne', 'fem', 'liu', 'aftermath', 'exeOnly', 'haveBack', 'trapped2', 'trappedAh',
              'love', 'loveProper', 'love1', 'question', 'answerAll', 'love2', 'algebraic', 'love3', 'free', 'iAmTrapped', 'trappedIn', 'love4', 'finalExe', 'musicEnd']:
        t = km[k]; ls = by_start.get(t, [])
        w.writerow([k, f'{t:.3f}', ','.join(l['id'] for l in ls), ' | '.join(l['text'] for l in ls), f'{t:.3f}'])

# ---- SCHEDULE_DRAFT.md ----
L = []
A = L.append
A('# SCHEDULE_DRAFT — Mili《world.execute(me);》全曲（0–211.9 s）句子排期与结构（v1，2026-12-17）')
A('')
A('> 主交付：`timeline_after.json`（全曲 123 行，时间轴主数据） · `cues_after.json`（60 s 后面向画面的精简 cues）· `ALIGN_AFTER.md`（方法/证据/风险） · `selfcheck.json`（自检）')
A('> 本文件：逐句排期 + 段落/能量节点 + 关键修正。所有时间 = 秒（音频实测，3 位小数）；0–60 s 锁定旧 `work/analysis/timeline.json`。')
A('')
A('## 0. 结论速览')
A('- 音频总长 211.906667 s；视频 211.900 s = 6357 帧 @30 fps。**音乐实际在 ~207.2 s 收尾；207.25–211.9 是 −54…−75 dBFS 的静音/底噪**（不是 music）。末次 EXECUTION：**206.00–207.14**（不是 LRC 的 206.42）。')
A('- 节拍：**全曲 130.000 BPM 恒定**（period 0.4615521 s，offset 0.320 s），4/4；459 拍（k=0..458，0.320–211.711）、115 重拍；7 个 64-beat 窗口拟合 129.89–130.05 BPM；kick 残差 std 7–11 ms（全曲 8.65 ms，n=385；60+ 9.11 ms，n=259）——没有变速/半拍段。')
A('- 人声/器乐：主唱 0–133.56；**133.6–147.6 纯器乐**（vocal stem 静音 8 小节）；147.66 起 EXECUTION×12；192.56–206.00 纯器乐（13.4 s，vocal stem 静音、mid≈0.02 低/中低 only）；206.00–207.12 末次 EXECUTION。')
A('- 60 s 之后共 98 个显示行（L26–L123，严格沿用 cues.js 的显示分行，id 顺延唯一）；全曲共 123 行。前 60 s 的 25 行与旧 timeline 完全一致（L25 "If I can" 59.39，can@60.04）。')
A('')
A('## 1. 段落结构（全曲 16 段，边界=音乐/能量/歌词实测；见 timeline_after.json.sections）')
A('')
A('| id | 段落 | start | end | energy均值 | 说明 |')
A('|---|---|---:|---:|---:|---|')
for s in sections:
    A(f"| {s['id']} | {s['short']} | {s['start']:.3f} | {s['end']:.3f} | {s['energy']:.3f} | {s['evidence']} |")
A('')
A('**能量节点**（30 fps 全曲归一化 `energy.combined`，6358 点 t=i/30；0–60 数值与旧 60s-only 归一化略有差异，形状一致）：')
e = TL['energy']; c = np.array(e['combined']); ts = np.array(e['times'])
def ec(t): return round(float(c[int(round(t*30))]), 3)
def em(a, b): return round(float(c[int(round(a*30)):int(round(b*30))].mean()), 3)
A('- 章节均值 combined：' + '；'.join(f"{s['short']} {s['start']:.1f}–{s['end']:.1f}={s['energy']:.2f}" for s in sections))
A('- 关键帧：59.40=' + str(ec(59.40)) + '（全局峰值附近）; 58.94=' + str(ec(58.94)) + '（pre-drop 谷）; 74.17=' + str(ec(74.17)) + '; 88.94=' + str(ec(88.94)) + '; 103.71=' + str(ec(103.71)) + '; 118.48=' + str(ec(118.48)) + '; 133.25=' + str(ec(133.25)) + '; 148.02=' + str(ec(148.02)) + '; 162.80=' + str(ec(162.80)) + '; 177.56=' + str(ec(177.56)) + '; 192.33=' + str(ec(192.33)) + '; 206.00=' + str(ec(206.00)) + '; 207.30=' + str(ec(207.30)) + '; 211.90=' + str(ec(211.90)))
A('- Drop/层次节点：0.175/0.18 人声起；0.32 首拍；15.09 drop_1（器乐满编，vocal 静音）；29.86 人声回归+bass out；37.24 bass 回归；44.63 drop_3；**59.40 drop_5 副歌 1**；74.17 有机段（low 短暂抽空）；88.94 SWITCH；103.71 副歌 2；118.48 FRAGMENTS；133.25 器乐间奏；**147.66 EXECUTION×12**（首拍在 148.02）；162.80 副歌 3；177.50 LOVE；192.58 AFTERMATH 器乐尾奏；206.00 末次 EXECUTION；207.18–207.27 音乐结束。')
A('')
A('## 2. 60 s 后逐句排期（显示分行 = cues.js 结构；完整词级/关键词见 timeline_after.json.words/keywords）')
A('')
A('| id | start–end | 文本 | c | 关键词起点 |')
A('|---|---|---:|---:|---|')
for l in lines[25:]:
    kws = ', '.join(f"{k['text']}@{k['start']:.2f}" for k in l['keywords'] if k.get('emphasis')) or '—'
    A(f"| {l['id']} | {l['start']:.3f}–{l['end']:.3f} | {l['text']} | {l['confidence']:.2f} | {kws} |")
A('')
A('> 注：EXECUTION ×12 拆为 12 个显示行 L81–L92（每行一个独立 start：147.66, 149.00, 149.92, 150.84, 151.76, 152.70, 153.62, 154.53, 155.47, 156.39, 157.31, 158.23）。L93–L99 = EIN/DOS/TROIS/NE/FEM/LIU/EXECUTION（159.08, 159.58, 159.98, 160.42, 160.90, 161.22, 161.82）。')
A('')
A('## 3. 硬点修正表（cue → 时间；同时见 hard_points.csv）')
A('')
A('| cue | t | 对应行 | 备注 |')
A('|---|---:|---|---|')
notes = {
 'stim': 'STIMULATIONS /s/ 61.86–61.94（旧 ft 分析；新 CTC 62.12=元音）', 'satisfaction': '/s/ 65.76–65.84；CTC 65.83–87；LRC 64.84 早 0.9 s', 'happy': '谷 66.42–46→rise 66.48；CTC "If" 66.89=长 If 元音；±0.1–0.2 s',
 'exeHappy': 'EXECUTION (/ks/ 69.68–80；vowel 69.80)；large 69.63', 'trapped': 'Though 70.42；LRC 70.42 / Whisper 70.24', 'strange': 'In this strange strange；SIMULATION 73.18', 'sim2': 'CTC 73.20–24；LRC 72.55 早 0.65 s',
 'forms': '≈LRC 74.13', 'nutrients': 'CTC 77.17；LRC 77.08', 'tomato': 'CTC 77.95；LRC 77.88', 'antioxidants': 'LRC 80.27 早 0.4 s', 'tabby': '前词 sibilant 81.51–55 后；CTC 81.64',
 'enjoyment': 'CTC 84.58', 'god': 'CTC 85.34', 'existence': 'CTC 88.35', 'switch': 'sibilant 88.74–80；EXISTENCE 尾同带 /s/', 'fToM': 'To=90.45（F 90.72, to 91.46, M 91.74 估计）',
 'amPm': 'From 94.10（LRC 93.63 早 0.5 s；Whisper 93.92）', 'role': 'Oh 95.72（CTC large 95.70 / base 95.98）；音频或为 "I will switch my role"', 'sToM': 'To 97.93；M 99.28',
 'trance': 'The 101.59（CTC）', 'vibIf': 'If 103.68（谷 103.59–67→rise 103.71；CTC 103.78–80）', 'vibrations': '106.06（强 onset；base CTC 106.06；large 106.48 晚）',
 'thenCanV': 'Then 107.41（CTC）；I 107.93, can 108.07', 'completion': 'CTC 110.39', 'left': 'Though 111.07', 'leftMe': 'You 116.20（LRC 116.04 是前词 /f/ 尾）', 'isolation': '117.64（hi /s/ 117.72）',
 'fragIf': 'If 118.56', 'fragments': 'CTC 121.66', 'maybe': 'Then 122.20', 'disheartened': 'CTC 125.15（hi 124.83）', 'challenge': 'Challenging 125.89', 'madeSome': 'You 129.08（能量谷 128.65→可能 128.70，±0.35 s）',
 'illegal': 'ILLEGAL 131.50（ARGUMENTS 132.64）', 'exeStart': '首发 onset 147.66（主元音 147.92–148.00；CTC 148.02；LRC 147.57）', 'ein': '能量 onset 159.08（CTC 159.11；LRC 158.74 早）', 'dos': '159.58（CTC 159.55）',
 'trois': '159.98（CTC 159.97）', 'ne': '160.42（能量；CTC 160.47）', 'fem': '160.90（CTC 160.89）', 'liu': '161.22（能量；CTC 161.39=元音）', 'aftermath': 'If 162.80（能量 162.79–83；CTC 162.86）',
 'exeOnly': '第二组 If 163.78（I 164.21, can 164.36）；EXECUTION 165.61', 'haveBack': 'If 170.25（CTC；能量/ LRC 169.92；±0.15 s）', 'trapped2': 'Though 173.89（large 173.89 / base 173.57）', 'trappedAh': 'We 175.28；AH 176.75',
 'love': 'I\'ve studied 177.50（谷 177.45→onset 177.48；CTC 177.58）', 'loveProper': 'I\'ve 178.60（二次）；studied 178.90, how 179.37, to 179.62, properly 179.83', 'love1': '能量谷 180.03–07→onset 180.11；CTC 180.34–38',
 'question': 'Question 181.15（CTC 181.21）', 'answerAll': '第二组 Question 182.17；I 183.11, can 183.31, answer 183.65, all 184.07', 'love2': 'LO-O-OVE 184.23（CTC base+large）', 'algebraic': 'I 185.21 ... of 187.79',
 'love3': 'LO-O-OVE 187.90（能量 onset；CTC large 187.93, base 187.73）', 'free': 'Though 188.59', 'iAmTrapped': 'I 190.10, am 190.28, trapped 190.49', 'trappedIn': 'Trapped 190.94, in 191.44', 'love4': 'LO-O-OVE 191.62（base+large）',
 'finalExe': '206.00（vocal 205.98 −53.5→206.02 −30.7→206.06 −14.4；CTC large 206.06；LRC 206.42 晚 0.4 s）', 'musicEnd': '207.267（RMS<0.03；207.18 后 < −35 dB 尾音；207.5 −54 dB）',
}
for k, t in km.items():
    if k in ('executions', 'lefts'): continue
    ls = [l for l in lines if abs(l['start'] - t) < 0.001 and l['start'] >= 60.0]
    A(f"| {k} | {t:.3f} | {ls[0]['id'] + ' ' + ls[0]['text'] if ls else '—'} | {notes.get(k,'')} |")
A('')
A(f"**executions（13）**：{', '.join(f'{x:.2f}' for x in km['executions'])}")
A('')
A(f"**lefts（6）**：{', '.join(f'{x:.2f}' for x in km['lefts'])}")
A('')
A('## 4. 与 LRC 先验的主要差异（必须覆盖 cues.js 的地方）')
A('- EXECUTION×12：LRC 147.57/148.35/149.42/150.49/151.55/152.34/153.16/154.22/155.02/156.08/156.88/157.93 → 实测 **147.66**, 149.00, 149.92, 150.84, 151.76, 152.70, 153.62, 154.53, 155.47, 156.39, 157.31, 158.23（等间隔 ≈0.92 s；LRC 把首发/第二发挤在一起然后漂移）。')
A('- 六数词：LRC 158.74/159.26/159.80/160.33/160.49/160.86/161.12 → 实测 **159.08/159.58/159.98/160.42/160.90/161.22/161.82**（整体晚 0.3–0.5 s；NE 不是 160.33 而是 160.42，FEM 160.90，LIU 161.22）。')
A('- 末次 EXECUTION：LRC 206.42 → **206.00**；musicEnd 207.45 → **207.267**（RMS<0.03 阈值；207.18 后已 < −35 dB 尾音，207.5 −54 dB）；207.3–211.9 静音。')
A('- 副歌 1：SATISFACTION LRC 64.84 → **65.78**；Then I can be your only LRC 63.78 → **63.76**；If I can make you happy LRC 66.43 → **66.42**（起点接近但内部词不同）；EXECUTION 69.63 → **69.65**；SIMULATION 72.55 → **73.18**。')
A('- 副歌 2：If I can 103.54 → **103.68**；If I can feel your 104.32 → **104.39**；VIBRATIONS 105.93 → **106.06**；Then I can 107.25 → **107.41**；COMPLETION 109.91 → **110.39**（+0.48）；left 110.96 → **111.07**；You have left ×4=**112.49/113.43/114.36/115.26**（LRC 112.03/113.10/114.16/114.96）；leftMe 116.04 → **116.20**；ISOLATION 117.09 → **117.64**。')
A('- 副歌 3：aftermath 163.00 → **162.80**；exeOnly 164.06 → **163.78**（二次 If I can）；EXECUTION(happy) 165.6x；haveBack 169.92 → **170.25**；trapped2 173.91 → **173.89**；trappedAh 174.98 → **175.28**。')
A('- LOVE：love 177.14 → **177.50**；loveProper 178.21 → **178.60**；love1 180.06 → **180.08**；question 180.86 → **181.15**；answerAll 181.95 → **182.17**；love2 184.07 → **184.23**；algebraic 184.88 → **185.21**；love3 187.53 → **187.90**；free 188.6 → **188.59**；iAmTrapped 189.66 → **190.10**；trappedIn 190.72 → **190.94**；love4 191.51 → **191.62**。')
A('- 有机段：ANTIOXIDANTS 80.27→**80.68**；tabby 81.32→**81.60**；enjoyment 84.55→**84.58**；god 85.34→85.34；existence 87.47→**88.35**。SWITCH：amPm 93.63→**94.10**；role 95.52→**95.72**；sToM 97.4→**97.93**；trance 101.14→**101.59**。FRAGMENTS：fragIf 118.42→**118.56**；disheartened 124.57→**125.15**；challenge 125.91→**125.89**；madeSome 128.03→**129.08**；illegal 131.5→**131.50**。')
A('')
A('## 5. 证据等级 / 残余风险（详见 ALIGN_AFTER.md §6 与 timeline_after.json.residual_risks）')
A('- 强（±1–2 帧）：STIMULATIONS 61.86、SWITCH/So/EXECUTION 首音、VIBRATIONS 106.06、ISOLATION 117.64、EXECUTION×12 的 2–12 发（CTC base/large 一致）、六数词（能量谷+CTC）、LOVE 各句（CTC+能量）、finalExe 206.00、musicEnd。')
A('- 中（±0.05–0.15 s）：多数句首；L34/L36/L37/L38/L40 等句首用能量谷/擦音修正 vs CTC；L69、L70、L71。')
A('- 弱/不确定（±0.15–0.35 s）：L27–L28 内部词、L29 内部词（文字/切分不确定：Whisper "But surely, I can make you happy"；CTC 探针略偏 "If I can, I can make you happy"）；L45 文本（"Oh my switch role" vs 音频像 "I will switch my role"）；L64 start（128.70 vs 129.08）；L67/L68 内 I/CAN/YOUR（base vs large 差 0.2–0.3 s）；L42 F/M。')
A('')
A('## 6. 文件')
A('- 主数据：`timeline_after.json` · 精简：`cues_after.json` · 方法：`ALIGN_AFTER.md` · 自检：`selfcheck.json` · 硬点表：`hard_points.csv` · Whisper：`whisper_full.json`（large-v3 0–103.22 s）+ `whisper_full_merged.json`（含 tail 尝试说明）')
A('- 脚本：`transcribe_full.py`, `transcribe_tail.py`, `transcribe_chunks.py`, `ctc_blocks.py`, `ctc_align_full.py`, `probe_words.py`, `onset_probe.py`, `vocal_features.py`, `mix_features.py`, `analyze_full.py`, `make_lines.py`, `build_final.py`, `selfcheck.py`, `run_demucs_low.py`')
(ROOT / 'SCHEDULE_DRAFT.md').write_text('\n'.join(L) + '\n', encoding='utf-8')
print('SCHEDULE_DRAFT.md written', len(L), 'lines')

# ---- whisper_full_merged.json ----
wfull = json.loads((ROOT / 'whisper_full.json').read_text(encoding='utf-8'))
wtail = json.loads((ROOT / 'whisper_tail.json').read_text(encoding='utf-8')) if (ROOT / 'whisper_tail.json').exists() else None
wchunks = json.loads((ROOT / 'whisper_tail_chunks.json').read_text(encoding='utf-8')) if (ROOT / 'whisper_tail_chunks.json').exists() else None
merged = {
 'note': 'faster-whisper large-v3 (int8, CPU, beam_size=8, temperature=0, language=en, word_timestamps, condition_on_previous_text=True, initial_prompt=official lyrics) ran 0-103.22 s and was stopped for CPU/time budget. Tail (103-212 s) was attempted with small.en: full-tail pass hallucinated EXECUTION loops and skipped 103-130/155-181 s; chunked pass (10 s chunks) produced usable segments only for 103-133 s before being stopped. Whisper is used ONLY as text/coarse-time prior; final times come from CTC+energy. Do not use the small.en tail segments as timing.',
 'large_v3': {'model': 'large-v3', 'path': 'work/analysis/after/whisper_full.json', 'duration_covered': 103.22, 'segments': wfull['segments']},
 'small_en_tail_attempts': {'discarded_hallucination_pass': [{'start': s['start'], 'end': s['end'], 'text': s['text']} for s in (wtail or {}).get('segments', [])][:8],
                            'chunked_partial_segments': (wchunks or {}).get('segments', [])},
 'merge_note': 'The large-v3 segments end at 103.22 s; combine with timeline_after.json.lines for 103.22-211.9 s.',
}
(ROOT / 'whisper_full_merged.json').write_text(json.dumps(merged, ensure_ascii=False, indent=1), encoding='utf-8')
print('whisper_full_merged.json written')
