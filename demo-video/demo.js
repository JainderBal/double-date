// Eomma product demo. Every beat time is in the block below; change a number and re-render.
// pose(t) sets the whole frame as a pure function of time, so any frame can be rendered on its own.

// ============================================================================================
// TIMING (seconds)
// ============================================================================================
const END_T = 72.0;      // end card starts
const TOTAL = 79.6;

const USERS = {
  daniel: { name: 'Daniel', role: "Eun-hee's kid", photo: 'capture/kids/6.jpg', color: '#997791', ink: '#ffffff', grad: 'linear-gradient(135deg,#AE87AA,#997791)' },
  minji: { name: 'Minji', role: "Young-hee's kid", photo: 'capture/kids/13.jpg', color: '#D39ABE', ink: '#15161c', grad: 'linear-gradient(135deg,#EDA5CB,#D39ABE)' },
};
const START_USER = 'daniel';
const SWITCHES = [ // the wipe starts at t; the new user's screen is under it from t + 0.7
  { t: 24, user: 'minji' },
  { t: 36, user: 'daniel' },
];

// Screens in order. enter: none | blur | fade | push | pop | grow | sheet | drawer | wipe
// rise: elements that animate in after the screen arrives (text to find, '@aria-label', 'ph:placeholder', '$css').
const SCENES = [
  { s: '00-splash', t: 0.0, enter: 'none', rise: ['$.pearl', 'Eomma', 'A friend who speaks her language'] },
  { s: '01-home', t: 3.4, enter: 'blur', rise: ['Sun, Dec 6', 'Good afternoon', 'Kids have questions about Eun-hee', 'Kevin wants Ok-soon', 'Eric says Jung-sook', 'H Mart run', 'ph:Type a message'] },
  { s: '03-typed', t: 7.2, enter: 'fade' },
  { s: '04-thinking', t: 9.7, enter: 'fade' },
  { s: '05-result', t: 11.0, enter: 'fade', rise: ['Open · ask about Young-hee', 'Add to what she'] },
  // Next match: one more card joins the chain below, the screen scrolls down to it, then back up.
  { s: '05b-next', t: 13.6, enter: 'fade', rise: ['Jung-sook knows everyone'], riseAt: 13.7, scroll: [[13.8, 0], [14.9, 250], [16.2, 250], [16.9, 0]] },
  { s: '07-add-typed', t: 17.2, enter: 'fade' },
  { s: '08-thinking2', t: 19.1, enter: 'fade' },
  { s: '09-asked', t: 20.2, enter: 'fade', rise: ["Nobody's profile says"] },
  { s: '10-minji-home', t: 24.7, enter: 'wipe', rise: ['Sun, Dec 6', 'Good afternoon', 'A kid has a question about Young-hee'], riseAt: 25.6 },
  { s: '12-minji-typed', t: 27.8, enter: 'push', rise: ['Hi Minji!', 'Does Young-hee enjoy salsa dancing?', 'Yes'] },
  { s: '13-minji-answered', t: 32.5, enter: 'fade', rise: [{ f: 'Yes! She goes to salsa', k: 'pop' }, { f: 'Love that!', k: 'pop', d: 0.7 }, { f: 'Does Young-hee go to the Korean spa?', k: 'pop', d: 1.4 }, { f: 'Not sure', k: 'rise', d: 1.8 }] },
  { s: '14-heard-back', t: 36.7, enter: 'wipe', rise: ['Sun, Dec 6', 'Good afternoon', 'Kids have questions about Eun-hee', 'Kevin wants Ok-soon', { f: 'Minji says Young-hee', k: 'pop' }, 'Eric says Jung-sook'], riseAt: 37.6 },
  { s: '15-meet', t: 41.6, enter: 'fade', rise: ['Open · ask about Young-hee'] },
  { s: '16-detail', t: 44, enter: 'grow', rise: ['Young-hee makes the banchan', 'Ask about Young-hee', "What's Young-hee like?"] },
  { s: '17-asking', t: 46.4, enter: 'fade' },
  { s: '18-answer', t: 47.6, enter: 'fade', rise: [{ f: 'Yes, I think Young-hee', k: 'pop' }] },
  { s: '19-sent', t: 50.2, enter: 'fade' },
  { s: '19b-accepted', t: 51.7, enter: 'fade', rise: [{ f: 'Minji accepted', k: 'pop' }] },
  { s: '21-chat', t: 53.3, enter: 'push', rise: ["You're connected!", { f: 'Hi! Yes, Young-hee would love that', k: 'pop', d: 0.5 }] },
  { s: '22-chat-msg', t: 56.2, enter: 'fade', rise: [{ f: "She's free Tuesday", k: 'pop' }] },
  { s: '22b-reply', t: 57.4, enter: 'fade', rise: [{ f: 'Great! How about we plan', k: 'pop' }] },
  { s: '23-plan', t: 59.4, enter: 'sheet' },
  { s: '24-propose', t: 61.0, enter: 'fade' },
  { s: '25-place', t: 62.0, enter: 'fade' },
  { s: '26-proposed', scrollEnd: true, t: 63.9, enter: 'fade', rise: [{ f: 'Waiting for Minji', k: 'rise' }] },
  { s: '27-confirmed', scrollEnd: true, t: 65.6, enter: 'fade', rise: [{ f: 'Confirmed', k: 'pop' }, { f: 'They swapped numbers', k: 'rise', d: 0.3 }, { f: 'Confirmed: Park loop', k: 'rise', d: 0.6 }, { f: 'Confirmed! My mom', k: 'pop', d: 1.1 }] },
  { s: '28-graduated', scrollEnd: true, t: 68.8, enter: 'fade', rise: [{ f: 'Graduated', k: 'pop' }, { f: "They don't need you anymore", k: 'rise', d: 0.2 }, { f: 'The moms swapped numbers', k: 'pop', d: 0.6 }] },
];

