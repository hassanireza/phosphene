"use strict";
/* THE STRATEGY PYRAMID: 10 s, 720x1280 (9:16), 30 fps. Pure function of the frame number.
   Beat clock: 92.3 BPM, one beat = 0.65 s, beat 0 = frame 0 (audio is cut at assets/beats.json "start").
   Timeline (beats, 5 beats = 3.25 s per layer): 0-4 hook | 4-54 build, bottom to top. Each 5-beat slot: word slams on beat 0,
   drops into its bar on beat 1 (bar locks, shock wave), then a question + definition is held on screen to be read |
   50 apex ignites | 54-61.5 cascade Why -> Technique on 16ths + payoff line.
   Art direction (Theory Gambit): void ground, point-cloud field, hypersonic condensed type, cold/hot two-player glints. */
const W = 720, H = 1280, FPS = 30, DUR = 40, T = BEATS.period, CX = 348, LEAD = 0.03;
const SAFE = { x0: 56, x1: 640, y0: 196, y1: 1010 };     // text safe area (clear of reel UI: top bar, caption stack, right rail)
const TOK = { void: "#07080b", ink: "#0c0f14", bone: "#ece8dc", fog: "#8b949b", ash: "#59616a", cyan: "#5ee6ff", rose: "#ff6fb5", gold: "#ffc861" };
const DISPLAY = '"Anton","Archivo Black",Impact,sans-serif', MONO = '"JetBrains Mono","DejaVu Sans Mono",monospace';

/* ---------- content: 8 requested layers + 2 added from research (OBJECTIVES, ENABLERS), top to bottom ---------- */
const ZONES = [{ n: "PURPOSE", c: TOK.gold }, { n: "STRATEGY", c: TOK.bone }, { n: "EXECUTION", c: TOK.cyan }];
const LAYERS = [
  { n: "WHY", cap: "THE BELIEF BEHIND IT ALL", z: 0 }, { n: "VISION", cap: "WHERE WE ARE HEADED", z: 0 },
  { n: "MISSION", cap: "WHAT WE DO ABOUT IT", z: 0 }, { n: "VALUES", cap: "THE RULES WE KEEP", z: 0 },
  { n: "GOAL", cap: "THE DESTINATION", z: 1 }, { n: "OBJECTIVES", cap: "MEASURABLE  ·  KPIs", z: 1 },
  { n: "STRATEGY", cap: "THE CHOSEN PATH", z: 1 }, { n: "ENABLERS", cap: "RESOURCES  ·  CAPABILITY", z: 2 },
  { n: "TACTIC", cap: "THE MOVES", z: 2 }, { n: "TECHNIQUE", cap: "CRAFT OF EACH MOVE", z: 2 },
];
const DEFS = [
  ["WHY DO WE EXIST?", "THE BELIEF THAT MAKES PEOPLE FOLLOW", "WHERE EVERYTHING STARTS"],
  ["WHERE ARE WE HEADED?", "THE FUTURE WE WANT TO CREATE", "ASPIRATIONAL AND LONG-TERM"],
  ["WHAT DO WE DO, FOR WHOM?", "TODAY'S PURPOSE, IN ACTION", "CLEAR ENOUGH TO SAY NO"],
  ["HOW DO WE BEHAVE?", "THE PRINCIPLES THAT NEVER BEND", "SHAPES CULTURE AND DECISIONS"],
  ["WHAT DOES WINNING LOOK LIKE?", "THE OUTCOME WE COMMIT TO", "BROAD AND TIED TO THE VISION"],
  ["HOW WILL WE KNOW?", "GOALS MADE MEASURABLE", "SMART TARGETS AND KPIs"],
  ["HOW DO WE WIN?", "THE CHOSEN PATH TO THE GOAL", "WHAT WE DO, AND WHAT WE DON'T"],
  ["WHAT DO WE NEED?", "THE CAPABILITIES THAT CARRY IT", "PEOPLE, TECHNOLOGY, CAPITAL"],
  ["WHICH MOVES, AND WHEN?", "SPECIFIC ACTIONS THAT EXECUTE IT", "SHORT-TERM, OWNED, TIMED"],
  ["HOW DO WE DO EACH MOVE?", "THE CRAFT BEHIND EVERY ACTION", "SKILL AND METHOD AT THE BASE"],
];
const STYLE = { 9: 0, 8: 1, 7: 2, 6: 3, 5: 4, 4: 5, 3: 6, 2: 7, 1: 8, 0: 9 };   // idx (top=0) -> kinetic style
const N = 10, BUILD0 = 4, SLOT = 5, FIN = BUILD0 + SLOT * N, APEX = BUILD0 + SLOT * (N - 1) + 1, CAS = FIN + .5, TOTAL = Math.round(DUR / T), Y0 = 450, BH = 44, GAP = 5, PH = N * BH + (N - 1) * GAP, HW0 = 75, HW1 = 292;
const hw = y => HW0 + (HW1 - HW0) * (y - Y0) / PH;
const barY = i => Y0 + i * (BH + GAP);
const kOf = i => N - 1 - i;                    // build order: 0 = technique (bottom)
const slamB = i => BUILD0 + SLOT * kOf(i);
const lockB = i => slamB(i) + 1;                // bar locks one beat after its word slams

