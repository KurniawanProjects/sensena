/* FrameSAP.id — render: layout, filter, foto, komposisi strip */
(function(FS){
'use strict';

/* ---------- Layout frame buatan ---------- */
FS.layoutSlots = cfg => {
  const cols = cfg.cols, rows = cfg.rows;
  const sw = (cfg.w - 2*cfg.mx - cfg.gap*(cols-1)) / cols;
  const sh = (cfg.h - cfg.mt - cfg.mb - cfg.gap*(rows-1)) / rows;
  const out = []; let i = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) {
    const rot = cfg.tilt ? (i % 2 ? 1 : -1) * cfg.tilt : 0;
    out.push([cfg.mx + c*(sw + cfg.gap), cfg.mt + r*(sh + cfg.gap), sw, sh, rot]);
  }
  return out;
};

/* ---------- Filter ---------- */
FS.FILTERS = [
  { id:'normal',  name:'Normal',  css:'none', p:{} },
  { id:'warm',    name:'Warm',    css:'sepia(.18) saturate(1.15) hue-rotate(-8deg)', p:{tint:[1.08,1.02,.92],add:[6,2,-4]} },
  { id:'cool',    name:'Cool',    css:'saturate(1.05) hue-rotate(10deg) brightness(1.02)', p:{tint:[.92,1,1.1],add:[-2,0,6]} },
  { id:'bw',      name:'B&W',     css:'grayscale(1) contrast(1.1)', p:{sat:0,con:1.12} },
  { id:'vintage', name:'Vintage', css:'sepia(.45) contrast(.92) brightness(1.05)', p:{sepia:.5,con:.92,add:[14,10,6]} },
  { id:'dreamy',  name:'Dreamy',  css:'brightness(1.08) contrast(.92) saturate(1.1)', p:{bri:12,con:.92,sat:1.1,tint:[1.03,1,1.04]} },
  { id:'film',    name:'Film',    css:'contrast(1.12) saturate(.9) sepia(.12)', p:{con:1.12,sat:.9,sepia:.1,grain:14} },
  { id:'pop',     name:'Pop',     css:'saturate(1.5) contrast(1.08)', p:{sat:1.45,con:1.08} },
];
FS.filterCss = (id, bright) => {
  const f = FS.FILTERS.find(x => x.id === id) || FS.FILTERS[0];
  const b = bright ? ` brightness(${(1 + bright/100).toFixed(2)})` : '';
  return (f.css === 'none' ? '' : f.css) + b || 'none';
};
function filterCanvas(src, id, bright){
  const f = FS.FILTERS.find(x => x.id === id) || FS.FILTERS[0];
  if (id === 'normal' && !bright) return src;
  const cv = FS.canvas(src.width, src.height), ctx = cv.getContext('2d');
  ctx.drawImage(src, 0, 0);
  const p = Object.assign({ sat:1, con:1, bri:0, tint:[1,1,1], add:[0,0,0], sepia:0, grain:0 }, f.p);
  p.bri += bright * 1.6;
  const im = ctx.getImageData(0, 0, cv.width, cv.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], g = d[i+1], b = d[i+2];
    r = (r-128)*p.con+128+p.bri; g = (g-128)*p.con+128+p.bri; b = (b-128)*p.con+128+p.bri;
    const gr = .299*r + .587*g + .114*b;
    r = gr+(r-gr)*p.sat; g = gr+(g-gr)*p.sat; b = gr+(b-gr)*p.sat;
    if (p.sepia) { const sr = .393*r+.769*g+.189*b, sg = .349*r+.686*g+.168*b, sb = .272*r+.534*g+.131*b; r += (sr-r)*p.sepia; g += (sg-g)*p.sepia; b += (sb-b)*p.sepia; }
    r = r*p.tint[0]+p.add[0]; g = g*p.tint[1]+p.add[1]; b = b*p.tint[2]+p.add[2];
    if (p.grain) { const n = (Math.random()-.5)*p.grain*2; r += n; g += n; b += n; }
    d[i] = r<0?0:r>255?255:r; d[i+1] = g<0?0:g>255?255:g; d[i+2] = b<0?0:b>255?255:b;
  }
  ctx.putImageData(im, 0, 0); return cv;
}