// Typing, letter by letter with a caret. The screen's captured input holds the finished text.
const TYPING = [
  { s: '03-typed', f: 'ph:Who should Eun-hee meet?', text: 'Someone to walk with', t0: 7.7, t1: 9.0 },
  { s: '07-add-typed', f: 'ph:and also…', text: 'loves salsa', t0: 17.8, t1: 18.7 },
  { s: '12-minji-typed', f: 'ph:Or say it in your own words', text: 'Yes! She goes to salsa class every Friday', t0: 29.9, t1: 31.9 },
  { s: '21-chat', f: 'ph:Message Minji', text: "She's free Tuesday and Saturday mornings!", t0: 54.4, t1: 55.8 },
  { s: '25-place', f: 'ph:Costco, Fremont Blvd', text: 'Central Park, Fremont', t0: 62.2, t1: 63.3 },
];

// Taps: a finger dot comes in, presses, ripples; the control dips slightly.
const TAPS = [
  { t: 7.0, s: '01-home', f: 'ph:Type a message' },
  { t: 9.45, s: '03-typed', f: '@Send' },
  { t: 13.4, s: '05-result', f: 'Next match' },
  { t: 17, s: '05b-next', f: '+ Add' },
  { t: 27.6, s: '10-minji-home', f: 'A kid has a question about Young-hee' },
  { t: 29.6, s: '12-minji-typed', f: 'ph:Or say it in your own words' },
  { t: 32.3, s: '12-minji-typed', f: '@Send' },
  { t: 41.4, s: '14-heard-back', f: 'Meet her' },
  { t: 43.8, s: '15-meet', f: 'Open · ask about Young-hee' },
  { t: 46.2, s: '16-detail', f: 'Would she get along with Eun-hee?' },
  { t: 50, s: '18-answer', f: 'Set them up' },
  { t: 53.1, s: '19b-accepted', f: 'Minji accepted' },
  { t: 54.2, s: '21-chat', f: 'ph:Message Minji' },
  { t: 56.0, s: '21-chat', f: '@Send' },
  { t: 59.2, s: '22b-reply', f: '@Plan a tag-along' },
  { t: 60.8, s: '23-plan', f: 'Park loop' },
  { t: 61.8, s: '24-propose', f: 'ph:Costco, Fremont Blvd' },
  { t: 63.7, s: '25-place', f: 'Propose' },
  { t: 68.6, s: '27-confirmed', f: 'They swapped numbers' },
];

// Overlapping circles slide together (then a two-note pluck).
const MERGES = [
  { t: 20.75, s: '09-asked', f: "Nobody's profile says", group: 0 },
];

