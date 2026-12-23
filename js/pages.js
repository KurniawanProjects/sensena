/* FrameSAP.id — halaman: beranda, template, foto, hias, galeri */
(function(FS){
'use strict';
const { $, $$, S } = FS;

/* ================= util bersama ================= */
FS.buildFilterChips = (el, onPick) => {
  el.innerHTML = '';
  FS.FILTERS.forEach(f => {
    const b = document.createElement('button'); b.textContent = f.name; b.dataset.id = f.id;
    b.onclick = () => { S.filter = f.id; FS.prefs.filter = f.id; FS.savePrefs(); $$('.filters button').forEach(x => x.classList.toggle('on', x.dataset.id === f.id)); onPick(); };
    el.appendChild(b);
  });
  $$('button', el).forEach(x => x.classList.toggle('on', x.dataset.id === S.filter));
};
FS.syncFilterChips = () => $$('.filters button[data-id]').forEach(x => x.classList.toggle('on', x.dataset.id === S.filter));
FS.initTabs = (tabsEl, onTab) => {
  const root = tabsEl.closest('.tools-card');
  tabsEl.addEventListener('click', e => {
    const b = e.target.closest('button[data-t]'); if (!b) return;
    $$('button', tabsEl).forEach(x => x.classList.toggle('on', x === b));
    $$('.tab-pane', root).forEach(p => p.hidden = p.dataset.pane !== b.dataset.t);
    if (onTab) onTab(b.dataset.t);
  });
};
FS.openTab = (tabsEl, name) => { const b = tabsEl.querySelector(`[data-t=${name}]`); if (b) b.click(); };
const raf = (() => { let p = 0; return fn => { if (p) return; p = requestAnimationFrame(() => { p = 0; fn(); }); }; })();
const shotsDone = () => S.tpl && S.shots.filter(Boolean).length === S.tpl.slots.length;

/* thumbnail template */
const thumbCache = new Map();
FS.thumbFor = async tpl => {
  if (tpl.kind === 'png') return `frames/thumbs/${tpl.id}.webp`;
  const key = tpl.id + JSON.stringify(tpl.cfg);
  if (!thumbCache.has(key)) thumbCache.set(key, FS.compose(tpl, [], { scale: .34 }).then(c => c.toDataURL('image/jpeg', .85)));
  return thumbCache.get(key);
};

/* pilih template → lempar ke halaman berikutnya */
FS.pickTemplate = t => {
  const same = S.tpl && S.tpl.id === t.id, count = S.tpl ? S.tpl.slots.length : -1;
  S.tpl = t;
  if (count !== t.slots.length) S.shots = [];
  if (!same) S.items = (t.kind === 'png' && t.items ? t.items : []).map(i => Object.assign({ id: FS.uid() }, i));
  S.sel = -1; S.selSlot = -1; S.retake = -1;
  FS.go(shotsDone() ? 'hias' : 'foto');
};

/* ================= BERANDA ================= */
FS.pages.beranda = {
  async enter(){
    $('#statTpl').textContent = FS.all().length;
    const row = $('#showRow'); row.innerHTML = '';
    for (const t of FS.all().slice(0, 10)) {
      const b = document.createElement('button'); b.className = 'tpl show';
      b.innerHTML = `<div class="th"><img alt="" loading="lazy" decoding="async"></div><b></b><small></small>`; $('b', b).textContent = t.name; $('small', b).textContent = t.slots.length + ' foto · ' + t.tag;
      b.onclick = () => FS.pickTemplate(t); row.appendChild(b);
      FS.thumbFor(t).then(u => { $('img', b).src = u; });
    }
  },
};

/* ================= TEMPLATE ================= */
let cat = 'Semua', cnt = 0;
const CATS = ['Semua', 'Lucu', 'Aesthetic', 'Playful', 'Klasik', 'Travel', 'Frame saya'];
FS.pages.template = {
  enter(){ renderTemplates(); },
};
function renderTemplates(){
  const chips = $('#catChips'); chips.innerHTML = '';
  CATS.forEach(c => { const b = document.createElement('button'); b.textContent = c; b.className = c === cat ? 'on' : ''; b.onclick = () => { cat = c; renderTemplates(); }; chips.appendChild(b); });
  const cc = $('#countChips'); cc.innerHTML = '';
  [0, ...[...new Set(FS.all().map(t => t.slots.length))].sort((a, b) => a - b)].forEach(n => { const b = document.createElement('button'); b.textContent = n ? n + ' foto' : 'Berapa pun'; b.className = n === cnt ? 'on' : ''; b.onclick = () => { cnt = n; renderTemplates(); }; cc.appendChild(b); });
  const grid = $('#tplGrid'); grid.innerHTML = '';
  const mk = document.createElement('button'); mk.className = 'tplc make';
  mk.innerHTML = `<div class="th plus"><span>＋</span></div><b>Desain sendiri</b><small>Buat frame barumu</small>`;
  mk.onclick = () => { FS.designer.open(null); FS.go('desain'); }; grid.appendChild(mk);
  const list = FS.all().filter(t => (cat === 'Semua' || t.tag === cat) && (!cnt || t.slots.length === cnt));
  if (!list.length) { const p = document.createElement('p'); p.className = 'hint'; p.textContent = cat === 'Frame saya' ? 'Belum ada frame buatanmu. Tap “Desain sendiri” untuk memulai.' : 'Belum ada template di kategori ini.'; p.style.gridColumn = '1/-1'; grid.appendChild(p); }
  list.forEach(t => {
    const wrap = document.createElement('div'); wrap.className = 'tplc-wrap';
    const b = document.createElement('button'); b.className = 'tplc' + (S.tpl && S.tpl.id === t.id ? ' on' : '');
    b.innerHTML = `<div class="th"><img alt="" loading="lazy" decoding="async"></div><b></b><small></small>`;
    $('b', b).textContent = t.name; $('small', b).textContent = t.slots.length + ' foto · ' + t.tag;
    b.onclick = () => FS.pickTemplate(t); wrap.appendChild(b);
    FS.thumbFor(t).then(u => { $('img', b).src = u; });
    if (t.kind === 'custom') {
      const e = document.createElement('button'); e.className = 'mini edit'; e.textContent = '✎'; e.title = 'Edit'; e.setAttribute('aria-label', 'Edit frame');
      e.onclick = ev => { ev.stopPropagation(); FS.designer.open(t.id); FS.go('desain'); };
      const d = document.createElement('button'); d.className = 'mini del'; d.textContent = '×'; d.title = 'Hapus'; d.setAttribute('aria-label', 'Hapus frame');
      d.onclick = ev => { ev.stopPropagation(); if (!d.dataset.sure) { d.dataset.sure = 1; d.textContent = '?'; FS.toast('Tap lagi untuk menghapus frame ini'); setTimeout(() => { d.dataset.sure = ''; d.textContent = '×'; }, 2500); return; }
        FS.custom = FS.custom.filter(x => x.id !== t.id); FS.saveCustom(); if (S.tpl && S.tpl.id === t.id) { S.tpl = null; S.shots = []; } renderTemplates(); };
      wrap.append(e, d);
    }
    grid.appendChild(wrap);
  });
}

/* ================= FOTO ================= */
const video = $('#video');
function stageState(){
  const on = !!S.stream;
  $('#stageEmpty').hidden = on; video.style.display = on ? 'block' : 'none';
  if (!on) $('#cropGuide').hidden = true;
  $('#liveChip').hidden = !on; $('#flipBtn').hidden = !on;
  $('#camBtn').textContent = on ? '⏹️ Matikan kamera' : '🎥 Nyalakan kamera';
  if (!S.busy) $('#startBtn').disabled = !on;
}
function liveFx(){
  video.style.filter = FS.filterCss(S.filter, S.bright);
  video.classList.toggle('mirror', FS.prefs.mirror && S.facing === 'user');
}
async function startCam(){
  const n = $('#camNotice'); n.hidden = true;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return camFail('Kamera live belum bisa dipakai di halaman ini. Tekan “Foto pakai kamera HP” untuk langsung memotret, atau buka situs lewat HTTPS di Safari/Chrome.');
  try {
    stopCam();
    S.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: S.facing, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
    if (FS.route !== 'foto') { stopCam(); return; }
    video.srcObject = S.stream; await video.play().catch(() => {}); liveFx(); stageState();
  } catch (e) {
    S.stream = null; stageState();
    camFail(e && e.name === 'NotAllowedError' ? 'Akses kamera ditolak. Izinkan kamera di pengaturan browser, atau tekan “Foto pakai kamera HP”.' : 'Kamera live tidak bisa dibuka di sini. Tekan “Foto pakai kamera HP” untuk langsung memotret, atau buka situs ini langsung di browser.');
  }
}
function camFail(m){ const n = $('#camNotice'); n.textContent = '📷 ' + m; n.hidden = false; }
function stopCam(){ if (S.stream) { S.stream.getTracks().forEach(t => t.stop()); S.stream = null; } video.srcObject = null; stageState(); }
FS.stopCam = stopCam;

let actx;
function beep(f = 880, d = .09, type = 'sine', v = .18){
  if (!FS.prefs.sound) return;
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(v, actx.currentTime); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + d); o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + d); } catch (e) {}
}
const shutter = () => { beep(1400, .04, 'square', .12); setTimeout(() => beep(500, .12, 'triangle', .16), 50); };