/* ---------- math + easing ---------- */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, seg = (b, s, d) => clamp((b - s) / d);
const o3 = x => 1 - Math.pow(1 - clamp(x), 3), o5 = x => 1 - Math.pow(1 - clamp(x), 5), io3 = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const back = x => { x = clamp(x); const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const frac = x => x - Math.floor(x), kickE = b => b < 0 ? 0 : Math.exp(-5.5 * frac(b));
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

const stage = document.getElementById("cv"), cx = stage.getContext("2d");
const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
const FL = mk(), fctx = FL.getContext("2d");
const grain = document.createElement("canvas"); grain.width = grain.height = 256;
(() => { const g = grain.getContext("2d"), d = g.createImageData(256, 256); let s = 7; for (let i = 0; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; d.data[i] = d.data[i + 1] = d.data[i + 2] = (s / 2147483647) * 255; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); })();

/* ---------- registry: every text box and visual region, checked against the safe area and each other ---------- */
let REG = [], F = 0;
const reg = o => REG.push(o);
const hit = (a, b, g) => a.x0 < b.x1 + g && b.x0 < a.x1 + g && a.y0 < b.y1 + g && b.y0 < a.y1 + g;
function violations() {
  const v = [], vis = REG.filter(r => r.vis);
  for (const r of vis) {
    if (r.kind !== "text") continue;
    const out = r.hud ? (r.x0 < 28 || r.x1 > W - 28 || r.y0 < 20 || r.y1 > H - 14) : (r.x0 < SAFE.x0 - 2 || r.x1 > SAFE.x1 + 2 || r.y0 < SAFE.y0 - 2 || r.y1 > SAFE.y1 + 2);
    if (out) v.push(`${r.id} outside safe area [${r.x0 | 0},${r.y0 | 0},${r.x1 | 0},${r.y1 | 0}]`);
  }
  for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) {
    const a = vis[i], c = vis[j]; if (a.kind === "vis" && c.kind === "vis") continue;
    if (a.hud && c.hud) continue;
    const t = a.kind === "text" ? a : c, o = a.kind === "text" ? c : a;
    if (o.kind === "vis" && t.own === o.id) continue;
    if (hit(a, c, o.kind === "vis" || t.kind === "vis" ? 6 : 4)) v.push(`${a.id} x ${c.id}`);
  }
  return v;
}

/* ---------- text system ---------- */
let SH = 0;   // kick shake, px
function fitSize(s, maxW, maxS, tr) { cx.save(); cx.font = `100px ${DISPLAY}`; cx.letterSpacing = "0px"; let w = 0; for (const ch of s) w += cx.measureText(ch).width + tr * 100; w -= tr * 100; cx.restore(); return Math.min(maxS, maxW / w * 100); }
function layout(ctx, s, size, trPx) {
  ctx.font = `${size}px ${DISPLAY}`; ctx.letterSpacing = "0px"; const L = []; let x = 0;
  for (const ch of s) { const w = ctx.measureText(ch).width; L.push({ ch, x, w }); x += w + trPx; }
  return { L, total: x - trPx, asc: ctx.measureText(s).actualBoundingBoxAscent };
}
function mono(ctx, o) {   // small mono label; o: s,x,y,al,size,ls,col,a,hud,id,vis,fx
  ctx.save(); ctx.font = `${o.size || 13}px ${MONO}`; ctx.letterSpacing = (o.ls || 4) + "px";
  const full = o.s, shown = o.n === undefined ? full : full.slice(0, o.n);
  const wd = ctx.measureText(full).width - (o.ls || 4), m = ctx.measureText(full);
  const x0 = o.al === "c" ? o.x - wd / 2 : o.al === "r" ? o.x - wd : o.x;
  const vis = (o.a === undefined ? 1 : o.a) > 0.02 && (o.vis === undefined ? true : o.vis);
  reg({ id: o.id, x0, x1: x0 + wd, y0: o.y - m.actualBoundingBoxAscent, y1: o.y + m.actualBoundingBoxDescent, kind: "text", hud: !!o.hud, vis });
  ctx.fillStyle = o.col; ctx.globalAlpha = o.a === undefined ? 1 : o.a; ctx.textBaseline = "alphabetic"; ctx.fillText(shown, x0, o.y); ctx.restore();
}

