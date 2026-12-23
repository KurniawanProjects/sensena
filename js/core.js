/* FrameSAP.id — inti: util, template, penyimpanan, router */
window.FS = window.FS || {};
(function(FS){
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
FS.$ = $; FS.$$ = $$;
FS.sleep = ms => new Promise(r => setTimeout(r, ms));
FS.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
FS.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---------- Toast ---------- */
FS.toast = (msg, ms = 2600) => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(FS.toast.t); FS.toast.t = setTimeout(() => t.classList.remove('show'), ms); };

/* ---------- Storage aman ---------- */
FS.lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
FS.lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

/* ---------- Gambar ---------- */
const imgCache = new Map();
FS.loadImg = src => {
  if (imgCache.has(src)) return imgCache.get(src);
  const p = new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = e => { imgCache.delete(src); rej(e); }; i.src = src; });
  imgCache.set(src, p); return p;
};
FS.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
FS.toBlob = (cv, type = 'image/png', q) => new Promise(r => cv.toBlob(r, type, q));
FS.fileToCanvas = async (file, max = 1600) => {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(file));
  const sc = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const cv = FS.canvas(bmp.width * sc, bmp.height * sc);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  return cv;
};

/* ---------- Simpan file ---------- */
FS.saveFile = async (blob, filename) => {
  try {
    const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
    if (dl) { await dl.save({ filename, data: blob }); FS.toast('Tersimpan ✓'); return; }
  } catch (e) { if (e && e.code === 'declined') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  FS.toast('Mengunduh… cek folder Download');
};

/* ---------- Template bawaan ---------- */
FS.BUILTIN = [
  { id:'teddybow', name:'Teddy Bow', tag:'Lucu', w:637, h:1800, slots:[[52,52,531,459],[52,562,531,459],[52,1071,531,459]] },
  { id:'jazz', name:'Jazz Bar', tag:'Aesthetic', w:601, h:1800, slots:[[38,43,525,454],[38,542,525,460],[38,1047,525,456]] },
  { id:'cherry', name:'Cherry Player', tag:'Playful', w:1012, h:1800, slots:[[537,471,359,360],[541,861,363,361],[545,1250,364,362]] },
  { id:'pocket', name:'Denim Pocket', tag:'Aesthetic', w:1012, h:1800, slots:[[265,225,383,282],[296,506,385,284],[329,789,384,285]] },
  { id:'gingred', name:'Red Gingham', tag:'Playful', w:704, h:1800, slots:[[163,99,405,415],[160,664,406,417],[162,1231,407,418]] },
  { id:'redcam', name:'Red Camera', tag:'Aesthetic', w:1012, h:1800, slots:[[223,302,379,311],[258,767,371,288],[246,1222,418,342]] },
  { id:'bluecam', name:'Blue Camera', tag:'Aesthetic', w:1012, h:1800, slots:[[212,263,436,381],[200,777,417,340],[239,1232,451,405]] },
  { id:'hollywood', name:'Hollywood', tag:'Klasik', w:1012, h:1800, slots:[[257,170,452,472],[257,673,452,442],[258,1148,451,443]] },
  { id:'classical', name:'Classical Ticket', tag:'Klasik', w:606, h:1800, slots:[[92,385,436,329],[91,773,436,329],[89,1161,436,329]] },
  { id:'maroon', name:'Maroon Pin', tag:'Aesthetic', w:963, h:1800, slots:[[202,42,589,457],[202,540,589,456],[202,1040,589,457]] },
  { id:'gingham', name:'Blue Gingham', tag:'Playful', w:1012, h:1800, slots:[[53,0,348,248],[54,278,348,345],[50,664,354,352],[49,1048,354,350],[48,1431,355,352]] },
  { id:'denim2', name:'Denim Bow', tag:'Playful', w:1012, h:1800, slots:[[464,299,414,269],[464,584,414,269],[464,869,414,270],[464,1154,414,270]] },
  { id:'lilly', name:'Lilly Pink', tag:'Aesthetic', w:601, h:1800, slots:[[66,72,463,306],[67,423,463,305],[69,774,463,306],[70,1126,463,305]] },
  { id:'checker', name:'Teddy Checker', tag:'Playful', w:747, h:1800, slots:[[64,89,639,381],[64,552,639,381],[64,1023,639,381]] },
  { id:'polaroid', name:'Polaroid Collage', tag:'Klasik', w:1100, h:1477, slots:[[474,358,329,331],[498,694,332,330],[522,1029,333,331]] },
  { id:'glass',    name:'Glass Garden',  tag:'Aesthetic', slots:[[100,237,400,400],[97,674,406,413],[100,1153,395,398]] },
  { id:'lace',     name:'Lace Night',    tag:'Aesthetic', slots:[[84,81,438,531],[84,635,438,531],[84,1188,438,531]] },
  { id:'film',     name:'Film Roll',     tag:'Klasik',    slots:[[68,2,467,548],[68,588,467,623],[68,1250,467,548]] },
  { id:'ticket',   name:'Boarding Pass', tag:'Travel',    slots:[[67,331,466,329],[67,716,466,330],[67,1087,466,330]],
    items:[{ k:'text', text:'NAMAMU', x:99, y:284, size:19, rot:0, color:'#3a3a3a', font:'Bebas Neue', bold:false }] },
  { id:'notebook', name:'Notebook',      tag:'Playful',   slots:[[147,44,443,443],[148,518,442,442],[148,992,441,441]] },
  { id:'denim',    name:'Denim Patch',   tag:'Playful',   slots:[[97,225,407,382],[97,649,407,383],[97,1074,407,383]] },
  { id:'retro',    name:'Retro Moments', tag:'Playful',   slots:[[62,217,476,476],[62,830,476,476]] },
].map(t => Object.assign({ kind:'png', w:600, h:1800 }, t));

/* ---------- Frame buatan pengguna ---------- */
const FKEY = 'framesap.frames.v2';
FS.custom = [];
FS.loadCustom = () => { FS.custom = (FS.lsGet(FKEY, []) || []).map(cfgToTpl); };
FS.saveCustom = () => FS.lsSet(FKEY, FS.custom.map(t => t.cfg));
function cfgToTpl(cfg){
  return { id: cfg.id, name: cfg.name || 'Frame saya', tag: 'Frame saya', kind: 'custom', w: cfg.w, h: cfg.h, cfg, slots: FS.layoutSlots(cfg) };
}
FS.cfgToTpl = cfgToTpl;
FS.all = () => FS.BUILTIN.concat(FS.custom);
FS.findTpl = id => FS.all().find(t => t.id === id);

/* ---------- State bersama ---------- */
FS.S = {
  tpl: null, shots: [], filter: 'normal', bright: 0, items: [], sel: -1, selSlot: -1,
  timer: 3, facing: 'user', stream: null, busy: false, cancel: false, retake: -1,
};
FS.prefs = Object.assign({ timer:3, filter:'normal', mirror:true, sound:true, flash:true, guide:false, theme:null }, FS.lsGet('framesap.prefs', {}));
FS.savePrefs = () => FS.lsSet('framesap.prefs', FS.prefs);

/* ---------- Tema ---------- */
FS.setTheme = t => {
  document.documentElement.dataset.theme = t; $('#themeBtn').textContent = t === 'dark' ? '☀️' : '🌙';
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#15122a' : '#fff4e0';
  FS.prefs.theme = t; FS.savePrefs();
};

/* ---------- Confetti ---------- */
FS.confetti = () => {
  const cv = $('#confetti'), c = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
  const cols = ['#ff5d8f','#c6f432','#7ad7ff','#b79bff','#ffc93c','#ff6b4a'];
  const ps = Array.from({ length: 140 }, () => ({ x: innerWidth/2 + (Math.random()-.5)*200, y: innerHeight*.6, vx:(Math.random()-.5)*16, vy:-Math.random()*17-5,
    s: Math.random()*8+5, r: Math.random()*6, vr:(Math.random()-.5)*.4, c: cols[(Math.random()*cols.length)|0] }));
  let f = 0;
  (function tick(){
    c.clearRect(0, 0, cv.width, cv.height);
    ps.forEach(p => { p.vy += .45; p.x += p.vx; p.y += p.vy; p.r += p.vr; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; c.fillRect(-p.s/2, -p.s/2, p.s, p.s*.6); c.restore(); });
    if (++f < 130) requestAnimationFrame(tick); else c.clearRect(0, 0, cv.width, cv.height);
  })();
};

/* ---------- Router berbasis hash ---------- */
FS.pages = {};           // nama -> {enter(), leave()}
FS.route = null;
FS.go = name => { if (location.hash === '#' + name) FS.show(name); else location.hash = '#' + name; };
FS.show = name => {
  if (!FS.pages[name]) name = 'beranda';
  const prev = FS.route;
  if (prev && prev !== name && FS.pages[prev] && FS.pages[prev].leave) FS.pages[prev].leave();
  // penjaga alur
  const S = FS.S;
  if ((name === 'foto' || name === 'hias') && !S.tpl) { FS.route = null; return FS.go('template'); }
  if (name === 'hias' && S.shots.filter(Boolean).length < S.tpl.slots.length) { FS.toast('Ambil semua foto dulu ya 📸'); return FS.go('foto'); }
  FS.route = name;
  FS.$$('.page').forEach(p => p.hidden = p.dataset.page !== name);
  FS.$$('#nav a, #tabbar a').forEach(a => a.classList.toggle('on', a.dataset.p === name || (name === 'foto' && a.dataset.p === 'template') || (name === 'hias' && a.dataset.p === 'template')));
  window.scrollTo({ top: 0 });
  if (FS.pages[name].enter) FS.pages[name].enter(prev);
};
addEventListener('hashchange', () => FS.show(location.hash.slice(1) || 'beranda'));

/* ---------- Stepper ---------- */
FS.buildSteppers = () => {
  const steps = [['template','1','Template'],['foto','2','Foto'],['hias','3','Hias & simpan']];
  FS.$$('.stepper').forEach(el => {
    const cur = +el.dataset.step; el.innerHTML = '';
    steps.forEach(([p, n, label], i) => {
      const a = document.createElement('a'); a.href = '#' + p; a.className = 'st' + (i + 1 === cur ? ' on' : (i + 1 < cur ? ' done' : ''));
      a.innerHTML = `<span>${i + 1 < cur ? '✓' : n}</span><b>${label}</b>`; el.appendChild(a);
    });
  });
};
})(window.FS);
