/* FrameSAP.id — Filter wajah (25 filter buatan sendiri, gambar lewat canvas) */
(function(FS){
'use strict';
const { $, $$ } = FS;
const TAU = Math.PI * 2, INK = '#1d1a2f', SOFT = 'rgba(38,26,52,.5)';
const sk = (st, lw) => (st === INK ? SOFT : st);
const sw = (st, lw, d) => (st === INK ? (lw || d) * .7 : (lw || d));

/* ============ primitif gambar (satuan: 1 = lebar wajah) ============ */
function ell(c, x, y, rx, ry, fill, stroke, lw, rot = 0){
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.lineWidth = sw(stroke, lw, .012); c.strokeStyle = sk(stroke); c.stroke(); }
}
function poly(c, pts, fill, stroke, lw){
  c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.lineWidth = sw(stroke, lw, .012); c.lineJoin = 'round'; c.strokeStyle = sk(stroke); c.stroke(); }
}
function starPath(c, x, y, R, r, n = 5, rot = -Math.PI / 2){
  c.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, d = i % 2 ? r : R; i ? c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) : c.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
  c.closePath();
}
function star(c, x, y, R, fill, stroke, lw, rot){ starPath(c, x, y, R, R * .45, 5, rot); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.lineWidth = sw(stroke, lw, .01); c.lineJoin = 'round'; c.strokeStyle = sk(stroke); c.stroke(); } }
function sparkle(c, x, y, R, fill){ starPath(c, x, y, R, R * .2, 4, 0); c.fillStyle = fill; c.fill(); }
function heart(c, x, y, s, fill, stroke, lw){
  c.beginPath(); c.moveTo(x, y + s * .9);
  c.bezierCurveTo(x - s * 1.4, y + s * .1, x - s * .7, y - s * .95, x, y - s * .35);
  c.bezierCurveTo(x + s * .7, y - s * .95, x + s * 1.4, y + s * .1, x, y + s * .9); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.lineWidth = sw(stroke, lw, .01); c.lineJoin = 'round'; c.strokeStyle = sk(stroke); c.stroke(); }
}
function flower(c, x, y, r, petal, mid, n = 5, rot = 0){
  for (let i = 0; i < n; i++) { const a = rot + i * TAU / n; ell(c, x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .5, r * .36, petal, INK, .006, a); }
  ell(c, x, y, r * .36, r * .36, mid, INK, .006);
}
function line(c, pts, col, lw){ c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }
function rrect(c, x, y, w, h, r){ c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
const lerp = (a, b, t) => a + (b - a) * t;

/* ============ 25 filter ============
   c  = canvas 2D, sudah di-translate ke tengah mata, diputar mengikuti kepala,
        dan di-scale sehingga 1 satuan = lebar wajah
   a  = titik penting: L,R (mata), N (hidung), M (mulut), F (dahi atas), C (dagu), CL,CR (pipi), mo (mulut terbuka 0..1)
   t  = detik */
const FILTERS = [
 { id:'kacamata-bulat', name:'Kacamata bulat', ico:'👓', draw(c, a){
   [a.L, a.R].forEach(e => { ell(c, e.x, e.y, .17, .17, 'rgba(255,255,255,.14)', '#c9972b', .026); c.beginPath(); c.arc(e.x, e.y, .12, Math.PI * 1.15, Math.PI * 1.6); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = .014; c.lineCap = 'round'; c.stroke(); });
   line(c, [[a.L.x + .17, a.L.y - .01], [a.R.x - .17, a.R.y - .01]], '#c9972b', .024);
   line(c, [[a.L.x - .17, a.L.y], [a.L.x - .3, a.L.y + .03]], '#c9972b', .02); line(c, [[a.R.x + .17, a.R.y], [a.R.x + .3, a.R.y + .03]], '#c9972b', .02);
 }},
 { id:'kacamata-hitam', name:'Kacamata hitam', ico:'🕶️', draw(c, a){
   [a.L, a.R].forEach(e => { const g = c.createLinearGradient(0, e.y - .12, 0, e.y + .14); g.addColorStop(0, '#2b2740'); g.addColorStop(1, '#0c0b16'); rrect(c, e.x - .21, e.y - .12, .42, .25, .09); c.fillStyle = g; c.fill(); c.lineWidth = .014; c.strokeStyle = SOFT; c.stroke();
     line(c, [[e.x - .13, e.y - .06], [e.x - .02, e.y - .08]], 'rgba(255,255,255,.55)', .016); });
   line(c, [[a.L.x + .21, a.L.y - .06], [a.R.x - .21, a.R.y - .06]], INK, .03);
   line(c, [[a.L.x - .21, a.L.y - .06], [a.L.x - .34, a.L.y - .03]], INK, .025); line(c, [[a.R.x + .21, a.R.y - .06], [a.R.x + .34, a.R.y - .03]], INK, .025);
 }},
 { id:'telinga-kucing', name:'Telinga kucing', ico:'🐱', draw(c, a){
   [-1, 1].forEach(s => { poly(c, [[s * .44, a.F.y + .2], [s * .38, a.F.y - .28], [s * .09, a.F.y + .04]], '#3b3650', INK, .014); poly(c, [[s * .38, a.F.y + .1], [s * .35, a.F.y - .16], [s * .17, a.F.y + .03]], '#ff9ec0'); });
   poly(c, [[-.045, a.N.y - .02], [.045, a.N.y - .02], [0, a.N.y + .035]], '#ff7fae', INK, .008);
   [-1, 1].forEach(s => [-.03, .02, .07].forEach(dy => line(c, [[s * .16, a.N.y + .04 + dy * .4], [s * .46, a.N.y + dy * 1.6 - .02]], 'rgba(255,255,255,.95)', .008)));
 }},
 { id:'telinga-anjing', name:'Anjing lucu', ico:'🐶', draw(c, a, t){
   [-1, 1].forEach(s => { ell(c, s * .5, a.F.y + .22, .13, .3, '#a8693a', INK, .014, s * .22); ell(c, s * .5, a.F.y + .24, .07, .2, '#7a4524', null, 0, s * .22); });
   ell(c, 0, a.N.y + .005, .075, .055, '#1d1a2f'); ell(c, -.02, a.N.y - .015, .02, .012, 'rgba(255,255,255,.7)');
   if (a.mo > .25) { const l = .05 + a.mo * .22 + Math.sin(t * 9) * .012; c.beginPath(); c.ellipse(0, a.M.y + .03 + l * .4, .075, l, 0, 0, TAU); c.fillStyle = '#ff6f9a'; c.fill(); c.lineWidth = .01; c.strokeStyle = SOFT; c.stroke(); line(c, [[0, a.M.y + .06], [0, a.M.y + .03 + l * .9]], '#d94a78', .008); }
 }},
 { id:'mahkota-bunga', name:'Mahkota bunga', ico:'🌸', draw(c, a){
   const cols = ['#ff8fb8', '#fff3a6', '#c8a8ff', '#ffffff', '#ffb27a'];
   for (let i = 0; i < 11; i++) { const u = i / 10, ang = Math.PI * (1.08 + u * .84), x = Math.cos(ang) * .58, y = a.F.y + .32 + Math.sin(ang) * .34;
     ell(c, x + .03, y + .045, .05, .025, '#58b368', INK, .005, .6);
     flower(c, x, y, i % 3 === 0 ? .1 : .075, cols[i % 5], i % 2 ? '#ffc93c' : '#ff6b9a', 5, i); }
 }},
 { id:'mahkota-emas', name:'Mahkota emas', ico:'👑', draw(c, a, t){
   const y = a.F.y + .06, g = c.createLinearGradient(0, y - .35, 0, y); g.addColorStop(0, '#ffe27a'); g.addColorStop(1, '#e0a521');
   poly(c, [[-.3, y], [-.34, y - .32], [-.17, y - .17], [0, y - .4], [.17, y - .17], [.34, y - .32], [.3, y]], g, INK, .016);
   rrect(c, -.31, y - .05, .62, .07, .02); c.fillStyle = '#e0a521'; c.fill(); c.lineWidth = .012; c.strokeStyle = SOFT; c.stroke();
   [[-.34, y - .32, '#ff5d8f'], [0, y - .4, '#5cc8ff'], [.34, y - .32, '#ff5d8f']].forEach(p => ell(c, p[0], p[1], .035, .035, p[2], INK, .008));
   sparkle(c, .22 + Math.sin(t * 3) * .03, y - .28, .05 + Math.sin(t * 5) * .015, '#fff');
 }},
 { id:'kumis', name:'Kumis', ico:'🥸', draw(c, a){
   const y = lerp(a.N.y, a.M.y, .55);
   [-1, 1].forEach(s => { c.beginPath(); c.moveTo(0, y - .005); c.bezierCurveTo(s * .08, y - .07, s * .22, y - .03, s * .3, y - .1); c.bezierCurveTo(s * .36, y - .04, s * .28, y + .08, s * .14, y + .06); c.bezierCurveTo(s * .08, y + .05, s * .03, y + .04, 0, y + .035); c.closePath(); c.fillStyle = '#2a1d17'; c.fill(); });
 }},
 { id:'blush', name:'Pipi merona', ico:'😊', draw(c, a, t){
   [-1, 1].forEach(s => { const x = s * .3, y = lerp(a.L.y, a.M.y, .62), g = c.createRadialGradient(x, y, 0, x, y, .19); g.addColorStop(0, 'rgba(255,92,140,.65)'); g.addColorStop(1, 'rgba(255,92,140,0)'); ell(c, x, y, .19, .13, g);
     [0, 1, 2].forEach(k => line(c, [[x - .06 + k * .05, y + .02], [x - .03 + k * .05, y - .03]], 'rgba(255,255,255,.7)', .008)); });
   [[-.42, -.2], [.4, -.26], [.46, .1], [-.46, .06]].forEach((p, i) => sparkle(c, p[0], p[1], .035 + Math.abs(Math.sin(t * 3 + i)) * .03, '#fff'));
   ell(c, 0, a.N.y, .035, .025, 'rgba(255,110,150,.6)');
 }},
 { id:'topi-pesta', name:'Topi pesta', ico:'🥳', draw(c, a, t){
   c.save(); c.translate(.12, a.F.y + .03); c.rotate(.2);
   poly(c, [[-.22, 0], [.22, 0], [0, -.62]], '#ff5d8f', INK, .016);
   c.save(); c.clip(); [[-.1, -.1], [.1, -.22], [-.06, -.36], [.06, -.5]].forEach((p, i) => { ell(c, p[0], p[1], .035, .035, i % 2 ? '#ffe56b' : '#7ad7ff'); }); c.restore();
   for (let i = 0; i < 8; i++) line(c, [[0, -.62], [Math.cos(i * .8 + t * 2) * .09, -.62 + Math.sin(i * .8 + t * 2) * .09]], '#ffe56b', .014);
   ell(c, 0, -.62, .04, .04, '#ffe56b', INK, .008); c.restore();
   line(c, [[-.11, a.F.y + .04], [-.36, a.C.y - .08]], 'rgba(29,26,47,.5)', .006);
 }},
 { id:'bando-bintang', name:'Bando bintang', ico:'⭐', draw(c, a, t){
   c.beginPath(); c.arc(0, a.F.y + .52, .62, Math.PI * 1.17, Math.PI * 1.83); c.strokeStyle = '#d6d2e8'; c.lineWidth = .03; c.lineCap = 'round'; c.stroke();
   [-1, 1].forEach((s, i) => { const x0 = s * .17, y0 = a.F.y - .06, sw = Math.sin(t * 3 + i * 2) * .04; line(c, [[x0, y0], [x0 + s * .06 + sw, y0 - .14], [x0 + s * .02 + sw * 1.5, y0 - .27]], '#d6d2e8', .012); star(c, x0 + s * .02 + sw * 1.6, y0 - .32, .085, '#ffd23c', INK, .01, sw * 4); });
 }},
 { id:'kuping-kelinci', name:'Kuping kelinci', ico:'🐰', draw(c, a, t){
   [-1, 1].forEach((s, i) => { c.save(); c.translate(s * .2, a.F.y + .08); c.rotate(s * .16 + Math.sin(t * 2 + i) * .05); ell(c, 0, -.3, .11, .33, '#fff', INK, .014); ell(c, 0, -.28, .06, .26, '#ffb6cf'); c.restore(); });
   ell(c, 0, a.N.y + .005, .03, .022, '#ff8fb0', INK, .006);
 }},
 { id:'badut', name:'Badut', ico:'🤡', draw(c, a){
   ell(c, 0, a.N.y + .005, .075, .075, '#ff2f4f', INK, .01); ell(c, -.025, a.N.y - .02, .02, .02, 'rgba(255,255,255,.7)');
   [-1, 1].forEach(s => { ell(c, s * .3, a.L.y + .17, .065, .065, 'rgba(255,47,79,.8)'); c.beginPath(); c.arc(s * .22, a.L.y - .15, .17, Math.PI * 1.15, Math.PI * 1.85); c.strokeStyle = '#3b6bff'; c.lineWidth = .04; c.lineCap = 'round'; c.stroke(); star(c, s * .22, a.L.y + .13, .05, '#ffe24a', INK, .006); });
   c.beginPath(); c.arc(0, a.M.y - .06, .2, .2, Math.PI - .2); c.strokeStyle = '#ff2f4f'; c.lineWidth = .035; c.lineCap = 'round'; c.stroke();
 }},
 { id:'kacamata-hati', name:'Kacamata hati', ico:'😍', draw(c, a, t){
   const p = 1 + Math.sin(t * 5) * .03;
   [a.L, a.R].forEach(e => { heart(c, e.x, e.y - .01, .17 * p, 'rgba(255,70,130,.55)', '#d41f66', .02); c.save(); c.translate(e.x - .08, e.y - .09); ell(c, 0, 0, .03, .017, 'rgba(255,255,255,.8)', null, 0, -.7); c.restore(); });
   line(c, [[a.L.x + .17, a.L.y - .06], [a.R.x - .17, a.R.y - .06]], '#d41f66', .02);
   line(c, [[a.L.x - .21, a.L.y - .02], [a.L.x - .32, a.L.y + .01]], '#d41f66', .018); line(c, [[a.R.x + .21, a.R.y - .02], [a.R.x + .32, a.R.y + .01]], '#d41f66', .018);
 }},
 { id:'halo', name:'Halo malaikat', ico:'😇', draw(c, a, t){
   const y = a.F.y - .1 + Math.sin(t * 2.4) * .02; c.save(); c.shadowColor = 'rgba(255,230,120,.9)'; c.shadowBlur = .09 * c.getTransform().a;
   ell(c, 0, y, .3, .08, null, '#ffd84a', .045); ell(c, 0, y, .3, .08, null, '#fff3a0', .014); c.restore();
   [[-.36, y - .1], [.36, y - .05], [.1, y - .17]].forEach((p, i) => sparkle(c, p[0], p[1], .03 + Math.abs(Math.sin(t * 4 + i * 2)) * .035, '#fff6b0'));
 }},
 { id:'tanduk-setan', name:'Tanduk setan', ico:'😈', draw(c, a){
   [-1, 1].forEach(s => { c.beginPath(); c.moveTo(s * .14, a.F.y + .14); c.bezierCurveTo(s * .3, a.F.y + .06, s * .26, a.F.y - .14, s * .4, a.F.y - .3); c.bezierCurveTo(s * .46, a.F.y - .1, s * .5, a.F.y + .08, s * .36, a.F.y + .2); c.closePath(); c.fillStyle = '#e4202f'; c.fill(); c.lineWidth = .014; c.strokeStyle = SOFT; c.lineJoin = 'round'; c.stroke(); line(c, [[s * .24, a.F.y + .08], [s * .33, a.F.y - .1]], 'rgba(255,255,255,.35)', .012); });
 }},
 { id:'topi-koboi', name:'Topi koboi', ico:'🤠', draw(c, a){
   const y = a.F.y + .06;
   c.beginPath(); c.moveTo(-.3, y - .02); c.bezierCurveTo(-.32, y - .38, -.12, y - .42, -.08, y - .3); c.quadraticCurveTo(0, y - .24, .08, y - .3); c.bezierCurveTo(.12, y - .42, .32, y - .38, .3, y - .02); c.closePath(); c.fillStyle = '#9a5d2f'; c.fill(); c.lineWidth = .016; c.strokeStyle = SOFT; c.stroke();
   rrect(c, -.3, y - .12, .6, .07, .02); c.fillStyle = '#3d2412'; c.fill();
   c.beginPath(); c.moveTo(-.7, y - .08); c.quadraticCurveTo(-.5, y + .1, 0, y + .06); c.quadraticCurveTo(.5, y + .1, .7, y - .08); c.quadraticCurveTo(.58, y - .0, .3, y - .03); c.lineTo(-.3, y - .03); c.quadraticCurveTo(-.58, y - .0, -.7, y - .08); c.closePath(); c.fillStyle = '#b8743c'; c.fill(); c.stroke();
   star(c, 0, y - .085, .04, '#ffd23c', INK, .005);
 }},
 { id:'pelangi', name:'Pelangi', ico:'🌈', draw(c, a, t){
   const cols = ['#ff4d4d', '#ff9d3d', '#ffe24a', '#58d36f', '#4aa8ff', '#9a6bff'], cy = a.F.y + .2;
   cols.forEach((col, i) => { c.beginPath(); c.arc(0, cy, .66 - i * .045, Math.PI * 1.07, Math.PI * 1.93); c.strokeStyle = col; c.lineWidth = .05; c.lineCap = 'butt'; c.stroke(); });
   [-1, 1].forEach(s => { const x = s * .6, y = cy - .06; [[0, 0, .085], [s * .08, .02, .07], [s * -.07, .03, .06]].forEach(p => ell(c, x + p[0], y + p[1], p[2], p[2] * .8, '#fff')); });
   sparkle(c, .1 + Math.sin(t * 3) * .05, cy - .62, .05, '#fff');
 }},
 { id:'mata-kartun', name:'Mata kartun', ico:'👀', draw(c, a, t){
   [a.L, a.R].forEach((e, i) => { ell(c, e.x, e.y, .155, .155, '#fff', INK, .018); const px = Math.sin(t * 2.3 + i) * .05, py = Math.cos(t * 1.7 + i) * .045; ell(c, e.x + px, e.y + py, .07, .07, INK); ell(c, e.x + px - .02, e.y + py - .025, .02, .02, '#fff'); });
 }},
 { id:'topi-santa', name:'Topi Santa', ico:'🎅', draw(c, a, t){
   const y = a.F.y + .1; c.beginPath(); c.moveTo(-.34, y); c.bezierCurveTo(-.34, y - .36, -.04, y - .5, .24, y - .34); c.quadraticCurveTo(.44, y - .26, .44, y - .08); c.lineTo(.34, y); c.closePath(); c.fillStyle = '#e12b38'; c.fill(); c.lineWidth = .016; c.strokeStyle = SOFT; c.lineJoin = 'round'; c.stroke();
   ell(c, .44, y - .06 + Math.sin(t * 3) * .01, .075, .075, '#fff', INK, .01);
   rrect(c, -.38, y - .06, .76, .12, .06); c.fillStyle = '#fff'; c.fill(); c.stroke();
 }},
 { id:'bajak-laut', name:'Bajak laut', ico:'🏴‍☠️', draw(c, a){
   const y = a.F.y + .1;
   c.beginPath(); c.moveTo(-.38, y + .03); c.quadraticCurveTo(0, y - .26, .38, y + .03); c.lineTo(.38, y - .02 + .08); c.quadraticCurveTo(0, y - .14, -.38, y + .11); c.closePath(); c.fillStyle = '#d82b3a'; c.fill(); c.lineWidth = .014; c.strokeStyle = SOFT; c.stroke();
   [[-.2, y - .02], [0, y - .07], [.2, y - .02]].forEach(p => ell(c, p[0], p[1], .02, .02, '#fff'));
   poly(c, [[.34, y + .06], [.52, y + .2], [.46, y + .26], [.3, y + .12]], '#d82b3a', INK, .01);
   line(c, [[a.R.x + .2, a.R.y - .17], [a.L.x - .17, a.L.y - .3 + .27]], '#2b2740', .02);
   ell(c, a.R.x, a.R.y, .15, .13, '#14122a', '#4a4668', .012, -.2);
   line(c, [[a.L.x - .06, a.L.y + .1], [a.L.x + .06, a.L.y + .24]], '#e4202f', .018); line(c, [[a.L.x - .02, a.L.y + .15], [a.L.x + .0, a.L.y + .21]], '#fff', .008);
 }},
 { id:'bintang-pipi', name:'Bintang pipi', ico:'✨', draw(c, a, t){
   [-1, 1].forEach((s, i) => { const x = s * .27, y = a.L.y + .2; star(c, x, y, .07, '#ffd84a', '#c68c00', .006, t * .6 * s); star(c, x + s * .1, y + .06, .04, '#ff7fb0', null, 0, -t * s); star(c, x - s * .03, y + .1, .03, '#8be0ff', null, 0, t);
     sparkle(c, x + s * .13, y - .08, .03 + Math.abs(Math.sin(t * 4 + i)) * .025, '#fff'); });
   [-.1, 0, .1].forEach(x => ell(c, x, a.L.y - .02, .008, .008, 'rgba(255,255,255,.85)'));
 }},
 { id:'rudolph', name:'Rusa Rudolph', ico:'🦌', draw(c, a, t){
   [-1, 1].forEach(s => { const b = '#8a5a35'; line(c, [[s * .2, a.F.y + .1], [s * .3, a.F.y - .12], [s * .26, a.F.y - .32]], b, .035); line(c, [[s * .3, a.F.y - .12], [s * .46, a.F.y - .2]], b, .028); line(c, [[s * .27, a.F.y - .02], [s * .4, a.F.y + .0]], b, .024); line(c, [[s * .2, a.F.y + .1], [s * .3, a.F.y - .12], [s * .26, a.F.y - .32]], 'rgba(255,255,255,.2)', .01); });
   c.save(); c.shadowColor = 'rgba(255,40,60,.9)'; c.shadowBlur = (.05 + Math.abs(Math.sin(t * 4)) * .08) * c.getTransform().a; ell(c, 0, a.N.y + .005, .08, .08, '#ff2f4f', INK, .01); c.restore(); ell(c, -.025, a.N.y - .02, .022, .022, 'rgba(255,255,255,.75)');
 }},
 { id:'visor-neon', name:'Visor neon', ico:'🤖', draw(c, a, t){
   const y = a.L.y, x0 = a.L.x - .26, x1 = a.R.x + .26, g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, '#19f0ff'); g.addColorStop(.5, '#b44cff'); g.addColorStop(1, '#ff2fa0');
   c.save(); c.shadowColor = '#7a5cff'; c.shadowBlur = .08 * c.getTransform().a; rrect(c, x0, y - .12, x1 - x0, .24, .1); c.fillStyle = 'rgba(16,10,40,.55)'; c.fill(); c.lineWidth = .02; c.strokeStyle = g; c.stroke(); c.restore();
   c.save(); rrect(c, x0, y - .12, x1 - x0, .24, .1); c.clip(); const sx = x0 + ((t * .5) % 1) * (x1 - x0); const sg = c.createLinearGradient(sx - .1, 0, sx + .1, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.55)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = sg; c.fillRect(sx - .1, y - .12, .2, .24);
   for (let k = -2; k <= 2; k++) line(c, [[x0, y + k * .045], [x1, y + k * .045]], 'rgba(120,230,255,.12)', .004); c.restore();
 }},
 { id:'cinta', name:'Cinta melayang', ico:'💕', draw(c, a, t){
   for (let i = 0; i < 9; i++) { const ph = (t * .42 + i / 9) % 1, side = i % 2 ? 1 : -1, x = side * (.42 + .16 * Math.sin(ph * 9 + i)) + Math.sin(i * 7) * .12, y = lerp(a.C.y, a.F.y - .5, ph), s = (.05 + (i % 3) * .018) * (1 - ph * .3);
     c.globalAlpha = Math.min(1, ph * 6) * (1 - Math.pow(ph, 3)); heart(c, x, y, s, ['#ff4f86', '#ff8fb8', '#ff2f62'][i % 3], '#fff', .006); }
   c.globalAlpha = 1;
 }},
 { id:'salju-kilau', name:'Salju & kilau', ico:'❄️', draw(c, a, t){
   for (let i = 0; i < 26; i++) { const sp = .25 + (i % 5) * .06, x = ((Math.sin(i * 12.9) * .5 + .5) * 1.7 - .85) + Math.sin(t * 1.3 + i) * .04, y = ((t * sp + i * .37) % 1.9) - 1 + a.F.y * .5, r = .012 + (i % 4) * .006;
     ell(c, x, y, r, r, 'rgba(255,255,255,.92)'); }
   [[-.5, -.05], [.52, .02], [-.38, .45], [.4, .5], [0, a.F.y - .12], [.3, a.F.y + .02], [-.32, a.F.y + .02]].forEach((p, i) => sparkle(c, p[0], p[1], .02 + Math.abs(Math.sin(t * 3.4 + i * 1.7)) * .05, i % 2 ? '#fff6b0' : '#cfeaff'));
 }},

 { id:'kacamata-nerd', name:'Kacamata nerd', ico:'🤓', draw(c, a){
   [a.L, a.R].forEach(e => { rrect(c, e.x - .2, e.y - .125, .4, .25, .05); c.fillStyle = 'rgba(255,255,255,.12)'; c.fill(); c.lineWidth = .038; c.strokeStyle = '#17141f'; c.stroke(); line(c, [[e.x - .12, e.y - .05], [e.x - .03, e.y - .07]], 'rgba(255,255,255,.6)', .014); });
   line(c, [[a.L.x + .2, a.L.y - .04], [a.R.x - .2, a.R.y - .04]], '#17141f', .04); rrect(c, -.04, a.L.y - .08, .08, .05, .01); c.fillStyle = '#f3efe0'; c.fill();
   line(c, [[a.L.x - .2, a.L.y - .03], [a.L.x - .33, a.L.y]], '#17141f', .03); line(c, [[a.R.x + .2, a.R.y - .03], [a.R.x + .33, a.R.y]], '#17141f', .03);
 }},
 { id:'baret', name:'Baret seniman', ico:'🎨', draw(c, a){
   c.save(); c.translate(-.06, a.F.y + .06); c.rotate(-.14); ell(c, 0, -.08, .43, .17, '#c8283c', INK, .016); ell(c, -.12, -.12, .2, .05, 'rgba(255,255,255,.22)', null, 0, -.2); ell(c, .1, -.26, .03, .03, '#8e1626', INK, .008); rrect(c, -.37, -.03, .74, .06, .03); c.fillStyle = '#8e1626'; c.fill(); c.restore();
 }},
 { id:'headphone', name:'Headphone', ico:'🎧', draw(c, a, t){
   c.beginPath(); c.arc(0, a.F.y + .58, .62, Math.PI * 1.02, Math.PI * 1.98); c.strokeStyle = SOFT; c.lineWidth = .075; c.lineCap = 'round'; c.stroke(); c.strokeStyle = '#ff5d8f'; c.lineWidth = .045; c.stroke();
   [-1, 1].forEach(s => { rrect(c, s * .6 - .09, a.L.y - .14, .18, .34, .08); c.fillStyle = '#ff5d8f'; c.fill(); c.lineWidth = .02; c.strokeStyle = SOFT; c.stroke(); ell(c, s * .6, a.L.y + .03, .045, .1, '#fff', null, 0); });
   const p = Math.abs(Math.sin(t * 5)); [0, 1, 2].forEach(i => { c.globalAlpha = Math.max(0, p - i * .25); c.beginPath(); c.arc(.62, a.L.y - .24 - i * .02, .06 + i * .05, Math.PI * 1.1, Math.PI * 1.9); c.strokeStyle = '#fff'; c.lineWidth = .014; c.stroke(); }); c.globalAlpha = 1;
 }},
 { id:'bunga-telinga', name:'Bunga di telinga', ico:'🌺', draw(c, a, t){
   const x = -.47, y = a.F.y + .36, sw = Math.sin(t * 2) * .01;
   ell(c, x - .09, y + .1, .08, .035, '#58b368', INK, .006, .8); ell(c, x + .08, y + .1, .08, .035, '#58b368', INK, .006, -.2);
   flower(c, x + sw, y, .15, '#ff6f9a', '#ffd23c', 6, .3); flower(c, x + .17, y + .14, .08, '#fff', '#ffb830', 5, .6); flower(c, x - .13, y + .16, .06, '#c8a8ff', '#ffd23c', 5);
 }},
 { id:'penyihir', name:'Topi penyihir', ico:'🧙', draw(c, a, t){
   const y = a.F.y + .08; c.save(); c.translate(0, y); c.beginPath(); c.moveTo(-.34, 0); c.bezierCurveTo(-.3, -.3, -.12, -.5, .12, -.82); c.bezierCurveTo(.3, -.7, .24, -.55, .34, 0); c.closePath(); c.fillStyle = '#3d3aa8'; c.fill(); c.lineWidth = .016; c.strokeStyle = SOFT; c.lineJoin = 'round'; c.stroke();
   rrect(c, -.33, -.1, .66, .08, .02); c.fillStyle = '#ffd23c'; c.fill(); c.stroke(); ell(c, 0, 0, .55, .09, '#2f2c8a', INK, .016);
   star(c, -.08, -.3, .05, '#ffe27a'); star(c, .1, -.45, .035, '#ffe27a'); sparkle(c, .2 + Math.sin(t * 3) * .03, -.6, .04, '#fff'); c.restore();
 }},
 { id:'beruang', name:'Beruang', ico:'🐻', draw(c, a){
   [-1, 1].forEach(s => { ell(c, s * .37, a.F.y + .1, .13, .13, '#8a5a35', INK, .014); ell(c, s * .37, a.F.y + .11, .07, .07, '#e8b98a'); });
   ell(c, 0, a.N.y + .07, .13, .095, '#e8b98a', INK, .01); ell(c, 0, a.N.y + .02, .05, .036, '#2b1d17'); line(c, [[0, a.N.y + .05], [0, a.N.y + .1]], '#2b1d17', .008);
 }},
 { id:'topeng-pesta', name:'Topeng pesta', ico:'🎭', draw(c, a, t){
   c.beginPath(); c.moveTo(-.5, a.L.y - .05); c.quadraticCurveTo(-.3, a.L.y - .24, 0, a.L.y - .12); c.quadraticCurveTo(.3, a.L.y - .24, .5, a.L.y - .05); c.quadraticCurveTo(.46, a.L.y + .2, .24, a.L.y + .2); c.quadraticCurveTo(.1, a.L.y + .2, 0, a.L.y + .08); c.quadraticCurveTo(-.1, a.L.y + .2, -.24, a.L.y + .2); c.quadraticCurveTo(-.46, a.L.y + .2, -.5, a.L.y - .05); c.closePath();
   [a.L, a.R].forEach(e => { c.moveTo(e.x + .13, e.y); c.ellipse(e.x, e.y, .13, .075, e.x < 0 ? .25 : -.25, 0, TAU); });
   const g = c.createLinearGradient(-.5, 0, .5, 0); g.addColorStop(0, '#7a3cff'); g.addColorStop(.5, '#ff4fa8'); g.addColorStop(1, '#7a3cff'); c.fillStyle = g; c.fill('evenodd'); c.lineWidth = .018; c.strokeStyle = '#ffd23c'; c.stroke();
   [[-.4, a.L.y - .08], [.4, a.L.y - .08], [0, a.L.y - .1]].forEach(p => ell(c, p[0], p[1], .02, .02, '#ffd23c'));
   [-1, 0, 1].forEach(i => { c.save(); c.translate(.5, a.L.y - .05); c.rotate(-.9 - i * .4 + Math.sin(t * 2 + i) * .05); ell(c, .2, 0, .22, .045, ['#ff5d8f', '#ffd23c', '#7ad7ff'][i + 1], INK, .006); c.restore(); });
 }},
 { id:'topeng-pahlawan', name:'Topeng pahlawan', ico:'🦸', draw(c, a){
   c.beginPath(); c.moveTo(-.5, a.L.y - .08); c.quadraticCurveTo(-.32, a.L.y - .22, 0, a.L.y - .1); c.quadraticCurveTo(.32, a.L.y - .22, .5, a.L.y - .08); c.lineTo(.56, a.L.y + .04); c.quadraticCurveTo(.36, a.L.y + .2, .1, a.L.y + .16); c.lineTo(0, a.L.y + .1); c.lineTo(-.1, a.L.y + .16); c.quadraticCurveTo(-.36, a.L.y + .2, -.56, a.L.y + .04); c.closePath();
   [a.L, a.R].forEach(e => { c.moveTo(e.x - .14, e.y + .01); c.quadraticCurveTo(e.x, e.y - .1, e.x + .14, e.y + .01); c.quadraticCurveTo(e.x, e.y + .09, e.x - .14, e.y + .01); });
   c.fillStyle = '#1c3d9c'; c.fill('evenodd'); c.lineWidth = .016; c.strokeStyle = SOFT; c.stroke();
   line(c, [[-.4, a.L.y - .1], [-.14, a.L.y - .14]], 'rgba(255,255,255,.35)', .012);
 }},
 { id:'topi-koki', name:'Topi koki', ico:'👨‍🍳', draw(c, a){
   const y = a.F.y + .1; [[-.2, -.22, .17], [0, -.3, .2], [.2, -.22, .17], [-.1, -.4, .14], [.12, -.4, .14]].forEach(p => ell(c, p[0], y + p[1], p[2], p[2], '#fff', INK, .014));
   rrect(c, -.3, y - .15, .6, .2, .03); c.fillStyle = '#fff'; c.fill(); c.lineWidth = .016; c.strokeStyle = SOFT; c.stroke(); line(c, [[-.3, y - .02], [.3, y - .02]], '#d8d4e8', .01);
 }},
 { id:'panda', name:'Panda', ico:'🐼', draw(c, a){
   [-1, 1].forEach(s => { ell(c, s * .36, a.F.y + .1, .13, .13, '#1d1a2f'); ell(c, s * .23, a.L.y + .0, .12, .16, '#1d1a2f', null, 0, s * -.35); });
   [a.L, a.R].forEach(e => ell(c, e.x - .02, e.y - .02, .03, .03, 'rgba(255,255,255,.9)'));
   ell(c, 0, a.N.y + .01, .06, .042, '#1d1a2f'); ell(c, -.02, a.N.y - .005, .015, .01, 'rgba(255,255,255,.6)');
 }},
 { id:'unicorn', name:'Unicorn', ico:'🦄', draw(c, a, t){
   [-1, 1].forEach(s => { poly(c, [[s * .3, a.F.y + .16], [s * .34, a.F.y - .12], [s * .12, a.F.y + .04]], '#fff', INK, .012); poly(c, [[s * .28, a.F.y + .1], [s * .31, a.F.y - .04], [s * .17, a.F.y + .04]], '#ffb6d6'); });
   c.save(); c.translate(0, a.F.y + .12); poly(c, [[-.09, 0], [.09, 0], [0, -.58]], '#fff3b0', INK, .014); c.clip(); [-.12, -.26, -.4].forEach((y, i) => line(c, [[-.12, y + .08], [.12, y - .02]], i % 2 ? '#ff7fb8' : '#8be0ff', .035)); c.restore();
   [[-.42, a.F.y + .28, '#ff9ec8'], [-.3, a.F.y + .34, '#c8a8ff'], [-.5, a.F.y + .38, '#8be0ff']].forEach((p, i) => flower(c, p[0], p[1], .07, p[2], '#ffe56b', 5, i));
   sparkle(c, .16 + Math.sin(t * 3) * .04, a.F.y - .3, .05, '#fff');
 }},
 { id:'kacamata-3d', name:'Kacamata 3D', ico:'🥽', draw(c, a){
   rrect(c, a.L.x - .5 + .26, a.L.y - .15, a.R.x - a.L.x + .74, .3, .03); c.fillStyle = '#f2efe6'; c.fill(); c.lineWidth = .016; c.strokeStyle = SOFT; c.stroke();
   [[a.L, 'rgba(255,60,60,.8)'], [a.R, 'rgba(40,200,255,.8)']].forEach(p => { rrect(c, p[0].x - .15, p[0].y - .09, .3, .18, .03); c.fillStyle = p[1]; c.fill(); c.lineWidth = .012; c.strokeStyle = SOFT; c.stroke(); });
 }},
 { id:'jenggot', name:'Jenggot putih', ico:'🧔', draw(c, a){
   const m = a.M.y, ch = a.C.y;
   c.beginPath(); c.moveTo(-.47, .2); c.bezierCurveTo(-.52, ch - .1, -.3, ch + .38, 0, ch + .4); c.bezierCurveTo(.3, ch + .38, .52, ch - .1, .47, .2); c.bezierCurveTo(.4, m - .06, .22, m - .02, .15, m + .0); c.quadraticCurveTo(.1, m + .1, 0, m + .1); c.quadraticCurveTo(-.1, m + .1, -.15, m + .0); c.bezierCurveTo(-.22, m - .02, -.4, m - .06, -.47, .2); c.closePath();
   c.fillStyle = '#f6f4fa'; c.fill(); c.lineWidth = .014; c.strokeStyle = '#a9a4bd'; c.lineJoin = 'round'; c.stroke();
   [-.24, -.08, .08, .24].forEach((x, i) => line(c, [[x, m + .16], [x + (i % 2 ? .02 : -.02), ch + .22]], '#dcd8ea', .01));
   [-1, 1].forEach(s => { c.beginPath(); c.moveTo(0, lerp(a.N.y, m, .5)); c.bezierCurveTo(s * .1, lerp(a.N.y, m, .5) - .06, s * .22, lerp(a.N.y, m, .5) - .02, s * .26, lerp(a.N.y, m, .5) - .09); c.bezierCurveTo(s * .3, lerp(a.N.y, m, .5) + .02, s * .2, lerp(a.N.y, m, .5) + .1, s * .08, lerp(a.N.y, m, .5) + .07); c.closePath(); c.fillStyle = '#f6f4fa'; c.fill(); c.stroke(); });
 }},
 { id:'mata-bintang', name:'Mata bintang', ico:'🤩', draw(c, a, t){
   [a.L, a.R].forEach((e, i) => { const p = 1 + Math.sin(t * 6 + i) * .08; star(c, e.x, e.y, .17 * p, '#ffd23c', '#c68c00', .012, Math.sin(t * 2) * .2); star(c, e.x, e.y, .07, '#fff6c0'); sparkle(c, e.x + .15, e.y - .16, .04 + Math.abs(Math.sin(t * 4 + i * 2)) * .03, '#fff'); });
 }},
 { id:'kupu-kupu', name:'Kupu-kupu', ico:'🦋', draw(c, a, t){
   for (let i = 0; i < 6; i++) { const an = t * .7 + i * TAU / 6, x = Math.cos(an) * (.62 + .08 * Math.sin(i + t)), y = a.F.y + .25 + Math.sin(an) * .5 * .85 - (i % 2) * .1, fl = Math.abs(Math.sin(t * 9 + i)) * .8 + .2, cols = [['#ff6fb0', '#ffd0e6'], ['#5cc8ff', '#d0f0ff'], ['#ffb830', '#fff0c0']][i % 3], s = .1 + (i % 3) * .02;
     c.save(); c.translate(x, y); c.rotate(Math.cos(an) * .4); [-1, 1].forEach(sd => { c.save(); c.scale(sd * fl, 1); ell(c, s * .55, -s * .3, s * .6, s * .45, cols[0], INK, .006, -.4); ell(c, s * .45, s * .35, s * .42, s * .34, cols[1], INK, .006, .4); c.restore(); }); ell(c, 0, 0, s * .1, s * .55, INK); c.restore(); }
 }},
];
const CATS = { K:'Kacamata', H:'Hewan', T:'Topi', W:'Wajah', E:'Efek' };
const CATMAP = 'kacamata-bulat:K kacamata-hitam:K kacamata-hati:K mata-kartun:K visor-neon:K kacamata-nerd:K kacamata-3d:K telinga-kucing:H telinga-anjing:H kuping-kelinci:H rudolph:H beruang:H panda:H unicorn:H mahkota-bunga:T mahkota-emas:T topi-pesta:T bando-bintang:T tanduk-setan:T topi-koboi:T topi-santa:T baret:T headphone:T bunga-telinga:T penyihir:T topi-koki:T kumis:W blush:W badut:W bajak-laut:W bintang-pipi:W topeng-pesta:W topeng-pahlawan:W jenggot:W mata-bintang:W halo:E pelangi:E cinta:E salju-kilau:E kupu-kupu:E'.split(' ').reduce((o, p) => { const [k, v] = p.split(':'); o[k] = CATS[v]; return o; }, {});
FILTERS.forEach(f => { f.cat = CATMAP[f.id] || 'Efek'; });
FS.FACE_FILTERS = FILTERS;