/* hero word: huge condensed type that slams on the beat. style picks the entrance. lp = beats since slam. */
function heroWord(ctx, o) {
  const { s, size, base, style, lp, col, tr } = o, trPx = tr * size, D = o.D || 0.2;
  ctx.save(); const Ls = layout(ctx, s, size, trPx), n = Ls.L.length, x0 = CX - Ls.total / 2, asc = Ls.asc;
  const p = clamp(lp / D); let a = o.alpha === undefined ? 1 : o.alpha;
  const clip = o.clip; ctx.beginPath(); ctx.rect(clip[0], clip[1], clip[2] - clip[0], clip[3] - clip[1]); ctx.clip();
  const sh = lp > D ? SH : 0; ctx.translate(sh, 0); ctx.fillStyle = col; ctx.textBaseline = "alphabetic";
  const letters = (fn, c = col) => Ls.L.forEach((l, i) => { const q = fn(i, l); if (!q || q.a <= 0) return; ctx.save(); ctx.globalAlpha = a * q.a; ctx.fillStyle = c; if (q.blur) ctx.filter = `blur(${q.blur}px)`;
    const mx = x0 + l.x + l.w / 2 + (q.dx || 0), my = base + (q.dy || 0); ctx.translate(mx, my - asc / 2); ctx.scale(q.sx || 1, q.sy || 1); ctx.fillText(l.ch, -l.w / 2, asc / 2); ctx.restore(); });
  const stag = Math.min(.045, D * .55 / n);
  let sc = 1;
  switch (style) {
    case 0: sc = 1 + (1 - o5(p)) * .55; letters((i, l) => ({ a: clamp(p * 6), sx: sc, sy: sc, blur: (1 - o5(p)) * 9, dx: (l.x + l.w / 2 - Ls.total / 2) * (sc - 1) })); break;
    case 1: for (let band = 0; band < 3; band++) { ctx.save(); const by = base - asc + asc * band / 3; ctx.beginPath(); ctx.rect(clip[0], by - 1, clip[2] - clip[0], asc / 3 + 2); ctx.clip();
        const off = (band % 2 ? 1 : -1) * (1 - o3(p)) * 340; letters(() => ({ a: clamp(p * 5), dx: off })); ctx.restore(); } break;
    case 2: { const e = o3(p), t2 = lerp(.5 * size, trPx, e); let xx = CX - (Ls.total - trPx * (n - 1) + t2 * (n - 1)) / 2; ctx.globalAlpha = a * clamp(p * 3);
      Ls.L.forEach(l => { ctx.fillText(l.ch, xx, base); xx += l.w + t2; }); break; }
    case 3: letters((i, l) => { const e = o3(clamp((lp - i * stag) / (D * .6))); return { a: 1, dy: (1 - e) * size * 1.1 }; }); break;
    case 4: letters((i) => { const e = back(clamp((lp - i * stag) / (D * .7))); return { a: clamp((lp - i * stag) * 14), dy: -(1 - e) * size * 1.3 }; }); break;
    case 5: sc = lerp(3.0, 1, o5(p)); letters((i, l) => ({ a: clamp(p * 4), sx: sc, sy: sc, blur: (1 - p) * 8, dx: (l.x + l.w / 2 - Ls.total / 2) * (sc - 1), dy: -asc * .5 * (sc - 1) })); break;
    case 6: { ctx.save(); ctx.beginPath(); ctx.rect(x0 - 12, base - asc - 12, (Ls.total + 24) * o3(p), asc + 24); ctx.clip(); const k = (1 - p) * 7;
      letters(() => ({ a: .75, dx: -k }), TOK.cyan); letters(() => ({ a: .75, dx: k }), TOK.rose); letters(() => ({ a: 1 })); ctx.restore(); break; }
    case 7: letters((i) => { const e = o3(clamp((lp - i * stag) / (D * .6))); return { a: clamp(e * 3), sy: Math.max(.02, e) }; }); break;
    case 8: { const e = o3(p); ctx.globalAlpha = a * clamp(p * 2.5); const t2 = lerp(.22 * size, trPx, e); let xx = CX - (Ls.total - trPx * (n - 1) + t2 * (n - 1)) / 2; ctx.filter = `blur(${(1 - e) * 20}px)`;
      Ls.L.forEach(l => { ctx.fillText(l.ch, xx, base); xx += l.w + t2; }); break; }
    case 9: ctx.shadowColor = rgba(TOK.gold, .9); ctx.shadowBlur = 26 * (.5 + .5 * kickE(F / FPS / T));
      letters((i) => { const q = clamp((lp - i * .11) / .16), e = o5(q), s2 = 1 + (1 - e) * .6; return { a: clamp(q * 6), sx: s2, sy: s2, blur: (1 - e) * 8 }; }); break;
  }
  ctx.restore();
  const vis = a > .02 && p > .04;
  const gx = sc > 1 ? (sc - 1) * Ls.total / 2 : 0;
  reg({ id: o.id, x0: Math.max(clip[0], x0 - gx + sh), x1: Math.min(clip[2], x0 + Ls.total + gx + sh), y0: Math.max(clip[1], base - asc * (sc > 1 ? sc : 1)), y1: Math.min(clip[3], base), kind: "text", own: o.own, vis });
  return { x0, asc, total: Ls.total };
}
function flyWord(ctx, o, u) {   // hero word dropping into its bar: position/size/tracking interpolated
  const e = io3(u), size = lerp(o.size, 26, e), base = lerp(o.base, o.toBase, e), trPx = lerp(o.tr * o.size, 3, e);
  ctx.save(); const Ls = layout(ctx, o.s, size, trPx), x0 = CX - Ls.total / 2; ctx.fillStyle = o.col; ctx.textBaseline = "alphabetic"; ctx.globalAlpha = 1;
  if (u > 0 && u < 1) { ctx.shadowColor = rgba(o.glow, .9); ctx.shadowBlur = 24 * (1 - e); }
  Ls.L.forEach(l => ctx.fillText(l.ch, x0 + l.x, base)); ctx.restore();
  reg({ id: o.id, x0, x1: x0 + Ls.total, y0: base - Ls.asc, y1: base, kind: "text", own: o.own, vis: true });
}
function outlineWord(ctx, o, a) {
  ctx.save(); const Ls = layout(ctx, o.s, o.size, o.tr * o.size), x0 = CX - Ls.total / 2; ctx.strokeStyle = o.col; ctx.lineWidth = 1.5; ctx.globalAlpha = a;
  Ls.L.forEach(l => ctx.strokeText(l.ch, x0 + l.x, o.base)); ctx.restore();
  reg({ id: o.id + "-echo", x0, x1: x0 + Ls.total, y0: o.base - Ls.asc, y1: o.base, kind: "text", vis: a > .02 });
}

