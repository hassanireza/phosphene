"use strict";
/* Atelier Aura promo engine: brand tokens, easing, beat clock, text system with a
   collision registry, brand geometry (ported from src/brand/geometry.ts) and the
   aura field. Everything is a pure function of the frame number. */
const W = 720, H = 1280, FPS = 30, DURATION = 13, SLOPE = 1.5;   // 9:16 reel
const SAFE = { x0: 56, x1: 640, y0: 196, y1: 960 };   // Reels-safe: clear of the top profile bar, the bottom caption stack and the right action rail

/* ---------- tokens (src/styles/tokens.css, Abyssal Liturgy) ---------- */
const C = {
  void: "#08090b", charcoal: "#0d1013", deep: "#12161a", bone: "#e6e3da", bone2: "#dcd9cf",
  fog: "#9aa3a8", ash: "#7f8589", silver: "#7c8891", silverB: "#c9cfd2",
  dia: "#94bcd8", diaDeep: "#5d7f9a", diaLight: "#cfe6f5", diaPeak: "#f4fbff", diaInk: "#4a6a84",
  ink2: "#3f474c", ink3: "#586065", cyan: "#6ee8ff", violet: "#b096ff", rose: "#ff96d6", amber: "#ffd68c",
};
// Brand stacks. Cormorant Garamond / Jost / JetBrains Mono lead; the installed fallbacks keep the render identical in spirit when they are absent.
const FONT = {
  d: '"Cormorant Garamond","EB Garamond","Crimson Text",Georgia,serif',
  s: '"Jost","DM Sans",system-ui,sans-serif',
  m: '"JetBrains Mono","DejaVu Sans Mono",ui-monospace,monospace',
};
function theme(g) {
  return g === "void"
    ? { g, bg: C.void, fg: C.bone, fg2: C.fog, fg3: C.ash, hair: "rgba(214,219,222,0.12)", strong: "rgba(214,219,222,0.30)", acc: C.dia, card: C.charcoal, inv: C.bone, invFg: C.void }
    : { g, bg: C.bone, fg: C.void, fg2: C.ink2, fg3: C.ink3, hair: "rgba(8,9,11,0.14)", strong: "rgba(8,9,11,0.32)", acc: C.diaInk, card: C.void, inv: C.void, invFg: C.bone };
}
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

/* ---------- math + easing ---------- */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (b, start, dur) => clamp((b - start) / dur);
function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t;
  return x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, t = x; for (let i = 0; i < 24; i++) { const v = X(t); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; } return Y(t); };
}
const LIT = bezier(0.16, 0.4, 0.15, 1);            // --ease-liturgy
const o5 = x => 1 - Math.pow(1 - clamp(x), 5);
const o3 = x => 1 - Math.pow(1 - clamp(x), 3);
const io3 = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const frac = x => x - Math.floor(x);

/* ---------- beat clock: the only source of timing ---------- */
const BT = { period: BEATS.period, offset: BEATS.offset };
const beatAt = t => (t - BT.offset) / BT.period;
const kickE = b => b < 0 ? 0 : Math.exp(-5.5 * frac(b));           // fires on every beat
const hatE = b => b < 0 ? 0 : Math.exp(-10 * frac(b * 2));         // fires on every eighth
const stepB = (b, k = .5) => Math.floor(b) + LIT(clamp(frac(b) / k)); // staircase: advances on the beat, settles before the next

/* ---------- render state ---------- */
let DRY = false, SCENE = "", REG = [], KNOCK = [];
const stage = document.getElementById("cv");
function hit(a, b, gap) { return a.x0 < b.x1 + gap && b.x0 < a.x1 + gap && a.y0 < b.y1 + gap && b.y0 < a.y1 + gap; }

/* ---------- text system ---------- */
function setFont(ctx, o, size) {
  ctx.font = `${o.it ? "italic " : ""}${o.w || 400} ${size}px ${FONT[o.f || "s"]}`;
  ctx.letterSpacing = (o.ls || 0) + "px";
}
function measure(ctx, o) {
  let size = o.size; setFont(ctx, o, size);
  let wd = ctx.measureText(o.s).width - (o.ls || 0);
  if (o.max && wd > o.max) { size *= o.max / wd; setFont(ctx, o, size); wd = ctx.measureText(o.s).width - (o.ls || 0); }
  const m = ctx.measureText(o.s);
  const x0 = o.al === "c" ? o.x - wd / 2 : o.al === "r" ? o.x - wd : o.x;
  return { size, wd, x0, x1: x0 + wd, y0: o.y - m.actualBoundingBoxAscent, y1: o.y + m.actualBoundingBoxDescent };
}
/** Draws one string with a beat-timed entrance. p = 0..1 entrance progress.
    fx: rise (masked slide, the site's SplitText), slam, track, fade, wipe, type, none. */
