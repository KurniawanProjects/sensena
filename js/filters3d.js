/* FrameSAP.id — Filter wajah 3D asli
   Three.js + pose kepala 3D (matriks transformasi wajah MediaPipe) + oklusi kepala,
   jadi topi, kacamata, telinga ikut menoleh, mengangguk, dan tertutup kepala seperti Snapchat.
   Satuan model: 1 = lebar wajah, titik 0 = tengah antara dua mata, +y atas, +z ke depan. */
(function(FS){
'use strict';
const F3D = FS.F3D = {};
const TANH = Math.tan(63 * Math.PI / 360); // FOV vertikal 63° = kamera yang dipakai MediaPipe
let TH, R, gl, scene, cam, G = [], curId = null;
const state = [];

function init(){
  if (R) return true;
  TH = window.THREE; if (!TH) return false;
  try { gl = document.createElement('canvas'); R = new TH.WebGLRenderer({ canvas: gl, alpha: true, antialias: true, preserveDrawingBuffer: true }); }
  catch (e) { R = null; return false; }
  if (TH.ColorManagement) TH.ColorManagement.enabled = false; if ('outputColorSpace' in R) R.outputColorSpace = TH.LinearSRGBColorSpace; R.setPixelRatio(1); R.setClearColor(0x000000, 0);
  scene = new TH.Scene(); cam = new TH.PerspectiveCamera(63, 1, 1, 10000);
  scene.add(new TH.HemisphereLight(0xffffff, 0x9a88b8, .95));
  const d = new TH.DirectionalLight(0xffffff, .85); d.position.set(-.5, .9, 1); scene.add(d);
  return true;
}

/* kepala tak terlihat: hanya menulis kedalaman supaya benda di belakang kepala tersembunyi */
function occluder(){
  const g = new TH.SphereGeometry(1, 28, 20), p = g.attributes.position, v = new TH.Vector3();
  const f = (n, e) => Math.sign(n) * Math.pow(Math.abs(n), e);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); p.setXYZ(i, .5 * f(v.x, .55), -.02 + .6 * f(v.y, .8), -.62 + .56 * f(v.z, .55)); }
  g.computeVertexNormals();
  const m = new TH.Mesh(g, new TH.MeshBasicMaterial({ colorWrite: false })); m.renderOrder = -1; return m;
}

/* pose kepala per wajah: matriks MediaPipe + titik mata & pipi diproyeksikan balik agar pas di wajah orang itu */
function pose(i, data, lm, w, h, live){
  const M = new TH.Matrix4().fromArray(data), inv = M.clone().invert(), asp = w / h, D0 = -data[14], su = 2 * asp * TANH * D0;
  const P = k => { const l = lm[k], D = D0 + l.z * su; return new TH.Vector3((l.x * 2 - 1) * asp * TANH * D, (1 - l.y * 2) * TANH * D, -D).applyMatrix4(inv); };
  const E = [33, 133, 263, 362].map(P).reduce((a, b) => a.add(b), new TH.Vector3()).multiplyScalar(.25), u = P(234).distanceTo(P(454));
  let s = live && state[i];
  if (s) { s.E.lerp(E, .12); s.u += (u - s.u) * .12; } else s = state[i] = { E, u };
  const pos = new TH.Vector3(), q = new TH.Quaternion(), sc = new TH.Vector3(); M.decompose(pos, q, sc);
  if (live && s.q) { s.pos.lerp(pos, .55); s.q.slerp(q, .55); s.sc.lerp(sc, .55); } else { s.pos = pos; s.q = q; s.sc = sc; }
  return new TH.Matrix4().compose(s.pos, s.q, s.sc).multiply(new TH.Matrix4().makeTranslation(s.E.x, s.E.y, s.E.z)).multiply(new TH.Matrix4().makeScale(s.u, s.u, s.u));
}