/* ============ geometri wajah dari 478 titik MediaPipe ============ */
const IX = { eL:[33, 133], eR:[263, 362], nose:1, fore:10, chin:152, mL:61, mR:291, lipU:13, lipD:14, cL:234, cR:454 };
function geometry(lm, W, H, map){
  const P = i => { const p = map(lm[i].x, lm[i].y); return { x: p[0], y: p[1] }; };
  const mid = ids => { const a = P(ids[0]), b = P(ids[1]); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  let e1 = mid(IX.eL), e2 = mid(IX.eR); if (e1.x > e2.x) [e1, e2] = [e2, e1];
  const E = { x: (e1.x + e2.x) / 2, y: (e1.y + e2.y) / 2 }, roll = Math.atan2(e2.y - e1.y, e2.x - e1.x);
  const cl = P(IX.cL), cr = P(IX.cR), u = Math.hypot(cr.x - cl.x, cr.y - cl.y) || 1;
  const cs = Math.cos(-roll), sn = Math.sin(-roll);
  const loc = p => { const dx = p.x - E.x, dy = p.y - E.y; return { x: (dx * cs - dy * sn) / u, y: (dx * sn + dy * cs) / u }; };
  const up = P(IX.lipU), lo = P(IX.lipD), mo = Math.min(1, Math.max(0, (Math.hypot(up.x - lo.x, up.y - lo.y) / u - .02) / .16));
  const mouth = loc({ x: (P(IX.mL).x + P(IX.mR).x) / 2, y: (up.y + lo.y) / 2 });
  const N = loc(P(IX.nose)), Cc = loc(P(IX.chin));
  const yaw = Math.asin(Math.max(-.95, Math.min(.95, N.x / .3))) * .95, pitch = Math.max(-.6, Math.min(.6, (.317 - N.y / (Cc.y || .63)) * 3));
  return { E, roll, u, a: { L: loc(e1), R: loc(e2), N, M: mouth, F: loc(P(IX.fore)), C: Cc, CL: loc(cl), CR: loc(cr), mo, yaw, pitch } };
}
const layer = document.createElement('canvas'), lc = layer.getContext('2d');
const DEPTH = { Kacamata: .28, Wajah: .26, Topi: .06, Hewan: .06, Efek: .14 };
function paintFilter(ctx, f, geo, t){
  if (!f || !f.draw) return;
  const u = geo.u, L = Math.max(64, Math.min(1400, Math.round(u * 3.6)));
  if (layer.width !== L) { layer.width = layer.height = L; } else lc.clearRect(0, 0, L, L);
  const a = geo.a, yaw = a.yaw || 0, pit = a.pitch || 0, z = f.z != null ? f.z : (DEPTH[f.cat] || .14);
  lc.save(); lc.translate(L / 2, L / 2); lc.rotate(geo.roll); lc.scale(u, u);
  // gerak sekunder: topi, telinga dan hiasan kepala ikut bergoyang
  if (geo.sway && (f.cat === 'Topi' || f.cat === 'Hewan')) { lc.translate(0, a.F.y + .1); lc.rotate(geo.sway * .6); lc.translate(0, -(a.F.y + .1) + (geo.bounce || 0) * .5); }
  // putaran kepala (kiri-kanan dan angguk) dibuat dengan perspektif sederhana
  lc.transform(Math.cos(yaw), 0, 0, Math.cos(pit * .8), Math.sin(yaw) * z, -Math.sin(pit) * z * .6);
  try { f.draw(lc, a, t); } catch (e) {}
  lc.restore();
  // pencahayaan lembut dari kiri-atas agar tidak terlihat datar
  lc.save(); lc.globalCompositeOperation = 'source-atop'; const g = lc.createLinearGradient(L * .2, L * .1, L * .8, L * .9);
  g.addColorStop(0, 'rgba(255,255,255,.17)'); g.addColorStop(.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(18,8,40,.2)'); lc.fillStyle = g; lc.fillRect(0, 0, L, L); lc.restore();
  ctx.save(); ctx.shadowColor = 'rgba(20,10,40,.38)'; ctx.shadowBlur = Math.max(2, u * .05); ctx.shadowOffsetY = u * .02;
  ctx.drawImage(layer, geo.E.x - L / 2, geo.E.y - L / 2); ctx.restore();
}
FS.paintFaceFilter = paintFilter;

/* wajah kartun untuk thumbnail & uji */
const DEMO = { L:{ x:-.23, y:0 }, R:{ x:.23, y:0 }, N:{ x:0, y:.2 }, M:{ x:0, y:.38 }, F:{ x:0, y:-.5 }, C:{ x:0, y:.63 }, CL:{ x:-.5, y:.12 }, CR:{ x:.5, y:.12 }, mo:.6 };
FS.drawDemoFace = (cv, f, t = .8) => {
  const c = cv.getContext('2d'), w = cv.width, u = w * .44;
  c.clearRect(0, 0, w, cv.height); c.save(); c.translate(w / 2, w * .55); c.scale(u, u);
  ell(c, 0, .12, .5, .62, '#ffd9b8', INK, .02); ell(c, 0, -.38, .5, .2, '#4a3328'); ell(c, 0, .12, .5, .62, null, INK, .02);
  [-1, 1].forEach(s => { ell(c, s * .23, 0, .05, .06, INK); ell(c, s * .23 - .015, -.02, .015, .015, '#fff'); ell(c, s * .3, .2, .07, .05, 'rgba(255,130,150,.35)'); });
  ell(c, 0, .38, .1, .05, '#c4455e', INK, .01); line(c, [[0, .16], [-.025, .23], [.025, .23]], 'rgba(120,70,50,.5)', .01);
  if (f.draw) { c.save(); try { f.draw(c, DEMO, t); } catch (e) {} c.restore(); }
  c.restore();
};

/* ============ halaman ============ */
const MP_VER = '0.10.14';
const MP_BASES = [`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}`, `https://unpkg.com/@mediapipe/tasks-vision@${MP_VER}`];
const MP_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

const X = { filter: 0, cat: 'Semua', facing: 'user', timer: 0, stream: null, lm: null, lmState: 'idle', lmMode: 'VIDEO', delegate: 'GPU', fails: 0,
  raf: 0, lastT: -1, faces: [], sm: [], mode: 'live', still: null, stillFaces: null, busy: false, has: false, err: '',
  pose: { cx: .5, cy: .4, u: .44, roll: 0 }, auto: true, autoT: 0, ptr: new Map(), pinch: 0 };
let cv, ctx, ov, octx, video;
const sc = document.createElement('canvas'), sctx = sc.getContext('2d', { willReadFrequently: true });
const usingMP = () => X.lm && X.lmState === 'ready';

FS.initFilters = () => {
  cv = $('#fxCv'); ctx = cv.getContext('2d'); ov = $('#fxOv'); octx = ov.getContext('2d'); video = $('#fxVideo');
  const cats = $('#fxCats'); ['Semua', ...Object.values(CATS)].forEach(n => { const b = document.createElement('button'); b.type = 'button'; b.className = 'fxcat' + (n === 'Semua' ? ' on' : ''); b.textContent = n; b.onclick = () => { X.cat = n; $$('#fxCats .fxcat').forEach(x => x.classList.toggle('on', x === b)); buildStrip(); }; cats.appendChild(b); });
  buildStrip(); $('#fxCount').textContent = FILTERS.length;
  $('#fxFlip').onclick = () => { X.facing = X.facing === 'user' ? 'environment' : 'user'; startCam(); };
  $('#fxTimer').onclick = () => { X.timer = X.timer ? 0 : 3; $('#fxTimer').textContent = X.timer ? '⏱️ Timer 3d' : '⏱️ Timer mati'; };
  $('#fxShot').onclick = () => shoot();
  $('#fxNative').onclick = () => $('#fxNativeIn').click();
  $('#fxUpload').onclick = () => $('#fxUploadIn').click();
  ['fxNativeIn', 'fxUploadIn'].forEach(id => { $('#' + id).onchange = e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) loadStill(f); }; });
  $('#fxAgain').onclick = () => { X.has = false; X.still = null; X.stillFaces = null; X.stillD = null; X.mode = 'live'; setHint(''); showBar(false); startCam(); };
  const blobNow = () => FS.toBlob(cv);
  $('#fxSave').onclick = async () => { if (X.has) FS.saveFile(await blobNow(), `FrameSAP-filter-${Date.now()}.png`); };
  $('#fxShare').onclick = async () => {
    try { if (!X.has) return; const file = new File([await blobNow()], 'FrameSAP-filter.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'FrameSAP.id' }); else FS.toast('Fitur bagikan belum didukung di sini. Pakai Download ya');
    } catch (e) { if (e && e.name !== 'AbortError') FS.toast('Tidak bisa membagikan, coba Download'); }
  };
  if (navigator.share && navigator.canShare) $('#fxShare').hidden = false;
  $('#fxRetry').onclick = () => { X.lmState = 'idle'; X.lm = null; ensureLandmarker(); };
  $('#fxAuto').onchange = e => { X.auto = e.target.checked; };
  $('#fxSize').oninput = e => { X.pose.u = +e.target.value / 100; X.auto = false; $('#fxAuto').checked = false; redraw(); };
  $('#fxRot').oninput = e => { X.pose.roll = (+e.target.value) * Math.PI / 180; redraw(); };
  bindPointer();
  FS.pages.filter = { enter, leave };
};

function buildStrip(){
  const strip = $('#fxStrip'); strip.innerHTML = '';
  const mk = (i, f) => {
    const b = document.createElement('button'); b.className = 'fxb' + (i === X.filter ? ' on' : ''); b.dataset.i = i; b.type = 'button'; if (FS.F3D && FS.F3D[f.id]) b.classList.add('is3d');
    const th = document.createElement('canvas'); th.width = th.height = 96; th.className = 'fxth';
    if (i === 0) { const c = th.getContext('2d'); c.font = '44px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🚫', 48, 50); } else FS.drawDemoFace(th, f);
    const s = document.createElement('span'); s.textContent = f.name; b.append(th, s); b.onclick = () => selectFilter(i); strip.appendChild(b);
  };
  mk(0, { name: 'Tanpa filter' });
  FILTERS.forEach((f, i) => { if (X.cat === 'Semua' || f.cat === X.cat) mk(i + 1, f); });
}
function selectFilter(i){
  X.filter = i; $$('#fxStrip .fxb').forEach(b => b.classList.toggle('on', +b.dataset.i === i));
  const f = i ? FILTERS[i - 1] : null; $('#fxName').textContent = f ? `${f.ico} ${f.name}` : 'Tanpa filter';
  redraw();
}
function redraw(){ if (X.mode === 'still' && X.still) drawStill(); }

