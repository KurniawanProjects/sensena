/* FrameSAP.id — editor teks & stiker + interaksi kanvas */
(function(FS){
'use strict';
const $ = FS.$;

const EMOJI = ['❤️','💖','✨','⭐','🌟','💫','🌸','🌼','🌷','🍀','🌈','☁️','🌙','☀️','🔥','🎀','🎉','🎈','🎁','💌','📷','🎞️','🎵','🪩','🕶️','😎','🥰','😆','🤍','🖤','💛','💙','💚','💜','🍓','🍒','🍑','🧸','🐻','🐱','🐶','🦋','🐥','⛰️','🏕️','⛺','🌄','🌅','🌊','🌿','🍃','🪐','✈️','🚗','☕','🍕','🍦','👑','💎','🎶','🧿'];
const GLYPH = [['✦','#ffc93c'],['★','#ff5d8f'],['♥','#ff5d8f'],['✿','#b79bff'],['☾','#ffc93c'],['✺','#ff6b4a'],['❖','#7ad7ff'],['♪','#1d1a2f']];

function dateText(){
  try { return new Date().toLocaleDateString('id-ID', { day:'2-digit', month:'short', year:'numeric' }).toUpperCase(); }
  catch (e) { return new Date().toISOString().slice(0, 10); }
}
FS.dateText = dateText;

/* ---------- Panel editor ---------- */
FS.itemEditor = (root, c) => {
  // c: { items(), sel(), setSel(i), changed(live), size():{w,h} }
  root.innerHTML = `
  <div class="ie">
    <div class="ie-add">
      <button class="btn small" data-a="text">＋ Teks</button>
      <button class="btn small" data-a="date">📅 Tanggal</button>
    </div>
    <label class="ctrl-title">Stiker</label>
    <div class="emoji-grid"></div>
    <div class="glyphs"></div>
    <div class="ie-sel" hidden>
      <div class="ie-sel-title">Yang dipilih</div>
      <textarea class="txt" rows="2" maxlength="80" data-f="text" aria-label="Isi teks"></textarea>
      <div class="ctrl colors">
        <label>Warna <input type="color" data-f="color"></label>
        <label>Font <select class="txt sm" data-f="font"></select></label>
      </div>
      <div class="ctrl toggles">
        <label class="switch"><input type="checkbox" data-f="bold"><span></span> Tebal</label>
        <label class="switch"><input type="checkbox" data-f="outline"><span></span> Garis tepi</label>
      </div>
      <div class="ctrl"><label class="ctrl-title">Ukuran <output data-o="size"></output></label><input type="range" data-f="size" min="14" max="260"></div>
      <div class="ctrl"><label class="ctrl-title">Putar <output data-o="rot"></output></label><input type="range" data-f="rot" min="-180" max="180"></div>
      <div class="ctrl row">
        <button class="btn small" data-a="dup">⧉ Gandakan</button>
        <button class="btn small" data-a="front">⬆ Ke depan</button>
        <button class="btn small" data-a="del">🗑️ Hapus</button>
      </div>
    </div>
    <p class="hint left ie-empty">Tap stiker atau teks di kanvas untuk mengeditnya.</p>
  </div>`;
  const grid = $('.emoji-grid', root), glyphs = $('.glyphs', root), box = $('.ie-sel', root), fontSel = $('[data-f=font]', root);
  FS.FONTS.forEach(f => { const o = document.createElement('option'); o.value = f; o.textContent = f; fontSel.appendChild(o); });
  EMOJI.forEach(e => { const b = document.createElement('button'); b.textContent = e; b.setAttribute('aria-label', 'Stiker ' + e); b.onclick = () => add({ k:'emoji', text:e, size:110 }); grid.appendChild(b); });
  GLYPH.forEach(([g, col]) => { const b = document.createElement('button'); b.textContent = g; b.style.color = col; b.onclick = () => add({ k:'text', text:g, size:120, color:col, font:'Plus Jakarta Sans', bold:true }); glyphs.appendChild(b); });

  function add(p){
    const { w, h } = c.size(), items = c.items(), j = items.length * 14 % 90;
    items.push(Object.assign({ id: FS.uid(), x: w/2 + j - 40, y: h/2 + j - 40, rot: 0, color:'#1d1a2f', font:'Bricolage Grotesque', bold:true, outline:false }, p));
    c.setSel(items.length - 1); c.changed(false); sync();
  }
  function cur(){ const i = c.sel(); return i >= 0 ? c.items()[i] : null; }
  function sync(){
    const it = cur(); box.hidden = !it; $('.ie-empty', root).hidden = !!it; if (!it) return;
    const isT = it.k === 'text';
    $('[data-f=text]', root).style.display = isT ? '' : 'none';
    root.querySelectorAll('.colors,.toggles').forEach(el => el.style.display = isT ? '' : 'none');
    $('[data-f=text]', root).value = it.text; $('[data-f=text]', root).disabled = false;
    $('[data-f=color]', root).value = it.color || '#000000'; fontSel.value = it.font;
    $('[data-f=bold]', root).checked = !!it.bold; $('[data-f=outline]', root).checked = !!it.outline;
    $('[data-f=size]', root).value = it.size; $('[data-f=rot]', root).value = it.rot || 0;
    $('[data-o=size]', root).textContent = Math.round(it.size); $('[data-o=rot]', root).textContent = Math.round(it.rot || 0) + '°';
  }
  root.addEventListener('input', e => {
    const f = e.target.dataset.f, it = cur(); if (!f || !it) return;
    const v = e.target.type === 'checkbox' ? e.target.checked : (e.target.type === 'range' ? +e.target.value : e.target.value);
    it[f] = v; if (f === 'text' && !String(v).trim()) it.text = ' ';
    if (f === 'font') document.fonts.load(`700 24px "${v}"`).then(() => c.changed(true));
    $('[data-o=size]', root).textContent = Math.round(it.size); $('[data-o=rot]', root).textContent = Math.round(it.rot || 0) + '°';
    c.changed(true);
  });
  root.addEventListener('click', e => {
    const a = e.target.closest('[data-a]'); if (!a) return;
    const items = c.items(), i = c.sel();
    if (a.dataset.a === 'text') add({ k:'text', text:'Teks kamu', size:64 });
    else if (a.dataset.a === 'date') add({ k:'text', text: dateText(), size:34, font:'Space Mono', bold:true, outline:false });
    else if (i >= 0 && a.dataset.a === 'dup') { const n = Object.assign({}, items[i], { id: FS.uid(), x: items[i].x + 24, y: items[i].y + 24 }); items.push(n); c.setSel(items.length - 1); c.changed(false); sync(); }
    else if (i >= 0 && a.dataset.a === 'front') { const [it] = items.splice(i, 1); items.push(it); c.setSel(items.length - 1); c.changed(false); }
    else if (i >= 0 && a.dataset.a === 'del') { items.splice(i, 1); c.setSel(-1); c.changed(false); sync(); }
  });
  return { sync, add };
};

/* ---------- Interaksi kanvas ----------
   o: { cv, dims():{w,h}, items(), sel(), setSel(i), changed(live), slots?():[], shots?():[], selSlot?(), setSlot?(i), editor? } */
FS.bindCanvas = o => {
  const cv = o.cv; let drag = null;
  const pt = e => { const r = cv.getBoundingClientRect(), d = o.dims(); return { x: (e.clientX - r.left)/r.width*d.w, y: (e.clientY - r.top)/r.height*d.h }; };
  const slotAt = p => { const s = o.slots ? o.slots() : []; for (let i = s.length - 1; i >= 0; i--) { const [x, y, w, h] = s[i]; if (p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h) return i; } return -1; };
  cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', e => {
    const p = pt(e), items = o.items(), i = FS.hitItem(items, p.x, p.y);
    cv.setPointerCapture(e.pointerId);
    if (i >= 0) { o.setSel(i); if (o.setSlot) o.setSlot(-1); const it = items[i]; drag = { mode:'item', dx: p.x - it.x, dy: p.y - it.y }; if (o.editor) o.editor.sync(); o.changed(true); return; }
    o.setSel(-1); if (o.editor) o.editor.sync();
    const si = o.slots ? slotAt(p) : -1;
    if (o.setSlot) o.setSlot(si);
    const shot = si >= 0 && o.shots ? o.shots()[si] : null;
    drag = shot ? { mode:'pan', si, last: p } : null; o.changed(true);
  });
  cv.addEventListener('pointermove', e => {
    if (!drag) return; const p = pt(e), d = o.dims();
    if (drag.mode === 'item') { const it = o.items()[o.sel()]; if (!it) return; it.x = FS.clamp(p.x - drag.dx, 0, d.w); it.y = FS.clamp(p.y - drag.dy, 0, d.h); o.changed(true); }
    else {
      const sh = o.shots()[drag.si], s = o.slots()[drag.si]; if (!sh) return;
      const [rx, ry] = FS.panRange(sh, s[2], s[3]);
      sh.ox = FS.clamp(sh.ox + (p.x - drag.last.x)/rx, -1, 1); sh.oy = FS.clamp(sh.oy + (p.y - drag.last.y)/ry, -1, 1); drag.last = p; o.changed(true);
    }
  });
  const end = () => { if (drag) { drag = null; o.changed(false, true); } };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
};
})(window.FS);
