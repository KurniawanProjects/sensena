/* FrameSAP.id — studio desain frame */
(function(FS){
'use strict';
const { $, $$, S } = FS;

const PRESETS = [
  { n:'Permen',   bg:{ type:'gradient', c1:'#ffd1e3', c2:'#bfe9ff', angle:160 } },
  { n:'Senja',    bg:{ type:'gradient', c1:'#ff9a8b', c2:'#ffd166', angle:180 } },
  { n:'Hutan',    bg:{ type:'gradient', c1:'#1f3b2d', c2:'#6aa84f', angle:160 } },
  { n:'Laut',     bg:{ type:'gradient', c1:'#0f2b46', c2:'#4cc9f0', angle:180 } },
  { n:'Lavender', bg:{ type:'gradient', c1:'#efe6ff', c2:'#b79bff', angle:150 } },
  { n:'Mint',     bg:{ type:'gradient', c1:'#e2fff3', c2:'#8fe3bd', angle:150 } },
  { n:'Malam',    bg:{ type:'gradient', c1:'#15122a', c2:'#5a49b3', angle:170 } },
  { n:'Krem',     bg:{ type:'solid',    c1:'#fff4e0', c2:'#fff4e0' } },
  { n:'Polka',    bg:{ type:'pattern',  c1:'#ffe6f0', c2:'#ffb3d1', pattern:'dots' } },
  { n:'Kotak',    bg:{ type:'pattern',  c1:'#fffaf0', c2:'#e8d9b8', pattern:'grid' } },
  { n:'Catur',    bg:{ type:'pattern',  c1:'#1d1a2f', c2:'#2f2a55', pattern:'checker' } },
  { n:'Bintang',  bg:{ type:'pattern',  c1:'#1d1a2f', c2:'#ffc93c', pattern:'stars' } },
];
const FORMATS = {
  strip: { w:600, h:1800, cols:1, rows:3, mx:40, mt:60, mb:170, gap:24 },
  card:  { w:800, h:1200, cols:2, rows:2, mx:40, mt:60, mb:150, gap:26 },
};
const COUNTS = {
  strip: [[1,1,'1 foto'],[1,2,'2 foto'],[1,3,'3 foto'],[1,4,'4 foto']],
  card:  [[1,1,'1 foto'],[1,2,'2 foto'],[2,2,'4 foto'],[2,3,'6 foto']],
};
const newCfg = (fmt = 'strip') => Object.assign({
  id: null, name: '', fmt, radius: 14, bw: 6, bc: '#ffffff', shadow: true, tilt: 0,
  bg: Object.assign({ type:'gradient', c1:'#ffd1e3', c2:'#bfe9ff', angle:160, pattern:'dots', img:null }, PRESETS[0].bg),
  items: [{ id: FS.uid(), k:'text', text:'FrameSAP.id', x: FORMATS[fmt].w/2, y: FORMATS[fmt].h - 80, size: 46, rot: 0, color:'#1d1a2f', font:'Bricolage Grotesque', bold:true, outline:false }],
}, FORMATS[fmt]);

const D = { cfg: newCfg(), sel: -1, editing: null };
let ed;
const swatchCss = bg => bg.type === 'solid' ? bg.c1 : bg.type === 'gradient' ? `linear-gradient(${bg.angle}deg,${bg.c1},${bg.c2})` : `repeating-linear-gradient(45deg,${bg.c1} 0 6px,${bg.c2} 6px 9px)`;

let painting = 0, queued = false;
async function paint(){
  if (FS.route !== 'desain') return;
  if (painting) { queued = true; return; }
  painting = 1;
  try {
    const tpl = FS.cfgToTpl(D.cfg);
    const cv = await FS.compose(tpl, [], { scale: 1, overlay: { slot: -1, item: D.sel, items: D.cfg.items } });
    const t = $('#designCv'); if (t.width !== cv.width || t.height !== cv.height) { t.width = cv.width; t.height = cv.height; }
    const c = t.getContext('2d'); c.clearRect(0, 0, t.width, t.height); c.drawImage(cv, 0, 0);
  } finally { painting = 0; if (queued) { queued = false; paint(); } }
}
const changed = () => requestAnimationFrame(paint);

/* ---------- sinkron UI dari cfg ---------- */
function syncUI(){
  const c = D.cfg;
  $$('#dFmt button').forEach(b => b.classList.toggle('on', b.dataset.v === c.fmt));
  const cnt = $('#dCount'); cnt.innerHTML = '';
  COUNTS[c.fmt].forEach(([cols, rows, label]) => {
    const b = document.createElement('button'); b.textContent = label; b.classList.toggle('on', c.cols === cols && c.rows === rows);
    b.onclick = () => { c.cols = cols; c.rows = rows; syncUI(); changed(); }; cnt.appendChild(b);
  });
  $$('#dBgType button').forEach(b => b.classList.toggle('on', b.dataset.v === c.bg.type));
  $('#dC1').value = c.bg.c1; $('#dC2').value = c.bg.c2;
  const t = c.bg.type;
  $('#dC2L').style.display = (t === 'gradient' || t === 'pattern') ? '' : 'none';
  $('#dAngleW').style.display = t === 'gradient' ? '' : 'none';
  $('#dPatW').style.display = t === 'pattern' ? '' : 'none';
  $('#dImgW').style.display = t === 'image' ? '' : 'none';
  $('#dAngle').value = c.bg.angle; $('#dAngleO').textContent = c.bg.angle + '°';
  $$('#dPat button').forEach(b => b.classList.toggle('on', b.dataset.v === c.bg.pattern));
  $$('[data-k]', $('.design-grid')).forEach(r => { r.value = c[r.dataset.k]; const o = r.parentElement.querySelector('output'); if (o) o.textContent = c[r.dataset.k]; });
  $('#dBc').value = c.bc; $('#dShadow').checked = !!c.shadow;
  $('#dName').value = c.name || '';
  $('#dDup').hidden = !D.editing;
  ed.sync();
}

FS.designer = {
  open(id){
    const t = id ? FS.findTpl(id) : null;
    if (t && t.kind === 'custom') { D.cfg = JSON.parse(JSON.stringify(t.cfg)); D.editing = t.id; }
    else { D.cfg = newCfg(); D.editing = null; }
    D.sel = -1;
  },
};

FS.pages.desain = {
  enter(){ if (FS.route === 'desain') { syncUI(); paint(); } },
};

function setFormat(fmt){
  const c = D.cfg; if (c.fmt === fmt) return;
  Object.assign(c, { fmt }, FORMATS[fmt]);
  c.items.forEach(it => { it.x = c.w/2; it.y = c.h - Math.min(80, c.mb/2); });
  syncUI(); changed();
}

function save(asNew){
  const c = D.cfg; c.name = ($('#dName').value || '').trim() || 'Frame saya';
  if (asNew || !c.id) c.id = 'c_' + FS.uid();
  const copy = JSON.parse(JSON.stringify(c)), tpl = FS.cfgToTpl(copy), i = FS.custom.findIndex(t => t.id === copy.id);
  const prev = FS.custom.slice();
  if (i >= 0) FS.custom[i] = tpl; else FS.custom.push(tpl);
  if (FS.custom.length > 12) FS.custom.shift();
  if (!FS.saveCustom()) {
    FS.custom = prev; // coba tanpa gambar latar agar muat
    if (copy.bg.img) { copy.bg.img = null; copy.bg.type = 'gradient'; const t2 = FS.cfgToTpl(copy); const j = FS.custom.findIndex(t => t.id === copy.id); if (j >= 0) FS.custom[j] = t2; else FS.custom.push(t2);
      if (FS.saveCustom()) { FS.toast('Frame disimpan, tapi gambar latar terlalu besar jadi tidak ikut'); D.editing = copy.id; return t2; } }
    FS.custom = prev; FS.toast('Penyimpanan penuh atau tidak tersedia di sini'); return null;
  }
  D.editing = c.id; $('#dDup').hidden = false;
  return tpl;
}

function init(){
  ed = FS.itemEditor($('#designItems'), {
    items: () => D.cfg.items, sel: () => D.sel, setSel: i => { D.sel = i; },
    changed, size: () => ({ w: D.cfg.w, h: D.cfg.h }),
  });
  FS.bindCanvas({
    cv: $('#designCv'), dims: () => ({ w: D.cfg.w, h: D.cfg.h }), items: () => D.cfg.items, sel: () => D.sel, setSel: i => { D.sel = i; },
    editor: { sync: () => { if (D.sel >= 0) FS.openTab($('#dTabs'), 'hiasan'); ed.sync(); } }, changed,
  });
  FS.initTabs($('#dTabs'));

  $('#dFmt').onclick = e => { const b = e.target.closest('button'); if (b) setFormat(b.dataset.v); };
  $('#dBgType').onclick = e => { const b = e.target.closest('button'); if (!b) return; D.cfg.bg.type = b.dataset.v; syncUI(); changed(); };
  const pr = $('#dPresets');
  PRESETS.forEach(p => { const b = document.createElement('button'); b.style.background = swatchCss(p.bg); b.title = p.n; b.setAttribute('aria-label', 'Tema ' + p.n);
    b.onclick = () => { Object.assign(D.cfg.bg, { pattern:'dots', img:null }, p.bg); syncUI(); changed(); }; pr.appendChild(b); });
  FS.PATTERNS.forEach(([v, n]) => { const b = document.createElement('button'); b.textContent = n; b.dataset.v = v; b.onclick = () => { D.cfg.bg.pattern = v; syncUI(); changed(); }; $('#dPat').appendChild(b); });
  $('#dC1').oninput = e => { D.cfg.bg.c1 = e.target.value; changed(); };
  $('#dC2').oninput = e => { D.cfg.bg.c2 = e.target.value; changed(); };
  $('#dAngle').oninput = e => { D.cfg.bg.angle = +e.target.value; $('#dAngleO').textContent = e.target.value + '°'; changed(); };
  $('#dImgBtn').onclick = () => $('#dImgIn').click();
  $('#dImgIn').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const src = await FS.fileToCanvas(f, 1400), c = FS.canvas(D.cfg.w, D.cfg.h); FS.drawCover(c.getContext('2d'), src, 0, 0, c.width, c.height);
      D.cfg.bg.img = c.toDataURL('image/jpeg', .82); D.cfg.bg.type = 'image'; syncUI(); changed(); } catch (err) { FS.toast('Gambar tidak bisa dibaca'); }
  };
  $('#dImgClear').onclick = () => { D.cfg.bg.img = null; changed(); };
  $$('[data-k]', $('.design-grid')).forEach(r => r.oninput = () => { D.cfg[r.dataset.k] = +r.value; const o = r.parentElement.querySelector('output'); if (o) o.textContent = r.value; changed(); });
  $('#dBc').oninput = e => { D.cfg.bc = e.target.value; changed(); };
  $('#dShadow').onchange = e => { D.cfg.shadow = e.target.checked; changed(); };
  $('#dName').oninput = e => { D.cfg.name = e.target.value; };

  $('#dNew').onclick = () => { FS.designer.open(null); syncUI(); paint(); FS.toast('Kanvas baru siap'); };
  $('#dSave').onclick = () => { if (save(false)) FS.toast('Frame tersimpan ⭐ Cek di menu Template › Frame saya'); };
  $('#dDup').onclick = () => { if (save(true)) FS.toast('Disimpan sebagai frame baru'); };
  $('#dUse').onclick = () => { const t = save(false); if (t) FS.pickTemplate(FS.findTpl(t.id)); };
  $('#dPng').onclick = async () => {
    const cv = await FS.compose(FS.cfgToTpl(D.cfg), [], { scale: 2, hole: true });
    FS.saveFile(await FS.toBlob(cv), `FrameSAP-frame-${(D.cfg.name || 'frame').replace(/[^a-z0-9]+/gi, '-')}.png`);
  };
  addEventListener('keydown', e => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (FS.route === 'desain' && (e.key === 'Delete' || e.key === 'Backspace') && !/INPUT|TEXTAREA|SELECT/.test(tag) && D.sel >= 0) { e.preventDefault(); D.cfg.items.splice(D.sel, 1); D.sel = -1; ed.sync(); changed(); }
  });
}
FS.initDesigner = init;
FS.repaintDesign = () => changed();
})(window.FS);