/* ---------- point cloud (the Theory Gambit field): hex lattice, shock waves launched on every lock ---------- */
const PTS = []; for (let r = -1; r < 50; r++) for (let c = -1; c < 26; c++) PTS.push([c * 30 + (r & 1) * 15, r * 26]);
function waves(b) {
  const w = [{ b: 0, x: CX, y: 410, c: TOK.gold, s: 1 }, { b: 1.5, x: CX, y: 520, c: TOK.cyan, s: 1 }];
  for (let i = 0; i < N; i++) w.push({ b: lockB(i), x: CX, y: barY(i) + BH / 2, c: ZONES[LAYERS[i].z].c, s: 1 });
  w.push({ b: APEX, x: CX, y: Y0 - 22, c: TOK.gold, s: 1.8 }, { b: FIN + 1.5, x: CX, y: 340, c: TOK.gold, s: 1.4 }, { b: FIN + 5.5, x: CX, y: 690, c: TOK.bone, s: 1.3 });
  return w;
}
function field(b, built) {
  const g = fctx; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.filter = "none"; g.clearRect(0, 0, W, H);
  const ws = waves(b).filter(w => b - w.b > 0 && b - w.b < 2.2), k = kickE(b);
  for (const [px, py] of PTS) {
    let x = px + Math.sin(py * .012 + b * 1.3) * 4, y = py + Math.cos(px * .011 + b * 1.1) * 4, boost = 0, col = TOK.bone;
    for (const w of ws) { const db = b - w.b, r = db * 430 * w.s, dx = x - w.x, dy = y - w.y, d = Math.hypot(dx, dy) || 1, amp = Math.exp(-Math.pow((d - r) / 36, 2)) * 15 * (1 - db / 2.2) * w.s;
      if (amp > .3) { x += dx / d * amp; y += dy / d * amp; if (amp / 15 > boost) { boost = amp / 15; col = w.c; } } }
    const inside = y >= Y0 - 10 && Math.abs(x - CX) < hw(Math.min(y, Y0 + PH)) + 10 && y <= Y0 + PH + 10;
    const a = clamp(.3 + .12 * k + (inside ? .3 * built : 0) + boost * .8, 0, .98), s = 2 + .8 * k + boost * 3.2;
    g.fillStyle = rgba(col, a); g.fillRect(x - s / 2, y - s / 2, s, s);
  }
}
function knock(rects) {
  const g = fctx; g.globalCompositeOperation = "destination-out"; g.filter = "blur(14px)"; g.fillStyle = "#000";
  for (const r of rects) for (let n = 0; n < 2; n++) g.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
  g.filter = "none"; g.globalCompositeOperation = "source-over";
}