// Captions beside the phone: 3–6 words, sentence case.
const CAPTIONS = [
  { t0: 0.9, t1: 3.2, text: 'Meet Eomma' },
  { t0: 3.9, t1: 6.9, text: 'A friend for your mom' },
  { t0: 7.5, t1: 10.4, text: "Say who she'd click with" },
  { t0: 11.2, t1: 13.3, text: 'The AI finds a match' },
  { t0: 13.8, t1: 16.6, text: 'Keep going down the list' },
  { t0: 17.4, t1: 19.8, text: 'Add what matters to her' },
  { t0: 20.4, t1: 23.6, text: 'No one knows? It asks around' },
  { t0: 26.2, t1: 29.3, text: 'Other kids get the question' },
  { t0: 29.8, t1: 35.4, text: 'Every answer teaches it more' },
  { t0: 38.4, t1: 41.3, text: 'You hear back at home' },
  { t0: 41.8, t1: 45.6, text: 'Meet the mom who fits' },
  { t0: 46, t1: 49.7, text: 'Ask anything about her' },
  { t0: 50.1, t1: 51.6, text: 'Set them up in one tap' },
  { t0: 52, t1: 53.6, text: 'Minji says yes' },
  { t0: 54, t1: 57.2, text: 'Chat with her kid' },
  { t0: 57.6, t1: 59.2, text: 'She writes right back' },
  { t0: 59.6, t1: 63.6, text: 'Plan a tag-along together' },
  { t0: 64.2, t1: 68.4, text: 'Confirmed for Tuesday morning' },
  { t0: 69, t1: 71.8, text: "Then they don't need you" },
];

// Camera: arrives at each target at t, moving over dur (default 1.4 s); z is the zoom.
const CAM = [
  { t: 1.4, z: 1 },
  { t: 4.8, s: '01-home', f: 'Good afternoon', z: 1.08 },
  { t: 8.0, s: '03-typed', f: 'ph:Who should Eun-hee meet?', z: 1.14 },
  { t: 10.4, z: 1.02 },
  { t: 12.2, s: '05-result', f: 'Open · ask about Young-hee', z: 1.08 },
  { t: 15.2, z: 1.04 },
  { t: 18, s: '07-add-typed', f: 'ph:and also…', z: 1.16 },
  { t: 21.4, s: '09-asked', f: "Nobody's profile says", z: 1.24 },
  { t: 23.8, z: 1 },
  { t: 27, s: '10-minji-home', f: 'A kid has a question about Young-hee', z: 1.12 },
  { t: 30.4, s: '12-minji-typed', f: 'ph:Or say it in your own words', z: 1.14 },
  { t: 33.9, s: '13-minji-answered', f: 'Love that!', z: 1.12 },
  { t: 35.8, z: 1 },
  { t: 39.2, s: '14-heard-back', f: 'Minji says Young-hee', z: 1.18 },
  { t: 42.6, s: '15-meet', f: 'Minji says yes', z: 1.1 },
  { t: 45.2, s: '16-detail', f: 'Young-hee makes the banchan', z: 1.06 },
  { t: 48.6, s: '18-answer', f: 'Yes, I think Young-hee', z: 1.14 },
  { t: 50.9, s: '19-sent', f: 'Sent to Minji', z: 1.14 },
  { t: 52.4, s: '19b-accepted', f: 'Minji accepted', z: 1.18 },
  { t: 54.8, s: '21-chat', f: 'Hi! Yes, Young-hee would love that', z: 1.1 },
  { t: 58.0, s: '22b-reply', f: 'Great! How about we plan', z: 1.12 },
  { t: 60.2, s: '23-plan', f: 'These fit both moms', z: 1.1 },
  { t: 62.8, s: '25-place', f: 'ph:Costco, Fremont Blvd', z: 1.16 },
  { t: 64.8, s: '26-proposed', f: 'Waiting for Minji', z: 1.14 },
  { t: 67.2, s: '27-confirmed', f: 'Confirmed! My mom', z: 1.12 },
  { t: 69.8, s: '28-graduated', f: "They don't need you", z: 1.16 },
  { t: 72.0, z: 1 },
];

const TAGLINE = 'Find your mom a friend';

// ============================================================================================
// Layout constants
// ============================================================================================
const PHONE_X = 1190, PHONE_Y = 540;        // phone centre on the stage
const PHONE_W = 414, PHONE_H = 918, BEZEL = 12;
const FOCUS_PULL = 0.45;                    // how far the camera leans toward its target

// ============================================================================================
// Helpers
// ============================================================================================
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, p) => a + (b - a) * p;
const easeIO = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const easeOut = (p) => 1 - Math.pow(1 - p, 3);
const easeIn = (p) => p * p * p;
const prog = (t, t0, dur) => clamp((t - t0) / dur);
const backOut = (p) => { const c = 1.6; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };

let S;                         // stage handles
const BASE = new Map();        // element -> its own computed transform, so ours can sit on top
const RECT = new Map();        // element -> rect in screen coordinates (measured once, untransformed)
const layerId = (sc) => sc.as || sc.s;

