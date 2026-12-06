// The 1920×1080 stage: background, phone, captions, "Signed in as" chip, user-switch wipe and end card.
// Only layout and look live here; every movement is set per frame by demo.js.

window.STAGE_W = 1920;
window.STAGE_H = 1080;
window.SCREEN_W = 390;
window.SCREEN_H = 894; // the app's 50 px status bar + its 844 px app area, as in the app's own phone frame
window.SAFE_TOP = 50;

window.STAGE_CSS = `
html, body { margin: 0; padding: 0; background: #F7E5EF; overflow: hidden; }
#stage {
  position: relative; width: 1920px; height: 1080px; overflow: hidden; transform-origin: 0 0;
  background: linear-gradient(135deg, #F7E5EF 0%, #F1DBEB 45%, #F5D7DE 100%);
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter', system-ui, sans-serif;
  color: #15161c; -webkit-font-smoothing: antialiased;
}
.blob { position: absolute; border-radius: 50%; filter: blur(90px); will-change: transform; }

/* ---- Phone (the app's own frame: bezel, island, status bar, home indicator) ---- */
#cam { position: absolute; left: 0; top: 0; width: 414px; height: 918px; transform-origin: 0 0; will-change: transform; }
.phone {
  position: absolute; inset: 0; padding: 12px; border-radius: 66px; background: #0f1014; box-sizing: border-box;
  box-shadow: 0 0 0 2px #2b2d33, 0 0 0 4px #9a9ca3, 0 60px 120px -40px rgb(90 50 80 / 0.45), 0 30px 60px -40px rgb(90 50 80 / 0.5);
}
.screen { position: relative; width: 390px; height: 894px; border-radius: 54px; overflow: hidden; background: #F7E5EF; transform: translateZ(0); }
.layer { --safe-top: 50px; position: absolute; inset: 0; overflow: hidden; transform: translateZ(0); will-change: transform, opacity; }
.layer-app { position: absolute; inset: 0; padding-top: 50px; box-sizing: border-box; overflow: hidden; }
.app-root { position: relative; height: 100%; background: #F7E5EF; color: #15161c; font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', ui-sans-serif, system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
.layer *, .layer *::before, .layer *::after { animation: none !important; transition: none !important; }
.status { position: absolute; z-index: 60; inset: 0 0 auto 0; height: 50px; padding: 18px 30px 0 44px; box-sizing: border-box;
  display: flex; justify-content: space-between; font: 600 16px -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif; color: #15161c; }
.island { position: absolute; z-index: 61; top: 11px; left: 50%; width: 124px; height: 36px; margin-left: -62px; border-radius: 999px; background: #000; }
.homebar { position: absolute; z-index: 61; bottom: 8px; left: 50%; width: 136px; height: 5px; margin-left: -68px; border-radius: 999px; background: rgb(21 22 28 / 0.85); }

/* ---- Finger: a soft dot that presses, with a ripple ---- */
.finger { position: absolute; z-index: 70; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%;
  background: rgb(255 255 255 / 0.55); border: 2px solid rgb(255 255 255 / 0.95);
  box-shadow: 0 6px 18px rgb(80 40 70 / 0.35), inset 0 0 0 1px rgb(153 119 145 / 0.25); pointer-events: none; }
.ripple { position: absolute; z-index: 69; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%;
  border: 3px solid rgb(255 255 255 / 0.9); box-shadow: 0 0 0 1px rgb(153 119 145 / 0.35); pointer-events: none; }
.caret { position: absolute; z-index: 65; width: 2px; background: #997791; border-radius: 1px; pointer-events: none; }

/* ---- Captions beside the phone ---- */
#caption { position: absolute; left: 130px; top: 0; width: 800px; height: 1080px; display: flex; align-items: center; pointer-events: none; }
#caption .line { font-weight: 300; font-size: 72px; line-height: 1.08; letter-spacing: -0.025em; color: #15161c; }
#caption .w { display: inline-block; white-space: pre; will-change: transform, opacity, filter; }
#caption .kicker { display: block; font-weight: 600; font-size: 20px; letter-spacing: 0.18em; text-transform: uppercase; color: #997791; margin-bottom: 22px; }

/* ---- "Signed in as" chip ---- */
#chip { position: absolute; right: 64px; top: 56px; height: 92px; padding: 0 30px 0 12px; display: flex; align-items: center; gap: 16px;
  border-radius: 999px; background: rgb(255 255 255 / 0.72); border: 1px solid rgb(255 255 255 / 0.9);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.9), 0 18px 40px -18px rgb(90 50 80 / 0.35); }
#chip .av { width: 68px; height: 68px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  font: 600 26px -apple-system, sans-serif; color: #fff; border: 3px solid #fff; box-sizing: border-box; }
#chip .lbl { font-size: 15px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: #997791; }
#chip .nm { font-size: 32px; font-weight: 500; letter-spacing: -0.01em; line-height: 1.1; }

/* ---- User-switch wipe ---- */
#wipe { position: absolute; inset: 0; z-index: 90; pointer-events: none; display: none; }
#wipe .fill { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 34px; }
#wipe .big { width: 220px; height: 220px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  font: 600 100px -apple-system, sans-serif; color: #fff; border: 8px solid rgb(255 255 255 / 0.9); box-sizing: border-box;
  box-shadow: 0 30px 60px -20px rgb(60 30 50 / 0.45); }
#wipe .now { font-size: 30px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; }
#wipe .who { font-size: 84px; font-weight: 300; letter-spacing: -0.025em; }
#wipe .role { font-size: 34px; font-weight: 400; opacity: 0.85; }

/* ---- End card ---- */
#end { position: absolute; inset: 0; z-index: 80; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: none; }
#end .mark { display: flex; align-items: center; gap: 40px; }
#end .pearl { width: 150px; height: 150px; border-radius: 50%;
  background: radial-gradient(circle at 34% 28%, #ffffff 0%, #f4f6fa 28%, #d9dfea 62%, #aeb8ca 100%);
  box-shadow: 0 22px 50px -12px rgb(60 70 110 / 0.35), inset -6px -8px 16px rgb(120 130 160 / 0.25), 0 0 80px 16px rgb(255 255 255 / 0.7); }
#end .word { font-weight: 300; font-size: 190px; letter-spacing: -0.035em; line-height: 1; color: #15161c; display: flex; }
#end .word span { display: inline-block; }
#end .tag { margin-top: 46px; font-weight: 300; font-size: 64px; letter-spacing: -0.02em; }
#end .tag .w { display: inline-block; white-space: pre; }
#end .rule { margin-top: 40px; width: 360px; height: 6px; border-radius: 6px; background: linear-gradient(90deg, #AE87AA 0%, #D39ABE 50%, #EDA5CB 100%); transform-origin: 50% 50%; }
`;