/* ---------- pyramid geometry ---------- */
function trap(ctx, i, pad = 0) { const y0 = barY(i), y1 = y0 + BH; ctx.beginPath(); ctx.moveTo(CX - hw(y0) + pad, y0); ctx.lineTo(CX + hw(y0) - pad, y0); ctx.lineTo(CX + hw(y1) - pad, y1); ctx.lineTo(CX - hw(y1) + pad, y1); ctx.closePath(); }
function bars(ctx, b, k) {
  const ga = seg(b, BUILD0 - .05, .3) * (b < FIN ? 1 : .6);
  ctx.save(); ctx.strokeStyle = rgba(TOK.bone, .12 * ga); ctx.lineWidth = 1; ctx.setLineDash([4, 6]); for (let i = 0; i < N; i++) { trap(ctx, i); ctx.stroke(); } ctx.restore();
  for (let i = N - 1; i >= 0; i--) {
    const Lb = lockB(i); if (b < Lb) continue; const z = ZONES[LAYERS[i].z], a = b - Lb, fl = Math.exp(-a * 7);
    const cb = CAS + .25 * i, cf = b >= cb ? Math.exp(-(b - cb) * 5) : 0, pf = b >= FIN + 5.5 ? Math.exp(-(b - FIN - 5.5) * 6) * .6 : 0, glow = Math.max(fl, cf, pf);
    ctx.save(); trap(ctx, i); const g = ctx.createLinearGradient(0, barY(i), 0, barY(i) + BH); g.addColorStop(0, rgba(z.c, .12 + .12 * k)); g.addColorStop(1, rgba(z.c, .26 + .1 * k));
    ctx.fillStyle = TOK.ink; ctx.fill(); ctx.fillStyle = g; ctx.fill();
    if (glow > .02) { ctx.fillStyle = rgba("#ffffff", .8 * glow); ctx.fill(); }
    ctx.lineWidth = 1.6; if (fl > .15) { ctx.save(); ctx.translate(-2.5, 0); ctx.strokeStyle = rgba(TOK.cyan, fl * .7); trap(ctx, i); ctx.stroke(); ctx.translate(5, 0); ctx.strokeStyle = rgba(TOK.rose, fl * .7); trap(ctx, i); ctx.stroke(); ctx.restore(); }
    ctx.shadowColor = rgba(z.c, .8); ctx.shadowBlur = 8 + 18 * glow; ctx.strokeStyle = rgba(z.c, .95); trap(ctx, i); ctx.stroke(); ctx.restore();
    reg({ id: "bar" + i, x0: CX - hw(barY(i) + BH), x1: CX + hw(barY(i) + BH), y0: barY(i), y1: barY(i) + BH, kind: "vis", vis: true });
    // label (the hero word lands here)
    const ymid = barY(i) + BH / 2, avail = 2 * hw(ymid) - 30, sz = Math.min(26, fitSize(LAYERS[i].n, avail, 26, .1)), tw = layoutW(LAYERS[i].n, sz);
    if (a >= 0) { ctx.save(); const Ls = layout(ctx, LAYERS[i].n, sz, sz * .1), x0 = CX - Ls.total / 2, base = ymid + Ls.asc / 2;
      ctx.fillStyle = glow > .5 ? TOK.void : TOK.bone; ctx.textBaseline = "alphabetic"; Ls.L.forEach(l => ctx.fillText(l.ch, x0 + l.x, base)); ctx.restore();
      reg({ id: "lab" + i, x0, x1: x0 + Ls.total, y0: base - Ls.asc, y1: base, kind: "text", own: "bar" + i, vis: true }); }
  }
}
function layoutW(s, size) { cx.save(); cx.font = `${size}px ${DISPLAY}`; let w = 0; for (const ch of s) w += cx.measureText(ch).width; cx.restore(); return w; }
function labelBase(i, sz) { cx.save(); cx.font = `${sz}px ${DISPLAY}`; const a = cx.measureText(LAYERS[i].n).actualBoundingBoxAscent; cx.restore(); return barY(i) + BH / 2 + a / 2; }