/* d = { faces, mats, w, h, mirror } — gambar 3D lalu tempel ke kanvas 2D di area f (hasil fit) */
FS.draw3D = function(ctx, id, d, f, W, H, t, live){
  const def = F3D[id]; if (!def || !init()) return false;
  const k = Math.min(1, 960 / Math.max(d.w, d.h)), w = Math.round(d.w * k), h = Math.round(d.h * k);
  if (gl.width !== w || gl.height !== h) R.setSize(w, h, false);
  cam.aspect = w / h; cam.updateProjectionMatrix();
  if (curId !== id) { G.forEach(g => scene.remove(g)); G = []; curId = id; }
  G.forEach(g => { g.visible = false; });
  d.faces.forEach((lm, i) => {
    const m = d.mats[i]; if (!m || !m.data) return;
    if (!G[i]) { const g = new TH.Group(); g.matrixAutoUpdate = false; g.add(occluder()); const o = new TH.Group(); g.add(o); def.build(o); g.userData.o = o; scene.add(g); G[i] = g; }
    const g = G[i]; g.matrix.copy(pose(i, m.data, lm, d.w, d.h, live)); g.matrixWorldNeedsUpdate = true; g.visible = true;
    if (def.upd) def.upd(g.userData.o, t, i);
  });
  R.render(scene, cam);
  ctx.save(); if (d.mirror) { ctx.translate(f.dx * 2 + f.dw, 0); ctx.scale(-1, 1); }
  ctx.drawImage(gl, f.dx, f.dy, f.dw, f.dh); ctx.restore();
  return true;
};

/* ============ pembantu model ============ */
const mat = (c, o) => new TH.MeshPhongMaterial(Object.assign({ color: c, shininess: 70, specular: 0x777777 }, o || {}));
const mesh = (geo, m, x, y, z) => { const o = new TH.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.renderOrder = 1; return o; };
const bar = (a, b, r, m) => { const A = new TH.Vector3(...a), B = new TH.Vector3(...b), d = B.clone().sub(A), o = mesh(new TH.CylinderGeometry(r, r, d.length(), 10), m); o.position.copy(A.add(B).multiplyScalar(.5)); o.quaternion.setFromUnitVectors(new TH.Vector3(0, 1, 0), d.normalize()); return o; };
const ball = (r, m, x, y, z, sx, sy, sz) => { const o = mesh(new TH.SphereGeometry(r, 20, 16), m, x, y, z); o.scale.set(sx || 1, sy || 1, sz || 1); return o; };
const reg = (id, build, upd) => { F3D[id] = { build, upd }; };
const arms = (g, m, y, r) => [-1, 1].forEach(s => { g.add(bar([s * .45, y, .07], [s * .54, y - .02, -.64], r, m)); g.add(bar([s * .54, y - .02, -.64], [s * .52, y - .14, -.72], r, m)); });