/* ---------- Foto (shot) ---------- */
FS.makeShot = raw => {
  const sc = Math.min(1, 640 / Math.max(raw.width, raw.height));
  let prev = raw;
  if (sc < 1) { prev = FS.canvas(raw.width*sc, raw.height*sc); prev.getContext('2d').drawImage(raw, 0, 0, prev.width, prev.height); }
  return { raw, prev, zoom: 1, ox: 0, oy: 0, cache: {} };
};
FS.shotImg = (shot, full) => {
  const key = (full ? 'F' : 'P') + FS.S.filter + '|' + FS.S.bright;
  if (!shot.cache[key]) { shot.cache = { [key]: filterCanvas(full ? shot.raw : shot.prev, FS.S.filter, FS.S.bright) }; }
  return shot.cache[key];
};
function drawCover(ctx, img, x, y, w, h, zoom, ox, oy){
  const s = Math.max(w/img.width, h/img.height) * (zoom || 1), dw = img.width*s, dh = img.height*s;
  ctx.drawImage(img, x + (w-dw)/2 + (ox||0)*(dw-w)/2, y + (h-dh)/2 + (oy||0)*(dh-h)/2, dw, dh);
}
FS.drawCover = drawCover;
/* seberapa jauh 1 satuan ox/oy bergeser, dalam piksel strip (untuk drag) */
FS.panRange = (shot, w, h) => {
  const img = shot.prev, s = Math.max(w/img.width, h/img.height) * shot.zoom;
  return [Math.max(1, (img.width*s - w)/2), Math.max(1, (img.height*s - h)/2)];
};

/* ---------- Primitif ---------- */
function rrPath(ctx, x, y, w, h, r){
  r = Math.max(0, Math.min(r, w/2, h/2));
  ctx.moveTo(x+r, y); ctx.arcTo(x+w, y, x+w, y+h, r); ctx.arcTo(x+w, y+h, x, y+h, r); ctx.arcTo(x, y+h, x, y, r); ctx.arcTo(x, y, x+w, y, r); ctx.closePath();
}
FS.rrPath = rrPath;

/* ---------- Item teks / stiker ---------- */
FS.FONTS = ['Bricolage Grotesque','Plus Jakarta Sans','Caveat','Pacifico','Bebas Neue','DM Serif Display','Space Mono','Permanent Marker'];
const mctx = FS.canvas(4, 4).getContext('2d');
FS.itemFont = (it, sc = 1) => it.k === 'emoji'
  ? `${it.size*sc}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`
  : `${it.bold ? 800 : 500} ${it.size*sc}px "${it.font}",system-ui,sans-serif`;
FS.itemBox = it => {
  mctx.font = FS.itemFont(it, 1);
  const lines = String(it.text).split('\n'), w = Math.max(...lines.map(l => mctx.measureText(l).width), it.size*.6);
  return { w, h: it.size * 1.15 * lines.length };
};
function drawItem(ctx, it, sc){
  ctx.save(); ctx.translate(it.x*sc, it.y*sc); ctx.rotate((it.rot||0) * Math.PI/180);
  ctx.font = FS.itemFont(it, sc); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lines = String(it.text).split('\n'), lh = it.size*1.15*sc, y0 = -lh*(lines.length-1)/2;
  lines.forEach((l, i) => {
    if (it.k === 'text') {
      if (it.outline) { ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, it.size*.14*sc); ctx.strokeStyle = it.outlineColor || '#fff'; ctx.strokeText(l, 0, y0 + i*lh); }
      ctx.fillStyle = it.color || '#000';
    }
    ctx.fillText(l, 0, y0 + i*lh);
  });
  ctx.restore();
}
FS.drawItem = drawItem;
FS.hitItem = (items, x, y) => {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i], b = FS.itemBox(it), a = -(it.rot||0)*Math.PI/180;
    const dx = x - it.x, dy = y - it.y, lx = dx*Math.cos(a) - dy*Math.sin(a), ly = dx*Math.sin(a) + dy*Math.cos(a);
    if (Math.abs(lx) <= b.w/2 + 10 && Math.abs(ly) <= b.h/2 + 10) return i;
  }
  return -1;
};
function drawSelBox(ctx, it, sc){
  const b = FS.itemBox(it);
  ctx.save(); ctx.translate(it.x*sc, it.y*sc); ctx.rotate((it.rot||0)*Math.PI/180);
  ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 2*sc; ctx.setLineDash([8*sc, 5*sc]);
  ctx.strokeRect(-b.w/2*sc - 6*sc, -b.h/2*sc - 6*sc, b.w*sc + 12*sc, b.h*sc + 12*sc); ctx.restore();
}