function T(ctx, o) {
  ctx.save();
  const mm = measure(ctx, o), size = mm.size, p = o.p === undefined ? 1 : o.p;
  const box = { x0: mm.x0, x1: mm.x1, y0: mm.y0, y1: mm.y1, id: o.id || o.s, scene: SCENE, kind: "text", hud: !!o.hud, vis: p > 0.01 };
  REG.push(box);
  if (DRY || p <= 0) { ctx.restore(); return mm; }
  const e = LIT(p), fx = o.fx || "rise";
  let x = mm.x0, y = o.y, alpha = o.a === undefined ? 1 : o.a;
  ctx.fillStyle = o.col; ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
  if (fx === "rise") {
    ctx.beginPath(); ctx.rect(x - 10, o.y - size * 0.98, mm.wd + 20, size * 1.38); ctx.clip();
    y = o.y + (1 - e) * size * 1.18;
  } else if (fx === "fade") { alpha *= e; y += 16 * (1 - e); if (p < 1) ctx.filter = `blur(${(4 * (1 - e)).toFixed(2)}px)`; }
  else if (fx === "slam") {
    alpha *= clamp(p * 7); const sc = 1 + (1 - o5(p)) * 0.2, cx = mm.x0 + mm.wd / 2, cy = o.y - size * 0.3;
    ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
    if (p < 1) ctx.filter = `blur(${(10 * (1 - o5(p))).toFixed(2)}px)`;
  } else if (fx === "track") {
    const n = Math.max(1, o.s.length - 1), ls = lerp((o.ls || 0) + size * 0.55, o.ls || 0, e);
    ctx.letterSpacing = ls + "px"; const w2 = ctx.measureText(o.s).width - ls;
    x = o.al === "c" ? o.x - w2 / 2 : o.al === "r" ? o.x - w2 : o.x; alpha *= clamp(p * 3);
    box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x + w2);
  } else if (fx === "wipe") { ctx.beginPath(); ctx.rect(x - 8, mm.y0 - 8, (mm.wd + 16) * LIT(p), mm.y1 - mm.y0 + 16); ctx.clip(); }
  else if (fx === "type") { o = Object.assign({}, o, { s: o.s.slice(0, Math.ceil(o.s.length * p)) }); }
  ctx.globalAlpha = alpha;
  if (o.glow) { ctx.shadowColor = rgba(C.dia, 0.9); ctx.shadowBlur = o.glow * (0.5 + 0.5 * (o.pulse || 0)); }
  ctx.fillText(o.s, x, y);
  ctx.restore();
  return mm;
}
function wrap(ctx, o, maxW) {
  setFont(ctx, o, o.size); const words = o.s.split(" "), lines = []; let cur = "";
  for (const w of words) { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width - (o.ls || 0) > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
/** A registered visual region (panels, marks). Text must keep clear of these. */
function VIS(id, x0, y0, x1, y1, on = true) { REG.push({ id, x0, y0, x1, y1, scene: SCENE, kind: "vis", vis: on, hud: false }); }

/* ---------- primitives ---------- */
function line(ctx, x0, y0, x1, y1, col, a = 1, lw = 1) { if (DRY) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore(); }
function fillBg(ctx, th) { if (DRY) return; ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, H); }
function glowDot(ctx, x, y, r, a = 1) {
  if (DRY) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(C.diaPeak, a)); g.addColorStop(.25, rgba(C.diaLight, a * .55)); g.addColorStop(1, rgba(C.dia, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

/* ---------- brand geometry (ported 1:1 from src/brand/geometry.ts) ---------- */
const MARK = { size: 120, stroke: 2.2, light: { cx: 60, cy: 76, r: 3.2 },
  strokes: [["M10 108 L60 8 L110 108", .95, 0], ["M27 108 L60 42 L93 108", .62, .15], ["M44 108 L60 76 L76 108", .34, .3], ["M23.5 82 Q60 50 96.5 82", .8, .55], ["M35.5 92 Q60 70 84.5 92", .48, .7]] };
const WORD = { cap: 20, stroke: 2, tracking: 7.5, gap: 15, g: {
  A: ["M0 20 L9 0 L18 20 M4.6 12.6 Q9 9.4 13.4 12.6", 18], T: ["M0 1 H14 M7 1 V20", 14], E: ["M12 1 H1 V19 H12 M1 10 H10", 12], L: ["M1 0 V19 H12", 12],
  I: ["M1 0 V20", 2], R: ["M1 20 V1 H8 A5 5 0 0 1 8 11 H1 M7.5 11 L13.5 20", 14], U: ["M1 1 V13 A6.5 6.5 0 0 0 14 13 V1", 15] } };
function shiftPath(d, dx, dy) {
  const tk = d.match(/[A-Za-z]|-?\d*\.?\d+/g) || [], out = []; let cmd = "", ai = 0;
  for (const t of tk) {
    if (/[A-Za-z]/.test(t)) { cmd = t; ai = 0; out.push(t); continue; }
    const n = parseFloat(t); let v = n;
    if (cmd === "M" || cmd === "L" || cmd === "Q") v = n + (ai % 2 === 0 ? dx : dy); else if (cmd === "H") v = n + dx; else if (cmd === "V") v = n + dy;
    else if (cmd === "A") { const k = ai % 7; if (k === 5) v = n + dx; else if (k === 6) v = n + dy; }
    out.push(String(Math.round(v * 100) / 100)); ai++;
  } return out.join(" ");
}
function buildWord(text) {
  let x = 0; const parts = [];
  for (const ch of text) { if (ch === " ") { x += WORD.gap; continue; } const g = WORD.g[ch]; if (!g) continue; parts.push(shiftPath(g[0], x, 0)); x += g[1] + WORD.tracking; }
  return { d: parts.join(" "), width: x - WORD.tracking };
}
const WORDMARK = buildWord("ATELIER AURA");
const svgNS = "http://www.w3.org/2000/svg", meas = document.createElementNS(svgNS, "svg"); meas.style.cssText = "position:absolute;visibility:hidden"; document.body.appendChild(meas);
function plen(d) { const p = document.createElementNS(svgNS, "path"); p.setAttribute("d", d); meas.appendChild(p); const l = p.getTotalLength(); meas.removeChild(p); return l; }
MARK.strokes.forEach(s => { s.push(new Path2D(s[0]), plen(s[0])); });
const WM = { path: new Path2D(WORDMARK.d), len: plen(WORDMARK.d) };

/** The apex mark, drawn stroke by stroke like the preloader. sec = seconds of draw time. */
function drawMark(ctx, cx, cy, size, sec, col, lightCol) {
  if (DRY) return; const s = size / MARK.size; ctx.save(); ctx.translate(cx - size / 2, cy - size / 2); ctx.scale(s, s);
  ctx.lineWidth = MARK.stroke; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = col;
  for (const [, op, delay, path, len] of MARK.strokes) {
    const k = LIT(clamp((sec - delay) / 1.0)); if (k <= 0) continue;
    ctx.globalAlpha = op; ctx.setLineDash([len, len + 2]); ctx.lineDashOffset = len * (1 - k); ctx.stroke(path);
  }
  const lk = LIT(clamp((sec - 1.15) / 0.8)); ctx.setLineDash([]);
  if (lk > 0) { ctx.globalAlpha = lk; ctx.fillStyle = lightCol; ctx.beginPath(); ctx.arc(MARK.light.cx, MARK.light.cy, MARK.light.r, 0, 6.2832); ctx.fill(); }
  ctx.restore();
}
function drawWordmark(ctx, x, y, width, p, col) {
  if (DRY) return; const s = width / WORDMARK.width; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineWidth = WORD.stroke; ctx.strokeStyle = col; ctx.lineCap = "round";
  ctx.globalAlpha = clamp(p * 2); ctx.setLineDash([WM.len, WM.len + 2]); ctx.lineDashOffset = WM.len * (1 - LIT(p)); ctx.stroke(WM.path); ctx.restore();
}

/* ---------- aura field (canvas port of src/gl/shaders.ts: nested chevrons, warped, one cold light) ---------- */
const FL = document.createElement("canvas"); FL.width = W; FL.height = H; const fctx = FL.getContext("2d");
const nz = (x, y, t) => (Math.sin(x * 1.7 + t * 1.1 + Math.sin(y * 1.3 - t * .7)) + Math.sin(y * 2.1 - t * .9 + Math.sin(x * 1.1 + t * .5)) + Math.sin((x + y) * 1.3 + t * .6)) / 3;
/** o: ground, cx, cy, b (beat), spacing, warp, alpha, halo, knock(bool) */
function field(ctx, o) {
  if (DRY) return; const th = theme(o.ground), V = o.ground === "void", b = o.b, k = kickE(b), g = fctx;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.filter = "none"; g.clearRect(0, 0, W, H);
  const R = o.halo || 560, gr = g.createRadialGradient(o.cx, o.cy + 24, 0, o.cx, o.cy + 24, R);
  gr.addColorStop(0, rgba(C.diaPeak, (V ? .5 : .95) * (.65 + .35 * k))); gr.addColorStop(.1, rgba(C.diaLight, V ? .32 : .6)); gr.addColorStop(.4, rgba(C.dia, V ? .14 : .26)); gr.addColorStop(1, rgba(C.dia, 0));
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);   // the light itself is never knocked out; only the hairlines make room for type
  const sp = o.spacing || 92, shift = stepB(b), t = b * 0.5, warp = (o.warp === undefined ? 1 : o.warp);
  const ink = V ? C.bone : C.void, REF = Math.hypot(W, H) * 0.45;   // falloff reference is aspect independent, so 16:9 and 9:16 read the same
  g.lineWidth = 1.25; g.lineJoin = "round"; g.lineCap = "round";
  // Cover every band that can touch the frame, so nothing pops in or out when the staircase steps.
  const iMin = Math.floor((-o.cy - 40) / sp) - 1, iMax = Math.ceil((H + SLOPE * Math.max(o.cx, W - o.cx) + 40 - o.cy) / sp) + 1;
  for (let i = iMin; i <= iMax; i++) {
    const gl = (i - frac(shift)) * sp, u = gl / REF;     // frac(shift) only ever grows within a beat, then the pattern repeats exactly
    const fall = Math.exp(-Math.max(u + 0.1, 0) * 1.5); if (fall < .02) continue;
    const pts = [];
    for (let dx = -(o.cx + 60); dx <= W - o.cx + 60; dx += 10) {
      const ad = Math.abs(dx), taper = clamp(ad / 220);                  // the apex stays crisp, the arms breathe
      // Mirror symmetric, vertical only: the chevron keeps its geometry, left and right arms always agree.
      const wy = warp * taper * nz(ad * .004, (o.cy + gl) * .003, t) * 16;
      pts.push([o.cx + dx, o.cy + gl - SLOPE * ad + wy]);
    }
    const draw = (col, a, oy) => { g.strokeStyle = col; g.globalAlpha = a; g.beginPath(); pts.forEach((p, j) => j ? g.lineTo(p[0], p[1] + oy) : g.moveTo(p[0], p[1] + oy)); g.stroke(); };
    const a = (V ? .5 : .55) * fall * (o.alpha === undefined ? 1 : o.alpha) * (.8 + .2 * k);
    const d = 1 + 1.6 * k;   // dispersion: glints only, never a fill, never text
    draw(C.cyan, a * .16, -d); draw(C.rose, a * .14, d); draw(ink, a, 0);
  }
  g.globalAlpha = 1;
  if (o.knock !== false) {   // lines fade out smoothly around type and visuals instead of being cut by a hard edge
    g.globalCompositeOperation = "destination-out"; g.filter = "blur(16px)"; g.fillStyle = "#000";
    for (const r of KNOCK) for (let n = 0; n < 2; n++) g.fillRect(r.x0 - 30, r.y0 - 26, r.x1 - r.x0 + 60, r.y1 - r.y0 + 52);
    g.filter = "none"; g.globalCompositeOperation = "source-over";
  }
  ctx.drawImage(FL, 0, 0);
  glowDot(ctx, o.cx, o.cy + 6, 26 + 20 * k, .9);
}