function enter(){
  const f = X.filter ? FILTERS[X.filter - 1] : null; $('#fxName').textContent = f ? `${f.ico} ${f.name}` : 'Tanpa filter';
  ensureLandmarker(); syncPanel();
  if (X.mode === 'live') startCam(); else drawStill();
}
function leave(){ stopCam(); }

function setNotice(msg, retry){ const n = $('#fxNotice'); $('#fxNoticeTxt').textContent = msg || ''; $('#fxRetry').hidden = !retry; n.hidden = !msg; }
function setHint(msg){ const h = $('#fxHint'); h.textContent = msg || ''; h.hidden = !msg; }
function syncPanel(){
  const mp = usingMP(); $('#fxManual').hidden = mp || !X.filter;
  const st = $('#fxStatus'); st.textContent = mp ? '🎯 Pelacak wajah aktif' : (X.lmState === 'loading' ? '⏳ Memuat pelacak wajah…' : '✋ Mode manual'); st.className = 'chip ' + (mp ? 'ok' : '');
}
const timeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(what + ' terlalu lama')), ms))]);

async function ensureLandmarker(){
  if (X.lm || X.lmState === 'loading') return;
  X.lmState = 'loading'; X.err = ''; setNotice(''); syncPanel();
  let lastErr = '';
  for (const base of MP_BASES) {
    try {
      const mod = await timeout(import(`${base}/vision_bundle.mjs`), 20000, 'Memuat pustaka');
      const fs = await timeout(mod.FilesetResolver.forVisionTasks(`${base}/wasm`), 20000, 'Memuat mesin');
      const mk = delegate => mod.FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: MP_MODEL, delegate }, runningMode: 'VIDEO', numFaces: 4, outputFacialTransformationMatrixes: true });
      try { X.lm = await timeout(mk(X.delegate), 30000, 'Memuat model'); } catch (e) { X.delegate = 'CPU'; X.lm = await timeout(mk('CPU'), 30000, 'Memuat model'); }
      X.mod = mod; X.fs = fs; X.mk = mk; X.lmMode = 'VIDEO'; X.lmState = 'ready'; X.fails = 0; syncPanel(); setNotice('');
      if (X.mode === 'still' && X.still) await detectStill();
      return;
    } catch (e) { lastErr = (e && e.message) || String(e); }
  }
  X.lm = null; X.lmState = 'fail'; X.err = lastErr; syncPanel();
  setNotice(`Pelacak wajah otomatis belum bisa dimuat (${lastErr}). Filter tetap bisa dipakai: geser dan atur ukurannya sendiri. Tekan “Coba lagi” kalau internet sudah aktif.`, true);
}