/* ---------- Latar frame buatan ---------- */
FS.PATTERNS = [['dots','Titik'],['stripes','Garis'],['grid','Kotak'],['checker','Catur'],['stars','Bintang'],['hearts','Hati']];
async function drawBg(ctx, cfg, W, H, sc){
  const bg = cfg.bg;
  if (bg.type === 'image' && bg.img) {
    try { const im = await FS.loadImg(bg.img); ctx.fillStyle = bg.c1; ctx.fillRect(0, 0, W, H); drawCover(ctx, im, 0, 0, W, H); return; } catch (e) {}
  }
  if (bg.type === 'gradient') {
    const a = (bg.angle - 90) * Math.PI/180, cx = W/2, cy = H/2, len = Math.abs(W*Math.cos(a)) + Math.abs(H*Math.sin(a));
    const g = ctx.createLinearGradient(cx - Math.cos(a)*len/2, cy - Math.sin(a)*len/2, cx + Math.cos(a)*len/2, cy + Math.sin(a)*len/2);
    g.addColorStop(0, bg.c1); g.addColorStop(1, bg.c2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); return;
  }
  ctx.fillStyle = bg.c1; ctx.fillRect(0, 0, W, H);
  if (bg.type !== 'pattern') return;
  ctx.fillStyle = bg.c2; ctx.strokeStyle = bg.c2;
  const p = bg.pattern;
  if (p === 'dots') { const s = 34*sc; for (let y = s/2, r = 0; y < H + s; y += s, r++) for (let x = (r%2 ? s : s/2); x < W + s; x += s) { ctx.beginPath(); ctx.arc(x, y, 4.5*sc, 0, 7); ctx.fill(); } }
  else if (p === 'stripes') { ctx.lineWidth = 12*sc; const s = 34*sc; for (let k = -H; k < W + H; k += s) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + H, H); ctx.stroke(); } }
  else if (p === 'grid') { ctx.lineWidth = 2*sc; const s = 40*sc; for (let x = 0; x < W; x += s) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y < H; y += s) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); } }
  else if (p === 'checker') { const s = 44*sc; for (let y = 0, r = 0; y < H; y += s, r++) for (let x = (r%2)*s; x < W; x += s*2) ctx.fillRect(x, y, s, s); }
  else { const ch = p === 'stars' ? '✦' : '♥', s = 54*sc; ctx.font = `${22*sc}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let y = s/2, r = 0; y < H + s; y += s, r++) for (let x = (r%2 ? s : s/2); x < W + s; x += s) ctx.fillText(ch, x, y); }
}

function drawCustomSlot(ctx, cfg, slot, photo, i, sc, mode){
  const [x, y, w, h, rot] = slot, cx = (x + w/2)*sc, cy = (y + h/2)*sc, W = w*sc, H = h*sc, bw = cfg.bw*sc, R = cfg.radius*sc;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate((rot||0)*Math.PI/180);
  if (mode === 'hole') {
    ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); rrPath(ctx, -W/2 + bw, -H/2 + bw, W - 2*bw, H - 2*bw, R - bw); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    if (bw > 0) { ctx.beginPath(); rrPath(ctx, -W/2, -H/2, W, H, R); rrPath(ctx, -W/2 + bw, -H/2 + bw, W - 2*bw, H - 2*bw, R - bw); ctx.fillStyle = cfg.bc; ctx.fill('evenodd'); }
    ctx.restore(); return;
  }
  if (cfg.shadow) { ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 20*sc; ctx.shadowOffsetY = 8*sc; }
  ctx.beginPath(); rrPath(ctx, -W/2, -H/2, W, H, R); ctx.fillStyle = bw > 0 ? cfg.bc : '#fff'; ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.save(); ctx.beginPath(); rrPath(ctx, -W/2 + bw, -H/2 + bw, W - 2*bw, H - 2*bw, R - bw); ctx.clip();
  if (photo) drawCover(ctx, FS.shotImg(photo, sc > 1.2), -W/2 + bw, -H/2 + bw, W - 2*bw, H - 2*bw, photo.zoom, photo.ox, photo.oy);
  else placeholder(ctx, -W/2 + bw, -H/2 + bw, W - 2*bw, H - 2*bw, i, sc);
  ctx.restore(); ctx.restore();
}
function placeholder(ctx, x, y, w, h, i, sc){
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#ffe1ee'); g.addColorStop(1, '#d8ecff');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(29,26,47,.32)'; ctx.font = `800 ${Math.min(w, h)*.2}px "Bricolage Grotesque",system-ui,sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('#' + (i+1), x + w/2, y + h/2);
}