/* ============ filter 3D ============ */
reg('kacamata-hitam', g => {
  const fm = mat(0x111018, { shininess: 90 }), ln = mat(0x15131f, { transparent: true, opacity: .88, shininess: 140, specular: 0xffffff, side: TH.DoubleSide });
  [-1, 1].forEach(s => {
    const l = mesh(new TH.CircleGeometry(.2, 32), ln, s * .235, .0, .08); l.scale.y = .8; g.add(l);
    const r = mesh(new TH.TorusGeometry(.2, .018, 10, 40), fm, s * .235, 0, .08); r.scale.y = .8; g.add(r);
  });
  g.add(bar([-.05, .05, .08], [.05, .05, .08], .016, fm)); arms(g, fm, .03, .014);
});
reg('kacamata-bulat', g => {
  const gm = mat(0xd9a93a, { shininess: 120, specular: 0xffffff }), ln = mat(0xcfe8ff, { transparent: true, opacity: .16, side: TH.DoubleSide });
  [-1, 1].forEach(s => { g.add(mesh(new TH.TorusGeometry(.17, .014, 10, 40), gm, s * .235, 0, .08)); g.add(mesh(new TH.CircleGeometry(.17, 32), ln, s * .235, 0, .08)); });
  g.add(bar([-.07, .03, .08], [.07, .03, .08], .011, gm)); arms(g, gm, .0, .011);
});
reg('kacamata-hati', g => {
  const sh = new TH.Shape(); sh.moveTo(0, -.17); sh.bezierCurveTo(-.3, .02, -.17, .22, 0, .1); sh.bezierCurveTo(.17, .22, .3, .02, 0, -.17);
  const geo = new TH.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 }), m = mat(0xff3d86, { transparent: true, opacity: .7, shininess: 120, specular: 0xffffff }), fm = mat(0xc4165d);
  [-1, 1].forEach(s => { const h = mesh(geo, m, s * .23, .02, .06); h.scale.set(1.15, 1.1, 1); g.add(h); });
  g.add(bar([-.1, .05, .08], [.1, .05, .08], .014, fm)); arms(g, fm, .03, .013);
});
reg('telinga-kucing', g => {
  const o = mat(0x3b3650), p = mat(0xff9ec0);
  [-1, 1].forEach(s => { const a = mesh(new TH.ConeGeometry(.17, .38, 3), o, s * .3, .6, -.12); a.rotation.z = -s * .3; a.rotation.y = s * .3; g.add(a);
    const b = mesh(new TH.ConeGeometry(.1, .26, 3), p, s * .3, .57, -.09); b.rotation.z = -s * .3; b.rotation.y = s * .3; g.add(b); });
  g.add(ball(.04, mat(0xff7fae), 0, -.19, .22, 1.2, .8, .8));
  const w = mat(0xffffff, { shininess: 10 }); [-1, 1].forEach(s => [-.03, .02, .07].forEach(dy => g.add(bar([s * .1, -.25 + dy * .4, .17], [s * .46, -.22 + dy * 1.6, .1], .004, w))));
});
reg('kuping-kelinci', g => {
  g.userData.ears = [-1, 1].map(s => { const e = new TH.Group(); e.position.set(s * .2, .55, -.2); e.userData.s = s;
    e.add(ball(1, mat(0xffffff, { shininess: 25 }), 0, .36, 0, .11, .38, .06)); e.add(ball(1, mat(0xffb6cf, { shininess: 10 }), 0, .34, .035, .06, .29, .03)); g.add(e); return e; });
  g.add(ball(.03, mat(0xff8fb0), 0, -.19, .22, 1.2, .8, .8));
}, (g, t, i) => g.userData.ears.forEach((e, k) => { e.rotation.z = -e.userData.s * (.16 + Math.sin(t * 2 + k + i) * .05); e.rotation.x = -.18 + Math.sin(t * 1.6 + k) * .04; }));
reg('mahkota-emas', g => {
  const gm = mat(0xf2b629, { shininess: 130, specular: 0xffffff }), c = new TH.Group(); c.position.set(0, .5, -.42); c.rotation.x = -.14;
  const ring = mesh(new TH.CylinderGeometry(.35, .33, .1, 28, 1, true), Object.assign(gm.clone(), { side: TH.DoubleSide })); c.add(ring);
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .42 + 0; const x = Math.sin((i - 3) * .45) * .35, z = Math.cos((i - 3) * .45) * .35;
    const sp = mesh(new TH.ConeGeometry(.055, .22, 4), gm, x, .15, z); c.add(sp); c.add(ball(.03, mat([0xff3d6e, 0x4ac8ff][i % 2], { shininess: 150, specular: 0xffffff }), x, .27, z)); }
  g.add(c);
});
reg('topi-pesta', g => {
  const h = new TH.Group(); h.position.set(.12, .55, -.32); h.rotation.set(-.2, 0, -.25);
  h.add(mesh(new TH.ConeGeometry(.21, .62, 28), mat(0xff5d8f), 0, .31, 0));
  [.1, .26, .42].forEach((y, i) => h.add(mesh(new TH.TorusGeometry(.19 - y * .27, .012, 8, 28), mat([0xffe56b, 0x7ad7ff, 0xffe56b][i]), 0, y, 0)).rotation);
  h.children.slice(1).forEach(c => { c.rotation.x = Math.PI / 2; });
  h.add(ball(.055, mat(0xffe56b), 0, .64, 0)); g.add(h);
});
reg('penyihir', g => {
  const h = new TH.Group(); h.position.set(0, .52, -.32); h.rotation.x = -.2;
  h.add(mesh(new TH.CylinderGeometry(.56, .56, .02, 40), mat(0x2f2c8a)));
  h.add(mesh(new TH.ConeGeometry(.3, .8, 32), mat(0x3d3aa8), 0, .4, 0));
  const b = mesh(new TH.TorusGeometry(.3, .03, 8, 32), mat(0xffd23c), 0, .05, 0); b.rotation.x = Math.PI / 2; h.add(b);
  h.add(ball(.04, new TH.MeshBasicMaterial({ color: 0xfff2a0 }), .12, .35, .26)); g.add(h);
});
reg('topi-santa', g => {
  const h = new TH.Group(); h.position.set(0, .5, -.34); h.rotation.x = -.3;
  h.add(mesh(new TH.ConeGeometry(.34, .6, 28), mat(0xe12b38, { shininess: 25 }), 0, .3, 0));
  const t = mesh(new TH.ConeGeometry(.12, .3, 20), mat(0xe12b38, { shininess: 25 }), 0, .66, -.12); t.rotation.x = -.7; h.add(t);
  h.add(ball(.08, mat(0xffffff, { shininess: 5 }), 0, .8, -.3));
  const b = mesh(new TH.TorusGeometry(.34, .07, 12, 32), mat(0xffffff, { shininess: 5 }), 0, .03, 0); b.rotation.x = Math.PI / 2; h.add(b); g.add(h);
});
reg('halo', g => {
  const r = mesh(new TH.TorusGeometry(.3, .025, 12, 48), new TH.MeshBasicMaterial({ color: 0xffe066 }), 0, .85, -.4), o = mesh(new TH.TorusGeometry(.3, .06, 12, 48), new TH.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: .25 }), 0, .85, -.4);
  r.rotation.x = o.rotation.x = Math.PI / 2 - .2; g.add(o); g.add(r); g.userData.h = [r, o];
}, (g, t) => g.userData.h.forEach(m => { m.position.y = .85 + Math.sin(t * 2.4) * .025; }));
reg('tanduk-setan', g => {
  const m = mat(0xe4202f, { shininess: 90 });
  [-1, 1].forEach(s => { const a = mesh(new TH.ConeGeometry(.075, .34, 18), m, s * .26, .6, -.14); a.rotation.z = -s * .4; a.rotation.x = -.15; g.add(a);
    const b = mesh(new TH.ConeGeometry(.04, .16, 14), m, s * .335, .79, -.17); b.rotation.z = -s * .8; g.add(b); });
});
reg('kumis', g => {
  const m = mat(0x2a1d17, { shininess: 20 });
  [-1, 1].forEach(s => { const a = ball(1, m, s * .11, -.3, .15, .14, .045, .05); a.rotation.z = s * .28; g.add(a); const b = ball(1, m, s * .24, -.27, .12, .08, .035, .04); b.rotation.z = s * .7; g.add(b); });
});
reg('headphone', g => {
  const pk = mat(0xff5d8f, { shininess: 90 }), wh = mat(0xffffff);
  const arch = mesh(new TH.TorusGeometry(.6, .035, 12, 48, Math.PI), pk, 0, -.02, -.5); g.add(arch);
  [-1, 1].forEach(s => { const c = mesh(new TH.CylinderGeometry(.17, .17, .12, 28), pk, s * .6, -.02, -.5); c.rotation.z = Math.PI / 2; g.add(c);
    const d = mesh(new TH.CylinderGeometry(.1, .1, .02, 24), wh, s * .67, -.02, -.5); d.rotation.z = Math.PI / 2; g.add(d); });
});