function canvasSize(portrait){ return portrait ? [960, 1280] : [1280, 960]; }
function setSize(W, H){ if (cv.width !== W || cv.height !== H) { cv.width = ov.width = W; cv.height = ov.height = H; $('#fxStage').style.aspectRatio = `${W}/${H}`; } }

async function startCam(){
  stopCam(); setNotice(X.lmState === 'fail' ? $('#fxNoticeTxt').textContent : '', X.lmState === 'fail');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { camFail('Kamera live belum bisa dipakai di halaman ini (hanya jalan di HTTPS dan bukan di preview). Pakai “Foto pakai kamera HP” atau “Upload foto”.'); return; }
  try {
    X.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: X.facing, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    if (FS.route !== 'filter') { stopCam(); return; }
    video.srcObject = X.stream; await video.play().catch(() => {});
    $('#fxEmpty').hidden = true; X.lastT = -1; X.sm = []; loop();
  } catch (e) {
    X.stream = null;
    camFail(e && e.name === 'NotAllowedError' ? 'Akses kamera ditolak. Izinkan kamera di pengaturan browser, atau pakai “Foto pakai kamera HP” / “Upload foto”.' : 'Kamera live tidak bisa dibuka di sini. Pakai “Foto pakai kamera HP” atau “Upload foto”, atau buka situs lewat HTTPS.');
  }
}
function camFail(m){ $('#fxEmpty').hidden = false; setNotice(m, false); }
function stopCam(){ if (X.stream) { X.stream.getTracks().forEach(t => t.stop()); X.stream = null; } if (video) video.srcObject = null; cancelAnimationFrame(X.raf); }