/** Find an element in a layer: '@aria', 'ph:placeholder', '$css', or visible text (deepest match). */
function find(id, spec) {
  const root = S.layers[id];
  if (!root) throw new Error(`no layer ${id}`);
  let el = null;
  if (spec.startsWith('@')) el = root.querySelector(`[aria-label="${spec.slice(1)}"]`);
  else if (spec.startsWith('ph:')) el = root.querySelector(`[placeholder="${spec.slice(3)}"]`);
  else if (spec.startsWith('$')) el = root.querySelector(spec.slice(1));
  else {
    const all = [...root.querySelectorAll('.app-root *')].filter((e) => e.textContent.includes(spec) && !e.closest('[aria-hidden="true"]'));
    el = all.find((e) => ![...e.children].some((c) => c.textContent.includes(spec))) || null;
  }
  if (!el) throw new Error(`not found in ${id}: ${spec}`);
  return el;
}
const tappable = (el) => el.closest('button, a, input, textarea, [role="button"]') || el;
/** The thing that should move when a line of text rises in: its card or bubble, else the text itself. */
const block = (el) => {
  const card = el.closest('.glass, button, a, li, input, [class*="rounded-[2"], [class*="rounded-2xl"], [class*="rounded-3xl"], [class*="rounded-full"]');
  return card && card.closest('.layer') === el.closest('.layer') && card.getBoundingClientRect().height < 700 ? card : el;
};

function measure() {
  const scr = S.screen.getBoundingClientRect();
  const k = scr.width / window.SCREEN_W;
  for (const id of Object.keys(S.layers)) {
    for (const el of S.layers[id].querySelectorAll('*')) {
      const cs = getComputedStyle(el);
      BASE.set(el, cs.transform === 'none' ? '' : cs.transform);
    }
  }
  return (el) => {
    if (!RECT.has(el)) {
      const r = el.getBoundingClientRect();
      RECT.set(el, { x: (r.left - scr.left) / k, y: (r.top - scr.top) / k, w: r.width / k, h: r.height / k });
    }
    return RECT.get(el);
  };
}
let rectOf;

function setT(el, extra, opacity, blur) {
  const base = BASE.get(el) || '';
  el.style.transform = `${extra || ''} ${base}`.trim() || '';
  if (opacity !== undefined) el.style.opacity = opacity;
  if (blur !== undefined) el.style.filter = blur > 0.05 ? `blur(${blur}px)` : '';
}

// ============================================================================================
// Build: resolve every target once, from the rendered screens.
// ============================================================================================
let PLAN;
function plan() {
  const scenes = SCENES.map((sc, i) => {
    const next = SCENES[i + 1];
    const rise = (sc.rise || []).map((r, j) => {
      const o = typeof r === 'string' ? { f: r } : r;
      const el = block(find(layerId(sc), o.f));
      return { el, k: o.k || 'rise', t0: (sc.riseAt ?? sc.t + 0.25) + (o.d ?? j * 0.08) };
    });
    const extra = {};
    if (sc.enter === 'sheet') extra.sheet = find(layerId(sc), 'Plan a tag-along').closest('[class*="rounded-t"]') || find(layerId(sc), 'Plan a tag-along').parentElement;
    if (sc.enter === 'drawer') extra.drawer = S.layers[layerId(sc)].querySelector('.drawer');
    return { ...sc, id: layerId(sc), rise, ...extra, until: next ? next.t + dur(next.enter) : TOTAL };
  });
  const taps = TAPS.map((tp) => { const el = tappable(find(tp.s, tp.f)); const r = rectOf(el); return { ...tp, el, x: r.x + r.w / 2, y: r.y + r.h / 2 }; });
  const typing = TYPING.map((ty) => {
    const el = find(ty.s, ty.f);
    const cs = getComputedStyle(el);
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    return { ...ty, el, r: rectOf(el), pad: parseFloat(cs.paddingLeft), fs: parseFloat(cs.fontSize), align: cs.textAlign, w: (s) => ctx.measureText(s).width };
  });
  const merges = MERGES.map((m) => {
    let host = find(m.s, m.f);
    let group;
    if (m.parent) group = host.parentElement;
    else group = host.closest('.glass, [class*="rounded"]').querySelector('div, span');
    const kids = [...group.children];
    return { ...m, kids };
  });
  const cam = CAM.map((c) => {
    if (!c.f) return { ...c, x: window.SCREEN_W / 2, y: window.SCREEN_H / 2 };
    const r = rectOf(block(find(c.s, c.f)));
    return { ...c, x: r.x + r.w / 2, y: r.y + r.h / 2 };
  });
  const marquees = [...document.querySelectorAll('.layer [class*="animate-marquee"]')];
  const voxels = [...document.querySelectorAll('.layer i.vx')].map((el) => ({ el, phase: +el.dataset.phase || 0 }));
  const auroras = [...document.querySelectorAll('.layer .aurora-cloud')];
  return { scenes, taps, typing, merges, cam, marquees, auroras, voxels };
}