const starShape = (R, r) => { const s = new TH.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r : R; i ? s.lineTo(Math.cos(a) * d, Math.sin(a) * d) : s.moveTo(Math.cos(a) * d, Math.sin(a) * d); } return s; };
const extr = (sh, d) => new TH.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 2 });
reg('telinga-anjing', g => {
  const m = mat(0xa8693a, { shininess: 20 }); [-1, 1].forEach(s => { const e = ball(1, m, s * .53, .3, -.12, .09, .3, .07); e.rotation.z = s * .3; g.add(e); });
  g.add(ball(.065, mat(0x1d1a2f), 0, -.17, .24, 1.2, .85, .9));
});
reg('mahkota-bunga', g => {
  const cols = [0xff8fb8, 0xfff3a6, 0xc8a8ff, 0xffffff, 0xffb27a], mid = mat(0xffd23c);
  for (let i = 0; i < 11; i++) { const a = (i - 5) * .32, x = Math.sin(a) * .54, y = .5 - Math.abs(a) * .1, z = -.32 + Math.cos(a) * .42;
    g.add(ball(.08, mat(cols[i % 5], { shininess: 20 }), x, y, z, 1, 1, .6)); g.add(ball(.032, mid, x, y, z + .04)); }
});
reg('topi-koboi', g => {
  const h = new TH.Group(), b = mat(0x8a5a2b, { shininess: 25 }); h.position.set(0, .5, -.3); h.rotation.x = -.15;
  const brim = mesh(new TH.CylinderGeometry(.66, .66, .03, 40), b); brim.scale.z = .85; h.add(brim);
  h.add(mesh(new TH.CylinderGeometry(.27, .32, .32, 28), b, 0, .17, 0));
  const t = mesh(new TH.TorusGeometry(.31, .02, 8, 28), mat(0x3a2412), 0, .06, 0); t.rotation.x = Math.PI / 2; h.add(t); g.add(h);
});
reg('topi-koki', g => {
  const h = new TH.Group(), w = mat(0xffffff, { shininess: 8 }); h.position.set(0, .5, -.3); h.rotation.x = -.12;
  h.add(mesh(new TH.CylinderGeometry(.3, .28, .2, 28), w, 0, .1, 0));
  [[0, .4, 0, .27], [-.2, .32, 0, .2], [.2, .32, 0, .2], [0, .32, -.2, .2], [0, .32, .2, .2]].forEach(([x, y, z, r]) => h.add(ball(r, w, x, y, z)));
  g.add(h);
});
reg('bando-bintang', g => {
  const gm = mat(0xffd23c, { shininess: 120, specular: 0xffffff }); g.userData.st = [];
  g.add(mesh(new TH.TorusGeometry(.52, .022, 8, 40, Math.PI), gm, 0, .1, -.32));
  [-1, 1].forEach(s => { const x = s * .27, y = .1 + Math.sqrt(.52 * .52 - x * x) + .02, st = new TH.Group(); st.position.set(x, y + .13, -.32);
    st.add(bar([0, -.13, 0], [0, 0, 0], .008, gm)); const sm = mesh(extr(starShape(.11, .05), .03), gm, 0, .02, -.015); st.add(sm); g.add(st); g.userData.st.push(st); });
}, (g, t) => g.userData.st.forEach((s, k) => { s.rotation.z = Math.sin(t * 3 + k * 2) * .18; }));
reg('kacamata-nerd', g => {
  const fm = mat(0x1d1a2f, { shininess: 80 }), ln = mat(0xcfe8ff, { transparent: true, opacity: .15, side: TH.DoubleSide });
  [-1, 1].forEach(s => { const x = s * .235; g.add(mesh(new TH.PlaneGeometry(.36, .28), ln, x, 0, .08));
    [[0, .15, .4, .03], [0, -.15, .4, .03], [-.19, 0, .03, .3], [.19, 0, .03, .3]].forEach(([dx, dy, w, h]) => g.add(mesh(new TH.BoxGeometry(w, h, .03), fm, x + dx, dy, .08))); });
  g.add(bar([-.05, .06, .08], [.05, .06, .08], .016, fm)); arms(g, fm, .04, .014);
});
reg('unicorn', g => {
  const w = mat(0xfff4fb, { shininess: 90 }), c = mat(0xffd9ec), horn = new TH.Group(); horn.position.set(0, .66, -.08); horn.rotation.x = .22;
  horn.add(mesh(new TH.ConeGeometry(.085, .5, 20), w, 0, .25, 0));
  [.1, .2, .3, .4].forEach(y => { const r = mesh(new TH.TorusGeometry(.085 * (1 - y / .5) + .004, .01, 6, 16), mat(0xffc13a), 0, y, 0); r.rotation.x = Math.PI / 2; horn.add(r); });
  g.add(horn); [-1, 1].forEach(s => { const e = mesh(new TH.ConeGeometry(.08, .22, 14), c, s * .3, .55, -.15); e.rotation.z = -s * .3; g.add(e); });
  [-1, 1].forEach(s => g.add(ball(.05, mat(0xff9ecb), s * .33, -.12, .2, 1.3, .8, .4)));
});