/* ---- geometri ---- */
function fit(srcW, srcH, W, H, mirror){
  const s = Math.max(W / srcW, H / srcH), dw = srcW * s, dh = srcH * s, dx = (W - dw) / 2, dy = (H - dh) / 2;
  const map = (nx, ny) => { let x = dx + nx * dw; const y = dy + ny * dh; if (mirror) x = W - x; return [x, y]; };
  return { dx, dy, dw, dh, map };
}
function manualGeo(W, H){ const p = X.pose; const tt = performance.now() / 1000; return { E: { x: p.cx * W, y: p.cy * H }, roll: p.roll, u: p.u * W, a: Object.assign({}, FS._fx.DEMO, { mo: 0 }), sway: Math.sin(tt * 1.7) * .035, bounce: Math.sin(tt * 2.3) * .012 }; }
function smoothGeo(i, g){
  const now = performance.now(), p = X.sm[i];
  if (!p) { g.sway = 0; g.bounce = 0; g.sv = 0; g.bv = 0; g.vx = 0; g.vy = 0; g.t0 = now; X.sm[i] = g; return g; }
  const dt = Math.min(.1, Math.max(.004, (now - p.t0) / 1000)), u = p.u;
  const al = (sp) => { const fc = 1.6 + 30 * sp, tau = 1 / (TAU * fc); return 1 / (1 + tau / dt); };
  const dx = (g.E.x - p.E.x) / u, dy = (g.E.y - p.E.y) / u, sp = Math.hypot(dx, dy) / dt, k = al(sp);
  const E = { x: lerp(p.E.x, g.E.x, k), y: lerp(p.E.y, g.E.y, k) };
  let d = g.roll - p.roll; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
  const roll = p.roll + d * al(Math.abs(d) / dt * .6), uu = lerp(p.u, g.u, al(Math.abs(g.u - p.u) / p.u / dt));
  const vx = (E.x - p.E.x) / u / dt, vy = (E.y - p.E.y) / u / dt, ax = (vx - p.vx) / dt, ay = (vy - p.vy) / dt;
  let sv = p.sv + (-70 * p.sway - 6.5 * p.sv - ax * .012 - (roll - p.roll) / dt * .25) * dt, sway = Math.max(-.6, Math.min(.6, p.sway + sv * dt));
  let bv = p.bv + (-90 * p.bounce - 7 * p.bv - ay * .01) * dt, bounce = Math.max(-.3, Math.min(.3, p.bounce + bv * dt));
  const a = g.a, q = p.a; ['yaw', 'pitch'].forEach(kx => { a[kx] = lerp(q[kx] || 0, a[kx] || 0, .35); }); a.mo = lerp(q.mo, a.mo, .5);
  ['L', 'R', 'N', 'M', 'F', 'C', 'CL', 'CR'].forEach(n => { a[n] = { x: lerp(q[n].x, a[n].x, .3), y: lerp(q[n].y, a[n].y, .3) }; });
  const out = { E, roll, u: uu, a, sway, bounce, sv, bv, vx, vy, t0: now }; X.sm[i] = out; return out;
}
function paintFrame(src, sw, sh, mirror, t, faces, W, H, live){
  const f = fit(sw, sh, W, H, mirror);
  ctx.save(); if (mirror) { ctx.translate(W, 0); ctx.scale(-1, 1); ctx.drawImage(src, W - f.dx - f.dw, f.dy, f.dw, f.dh); } else ctx.drawImage(src, f.dx, f.dy, f.dw, f.dh); ctx.restore();
  octx.clearRect(0, 0, W, H);
  const fl = X.filter ? FILTERS[X.filter - 1] : null; if (!fl) return;
  if (faces && FS.F3D && FS.F3D[fl.id] && X.d3 && X.d3.mats.length && FS.draw3D(ctx, fl.id, X.d3, f, W, H, t, live)) { /* 3D selesai digambar */ }
  else if (faces) faces.forEach((lm, i) => { let g = geometry(lm, W, H, f.map); if (live) g = smoothGeo(i, g); paintFilter(ctx, fl, g, t); });
  else {
    if (X.auto && (live ? performance.now() - X.autoT > 140 : X.autoDo)) { X.autoT = performance.now(); X.autoDo = false; skinFind(W, H); }
    paintFilter(ctx, fl, manualGeo(W, H), t);
    const g = manualGeo(W, H); octx.save(); octx.translate(g.E.x, g.E.y); octx.rotate(g.roll); octx.scale(g.u, g.u); octx.setLineDash([.04, .03]); octx.lineWidth = .014; octx.strokeStyle = 'rgba(255,255,255,.85)'; octx.beginPath(); octx.ellipse(0, .12, .5, .66, 0, 0, TAU); octx.stroke(); octx.restore();
  }
}