function glowDot(ctx, x, y, r, col, a = 1) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba("#ffffff", a)); g.addColorStop(.25, rgba(col, a * .6)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); }
function apex(ctx, b, k) {
  if (b < APEX) return; const a = b - APEX, y = Y0 - 22, pulse = 1 + .4 * k + .8 * Math.exp(-a * 6);
  ctx.save(); glowDot(ctx, CX, y, 46 * pulse, TOK.gold, .9); ctx.strokeStyle = rgba("#fff4d6", .95); ctx.lineWidth = 1.6; const L = 14 * pulse;
  ctx.beginPath(); ctx.moveTo(CX - L, y); ctx.lineTo(CX + L, y); ctx.moveTo(CX, y - L); ctx.lineTo(CX, y + L); ctx.stroke(); ctx.restore();
  reg({ id: "apex", x0: CX - 18, x1: CX + 18, y0: y - 18, y1: y + 18, kind: "vis", vis: true });
}
function traveler(ctx, b) {
  if (b < BUILD0 + .75 || b > FIN) return; let kk = clamp(Math.floor((b - BUILD0) / SLOT), 0, N - 1); const nowI = N - 1 - kk;
  const prevI = Math.min(N - 1, nowI + 1), pp = (i) => [CX + hw(barY(i) + BH / 2), barY(i) + BH / 2];
  const t = seg(b, slamB(nowI) + .75, .25), A = pp(prevI), B = pp(nowI), e = io3(t), x = lerp(A[0], B[0], e), y = lerp(A[1], B[1], e);
  glowDot(ctx, x, y, 16, TOK.gold, .9);
}

/* ---------- HUD (margins only) ---------- */
function hud(ctx, b, f) {
  const t = f / FPS, k = kickE(b), M = o => mono(ctx, Object.assign({ hud: true, size: 12, ls: 3.5, col: TOK.fog }, o));
  ctx.save(); ctx.strokeStyle = rgba(TOK.bone, .3); ctx.lineWidth = 1;
  for (const [x, y, sx, sy] of [[24, 24, 1, 1], [W - 24, 24, -1, 1], [24, H - 24, 1, -1], [W - 24, H - 24, -1, -1]]) { ctx.beginPath(); ctx.moveTo(x, y + sy * 18); ctx.lineTo(x, y); ctx.lineTo(x + sx * 18, y); ctx.stroke(); }
  ctx.restore(); M({ s: "STRATEGY PYRAMID", x: 56, y: 150, col: TOK.bone, id: "hud-n" });
  M({ s: `00:${String(Math.floor(t)).padStart(2, "0")}:${String(f % FPS).padStart(2, "0")}`, x: 664, y: 150, al: "r", id: "hud-t" });
  const x0 = 56, x1 = 664; ctx.save(); ctx.fillStyle = rgba(TOK.bone, .14); ctx.fillRect(x0, 1046, x1 - x0, 1); ctx.fillStyle = TOK.bone; ctx.fillRect(x0, 1045, (x1 - x0) * clamp(t / DUR), 2);
  for (let i = 0; i < TOTAL; i++) { const on = i === Math.floor(b), x = x0 + (x1 - x0) * i / (TOTAL - 1), h = on ? 5 + 6 * k : 3; ctx.fillStyle = on ? TOK.gold : rgba(TOK.bone, .3); ctx.fillRect(x - .5, 1045 - h + 1, 1, h); } ctx.restore();
  M({ s: `BEAT ${String(clamp(Math.floor(b) + 1, 1, TOTAL)).padStart(2, "0")} / ${TOTAL}`, x: 56, y: 1078 }); M({ s: "92 BPM", x: 664, y: 1078, al: "r", id: "hud-bpm" });
}