/* ============ filter 3D — bagian 3 (sisanya) ============ */
const bas = (c, o) => new TH.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
const heartGeo = k => { const sh = new TH.Shape(); sh.moveTo(0, -.17); sh.bezierCurveTo(-.3, .02, -.17, .22, 0, .1); sh.bezierCurveTo(.17, .22, .3, .02, 0, -.17); const e = extr(sh, .04); e.translate(0, 0, -.02); e.scale(k, k, k); return e; };
const maskGeo = (rx, ry) => { const sh = new TH.Shape(); sh.moveTo(-.5, .08); sh.bezierCurveTo(-.4, .22, -.12, .2, 0, .12); sh.bezierCurveTo(.12, .2, .4, .22, .5, .08); sh.bezierCurveTo(.5, -.1, .3, -.2, .12, -.14); sh.bezierCurveTo(.06, -.1, -.06, -.1, -.12, -.14); sh.bezierCurveTo(-.3, -.2, -.5, -.1, -.5, .08);
  [-1, 1].forEach(s => { const h = new TH.Path(); h.absellipse(s * .235, 0, rx, ry, 0, Math.PI * 2, true); sh.holes.push(h); }); return new TH.ExtrudeGeometry(sh, { depth: .025, bevelEnabled: false }); };
const orbit = (n, mk) => g => { g.userData.it = []; for (let k = 0; k < n; k++) { const o = mk(k); g.add(o); g.userData.it.push(o); } };