/* cari wajah kasar lewat warna kulit — hanya dipakai saat pelacak AI tidak tersedia */
function skinFind(W, H){
  const sw = 72, sh = Math.round(72 * H / W); sc.width = sw; sc.height = sh; sctx.drawImage(cv, 0, 0, sw, sh);
  let d; try { d = sctx.getImageData(0, 0, sw, sh).data; } catch (e) { return; }
  const m = new Uint8Array(sw * sh);
  for (let i = 0; i < sw * sh; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], y = .299 * r + .587 * g + .114 * b, cr = 128 + .5 * r - .4187 * g - .0813 * b, cb = 128 - .1687 * r - .3313 * g + .5 * b; m[i] = (y > 55 && cr > 136 && cr < 174 && cb > 84 && cb < 124) ? 1 : 0; }
  const seen = new Uint8Array(sw * sh); let best = null, bs = 0;
  for (let s0 = 0; s0 < sw * sh; s0++) {
    if (!m[s0] || seen[s0]) continue; const q = [s0]; seen[s0] = 1; let n = 0, x0 = sw, x1 = 0, y0 = sh, y1 = 0, pts = [];
    while (q.length) { const p = q.pop(), x = p % sw, y = (p / sw) | 0; n++; pts.push(p); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= sw || ny >= sh) return; const j = ny * sw + nx; if (m[j] && !seen[j]) { seen[j] = 1; q.push(j); } }); }
    const cx = (x0 + x1) / 2 / sw, cy = (y0 + y1) / 2 / sh, sco = n / (1 + 6 * ((cx - .5) ** 2 + (cy - .45) ** 2));
    if (n > sw * sh * .025 && sco > bs) { bs = sco; best = { pts, x0, x1, y0, y1, sw, sh }; }
  }
  if (!best) return;
  const rows = {}; best.pts.forEach(p => { const y = (p / sw) | 0, x = p % sw; (rows[y] = rows[y] || [1e9, -1, 0, 0]); const r = rows[y]; if (x < r[0]) r[0] = x; if (x > r[1]) r[1] = x; r[2] += x; r[3]++; });
  const top = best.y0, hh = Math.max(4, (best.y1 - best.y0) * .55); let wmax = 0, cxs = 0, cn = 0;
  for (let y = top; y < top + hh; y++) { const r = rows[y]; if (!r) continue; wmax = Math.max(wmax, r[1] - r[0] + 1); cxs += r[2]; cn += r[3]; }
  if (!cn || wmax < 4) return;
  const u = Math.min(.8, Math.max(.16, (wmax / sw) * 1.0)), cx = cxs / cn / sw, cy = (top / sh) + (.5 * u * W / H);
  const k = .3, p = X.pose; p.cx = lerp(p.cx, cx, k); p.cy = lerp(p.cy, cy, k); p.u = lerp(p.u, u, k); $('#fxSize').value = Math.round(p.u * 100);
}

