// v7 — after-90 standalone clip (90.000–211.900 s) from the full-film frame sequence.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const FRAMES = path.join(__dirname, 'frames_v7');
const audio = path.join(__dirname, 'audio', 'master_after90.wav');
const out = path.join(ROOT, 'world.execute(me)_v7_after90_1080p30.mp4');
const startFrame = 2700, frames = 3657, dur = 121.9;

const args = [
  '-hide_banner', '-y',
  '-framerate', '30', '-start_number', String(startFrame), '-i', path.join(FRAMES, 'f_%05d.png'),
  '-i', audio,
  '-map', '0:v:0', '-map', '1:a:0',
  '-vf', 'setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv,scale=1920:1080:flags=lanczos,format=yuv420p',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-profile:v', 'high', '-level', '4.2',
  '-g', '60', '-keyint_min', '30', '-bf', '3', '-refs', '4',
  '-x264-params', 'aq-mode=3:aq-strength=0.9:deblock=0,0:psy-rd=1.0,0.15:colorprim=bt709:transfer=bt709:colormatrix=bt709',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
  '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-ac', '2',
  '-af', `atrim=0:${dur},asetpts=PTS-STARTPTS`,
  '-t', String(dur), '-r', '30', '-fps_mode', 'cfr', '-frames:v', String(frames), '-threads', '6',
  '-movflags', '+faststart',
  '-metadata', 'title=world.execute(me); - volumetric rebuild (v7, after 90 s, 90-211.9)',
  '-metadata', 'artist=Mili',
  '-metadata', 'comment=90.000-211.900 s of the fan-made 3D reinterpretation of Mili - world.execute(me); original audio.',
  out,
];
console.log('encoding →', out);
const t0 = Date.now();
const r = spawnSync('ffmpeg', args, { stdio: 'inherit' });
if (r.status !== 0) { console.error('ffmpeg failed', r.status); process.exit(1); }
console.log('encoded:', out, fs.statSync(out).size, 'bytes in', ((Date.now() - t0) / 1000).toFixed(1), 's');