/** A chat that had scrolled to its newest message in the app: scroll its message list to the end. */
const toEnd = (L) => { const box = L.querySelector('.overflow-y-auto'); if (box) box.scrollTop = box.scrollHeight; };
function scrollEnds() { for (const sc of SCENES) if (sc.scrollEnd) toEnd(S.layers[layerId(sc)]); }

function dur(enter) {
  return { none: 0, blur: 0.7, fade: 0.32, push: 0.55, pop: 0.5, grow: 0.6, sheet: 0.55, drawer: 0.55, wipe: 0 }[enter] ?? 0.3;
}

// ============================================================================================
// pose(t): the whole frame as a function of time
// ============================================================================================
function pose(t) {
  const { scenes } = PLAN;

  // --- background drifts slowly, always
  S.blobs.forEach((b, i) => {
    b.style.transform = `translate(${Math.sin(t * 0.21 + i * 2) * 60}px, ${Math.cos(t * 0.17 + i) * 40}px) scale(${1 + Math.sin(t * 0.13 + i) * 0.06})`;
  });
  PLAN.auroras.forEach((a, i) => { a.style.transform = `translate(${Math.sin(t * 0.35 + i) * 14}px, ${Math.cos(t * 0.28 + i) * 10}px)`; });
  // moms' voxel heads keep turning: one full turn every 9 s, each from its own angle, as in the app
  PLAN.voxels.forEach((v) => { const f = Math.floor(((t / 9 + v.phase) % 1) * 48); v.el.style.backgroundPositionX = `${(f / 47) * 100}%`; });
  PLAN.marquees.forEach((m, i) => { const w = m.scrollWidth / 2 || 1; m.style.transform = `translateX(${-((t * 26 * (i % 2 ? 0.8 : 1)) % w)}px)`; });

  // --- screens
  scenes.forEach((sc, i) => {
    const L = S.layers[sc.id];
    const next = scenes[i + 1];
    const visible = t >= sc.t && t < sc.until;
    L.style.display = visible ? 'block' : 'none';
    if (!visible) return;
    let tx = 0, op = 1, blur = 0, scale = 1, z = i * 2, dim = 0;
    const p = dur(sc.enter) ? easeIO(prog(t, sc.t, dur(sc.enter))) : 1;
    switch (sc.enter) {
      case 'blur': op = p; blur = (1 - p) * 14; break;
      case 'fade': op = p; break;
      case 'push': tx = (1 - p) * window.SCREEN_W; break;
      case 'pop': tx = -(1 - p) * window.SCREEN_W * 0.3; dim = (1 - p) * 0.12; break;
      case 'grow': op = p; scale = lerp(0.9, 1, easeOut(prog(t, sc.t, dur('grow')))); break;
      case 'sheet': case 'drawer': op = Math.min(1, p * 2.2); break;
    }
    if (next && t >= next.t) { // being covered by the next screen
      const q = easeIO(prog(t, next.t, dur(next.enter)));
      if (next.enter === 'push') { tx = -q * window.SCREEN_W * 0.3; dim = q * 0.12; }
      if (next.enter === 'pop') { tx = q * window.SCREEN_W; z = (i + 1) * 2 + 1; }
      if (next.enter === 'blur') { blur = q * 14; op = 1 - q; }
    }
    L.style.zIndex = z;
    L.style.opacity = op;
    L.style.filter = blur > 0.05 ? `blur(${blur}px)` : (dim > 0.001 ? `brightness(${1 - dim})` : '');
    L.style.transform = `translateX(${tx}px) scale(${scale})`;
    if (sc.scrollEnd) toEnd(L);
    if (sc.scroll) { // scroll the app inside the phone, between [time, px] keyframes
      const k = sc.scroll;
      let y = k[0][1];
      for (let j = 1; j < k.length; j++) if (t >= k[j - 1][0]) y = lerp(k[j - 1][1], k[j][1], easeIO(prog(t, k[j - 1][0], k[j][0] - k[j - 1][0])));
      L.querySelector('.app-root').style.transform = `translateY(${-y}px)`;
    }
    L._tx = tx;

    if (sc.sheet) { const q = easeOut(prog(t, sc.t, 0.6)); setT(sc.sheet, `translateY(${(1 - q) * 520}px)`); }
    if (sc.drawer) { const q = easeOut(prog(t, sc.t, 0.6)); setT(sc.drawer, `translateX(${-(1 - q) * 104}%)`); }
    for (const r of sc.rise) {
      const q = prog(t, r.t0, r.k === 'pop' ? 0.45 : 0.6);
      if (r.k === 'pop') setT(r.el, `translateY(${(1 - easeOut(q)) * 10}px) scale(${lerp(0.82, 1, backOut(q))})`, clamp(q * 1.8), (1 - q) * 6);
      else setT(r.el, `translateY(${(1 - easeOut(q)) * 22}px) scale(${lerp(0.985, 1, easeOut(q))})`, easeOut(q), (1 - q) * 12);
    }
  });

  // --- typing + caret
  S.caret.style.display = 'none';
  for (const ty of PLAN.typing) {
    const L = S.layers[ty.s];
    if (L.style.display === 'none') continue;
    const n = Math.round(clamp((t - ty.t0) / (ty.t1 - ty.t0)) * ty.text.length);
    const shown = t < ty.t0 ? '' : ty.text.slice(0, n);
    ty.el.value = shown;
    const on = t > ty.t0 - 0.4 && t < ty.t1 + 0.7 && (t < ty.t1 + 0.05 || Math.floor(t * 2.4) % 2 === 0);
    if (on) {
      const w = ty.w(shown);
      const x0 = ty.align === 'center' ? ty.r.x + ty.r.w / 2 + w / 2 : ty.r.x + ty.pad + w;
      Object.assign(S.caret.style, { display: 'block', left: `${x0 + 1 + (L._tx || 0)}px`, top: `${ty.r.y + ty.r.h / 2 - ty.fs * 0.62}px`, height: `${ty.fs * 1.24}px` });
    }
  }

  // --- circles slide together
  for (const m of PLAN.merges) {
    const q = easeIO(prog(t, m.t - 0.5, 0.5));
    m.kids.forEach((k, i) => setT(k, `translateX(${(1 - q) * i * 16}px)`));
  }

  // --- taps: finger dot, press, ripple; the control dips
  let fx = null;
  for (const tp of PLAN.taps) {
    const a = t - tp.t;
    if (a > -0.5 && a < 0.45) {
      const inP = easeOut(clamp((a + 0.5) / 0.35));
      const press = a > -0.06 && a < 0.14 ? 1 : 0;
      fx = { x: tp.x + (1 - inP) * 26, y: tp.y + (1 - inP) * 34, op: a < 0.25 ? inP : 1 - (a - 0.25) / 0.2, s: press ? 0.82 : 1, a, tp };
    }
    const d = a > -0.06 && a < 0.2 ? Math.sin(clamp((a + 0.06) / 0.26) * Math.PI) : 0;
    if (S.layers[tp.s].style.display !== 'none' && tp.el.tagName !== 'INPUT') setT(tp.el, d ? `scale(${1 - d * 0.045})` : '');
  }
  if (fx) {
    Object.assign(S.finger.style, { display: 'block', left: `${fx.x}px`, top: `${fx.y}px`, opacity: clamp(fx.op), transform: `scale(${fx.s})` });
    const rp = clamp(fx.a / 0.45);
    Object.assign(S.ripple.style, { display: fx.a >= 0 ? 'block' : 'none', left: `${fx.tp.x}px`, top: `${fx.tp.y}px`, opacity: 1 - rp, transform: `scale(${1 + easeOut(rp) * 1.8})` });
  } else { S.finger.style.display = 'none'; S.ripple.style.display = 'none'; }

  // --- camera
  const cams = PLAN.cam;
  let ci = 0;
  while (ci < cams.length - 1 && cams[ci + 1].t - (cams[ci + 1].dur || 1.4) <= t) ci++;
  const from = cams[Math.max(0, ci - 1)], to = cams[ci];
  const cp = ci === 0 ? 1 : easeIO(prog(t, to.t - (to.dur || 1.4), to.dur || 1.4));
  const cx = lerp(from.x, to.x, cp), cy = lerp(from.y, to.y, cp), cz = lerp(from.z, to.z, cp);
  const fpx = PHONE_W / 2 + (cx + BEZEL - PHONE_W / 2) * FOCUS_PULL;
  const fpy = PHONE_H / 2 + (cy + BEZEL - PHONE_H / 2) * FOCUS_PULL;

  // phone entrance + end-card exit
  const enter = easeOut(prog(t, 0, 1.3));
  const exit = easeIO(prog(t, END_T, 0.9));
  const floatY = Math.sin(t * 0.7) * 4;
  const z = cz * lerp(1, 0.86, exit);
  const y = PHONE_Y + (1 - enter) * 260 + floatY + exit * 40;
  // keep the phone mostly in frame: a zoom may crop at most OVERFLOW px off the top or bottom
  let top = y - fpy * z;
  const OVERFLOW = 30, ph = PHONE_H * z;
  const lo = Math.min(1080 - ph - OVERFLOW, (1080 - ph) / 2), hi = Math.max(OVERFLOW * (ph > 1080 ? 1 : 0) + (ph > 1080 ? 0 : (1080 - ph) / 2), (1080 - ph) / 2);
  if (exit < 0.01 && enter > 0.99) top = clamp(top, lo, hi);
  S.cam.style.transform = `translate(${PHONE_X - fpx * z}px, ${top}px) scale(${z})`;
  S.cam.style.opacity = Math.min(enter * 1.4, 1 - exit);
  S.cam.style.filter = exit > 0.01 ? `blur(${exit * 10}px)` : (enter < 0.99 ? `blur(${(1 - enter) * 10}px)` : '');

  // --- captions
  const cap = CAPTIONS.find((c) => t >= c.t0 - 0.05 && t < c.t1 + 0.05);
  if (cap !== S._cap) {
    S._cap = cap;
    S.caption.innerHTML = cap ? cap.text.split(' ').map((w) => `<span class="w">${w} </span>`).join('') : '';
  }
  if (cap) {
    [...S.caption.children].forEach((w, i) => {
      const q = easeOut(prog(t, cap.t0 + i * 0.09, 0.55));
      const out = easeIn(prog(t, cap.t1 - 0.4, 0.4));
      w.style.opacity = q * (1 - out);
      w.style.filter = `blur(${(1 - q) * 10 + out * 8}px)`;
      w.style.transform = `translateY(${(1 - q) * 18 - out * 12}px)`;
    });
  }

  // --- who is signed in: chip + wipe
  let user = START_USER;
  for (const sw of SWITCHES) if (t >= sw.t + 0.7) user = sw.user;
  if (S._user !== user) {
    S._user = user;
    const u = USERS[user];
    const av = S.chip.querySelector('.av');
    av.textContent = ''; av.style.background = `url(${u.photo}) center/cover, ${u.grad}`; // the kid's baby photo
    S.chip.querySelector('.nm').textContent = u.name;
  }
  const chipIn = easeOut(prog(t, 0.8, 0.7)) * (1 - easeIO(prog(t, END_T - 0.2, 0.6)));
  S.chip.style.opacity = chipIn;
  S.chip.style.transform = `translateY(${(1 - chipIn) * -16}px)`;

  S.wipe.style.display = 'none';
  for (const sw of SWITCHES) {
    const a = t - sw.t;
    if (a < 0 || a > 2.3) continue;
    const u = USERS[sw.user];
    S.wipe.style.display = 'block';
    const fill = S.wipe.querySelector('.fill');
    fill.style.background = u.grad; fill.style.color = u.ink;
    const big = S.wipe.querySelector('.big');
    big.textContent = ''; big.style.background = `url(${u.photo}) center/cover, ${u.grad}`;
    S.wipe.querySelector('.who').textContent = u.name;
    S.wipe.querySelector('.role').textContent = u.role;
    // grow out of the chip's avatar
    const r = S.chip.querySelector('.av').getBoundingClientRect(), st = S.stage.getBoundingClientRect(), k = st.width / 1920;
    const ox = (r.left + r.width / 2 - st.left) / k, oy = (r.top + r.height / 2 - st.top) / k;
    const g = easeIO(clamp(a / 0.7));
    fill.style.clipPath = `circle(${30 + g * 2300}px at ${ox}px ${oy}px)`;
    const slide = easeIO(clamp((a - 1.7) / 0.6));
    fill.style.transform = `translateX(${-slide * 2000}px)`;
    const inner = clamp((a - 0.45) / 0.5);
    [big, ...fill.querySelectorAll('.now, .who, .role')].forEach((e, i) => {
      const q = easeOut(clamp((a - 0.45 - i * 0.08) / 0.5));
      e.style.opacity = q; e.style.transform = `translateY(${(1 - q) * 24}px) scale(${i === 0 ? lerp(0.7, 1, backOut(q)) : 1})`;
      e.style.filter = `blur(${(1 - q) * 8}px)`;
    });
    void inner;
  }

  // --- end card: the pearl and the letters slide together, then the tagline
  const endOn = t >= END_T + 0.3;
  S.end.style.display = endOn ? 'flex' : 'none';
  if (endOn) {
    const e0 = END_T + 0.5;
    const pearl = S.end.querySelector('.pearl');
    const pq = easeOut(prog(t, e0, 1.0));
    pearl.style.opacity = pq; pearl.style.transform = `translateX(${(1 - pq) * -260}px) scale(${lerp(0.6, 1, pq)})`;
    [...S.end.querySelectorAll('.word span')].forEach((s, i) => {
      const q = easeOut(prog(t, e0 + 0.15 + i * 0.07, 0.9));
      s.style.opacity = q; s.style.transform = `translateX(${(1 - q) * (90 + i * 70)}px)`; s.style.filter = `blur(${(1 - q) * 10}px)`;
    });
    [...S.end.querySelectorAll('.tag .w')].forEach((w, i) => {
      const q = easeOut(prog(t, e0 + 1.5 + i * 0.1, 0.6));
      w.style.opacity = q; w.style.transform = `translateY(${(1 - q) * 20}px)`; w.style.filter = `blur(${(1 - q) * 10}px)`;
    });
    const rule = S.end.querySelector('.rule');
    const rq = easeIO(prog(t, e0 + 2.3, 0.8));
    rule.style.transform = `scaleX(${rq})`; rule.style.opacity = rq;
  }
}