function loop(){
  X.raf = requestAnimationFrame(loop);
  if (!video || video.readyState < 2 || !video.videoWidth) return;
  const vw = video.videoWidth, vh = video.videoHeight, [W, H] = canvasSize(vh > vw); setSize(W, H);
  let faces = null;
  if (usingMP()) {
    if (video.currentTime !== X.lastT) {
      X.lastT = video.currentTime;
      try { if (X.lmMode !== 'VIDEO') { X.lm.setOptions({ runningMode: 'VIDEO' }); X.lmMode = 'VIDEO'; } const r = X.lm.detectForVideo(video, performance.now()); X.faces = r.faceLandmarks || []; X.mats = r.facialTransformationMatrixes || []; X.fails = 0; }
      catch (e) { X.faces = []; X.mats = []; if (++X.fails >= 6) fallbackCpu(); }
    }
    faces = X.faces; X.d3 = { faces: X.faces, mats: X.mats || [], w: vw, h: vh, mirror: X.facing === 'user' }; if (X.filter) setHint(faces.length ? '' : 'Arahkan wajahmu ke kamera 🙂'); else setHint('');
  } else setHint(X.filter ? 'Geser filter ke wajahmu, atur ukuran dengan slider' : '');
  paintFrame(video, vw, vh, X.facing === 'user', performance.now() / 1000, faces, W, H, true);
}
async function fallbackCpu(){
  if (X.delegate === 'CPU' || !X.mk) { X.lm = null; X.lmState = 'fail'; syncPanel(); setNotice('Pelacak wajah berhenti bekerja di perangkat ini. Pakai mode manual (geser dan atur ukuran filter).', true); return; }
  X.lmState = 'loading'; syncPanel(); X.delegate = 'CPU'; try { X.lm = await X.mk('CPU'); X.lmMode = 'VIDEO'; X.fails = 0; X.lmState = 'ready'; } catch (e) { X.lm = null; X.lmState = 'fail'; } syncPanel();
}