function grab(){
  const vw = video.videoWidth, vh = video.videoHeight, sc = Math.min(1, 1280 / Math.max(vw, vh));
  const cv = FS.canvas(vw*sc, vh*sc), c = cv.getContext('2d');
  if (FS.prefs.mirror && S.facing === 'user') { c.translate(cv.width, 0); c.scale(-1, 1); }
  c.drawImage(video, 0, 0, cv.width, cv.height); return FS.makeShot(cv);
}
function nextTargets(){
  if (S.retake >= 0) return [S.retake];
  const out = []; for (let i = 0; i < S.tpl.slots.length; i++) if (!S.shots[i]) out.push(i);
  return out.length ? out : [...Array(S.tpl.slots.length).keys()];
}
async function session(){
  if (S.busy || !S.stream) return;
  if (shotsDone() && S.retake < 0) { S.shots = []; }
  const list = nextTargets(); S.busy = true; S.cancel = false; setBusy(true); $('#nextBar').hidden = true;
  try {
    for (const idx of list) {
      $$('#dots i').forEach((d, i) => d.classList.toggle('cur', i === idx));
      for (let n = FS.prefs.timer; n > 0; n--) { if (S.cancel) throw 0; showCount(n); beep(n === 1 ? 1100 : 700, .1); await FS.sleep(1000); }
      showCount(''); if (S.cancel) throw 0;
      flash(); shutter(); S.shots[idx] = grab(); S.retake = -1; refreshFoto(); await FS.sleep(850);
    }
  } catch (e) { /* dibatalkan */ }
  S.busy = false; S.retake = -1; setBusy(false); showCount(''); refreshFoto(); finishCheck();
}
function setBusy(b){ $('#startBtn').hidden = b; $('#cancelBtn').hidden = !b; $('#startBtn').disabled = !S.stream; $('#camBtn').disabled = b; $('#uploadBtn').disabled = b; $('#nativeBtn').disabled = b; }
function showCount(n){ const c = $('#count'); c.classList.remove('pop'); c.textContent = n; if (n !== '') { void c.offsetWidth; c.classList.add('pop'); } }
function flash(){ if (!FS.prefs.flash) return; const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
function finishCheck(){
  if (!shotsDone() || FS.route !== 'foto') return;
  FS.confetti(); FS.toast('Jadi! Lanjut ke tahap hias 🎉'); $('#nextBar').hidden = false;
  clearTimeout(finishCheck.t); finishCheck.t = setTimeout(() => { if (FS.route === 'foto' && !S.busy && shotsDone()) FS.go('hias'); }, 1600);
}

async function addFiles(files, targetIdx){
  const list = [...files].filter(f => f.type.startsWith('image/')); if (!list.length) return;
  const n = S.tpl.slots.length;
  if (targetIdx == null && shotsDone() && S.retake < 0) S.shots = [];
  let slot = targetIdx != null ? targetIdx : (S.retake >= 0 ? S.retake : (() => { for (let i = 0; i < n; i++) if (!S.shots[i]) return i; return 0; })());
  for (const f of list) {
    if (slot >= n) break;
    try { S.shots[slot] = FS.makeShot(await FS.fileToCanvas(f)); slot++; if (targetIdx != null || S.retake >= 0) break; } catch (e) { FS.toast('Satu foto gagal dibaca'); }
  }
  S.retake = -1; refreshFoto(); refreshHias(); finishCheck();
}

/* area kamera yang benar-benar masuk ke slot berikutnya */
function cropGuide(){
  const g = $('#cropGuide'), st = $('#stage');
  if (!S.tpl || !S.stream || !video.videoWidth) { g.hidden = true; return; }
  const [,, w, h] = S.tpl.slots[nextTargets()[0]], W = st.clientWidth, H = st.clientHeight;
  const va = video.videoWidth / video.videoHeight, fit = getComputedStyle(video).objectFit;
  const s = (fit === 'contain' ? Math.min : Math.max)(W / va, H) / H, vh = H * s, vw = vh * va;
  const gw = Math.min(vw, vh * w / h), gh = gw * h / w;
  g.style.width = gw + 'px'; g.style.height = gh + 'px'; g.hidden = false;
}
video.addEventListener('loadedmetadata', cropGuide); video.addEventListener('resize', cropGuide); addEventListener('resize', cropGuide);
function refreshFoto(){
  if (!S.tpl) return;
  cropGuide();
  const n = S.tpl.slots.length, have = S.shots.filter(Boolean).length, done = have === n;
  $('#fotoSub').textContent = `Template: ${S.tpl.name} · ${n} foto`;
  $('#shotChip').textContent = `${have} / ${n}`;
  const dots = $('#dots'); dots.innerHTML = '';
  for (let i = 0; i < n; i++) { const d = document.createElement('i'); if (S.shots[i]) d.className = 'done'; dots.appendChild(d); }
  const tray = $('#tray'); tray.innerHTML = '';
  for (let i = 0; i < n; i++) {
    const b = document.createElement('button'); b.disabled = S.busy; if (S.retake === i) b.classList.add('sel');
    const s = S.shots[i];
    if (s) { const c = FS.canvas(192, 144); FS.drawCover(c.getContext('2d'), s.prev, 0, 0, 192, 144, 1, 0, 0); b.appendChild(c);
      const r = document.createElement('div'); r.className = 'rt'; r.textContent = S.retake === i ? 'Dipilih: ulang' : '↺ ulang'; b.appendChild(r); }
    else b.textContent = '#' + (i + 1);
    const tag = document.createElement('span'); tag.textContent = i + 1; b.appendChild(tag);
    b.onclick = () => { if (!s) return; S.retake = S.retake === i ? -1 : i; refreshFoto(); if (S.retake >= 0) FS.toast(S.stream ? `Tekan “Mulai foto” untuk mengulang foto #${i + 1}` : `Upload 1 foto untuk mengganti foto #${i + 1}`); };
    tray.appendChild(b);
  }
  $('#nextBar').hidden = !done || S.busy;
  $('#nativeBtn').textContent = S.retake >= 0 ? `📱 Ulang foto #${S.retake + 1} (kamera HP)` : (have && !done ? `📱 Foto berikutnya (${have + 1}/${n})` : '📱 Foto pakai kamera HP');
  $('#startBtn').textContent = S.retake >= 0 ? `📸 Ulang foto #${S.retake + 1}` : (have && !done ? '📸 Lanjut foto' : (done ? '📸 Foto ulang semua' : '📸 Mulai foto'));
  $('#miniHint').textContent = done ? 'Strip lengkap! Tekan “Lanjut hias”.' : (have ? `Tinggal ${n - have} foto lagi.` : 'Foto yang diambil muncul di sini.');
  raf(drawMini);
}
async function drawMini(){
  if (!S.tpl) return; const tok = ++drawMini.t;
  const cv = await FS.compose(S.tpl, S.shots, { scale: .5, items: S.items });
  if (tok !== drawMini.t) return; const m = $('#miniCv'); m.width = cv.width; m.height = cv.height; m.getContext('2d').drawImage(cv, 0, 0);
}
drawMini.t = 0;

FS.pages.foto = {
  enter(){
    S.timer = FS.prefs.timer;
    $$('#timerSeg button').forEach(b => b.classList.toggle('on', +b.dataset.v === FS.prefs.timer));
    FS.syncFilterChips(); S.busy = false; setBusy(false); stageState(); liveFx(); refreshFoto();
    $('#gridGuide').hidden = !FS.prefs.guide;
    if (!S.stream) startCam();
  },
  leave(){ S.cancel = true; stopCam(); clearTimeout(finishCheck.t); },
};

/* ================= HIAS ================= */
let hiasEd;
async function paintHias(){
  if (!S.tpl) return; const tok = ++paintHias.t;
  const cv = await FS.compose(S.tpl, S.shots, { scale: 1, items: S.items, overlay: { slot: S.selSlot, item: S.sel, items: S.items } });
  if (tok !== paintHias.t) return;
  const h = $('#hiasCv'); if (h.width !== cv.width || h.height !== cv.height) { h.width = cv.width; h.height = cv.height; }
  h.getContext('2d').clearRect(0, 0, h.width, h.height); h.getContext('2d').drawImage(cv, 0, 0);
}
paintHias.t = 0;
function refreshHias(){ if (FS.route === 'hias') { raf(paintHias); syncSlotPanel(); } }
function syncSlotPanel(){
  const i = S.selSlot, sh = i >= 0 ? S.shots[i] : null;
  $('#zoomRange').disabled = !sh; $('#slotReset').disabled = !sh; $('#slotRetake').disabled = !sh; $('#slotReplace').disabled = !sh;
  $('#zoomRange').value = sh ? Math.round(sh.zoom * 100) : 100; $('#zoomOut').textContent = (sh ? sh.zoom : 1).toFixed(1) + '×';
  $('#slotHint').textContent = sh ? `Foto #${i + 1} dipilih. Seret di strip untuk menggeser isinya.` : 'Tap salah satu foto di strip untuk memilihnya.';
}
FS.pages.hias = {
  enter(){
    FS.syncFilterChips();
    $('#briRange').value = S.bright; $('#briOut').textContent = S.bright;
    hiasEd.sync(); syncSlotPanel(); paintHias();
    if (!FS.lsGet('framesap.hint1', false)) { FS.lsSet('framesap.hint1', true); FS.toast('Tip: tap foto untuk zoom & geser, tap stiker untuk mengeditnya'); }
  },
};
function initHias(){
  FS.buildFilterChips($('#filtersHias'), () => { refreshHias(); });
  FS.buildFilterChips($('#filtersFoto'), () => { liveFx(); raf(drawMini); });
  FS.initTabs($('#hiasTabs'));
  hiasEd = FS.itemEditor($('#hiasItems'), {
    items: () => S.items, sel: () => S.sel, setSel: i => { S.sel = i; if (i >= 0) S.selSlot = -1; },
    changed: () => refreshHias(), size: () => ({ w: S.tpl ? S.tpl.w : 600, h: S.tpl ? S.tpl.h : 1800 }),
  });
  FS.bindCanvas({
    cv: $('#hiasCv'), dims: () => ({ w: S.tpl.w, h: S.tpl.h }), items: () => S.items, sel: () => S.sel,
    setSel: i => { S.sel = i; }, slots: () => S.tpl.slots, shots: () => S.shots, setSlot: i => { S.selSlot = i; if (i >= 0 && FS.route === 'hias') { /* buka tab foto saat memilih slot */ const t = $('#hiasTabs .on'); if (t && t.dataset.t === 'filter') FS.openTab($('#hiasTabs'), 'foto'); } },
    editor: { sync: () => { if (S.sel >= 0) FS.openTab($('#hiasTabs'), 'stiker'); hiasEd.sync(); } },
    changed: () => { refreshHias(); },
  });
  $('#briRange').oninput = e => { S.bright = +e.target.value; $('#briOut').textContent = S.bright; refreshHias(); };
  $('#filterReset').onclick = () => { S.filter = 'normal'; S.bright = 0; $('#briRange').value = 0; $('#briOut').textContent = 0; FS.syncFilterChips(); refreshHias(); };
  $('#zoomRange').oninput = e => { const sh = S.shots[S.selSlot]; if (!sh) return; sh.zoom = +e.target.value / 100; $('#zoomOut').textContent = sh.zoom.toFixed(1) + '×'; refreshHias(); };
  $('#slotReset').onclick = () => { const sh = S.shots[S.selSlot]; if (!sh) return; sh.zoom = 1; sh.ox = 0; sh.oy = 0; refreshHias(); };
  $('#slotRetake').onclick = () => { S.retake = S.selSlot; FS.go('foto'); };
  $('#slotReplace').onclick = () => $('#replaceIn').click();
  $('#replaceIn').onchange = async e => { await addFiles(e.target.files, S.selSlot); e.target.value = ''; refreshHias(); };

  let fmt = 'png';
  $$('#fmtSeg button').forEach(b => b.onclick = () => { fmt = b.dataset.v; $$('#fmtSeg button').forEach(x => x.classList.toggle('on', x === b)); });
  const fileBase = () => `FrameSAP-${S.tpl.id.replace(/[^a-z0-9]/gi, '')}-${Date.now()}`;
  const blobOf = cv => fmt === 'jpg' ? FS.toBlob(cv, 'image/jpeg', .92) : FS.toBlob(cv);
  $('#dlBtn').onclick = async () => { const cv = await FS.exportStrip(S.tpl, S.shots, S.items, 2); FS.saveFile(await blobOf(cv), `${fileBase()}.${fmt}`); };
  $('#dl4rBtn').onclick = async () => { const cv = await FS.export4R(S.tpl, S.shots, S.items); FS.saveFile(await blobOf(cv), `${fileBase()}-4R.${fmt}`); };
  $('#shareBtn').onclick = async () => {
    try { const cv = await FS.exportStrip(S.tpl, S.shots, S.items, 2), file = new File([await FS.toBlob(cv)], 'FrameSAP.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'FrameSAP.id', text: 'Foto strip dari FrameSAP.id 📸' });
      else FS.toast('Fitur bagikan belum didukung di sini. Pakai Download ya');
    } catch (e) { if (e && e.name !== 'AbortError') FS.toast('Tidak bisa membagikan, coba Download'); }
  };
  if (navigator.share && navigator.canShare) $('#shareBtn').hidden = false;
  $('#saveBtn').onclick = async () => {
    const cv = await FS.exportStrip(S.tpl, S.shots, S.items, 1);
    const entry = { id: Date.now(), data: cv.toDataURL('image/jpeg', .85), name: S.tpl.name, w: cv.width, h: cv.height };
    let arr = FS.lsGet('framesap.gallery.v2', []); arr.unshift(entry); arr = arr.slice(0, 12);
    while (arr.length && !FS.lsSet('framesap.gallery.v2', arr)) arr.pop();
    if (arr.length && arr[0].id === entry.id) { FS.toast('Disimpan di galeri ⭐'); FS.confetti(); } else FS.toast('Galeri penuh atau tidak tersedia di sini');
  };
  $('#againBtn').onclick = () => { S.shots = []; S.retake = -1; S.sel = -1; S.selSlot = -1; FS.go('foto'); };
  $('#hiasCv').addEventListener('dblclick', () => {});
}

/* ================= GALERI ================= */
let galItem;
function renderGaleri(){
  const arr = FS.lsGet('framesap.gallery.v2', []), g = $('#galGrid'); g.innerHTML = '';
  $('#galEmpty').hidden = !!arr.length; $('#galClear').hidden = !arr.length;
  arr.forEach(it => {
    const d = document.createElement('div'); d.className = 'gal-item';
    const im = document.createElement('img'); im.src = it.data; im.alt = 'Strip ' + it.name; im.onclick = () => openModal(it);
    const cap = document.createElement('small'); cap.textContent = it.name;
    d.append(im, cap); g.appendChild(d);
  });
}
function openModal(it){ galItem = it; $('#modalImg').src = it.data; $('#modal').hidden = false; }
FS.pages.galeri = { enter: renderGaleri };

/* ================= pengikat umum ================= */
function initCommon(){
  $('#camBtn').onclick = () => S.stream ? stopCam() : startCam();
  $('#flipBtn').onclick = () => { S.facing = S.facing === 'user' ? 'environment' : 'user'; startCam(); };
  $('#startBtn').onclick = session;
  $('#cancelBtn').onclick = () => { S.cancel = true; };
  $('#uploadBtn').onclick = () => $('#fileIn').click();
  $('#nativeBtn').onclick = () => { $('#nativeIn').setAttribute('capture', S.facing === 'user' ? 'user' : 'environment'); $('#nativeIn').click(); };
  $('#nativeIn').onchange = async e => { const f = e.target.files; await addFiles(f); e.target.value = ''; const have = S.shots.filter(Boolean).length; if (S.tpl && have && have < S.tpl.slots.length) FS.toast(`Foto ${have}/${S.tpl.slots.length} masuk. Tekan lagi untuk foto berikutnya 📱`); };
  $('#fileIn').onchange = e => { addFiles(e.target.files); e.target.value = ''; };
  $$('#timerSeg button').forEach(b => b.onclick = () => { FS.prefs.timer = +b.dataset.v; S.timer = FS.prefs.timer; FS.savePrefs(); $$('#timerSeg button').forEach(x => x.classList.toggle('on', x === b)); });
  [['mirrorChk', 'mirror', liveFx], ['soundChk', 'sound'], ['flashChk', 'flash'], ['guideChk', 'guide', () => { $('#gridGuide').hidden = !FS.prefs.guide; }]].forEach(([id, k, fn]) => {
    const el = $('#' + id); el.checked = !!FS.prefs[k];
    el.onchange = () => { FS.prefs[k] = el.checked; FS.savePrefs(); if (fn) fn(); };
  });
  $('#modalClose').onclick = () => $('#modal').hidden = true;
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') $('#modal').hidden = true; });
  $('#modalDl').onclick = async () => { const b = await (await fetch(galItem.data)).blob(); FS.saveFile(b, `FrameSAP-galeri-${galItem.id}.jpg`); };
  $('#modalDel').onclick = () => { FS.lsSet('framesap.gallery.v2', FS.lsGet('framesap.gallery.v2', []).filter(v => v.id !== galItem.id)); $('#modal').hidden = true; renderGaleri(); };
  $('#galClear').onclick = () => { const b = $('#galClear'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Yakin? Tap lagi'; setTimeout(() => { b.dataset.sure = ''; b.textContent = '🗑️ Hapus semua'; }, 2500); return; } FS.lsSet('framesap.gallery.v2', []); b.dataset.sure = ''; b.textContent = '🗑️ Hapus semua'; renderGaleri(); };
  addEventListener('keydown', e => {
    const tag = document.activeElement && document.activeElement.tagName, typing = /INPUT|TEXTAREA|SELECT/.test(tag);
    if (e.code === 'Space' && FS.route === 'foto' && !typing && tag !== 'BUTTON' && S.stream && !S.busy) { e.preventDefault(); session(); }
    if ((e.key === 'Delete' || e.key === 'Backspace') && !typing && FS.route === 'hias' && S.sel >= 0) { e.preventDefault(); S.items.splice(S.sel, 1); S.sel = -1; hiasEd.sync(); refreshHias(); }
    if (e.key === 'Escape') { S.cancel = true; $('#modal').hidden = true; }
  });
}
FS.repaintAll = () => { refreshHias(); raf(drawMini); };
FS.initPages = () => { initHias(); initCommon(); };
})(window.FS);