/* ---------- frame ---------- */
window.renderFrame = function (f, wantPixels) {
  F = f; REG = []; const t = f / FPS, b = t / T + LEAD, k = kickE(b), ctx = cx;
  SH = Math.sin(f * 2.7) * 3 * k;
  const built = clamp((b - BUILD0) / (SLOT * N - 4)), hook = b < BUILD0, fin = b >= FIN;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = "none"; ctx.globalAlpha = 1; ctx.fillStyle = TOK.void; ctx.fillRect(0, 0, W, H);
  // aura behind the pyramid: warms as the layers stack
  const ag = ctx.createRadialGradient(CX, Y0 + 260, 0, CX, Y0 + 260, 520); ag.addColorStop(0, rgba(TOK.gold, .05 + .09 * built + .03 * k)); ag.addColorStop(.5, rgba(TOK.cyan, .03 * built)); ag.addColorStop(1, rgba(TOK.void, 0)); ctx.fillStyle = ag; ctx.fillRect(0, 0, W, H);
  field(b, built); knock(hook ? [[40, 200, 680, 660]] .concat([[40, 948, 680, 996]]) : [[40, 196, 680, 414], [40, 948, 680, 996]]); ctx.drawImage(FL, 0, 0);

  // HOOK
  if (hook) {
    const out = seg(b, BUILD0 - .4, .3), a = 1 - out, up = 0;
    mono(ctx, { s: "ANATOMY OF A", x: 56, y: 214, size: 13, ls: 6, col: TOK.gold, a: Math.max(0, 1 - out * 4) * clamp((b - .05) * 8), id: "hook-eyebrow", n: undefined });
    const s1 = fitSize("STRATEGY", 584, 190, .015), s2 = fitSize("PYRAMID", 584, 190, .015);
    ctx.save(); ctx.translate(0, up);
    heroWord(ctx, { s: "STRATEGY", size: s1, base: 232 + s1 * .86 + 30, style: 0, lp: b, col: TOK.bone, tr: .015, alpha: a, clip: [56, 246, 640, 620], id: "hook1" });
    heroWord(ctx, { s: "PYRAMID", size: s2, base: 232 + s1 * .86 + 30 + s2 * .86 + 34, style: 6, lp: b - 1.5, col: TOK.bone, tr: .015, alpha: a, clip: [56, 246, 640, 620], id: "hook2" });
    { const s3 = "TEN LAYERS  ·  ONE DIRECTION", nn = Math.ceil(s3.length * clamp((b - 2.6) / .8)); mono(ctx, { s: s3, n: nn, x: CX, y: 640, al: "c", size: 16, ls: 5, col: TOK.fog, a: a, id: "hook3" }); }
    ctx.restore();
    // reg boxes were registered untranslated: shift them with the exit
    for (const r of REG) if (r.id === "hook1" || r.id === "hook2") { r.y0 += up; r.y1 += up; }
  }
  // BUILD
  if (b >= BUILD0 - .05) {
    bars(ctx, b, k); apex(ctx, b, k); traveler(ctx, b);
    const clip = [56, 246, 640, 412];
    if (!fin) {
      const kk = clamp(Math.floor((b - BUILD0) / SLOT), 0, N - 1), i = N - 1 - kk, lp = b - slamB(i), z = ZONES[LAYERS[i].z];
      mono(ctx, { s: `LAYER ${String(kk + 1).padStart(2, "0")} / 10`, x: 56, y: 214, size: 13, ls: 6, col: z.c, a: clamp(lp * 10), id: "eyebrow" });
      const word = LAYERS[i].n, size = fitSize(word, 584, 150, .02), base = 392, own = "bar" + i;
      const hero = { s: word, size, base, style: STYLE[i], lp, col: i === 0 ? TOK.gold : TOK.bone, tr: .02, clip, id: "hero", own, D: i === 0 ? .4 : .2, glow: z.c, toBase: labelBase(i, Math.min(26, fitSize(word, 2 * hw(barY(i) + BH / 2) - 30, 26, .1))) };
      if (lp < .75) heroWord(ctx, hero);
      else if (lp < 1) flyWord(ctx, hero, (lp - .75) / .25);
      else if (lp < 1.35) outlineWord(ctx, { s: word, size, base, col: z.c, tr: .02, id: "hero" }, .4 * (1 - (lp - 1) / .35));
      // question + definition: held long enough to read, fades before the next word slams
      const [q, st, sub] = DEFS[i], dl = lp - 1.45, da = 1 - seg(lp, SLOT - .3, .25);
      if (dl > 0) {
        mono(ctx, { s: q, n: Math.ceil(q.length * clamp(dl / .35)), x: CX, y: 288, al: "c", size: 16, ls: 4, col: z.c, a: da, id: "def-q" });
        heroWord(ctx, { s: st, size: fitSize(st, 584, 46, .02), base: 354, style: 3, lp: dl - .15, col: TOK.bone, tr: .02, clip, id: "def-s", alpha: da, D: .35 });
        mono(ctx, { s: sub, x: CX, y: 392, al: "c", size: 15, ls: 3, col: TOK.fog, a: da * clamp((dl - .6) / .3), id: "def-sub" });
      }
      // caption
      const cb = lockB(i), ca = b - cb;
      if (ca >= 0) { const txt = LAYERS[i].cap, tag = z.n + "  ·  "; const nshow = Math.ceil((tag.length + txt.length) * clamp(ca / .3));
        ctx.save(); ctx.font = `16px ${MONO}`; ctx.letterSpacing = "4px"; const tw = ctx.measureText(tag + txt).width - 4, x0 = CX - tw / 2, tagW = ctx.measureText(tag).width; ctx.restore();
        mono(ctx, { s: tag, n: Math.min(nshow, tag.length), x: x0, y: 978, size: 16, ls: 4, col: z.c, id: "cap-tag" });
        mono(ctx, { s: txt, n: Math.max(0, nshow - tag.length), x: x0 + tagW, y: 978, size: 16, ls: 4, col: TOK.bone, id: "cap-txt", a: nshow > tag.length ? 1 : 0 }); }
    } else {
      // FINALE: payoff line while the cascade runs top to bottom on 16ths
      const l1 = fitSize("START WITH", 584, 74, .03), l2 = fitSize("WHY.", 584, 128, .03), fclip = [56, 196, 640, 412];
      heroWord(ctx, { s: "START WITH", size: l1, base: 196 + 54 + l1 * .15, style: 2, lp: b - FIN, col: TOK.bone, tr: .03, clip: fclip, id: "fin1" });
      heroWord(ctx, { s: "WHY.", size: l2, base: 396, style: 9, lp: b - FIN - 1.5, col: TOK.gold, tr: .03, clip: fclip, id: "fin2", D: .4 });
      const cap = b < FIN + 3 ? ["EVERY LAYER", "ANSWERS THE ONE ABOVE"] : ["ALIGN THE WHOLE", "PYRAMID."];
      const ca = b < FIN + 3 ? b - FIN : b - FIN - 3, nn = Math.ceil((cap[0].length + 5 + cap[1].length) * clamp(ca / .4));
      ctx.save(); ctx.font = `16px ${MONO}`; ctx.letterSpacing = "4px"; const tag = cap[0] + "  ·  ", tw = ctx.measureText(tag + cap[1]).width - 4, x0 = CX - tw / 2, tagW = ctx.measureText(tag).width; ctx.restore();
      mono(ctx, { s: tag, n: Math.min(nn, tag.length), x: x0, y: 978, size: 16, ls: 4, col: TOK.gold, id: "cap-tag" });
      mono(ctx, { s: cap[1], n: Math.max(0, nn - tag.length), x: x0 + tagW, y: 978, size: 16, ls: 4, col: TOK.bone, id: "cap-txt", a: nn > tag.length ? 1 : 0 });
    }
  }
  hud(ctx, b, f);
  // finish: vignette, grain, flash on hits, fade out
  const vg = ctx.createRadialGradient(W / 2, H / 2, 380, W / 2, H / 2, 860); vg.addColorStop(0, rgba(TOK.void, 0)); vg.addColorStop(1, rgba(TOK.void, .6)); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  const hitB = [0, 1.5, ...LAYERS.map((_, i) => lockB(i)), FIN + 1.5, FIN + 5.5].reduce((m, x) => b >= x ? Math.max(m, Math.exp(-(b - x) * 9)) : m, 0); if (hitB > .02) { ctx.fillStyle = rgba("#ffffff", .07 * hitB); ctx.fillRect(0, 0, W, H); }
  ctx.save(); ctx.globalAlpha = .02; ctx.globalCompositeOperation = "screen"; for (let x = -(f * 53 % 256); x < W; x += 256) for (let y = -(f * 97 % 256); y < H; y += 256) ctx.drawImage(grain, x, y); ctx.restore();
  const fo = seg(t, DUR - .6, .6); if (fo > 0) { ctx.fillStyle = rgba(TOK.void, fo); ctx.fillRect(0, 0, W, H); }
  return { v: violations(), png: wantPixels ? stage.toDataURL("image/png").slice(22) : null };
};