/* ---- jepret ---- */
async function shoot(){
  if (X.busy) return;
  if (!X.stream) { FS.toast('Kamera live belum aktif. Pakai “Foto pakai kamera HP” atau “Upload foto” ya'); return; }
  X.busy = true; const cnt = $('#fxCnt');
  if (X.timer) for (let n = X.timer; n > 0; n--) { cnt.textContent = n; cnt.hidden = false; cnt.classList.remove('pop'); void cnt.offsetWidth; cnt.classList.add('pop'); await new Promise(r => setTimeout(r, 1000)); }
  cnt.hidden = true;
  const fl = $('#fxFlash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
  // simpan frame mentah supaya filter masih bisa diganti setelah jepret
  const raw = document.createElement('canvas'), vw = video.videoWidth, vh = video.videoHeight; raw.width = vw; raw.height = vh; const rc = raw.getContext('2d');
  if (X.facing === 'user') { rc.translate(vw, 0); rc.scale(-1, 1); } rc.drawImage(video, 0, 0);
  const faces = usingMP() ? (X.faces || []).map(lm => lm.map(p => ({ x: X.facing === 'user' ? 1 - p.x : p.x, y: p.y, z: p.z }))) : null;
  const stillD = usingMP() ? { faces: (X.faces || []).slice(), mats: (X.mats || []).slice(), w: vw, h: vh, mirror: X.facing === 'user' } : null;
  X.busy = false; stopCam(); X.stillD = stillD; X.still = raw; X.stillFaces = faces; X.mode = 'still'; X.has = true; X.sm = [];
  showBar(true); drawStill(); FS.confetti && FS.confetti();
}
function showBar(on){ $('#fxCtl').hidden = on; $('#fxBar').hidden = !on; }

/* ---- foto dari kamera HP / galeri ---- */
async function loadStill(file){
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    stopCam(); X.still = bmp; X.stillFaces = null; X.stillD = null; X.mode = 'still'; X.has = true; X.autoDo = true; X.sm = []; setNotice('');
    $('#fxEmpty').hidden = true; showBar(true); drawStill();
    if (!X.lm) ensureLandmarker();
    await detectStill();
  } catch (e) { FS.toast('Foto tidak bisa dibuka'); }
}
async function detectStill(){
  if (!X.still || !usingMP()) return;
  try { if (X.lmMode !== 'IMAGE') { await X.lm.setOptions({ runningMode: 'IMAGE' }); X.lmMode = 'IMAGE'; } const r = X.lm.detect(X.still); X.stillFaces = r.faceLandmarks || []; X.stillD = { faces: X.stillFaces, mats: r.facialTransformationMatrixes || [], w: X.still.width, h: X.still.height, mirror: false }; } catch (e) { X.stillFaces = null; X.stillD = null; }
  drawStill();
}
function drawStill(){
  const bmp = X.still; if (!bmp) return;
  const w = bmp.width || bmp.videoWidth, h = bmp.height || bmp.videoHeight, [W, H] = canvasSize(h > w); setSize(W, H); $('#fxEmpty').hidden = true;
  const faces = usingMP() && X.stillFaces && X.stillFaces.length ? X.stillFaces : null;
  X.d3 = X.stillD; paintFrame(bmp, w, h, false, 1.2, faces, W, H, false); syncPanel();
  setHint(X.filter && usingMP() && X.stillFaces && !X.stillFaces.length ? 'Wajah tidak terdeteksi, atur filter secara manual ✋' : '');
}

/* ---- geser & cubit untuk mode manual ---- */
function bindPointer(){
  const el = $('#fxStage');
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
  el.addEventListener('pointerdown', e => { if (usingMP() && !(X.mode === 'still' && (!X.stillFaces || !X.stillFaces.length))) return; el.setPointerCapture(e.pointerId); X.ptr.set(e.pointerId, pos(e)); X.auto = false; $('#fxAuto').checked = false; X.pinch = 0; });
  el.addEventListener('pointermove', e => {
    if (!X.ptr.has(e.pointerId)) return; const n = pos(e), o = X.ptr.get(e.pointerId); X.ptr.set(e.pointerId, n);
    if (X.ptr.size === 1) { X.pose.cx += n.x - o.x; X.pose.cy += n.y - o.y; }
    else { const [a, b] = [...X.ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (X.pinch) X.pose.u = Math.min(.9, Math.max(.12, X.pose.u * d / X.pinch)); X.pinch = d; $('#fxSize').value = Math.round(X.pose.u * 100); }
    redraw();
  });
  const up = e => { X.ptr.delete(e.pointerId); X.pinch = 0; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { if (usingMP()) return; e.preventDefault(); X.pose.u = Math.min(.9, Math.max(.12, X.pose.u * (e.deltaY < 0 ? 1.05 : .95))); $('#fxSize').value = Math.round(X.pose.u * 100); X.auto = false; $('#fxAuto').checked = false; redraw(); }, { passive: false });
}

FS._fx = { geometry, paintFilter, DEMO, X, FILTERS };
})(window.FS);