reg('mata-kartun', g => [-1, 1].forEach(s => { g.add(ball(.15, mat(0xffffff, { shininess: 90 }), s * .235, 0, .06, 1, 1.15, .5)); g.add(ball(.075, mat(0x14121f, { shininess: 120 }), s * .235 + s * .01, -.01, .14, 1, 1.1, .5)); g.add(ball(.025, bas(0xffffff), s * .235 - .02, .035, .19)); }));
reg('visor-neon', g => {
  const v = mesh(new TH.CylinderGeometry(.6, .6, .2, 40, 1, true, -.95, 1.9), bas(0x22e6ff, { transparent: true, opacity: .5, side: TH.DoubleSide }), 0, 0, -.5); g.add(v);
  [-.1, .1].forEach(y => g.add(mesh(new TH.CylinderGeometry(.605, .605, .014, 40, 1, true, -.95, 1.9), bas(0xff2bd6, { side: TH.DoubleSide }), 0, y, -.5)));
});
reg('kacamata-3d', g => {
  const fm = mat(0xf4f1ea, { shininess: 10 });
  [[-1, 0xff2d3a], [1, 0x23d5ff]].forEach(([s, c]) => { const x = s * .235; g.add(mesh(new TH.PlaneGeometry(.36, .28), bas(c, { transparent: true, opacity: .6, side: TH.DoubleSide }), x, 0, .08));
    [[0, .15, .42, .05], [0, -.15, .42, .05], [-.2, 0, .05, .3], [.2, 0, .05, .3]].forEach(([dx, dy, w, h]) => g.add(mesh(new TH.BoxGeometry(w, h, .03), fm, x + dx, dy, .08))); });
  g.add(bar([-.05, .06, .08], [.05, .06, .08], .02, fm)); arms(g, fm, .04, .018);
});
reg('rudolph', g => {
  const m = mat(0x7a4a22, { shininess: 15 });
  [-1, 1].forEach(s => { g.add(bar([s * .22, .55, -.15], [s * .4, .92, -.22], .024, m)); g.add(bar([s * .3, .72, -.18], [s * .12, .85, -.2], .02, m)); g.add(bar([s * .36, .84, -.2], [s * .54, .94, -.2], .02, m)); });
  g.add(ball(.085, mat(0xff2020, { shininess: 150, specular: 0xffffff, emissive: 0x550000 }), 0, -.17, .26));
});
reg('beruang', g => {
  const b = mat(0x8a5a35, { shininess: 15 }), l = mat(0xd9b48a, { shininess: 10 });
  [-1, 1].forEach(s => { g.add(ball(.14, b, s * .38, .5, -.2, 1, 1, .6)); g.add(ball(.08, l, s * .38, .5, -.15, 1, 1, .4)); });
  g.add(ball(.15, l, 0, -.3, .13, 1.2, .85, .6)); g.add(ball(.06, mat(0x1d1a2f), 0, -.2, .28, 1.2, .8, .8));
});
reg('panda', g => {
  const k = mat(0x16141f, { shininess: 30 });
  [-1, 1].forEach(s => { g.add(ball(.14, k, s * .38, .5, -.2, 1, 1, .6)); const p = ball(.15, k, s * .235, -.01, .02, 1, 1.25, .3); p.rotation.z = s * .35; g.add(p); });
  g.add(ball(.06, k, 0, -.2, .27, 1.3, .8, .8));
});
reg('baret', g => {
  const h = new TH.Group(); h.position.set(.1, .5, -.3); h.rotation.set(-.2, 0, -.22);
  h.add(ball(.42, mat(0xc4243b, { shininess: 15 }), 0, .1, 0, 1, .35, 1)); h.add(ball(.03, mat(0x7a1020), 0, .26, 0)); g.add(h);
});
reg('bunga-telinga', g => {
  const f = new TH.Group(); f.position.set(.46, .2, -.05); const cols = [0xff6fa8, 0xff8fbd];
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; f.add(ball(.08, mat(cols[i % 2], { shininess: 30 }), Math.cos(a) * .1, Math.sin(a) * .1, 0, 1, 1, .5)); }
  f.add(ball(.05, mat(0xffd23c), 0, 0, .03)); f.rotation.y = .5; g.add(f);
});
reg('blush', g => [-1, 1].forEach(s => g.add(ball(.1, bas(0xff6f93, { transparent: true, opacity: .5 }), s * .31, -.2, .02, 1.2, .6, .3))));
reg('badut', g => {
  const c = [0xff3d6e, 0xffd23c, 0x3dc8ff];
  [-1, 1].forEach(s => [0, 1, 2].forEach(i => g.add(ball(.13, mat(c[(i + (s > 0 ? 1 : 0)) % 3], { shininess: 20 }), s * (.52 + i * .06), .32 - i * .2, -.2 - i * .03))));
  g.add(ball(.1, mat(0xff2020, { shininess: 150, specular: 0xffffff }), 0, -.17, .26));
  const sm = mesh(new TH.TorusGeometry(.17, .02, 8, 24, Math.PI), bas(0xd01a3a), 0, -.3, .05); sm.rotation.z = Math.PI; g.add(sm);
});
reg('bajak-laut', g => {
  const k = mat(0x14121f, { shininess: 40 }); g.add(ball(.16, k, -.235, -.01, .09, 1, .9, .35)); g.add(bar([-.39, .02, .0], [.2, .22, -.2], .012, k)); g.add(bar([-.07, -.02, .0], [-.5, .15, -.4], .012, k));
  const e = mesh(new TH.TorusGeometry(.04, .01, 8, 16), mat(0xffc93a, { shininess: 130, specular: 0xffffff }), .5, -.22, -.15); e.rotation.y = Math.PI / 2; g.add(e);
});
reg('bintang-pipi', g => { const m = mat(0xffd23c, { shininess: 120, specular: 0xffffff }); [-1, 1].forEach(s => { const a = mesh(extr(starShape(.075, .035), .02), m, s * .33, -.2, .02); a.rotation.z = s * .3; g.add(a); const b = mesh(extr(starShape(.04, .018), .02), m, s * .4, -.1, .0); g.add(b); }); });
reg('topeng-pesta', g => {
  g.add(mesh(maskGeo(.13, .085), mat(0x7a2cff, { shininess: 90, specular: 0xffffff }), 0, 0, .06));
  [-1, 1].forEach(s => { const t = mesh(new TH.TorusGeometry(.135, .01, 6, 24), mat(0xffc93a, { shininess: 130 }), s * .235, 0, .085); t.scale.y = .66; g.add(t); });
  g.add(mesh(extr(starShape(.06, .027), .02), mat(0xffc93a, { shininess: 130 }), 0, .14, .07));
});
reg('topeng-pahlawan', g => {
  g.add(mesh(maskGeo(.1, .045), mat(0xd6202e, { shininess: 80, specular: 0xffffff }), 0, 0, .06));
  [-1, 1].forEach(s => { const l = ball(.1, bas(0xffffff), s * .235, 0, .075, 1, .45, .1); l.rotation.z = s * .25; g.add(l); });
});
reg('jenggot', g => { const m = mat(0x4a2e1c, { shininess: 6 }); g.add(ball(1, m, 0, -.52, .02, .38, .3, .28)); g.add(ball(1, m, 0, -.3, .15, .2, .04, .05)); [-1, 1].forEach(s => g.add(ball(1, m, s * .3, -.34, .0, .12, .3, .2))); });
reg('mata-bintang', g => { g.userData.s = [-1, 1].map(s => { const o = mesh(extr(starShape(.17, .075), .03), mat(0xffd23c, { shininess: 120, specular: 0xffffff }), s * .235, 0, .1); g.add(o); return o; }); },
  (g, t) => g.userData.s.forEach((o, k) => { o.rotation.z = Math.sin(t * 2) * .25; o.scale.setScalar(1 + Math.sin(t * 6 + k) * .1); }));
