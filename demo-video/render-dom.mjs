// Renders the demo page frame by frame in headless Chrome and pipes the frames to ffmpeg.
//   node render-dom.mjs serve                          serve the folder on :5288 for a live look
//   node render-dom.mjs stills 1.2 4.5 9 --out stills  one JPEG per time
//   node render-dom.mjs video --fps 25 --scale 2 --out "Eomma demo - 4K.mp4"   (--size 1080x1920 --page vertical.html)
//   node render-dom.mjs events                         print window.EVENTS as JSON
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const dir = path.dirname(new URL(import.meta.url).pathname);
const args = process.argv.slice(2);
const mode = args[0];
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 5288;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };

function serve() {
  return new Promise((ok) => {
    const srv = http.createServer((req, res) => {
      const p = path.join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (!p.startsWith(dir) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; return res.end(); }
      res.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream');
      fs.createReadStream(p).pipe(res);
    }).listen(PORT, () => ok(srv));
  });
}

async function chrome(w, h, scale) {
  const port = 9300 + Math.floor(Math.random() * 500);
  const prof = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'eomma-chrome-'));
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--hide-scrollbars',
    '--force-color-profile=srgb', '--disable-gpu-vsync', `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' });
  let ws;
  for (let i = 0; i < 60 && !ws; i++) {
    await new Promise((r) => setTimeout(r, 250));
    try { const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const pg = list.find((x) => x.type === 'page'); if (pg) ws = pg.webSocketDebuggerUrl; } catch { /* not up yet */ }
  }
  const sock = new WebSocket(ws);
  await new Promise((r) => sock.addEventListener('open', r));
  let id = 0; const wait = new Map();
  sock.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } });
  const send = (method, params = {}) => new Promise((ok, no) => { const i = ++id; wait.set(i, (d) => (d.error ? no(new Error(`${method}: ${d.error.message}`)) : ok(d.result))); sock.send(JSON.stringify({ id: i, method, params })); });
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: scale, mobile: false });
  const evaluate = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval failed'); return r.result.value; };
  const close = () => { try { sock.close(); } catch { /* */ } proc.kill(); setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5 }); } catch { /* leftover temp profile */ } }, 500); };
  return { send, evaluate, close };
}

async function open(page, w, h, scale) {
  const c = await chrome(w, h, scale);
  await c.send('Page.enable');
  await c.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/${page}?render` });
  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 250));
    const st = await c.evaluate('({ ready: !!window.ready, err: window.renderError || null })').catch(() => ({}));
    if (st.err) throw new Error(st.err);
    if (st.ready) return c;
  }
  throw new Error('page never became ready');
}

const shot = async (c, t, quality = 92) => {
  await c.evaluate(`window.renderAt(${t})`);
  const { data } = await c.send('Page.captureScreenshot', { format: 'jpeg', quality, captureBeyondViewport: false });
  return Buffer.from(data, 'base64');
};

const [W, H] = (opt('size', '1920x1080')).split('x').map(Number);
const scale = +opt('scale', '1');
const page = opt('page', 'index.html');

const srv = await serve();
try {
  if (mode === 'serve') { console.log(`http://localhost:${PORT}/${page}`); await new Promise(() => {}); }
  if (mode === 'snap') { // full-page screenshot of a plain page, e.g. storyboard.html
    const c = await chrome(W, H, scale);
    await c.send('Page.enable');
    await c.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/${page}` });
    await new Promise((r) => setTimeout(r, 2500));
    const h = await c.evaluate('document.documentElement.scrollHeight');
    await c.send('Emulation.setDeviceMetricsOverride', { width: W, height: h, deviceScaleFactor: scale, mobile: false });
    await new Promise((r) => setTimeout(r, 800));
    const { data } = await c.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.resolve(opt('out', path.join(dir, 'storyboard.png'))), Buffer.from(data, 'base64'));
    c.close();
    console.log('snap saved');
  }
  if (mode === 'events') { const c = await open(page, W, H, 1); console.log(JSON.stringify(await c.evaluate('window.EVENTS'), null, 1)); c.close(); }
  if (mode === 'stills') {
    const out = path.resolve(opt('out', path.join(dir, 'stills')));
    fs.mkdirSync(out, { recursive: true });
    const times = args.slice(1).filter((a, i, all) => !a.startsWith('--') && !(all[i - 1] || '').startsWith('--')).map(Number);
    const c = await open(page, W, H, scale);
    for (const t of times) fs.writeFileSync(path.join(out, `t${t.toFixed(2).padStart(6, '0')}.jpg`), await shot(c, t));
    c.close();
    console.log(`${times.length} stills in ${out}`);
  }
  if (mode === 'video') {
    const fps = +opt('fps', '25');
    const out = path.resolve(opt('out', path.join(dir, 'out.mp4')));
    const c = await open(page, W, H, scale);
    const total = +opt('total', await c.evaluate('window.TOTAL'));
    const n = Math.round(total * fps);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let f = 0; f < n; f++) {
      const buf = await shot(c, f / fps, 95);
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if (f % (fps * 5) === 0) process.stdout.write(`\r${(f / fps).toFixed(0)}s / ${total}s  (${((Date.now() - t0) / 1000).toFixed(0)}s elapsed)`);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
    c.close();
    console.log(`\n${out}`);
  }
} finally { if (mode !== 'serve') srv.close(); }