// ============================================================================================
// Sound cues, from the same timeline
// ============================================================================================
function events() {
  const ev = [];
  for (const tp of TAPS) ev.push({ t: tp.t, type: 'tick' });
  for (const sc of SCENES) {
    if (sc.enter === 'push' || sc.enter === 'pop' || sc.enter === 'sheet' || sc.enter === 'drawer' || sc.enter === 'grow') ev.push({ t: sc.t, type: 'whoosh' });
    for (const r of sc.rise || []) if (typeof r === 'object' && r.k === 'pop') ev.push({ t: (sc.riseAt ?? sc.t + 0.25) + (r.d ?? 0), type: 'pop' });
  }
  for (const sw of SWITCHES) { ev.push({ t: sw.t, type: 'sweep' }); ev.push({ t: sw.t + 0.7, type: 'hit' }); }
  for (const m of MERGES) ev.push({ t: m.t, type: 'pluck2' });
  ev.push({ t: END_T + 0.2, type: 'riser' }, { t: END_T + 1.1, type: 'pluck' }, { t: END_T + 1.6, type: 'hit' });
  return ev.sort((a, b) => a.t - b.t);
}

// ============================================================================================
// Page contract: window.renderAt(t), window.TOTAL, window.ready, window.EVENTS, ?t= for a still
// ============================================================================================
(async function boot() {
  const ids = [...new Set(SCENES.map(layerId))];
  // A scene shown twice gets its own copy of the screen.
  for (const sc of SCENES) if (sc.as) window.SCREENS[sc.as] = window.SCREENS[sc.s];
  S = window.buildStage(ids);
  S.end.querySelector('.word').innerHTML = 'Eomma'.split('').map((c) => `<span>${c}</span>`).join('');
  S.end.querySelector('.tag').innerHTML = TAGLINE.split(' ').map((w) => `<span class="w">${w} </span>`).join('');
  await document.fonts.ready;
  for (const L of Object.values(S.layers)) L.style.display = 'block';
  scrollEnds();
  rectOf = measure();
  PLAN = plan();
  for (const x of [...PLAN.taps.map((p) => p.el), ...PLAN.cam.filter((c) => c.f).map((c) => block(find(c.s, c.f)))]) rectOf(x);

  const params = new URLSearchParams(location.search);
  const fit = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); S.stage.style.transform = params.has('render') ? '' : `scale(${k})`; };
  fit(); addEventListener('resize', fit);

  window.TOTAL = TOTAL;
  window.EVENTS = events();
  window.renderAt = (t) => { pose(t); return new Promise((r) => requestAnimationFrame(() => r(t))); };
  window.ready = true;

  if (params.has('t')) pose(parseFloat(params.get('t')));
  else if (!params.has('render')) { // live preview: play in real time
    const t0 = performance.now();
    const loop = () => { pose(((performance.now() - t0) / 1000) % TOTAL); requestAnimationFrame(loop); };
    loop();
  }
})().catch((e) => { document.body.innerHTML = `<pre style="color:red;font:16px monospace;padding:20px">${e.stack}</pre>`; window.renderError = String(e); });
