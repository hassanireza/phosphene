"use strict";
/* The four canvas studies from the live site (src/studies/studies.ts), rewritten as
   stateless functions of the beat clock so every frame is reproducible. */
const GOLD = "148,188,216", HALO = "207,230,245", EMBER = "124,136,145", BONEc = "230,227,218";
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const h = (i, j) => hash(i * 57 + j * 131); return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v); };

function flowStudy(ctx, r, b) {
  const w = r.w, h = r.h, N = 240, t = b * 0.45, TR = 26;
  ctx.lineWidth = 1.1; ctx.lineCap = "round";
  for (let i = 0; i < N; i++) {
    const life = 90 + hash(i + 3) * 150, age = (b * 52 + hash(i * 7) * life) % life, cyc = Math.floor((b * 52 + hash(i * 7) * life) / life);
    let x = hash(i * 13 + cyc * 71) * w, y = hash(i * 29 + cyc * 17) * h; const pts = [[x, y]];
    for (let s = 0; s < age; s++) { const a = vnoise(x * .0035 + t * .05, y * .0035) * 12.566; x += Math.cos(a) * 1.7; y += Math.sin(a) * 1.7; pts.push([x, y]); }
    const from = Math.max(0, pts.length - TR);
    for (let j = from + 1; j < pts.length; j++) {
      const k = (j - from) / TR, hot = hash(i) > .8;
      ctx.strokeStyle = `rgba(${hot ? HALO : GOLD},${(0.08 + k * .75) * Math.min(1, age / 10) * Math.min(1, (life - age) / 10)})`;
      ctx.beginPath(); ctx.moveTo(r.x + pts[j - 1][0], r.y + pts[j - 1][1]); ctx.lineTo(r.x + pts[j][0], r.y + pts[j][1]); ctx.stroke();
    }
  }
}
function orbitStudy(ctx, r, b) {
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2, base = Math.min(r.w, r.h) * 0.068, tilt = Math.sin(b * .35) * .35, prev = [];
  const t = b * 0.448 * 2.2, kk = kickE(b);
  for (let i = 0; i < 9; i++) {
    const rr = base * (i + 1.2) * (1 + .02 * kk), ry = rr * (0.52 + 0.1 * Math.sin(b * .2));
    ctx.strokeStyle = `rgba(${GOLD},${0.1 + i * 0.012})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, cy, rr, ry, tilt, 0, 6.2832); ctx.stroke();
    const sp = 0.35 / (1 + i * 0.35), dir = i % 2 ? -1 : 1, a = t * sp * dir + i * 1.3;
    const pos = a2 => [cx + Math.cos(a2) * rr * Math.cos(tilt) - Math.sin(a2) * ry * Math.sin(tilt), cy + Math.cos(a2) * rr * Math.sin(tilt) + Math.sin(a2) * ry * Math.cos(tilt)];
    for (let s = 12; s > 0; s--) { const p0 = pos(a - dir * s * .05 * (1 + 1 / (1 + i))), p1 = pos(a - dir * (s - 1) * .05 * (1 + 1 / (1 + i))); ctx.strokeStyle = `rgba(${HALO},${(1 - s / 12) * .35})`; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke(); }
    const [x, y] = pos(a); if (prev[i - 1]) { ctx.strokeStyle = `rgba(${EMBER},0.35)`; ctx.beginPath(); ctx.moveTo(prev[i - 1][0], prev[i - 1][1]); ctx.lineTo(x, y); ctx.stroke(); }
    prev.push([x, y]); glowDot(ctx, x, y, 12 + 6 * kk, .9);
    for (const [c, ox, oy] of [["110,232,255", -1.6, 0], ["255,150,214", 1.6, 0], ["255,214,140", 0, 1.6]]) { ctx.fillStyle = `rgba(${c},0.5)`; ctx.beginPath(); ctx.arc(x + ox, y + oy, 1.4, 0, 6.2832); ctx.fill(); }
    ctx.fillStyle = `rgb(${BONEc})`; ctx.beginPath(); ctx.arc(x, y, 2, 0, 6.2832); ctx.fill();
  }
}
function needleStudy(ctx, r, b) {
  const step = 30, cols = Math.ceil(r.w / step) + 1, rows = Math.ceil(r.h / step) + 1, ox = r.x + (r.w - (cols - 1) * step) / 2, oy = r.y + (r.h - (rows - 1) * step) / 2;
  const px = r.x + r.w * (.5 + .28 * Math.sin(b * .31)), py = r.y + r.h * (.5 + .24 * Math.cos(b * .23)); ctx.lineCap = "round";
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = ox + i * step, y = oy + j * step, dx = px - x, dy = py - y, d = Math.hypot(dx, dy), wave = Math.sin(d * 0.028 - stepB(b, .6) * 3.1416);
    const ang = Math.atan2(dy, dx) + wave * 1.1, reach = clamp(1 - d / (Math.max(r.w, r.h) * .8)), len = 3 + reach * 11 + (wave * .5 + .5) * 3, heat = reach * (wave * .5 + .5);
    ctx.strokeStyle = heat > .45 ? `rgba(${HALO},${.55 + heat * .4})` : `rgba(${GOLD},${.18 + heat * .7})`; ctx.lineWidth = 1.2 + heat * .8;
    ctx.beginPath(); ctx.moveTo(x - Math.cos(ang) * len / 2, y - Math.sin(ang) * len / 2); ctx.lineTo(x + Math.cos(ang) * len / 2, y + Math.sin(ang) * len / 2); ctx.stroke();
  }
}
function echoStudy(ctx, r, b) {
  const cx = r.x + r.w / 2, cy = r.y + r.h * 0.62, mx = Math.max(r.w, r.h) * 1.1, skew = Math.sin(b * .3) * .6;
  const chev = (x, y, s, sk) => { ctx.beginPath(); ctx.moveTo(x - s / 2, y + s / 2); ctx.lineTo(x + sk * s * .2, y - s / 2); ctx.lineTo(x + s / 2, y + s / 2); ctx.stroke(); };
  ctx.lineWidth = 1.6; ctx.lineJoin = "miter"; const flow = stepB(b) * 0.125 % 1;
  for (let i = 0; i < 9; i++) { const s = (i / 9 + flow) % 1; ctx.strokeStyle = `rgba(${s < .5 ? HALO : EMBER},${Math.sin(Math.PI * s) * .85})`; chev(cx, cy, 40 + s * mx, skew); }
  for (let k = 0; k < 3; k++) { const born = Math.floor(b) - k, s = (b - born) / 2.4; if (born < 0 || s > 1) continue; ctx.strokeStyle = `rgba(${GOLD},${(1 - s) * .8})`; chev(cx, cy + 20, 30 + s * 260, skew); }
  ctx.fillStyle = `rgb(${BONEc})`; ctx.beginPath(); ctx.arc(cx, cy - 6, 2.4, 0, 6.2832); ctx.fill();
}
const STUDIES = { flow: flowStudy, orbit: orbitStudy, needle: needleStudy, echo: echoStudy };
/** Draws a study clipped inside rect r on a card ground. Registers the rect as a visual. */
function studyPanel(ctx, id, r, kind, b, th, reveal = 1) {
  VIS(id, r.x, r.y, r.x + r.w, r.y + r.h, reveal > .01);
  if (DRY || reveal <= 0) return; ctx.save();
  const h = r.h * LIT(reveal), y = r.y + (r.h - h) / 2; ctx.beginPath(); ctx.rect(r.x, y, r.w, h); ctx.clip();
  ctx.fillStyle = C.void; ctx.fillRect(r.x, r.y, r.w, r.h); STUDIES[kind](ctx, r, b); ctx.restore();
  ctx.strokeStyle = th.g === "void" ? "rgba(214,219,222,.3)" : "rgba(8,9,11,.5)"; ctx.lineWidth = 1; ctx.strokeRect(r.x + .5, y + .5, r.w - 1, h - 1);
}