/* ---------- Komposisi utama ----------
   opts: scale, items (hiasan pengguna), placeholders, overlay (kotak seleksi), hole (ekspor PNG transparan) */
FS.compose = async (tpl, shots, opts = {}) => {
  const sc = opts.scale || 1, W = tpl.w*sc, H = tpl.h*sc;
  const cv = FS.canvas(W, H), ctx = cv.getContext('2d'); ctx.imageSmoothingQuality = 'high';
  const own = tpl.kind === 'custom' ? (tpl.cfg.items || []) : (tpl.items || []);
  if (tpl.kind === 'custom') {
    const cfg = tpl.cfg;
    await drawBg(ctx, cfg, W, H, sc);
    tpl.slots.forEach((s, i) => drawCustomSlot(ctx, cfg, s, opts.hole ? null : shots[i], i, sc, opts.hole ? 'hole' : (shots[i] || opts.placeholders !== false ? 'photo' : 'skip')));
  } else {
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    tpl.slots.forEach(([x, y, w, h], i) => {
      const s = shots[i];
      ctx.save(); ctx.beginPath(); ctx.rect((x-3)*sc, (y-3)*sc, (w+6)*sc, (h+6)*sc); ctx.clip();
      if (s) drawCover(ctx, FS.shotImg(s, sc > 1.2), x*sc, y*sc, w*sc, h*sc, s.zoom, s.ox, s.oy);
      else if (opts.placeholders !== false) placeholder(ctx, x*sc, y*sc, w*sc, h*sc, i, sc);
      ctx.restore();
    });
    try { ctx.drawImage(await FS.loadImg(`frames/${tpl.id}.png`), 0, 0, W, H); }
    catch (e) { FS.toast('Frame gagal dimuat, cek koneksi lalu muat ulang'); throw e; }
  }
  // item bawaan template: pada template PNG, hanya tampil jika pengguna belum punya salinan (lihat pages.js)
  if (tpl.kind === 'custom') own.forEach(it => drawItem(ctx, it, sc));
  (opts.items || []).forEach(it => drawItem(ctx, it, sc));
  if (opts.overlay) {
    const o = opts.overlay;
    if (o.slot >= 0 && tpl.slots[o.slot]) {
      const [x, y, w, h, rot] = tpl.slots[o.slot];
      ctx.save(); ctx.translate((x + w/2)*sc, (y + h/2)*sc); ctx.rotate((rot||0)*Math.PI/180);
      ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 4*sc; ctx.setLineDash([14*sc, 8*sc]); ctx.strokeRect(-w/2*sc, -h/2*sc, w*sc, h*sc); ctx.restore();
    }
    if (o.item >= 0 && o.items && o.items[o.item]) drawSelBox(ctx, o.items[o.item], sc);
  }
  return cv;
};

/* utilitas ekspor */
FS.exportStrip = (tpl, shots, items, scale = 2) => FS.compose(tpl, shots, { scale, items, placeholders: false });
FS.export4R = async (tpl, shots, items) => {
  const strip = await FS.exportStrip(tpl, shots, items, 2);
  if (tpl.w < tpl.h * .5) { // strip: dua strip berdampingan
    const cv = FS.canvas(strip.width*2, strip.height), c = cv.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(strip, 0, 0); c.drawImage(strip, strip.width, 0);
    c.strokeStyle = '#d9d9d9'; c.setLineDash([14, 10]); c.lineWidth = 3; c.beginPath(); c.moveTo(strip.width, 0); c.lineTo(strip.width, strip.height); c.stroke();
    return cv;
  }
  return strip;
};
})(window.FS);