reg('pelangi', g => { g.userData.r = new TH.Group(); g.userData.r.position.set(0, .5, -.25);
  [0xff3d3d, 0xff9f2e, 0xffe14a, 0x4ad66d, 0x3dc8ff, 0x8f5bff].forEach((c, i) => g.userData.r.add(mesh(new TH.TorusGeometry(.62 - i * .045, .026, 8, 40, Math.PI), bas(c))));
  g.add(g.userData.r); }, (g, t) => { g.userData.r.position.y = .5 + Math.sin(t * 2) * .02; });
reg('cinta', orbit(5, k => { const o = new TH.Mesh(heartGeo(.4 + (k % 2) * .15), mat([0xff3d6e, 0xff8fb8][k % 2], { shininess: 120, specular: 0xffffff })); o.renderOrder = 1; return o; }),
  (g, t) => g.userData.it.forEach((o, k) => { const a = t * 1.1 + k * Math.PI * 2 / 5; o.position.set(Math.cos(a) * .6, .78 + Math.sin(t * 3 + k) * .05, -.3 + Math.sin(a) * .45); o.rotation.y = a * .5; }));
reg('salju-kilau', orbit(18, k => { const o = new TH.Mesh(extr(starShape(.035 + (k % 3) * .012, .012), .01), bas(0xffffff)); o.renderOrder = 1; o.userData.a = k * 2.4; return o; }),
  (g, t) => g.userData.it.forEach((o, k) => { const a = o.userData.a, f = (t * .22 + k * .137) % 1; o.position.set(Math.cos(a) * (.55 + (k % 4) * .06), .95 - f * 1.7, -.3 + Math.sin(a) * .42); o.rotation.z = t * 2 + k; }));
reg('kupu-kupu', orbit(6, k => { const c = [0xff6fb0, 0x5cc8ff, 0xffb830][k % 3], b = new TH.Group(); b.userData.w = [-1, 1].map(s => { const w = new TH.Group(); w.add(ball(.09, mat(c, { shininess: 30 }), s * .09, .02, 0, 1, .8, .12)); w.add(ball(.06, mat(c, { shininess: 30 }), s * .07, -.06, 0, 1, .8, .12)); w.userData.s = s; b.add(w); return w; }); b.add(ball(.012, mat(0x222222), 0, 0, 0, 1, 4, 1)); return b; }),
  (g, t) => g.userData.it.forEach((b, k) => { const a = t * .8 + k * Math.PI / 3; b.position.set(Math.cos(a) * .65, .3 + (k % 2) * .2 + Math.sin(t * 2 + k) * .08, -.3 + Math.sin(a) * .45); b.rotation.y = -a + Math.PI / 2; b.userData.w.forEach(w => { w.rotation.y = w.userData.s * (.25 + Math.abs(Math.sin(t * 10 + k)) * .9); }); }));
})(window.FS);
