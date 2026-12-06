// Free, ffmpeg-only sound design: synthesise a small UI kit, then place each sound from events.json
// (exported from the video's own timeline with `node render-dom.mjs events > events.json`), so the sound
// stays in sync when beat times change.  Run: node sfx.mjs   → sfx/*.wav, "Eomma demo - SFX.wav", "(sound)" MP4.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const dir = path.dirname(new URL(import.meta.url).pathname);
const kit = path.join(dir, 'sfx');
fs.mkdirSync(kit, { recursive: true });
const SR = 48000;
const TOTAL = 79.6;
const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: ['ignore', 'pipe', 'pipe'] }).toString();

// Each sound: an aevalsrc expression (t in seconds), its length, and optional extra filters. No bells, no bed.
const KIT = {
  // a soft, short tap
  tick: { d: 0.06, e: '0.5*sin(2*PI*1800*t)*exp(-t*110)+0.25*(random(1)*2-1)*exp(-t*260)', f: 'highpass=f=600,lowpass=f=6000' },
  // a rounded bubble pop, pitch dropping
  pop: { d: 0.16, e: '0.6*sin(2*PI*(420*t+(380/28)*(1-exp(-28*t))))*exp(-t*24)', f: 'lowpass=f=4000' },
  // a warm pluck (fundamental plus a soft octave)
  pluck: { d: 0.9, e: '0.55*(sin(2*PI*659*t)+0.35*sin(2*PI*1318*t)+0.12*sin(2*PI*1977*t))*exp(-t*5.5)*(1-exp(-t*400))', f: 'lowpass=f=5000' },
  // two notes: the circles meeting
  pluck2: { d: 1.0, e: '0.5*(sin(2*PI*523*t)+0.3*sin(2*PI*1046*t))*exp(-t*6)*(1-exp(-t*400))+gte(t,0.12)*0.5*(sin(2*PI*784*(t-0.12))+0.3*sin(2*PI*1568*(t-0.12)))*exp(-(t-0.12)*5.5)*(1-exp(-(t-0.12)*400))', f: 'lowpass=f=5000' },
  // airy push between screens
  whoosh: { d: 0.45, e: '0.55*(random(2)*2-1)*pow(sin(PI*t/0.45),2)', f: 'highpass=f=350,lowpass=f=2200,lowpass=f=2200' },
  // the user-switch wipe: rising tone + air
  sweep: { d: 0.75, e: '0.28*sin(2*PI*(180*t+700*t*t))*pow(sin(PI*t/0.75),2)+0.35*(random(3)*2-1)*pow(t/0.75,2)*exp(-pow((t-0.7)*12,2))', f: 'highpass=f=150,lowpass=f=3500' },
  // a low, soft impact
  hit: { d: 1.0, e: '0.9*sin(2*PI*(48*t+(70/18)*(1-exp(-18*t))))*exp(-t*4.5)*(1-exp(-t*300))', f: 'lowpass=f=900' },
  // a swell into the end card
  riser: { d: 1.0, e: '(0.22*sin(2*PI*(220*t+330*t*t))+0.3*(random(4)*2-1))*pow(t/1.0,2.5)*(1-exp(-(1.0-t)*40))', f: 'highpass=f=250,lowpass=f=4500' },
};
// Mix levels per sound.
const GAIN = { tick: 0.55, pop: 0.6, pluck: 0.75, pluck2: 0.75, whoosh: 0.5, sweep: 0.8, hit: 0.85, riser: 0.7 };

for (const [name, s] of Object.entries(KIT)) {
  ff(['-f', 'lavfi', '-i', `aevalsrc='${s.e}':s=${SR}:d=${s.d}`, '-af', `${s.f},afade=t=out:st=${(s.d * 0.85).toFixed(3)}:d=${(s.d * 0.15).toFixed(3)}`, '-ac', '1', path.join(kit, `${name}.wav`)]);
}
console.log(`kit: ${Object.keys(KIT).join(', ')}`);

// Place every cue.
const events = JSON.parse(fs.readFileSync(path.join(dir, 'events.json'), 'utf8'));
const inputs = [], chains = [];
events.forEach((ev, i) => {
  inputs.push('-i', path.join(kit, `${ev.type}.wav`));
  const ms = Math.round(ev.t * 1000);
  chains.push(`[${i}:a]volume=${GAIN[ev.type]},adelay=${ms}|${ms},apad=whole_dur=${TOTAL}[a${i}]`);
});
const graph = `${chains.join(';')};${events.map((_, i) => `[a${i}]`).join('')}amix=inputs=${events.length}:normalize=0:duration=longest,atrim=0:${TOTAL},aformat=channel_layouts=stereo[mix]`;
const raw = path.join(kit, 'mix-raw.wav');
ff([...inputs, '-filter_complex', graph, '-map', '[mix]', '-ar', String(SR), raw]);

// Loudness: two-pass loudnorm to about -26 LUFS, true peak under -3 dBTP.
const TARGET = 'I=-26:TP=-3.5:LRA=11';
const pass1 = execFileSync('ffmpeg', ['-hide_banner', '-i', raw, '-af', `loudnorm=${TARGET}:print_format=json`, '-f', 'null', '-'], { stdio: ['ignore', 'pipe', 'pipe'] });
void pass1;
const log = execFileSync('sh', ['-c', `ffmpeg -hide_banner -i "${raw}" -af loudnorm=${TARGET}:print_format=json -f null - 2>&1`]).toString();
const m = JSON.parse(log.slice(log.lastIndexOf('{'), log.lastIndexOf('}') + 1));
const wav = path.join(dir, 'Eomma demo - SFX.wav');
ff(['-i', raw, '-af', `loudnorm=${TARGET}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`, '-ar', String(SR), wav]);

// Mux with the silent master (video copied, not re-encoded).
const master = path.join(dir, 'Eomma demo - 4K.mp4');
const out = path.join(dir, 'Eomma demo - 4K (sound).mp4');
ff(['-i', master, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', out]);
console.log(`${events.length} cues placed\n${wav}\n${out}`);