const STATUS_HTML = `<div class="status"><span>9:41</span><span style="display:flex;align-items:center;gap:6px">
<svg width="18" height="11" viewBox="0 0 18 11" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx="1"/><rect x="5" y="5" width="3" height="6" rx="1"/><rect x="10" y="2.5" width="3" height="8.5" rx="1"/><rect x="15" y="0" width="3" height="11" rx="1"/></svg>
<svg width="16" height="11" viewBox="0 0 16 11" fill="currentColor"><path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.2 10.2 0 008 .4 10.2 10.2 0 00.8 3.3L2 4.6a8.4 8.4 0 016-2.4zm0 3.4c1.4 0 2.6.5 3.6 1.4l1.2-1.3A7 7 0 008 3.8a7 7 0 00-4.8 1.9L4.4 7A5.2 5.2 0 018 5.6zm0 3.3a1.8 1.8 0 011.3.5L8 10.8 6.7 9.4A1.8 1.8 0 018 8.9z"/></svg>
<svg width="25" height="12" viewBox="0 0 25 12" fill="none"><rect x="0.5" y="0.5" width="21" height="11" rx="3.5" stroke="currentColor" opacity="0.4"/><rect x="2" y="2" width="18" height="8" rx="2" fill="currentColor"/><rect x="23" y="4" width="1.5" height="4" rx="0.75" fill="currentColor" opacity="0.4"/></svg>
</span></div>`;

/** Builds the stage DOM. `layers` are screen ids from window.SCREENS. Returns handles for demo.js. */
window.buildStage = function buildStage(layers) {
  const style = document.createElement('style');
  style.textContent = window.APP_CSS + '\n' + window.STAGE_CSS;
  document.head.appendChild(style);

  const stage = document.createElement('div');
  stage.id = 'stage';
  stage.innerHTML = `
    <div class="blob" data-k="blob0" style="width:900px;height:700px;left:-200px;top:-180px;background:#F5D7DE"></div>
    <div class="blob" data-k="blob1" style="width:800px;height:800px;right:-260px;bottom:-300px;background:#E4B2C8;opacity:.75"></div>
    <div class="blob" data-k="blob2" style="width:700px;height:520px;left:620px;top:420px;background:#F1DBEB"></div>
    <div id="caption"><div class="line"></div></div>
    <div id="cam"><div class="phone"><div class="screen">
      <div class="layers"></div>${STATUS_HTML}<span class="island"></span><span class="homebar"></span>
      <div class="ripple"></div><div class="finger"></div><div class="caret"></div>
    </div></div></div>
    <div id="chip"><div class="av"></div><div><div class="lbl">Signed in as</div><div class="nm"></div></div></div>
    <div id="wipe"><div class="fill"><div class="big"></div><div class="now">Now signed in as</div><div class="who"></div><div class="role"></div></div></div>
    <div id="end"><div class="mark"><div class="pearl"></div><div class="word"></div></div><div class="tag"></div><div class="rule"></div></div>`;
  document.body.appendChild(stage);

  const box = stage.querySelector('.layers');
  const el = {};
  for (const id of layers) {
    const layer = document.createElement('div');
    layer.className = 'layer';
    layer.dataset.k = `layer:${id}`;
    layer.innerHTML = `<div class="layer-app">${window.SCREENS[id]}</div>`;
    box.appendChild(layer);
    el[id] = layer;
  }
  const q = (s) => stage.querySelector(s);
  return {
    stage, layers: el, cam: q('#cam'), screen: q('.screen'), status: q('.status'),
    finger: q('.finger'), ripple: q('.ripple'), caret: q('.caret'),
    caption: q('#caption .line'), chip: q('#chip'), wipe: q('#wipe'), end: q('#end'),
    blobs: [...stage.querySelectorAll('.blob')],
  };
};
