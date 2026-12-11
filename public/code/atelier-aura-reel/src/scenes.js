"use strict";
/* Reel cut, reordered for retention: hook, promise, brand reveal, services, process, order, end card. 134 BPM, one beat = 0.4479 s, 29 beats = 12.99 s. Every entrance, cut and
   pulse below is placed on a beat number (or an eighth: +.5). Copy follows the site's own voice. */
const COPY = {
  eyebrow: "MOTION GRAPHICS AND VIDEO STUDIO",
  hero: ["Brands,", "set in", "motion."],
  lede: "Brand films, explainers and interactive worlds, directed and built frame by frame.",
  stop: [["They ", "stop."], ["They ", "watch."], ["They ", "remember."]],
  services: [
    { t: ["Motion", "graphics"], tag: "Explainers that explain. Stories that stay.", out: ["Explainer and product films", "Logo and identity animation", "Title sequences", "Social and broadcast cut-downs"], study: "flow", lab: ["STUDY 01 · FLOW FIELD", "VECTOR NOISE"] },
    { t: ["Brand", "films"], tag: "Direction, edit, color and sound. Considered at every size.", out: ["Concept and scripting", "Editing and pacing", "Color and sound design", "Multi-format delivery"], study: "orbit", lab: ["STUDY 02 · ORBIT", "PARAMETRIC ELLIPSES"] },
    { t: ["Identity", "in motion"], tag: "Logos that move like they mean it.", out: ["Motion principles", "Animated logo suites", "Template kits", "Brand guidelines"], study: "echo", lab: ["STUDY 04 · ECHO", "LOOPED TRANSFORMS"] },
    { t: ["Interactive", "web"], tag: "Worlds that answer back.", out: ["Scroll driven storytelling", "WebGL and shader visuals", "Design systems in code", "Performance tuned builds"], study: "needle", lab: ["STUDY 03 · NEEDLE GRID", "PHASE OFFSET WAVES"] },
  ],
  steps: [["01", "Discover", "Your audience, message and channel, distilled into one clear direction.", "BRIEF AND DIRECTION"], ["02", "Storyboard", "Scripts, boards and style frames. See it before it moves.", "BOARDS AND STYLE FRAMES"],
    ["03", "Animate", "Design and motion in one pass, with review points you can count on.", "ANIMATIC TO FINAL CUT"], ["04", "Deliver", "Masters, cut-downs and source in every format you need.", "MASTERS, CUT-DOWNS, SOURCE"]],
  url: "ATELIERAURA.GITHUB.IO",
};
const pad2 = n => String(n).padStart(2, "0");
const CX = 348;   // optical centre of the safe column

/* ---------- HUD: sits above the Reels top bar and just over the caption zone ---------- */
function hud(ctx, b, th) {
  const t = Math.min(DURATION, b * BT.period + BT.offset), fr = Math.floor(clamp(t, 0, DURATION) * FPS), k = kickE(b), M = o => T(ctx, Object.assign({ hud: true, fx: "none", f: "m", size: 12, w: 400, ls: 3.5, col: th.fg3 }, o));
  if (!DRY) { ctx.save(); ctx.strokeStyle = th.strong; ctx.lineWidth = 1;
    for (const [x, y, sx, sy] of [[24, 24, 1, 1], [W - 24, 24, -1, 1], [24, H - 24, 1, -1], [W - 24, H - 24, -1, -1]]) { ctx.beginPath(); ctx.moveTo(x, y + sy * 18); ctx.lineTo(x, y); ctx.lineTo(x + sx * 18, y); ctx.stroke(); } ctx.restore(); }
  M({ s: "ATELIER AURA", x: 56, y: 150, id: "hud-name", col: th.fg });
  M({ s: `00:${pad2(Math.floor(fr / FPS))}:${pad2(fr % FPS)}`, x: 664, y: 150, al: "r", id: "hud-tc", col: th.fg2 });
  const x0 = 56, x1 = 664, n = 29;
  if (!DRY) { ctx.save(); ctx.fillStyle = th.hair; ctx.fillRect(x0, 1000, x1 - x0, 1); ctx.fillStyle = th.fg; ctx.fillRect(x0, 999, (x1 - x0) * clamp(t / DURATION), 2);
    for (let i = 0; i < n; i++) { const on = i === Math.floor(b), x = x0 + (x1 - x0) * i / (n - 1), h = on ? 5 + 5 * k : 3; ctx.fillStyle = on ? th.acc : th.strong; ctx.fillRect(x - .5, 999 - h + 1, 1, h); } ctx.restore(); }
  M({ s: `BEAT ${pad2(clamp(Math.floor(b) + 1, 1, 29))} / 29`, x: 56, y: 1030, id: "hud-beat" });
  M({ s: "134 BPM", x: 664, y: 1030, al: "r", id: "hud-bpm" });
}
const rule = (ctx, th, x0, x1, y, p, a = 1) => line(ctx, x0, y, x0 + (x1 - x0) * LIT(p), y, th.strong, a);
const tag = (ctx, th, s, lb, id, y = 226) => T(ctx, { s, x: 56, y, f: "m", size: 13, ls: 5, col: th.acc, p: seg(lb, 0, .7), fx: "type", id });

/* ---------- S5 hook (beats 0-2, Bone): the question opens on the drop ---------- */
function S5(ctx, b, lb, th) {
  fillBg(ctx, th); field(ctx, { ground: "bone", cx: 470, cy: 830, b, halo: 600, spacing: 96 });
  tag(ctx, th, "START A PROJECT", lb, "eyebrow");
  const L = [["Have a", 0, 380, 0], ["story that", .3, 536, 0], ["should", 1, 692, 0], ["move?", 2, 848, 1]];
  L.forEach(([s, at, y, acc], i) => T(ctx, { s, x: 56, y, f: "d", w: 300, it: !!acc, size: 140, max: 580, col: acc ? th.acc : th.fg, p: seg(lb, at, .55), fx: acc ? "slam" : "rise", id: "l" + i }));
  wrap(ctx, { s: "Tell us the idea, the audience and the timeline.", size: 22, w: 300, f: "s" }, 584).forEach((l, i) => T(ctx, { s: l, x: 56, y: 912 + i * 30, f: "s", w: 300, size: 22, col: th.fg2, p: seg(lb, 2.2 + i * .12, .6), fx: "fade", id: "sub" + i }));
  hud(ctx, b, th);
}
/* ---------- S2 They stop. They watch. They remember. (beats 3-6, Void) ---------- */
function S2(ctx, b, lb, th) {
  fillBg(ctx, th); const kinds = ["needle", "orbit", "echo", "needle"], verbs = ["stop.", "watch.", "remember."];
  verbs.forEach((v, i) => {
    const y0 = 200 + i * 190;
    T(ctx, { s: "THEY", x: 56, y: y0 + 30, f: "m", size: 14, ls: 9, col: th.fg3, p: seg(lb, i, .4), fx: "fade", id: "they" + i });
    T(ctx, { s: v, x: 56, y: y0 + 152, f: "d", w: 300, it: true, size: 130, max: 584, col: th.acc, p: seg(lb, i + .1, .55), fx: "slam", glow: 26, pulse: kickE(b), id: "v" + i });
    line(ctx, 56, y0 + 186, 56 + 584 * LIT(seg(lb, i + .2, .6)), y0 + 186, th.hair);
  });
  const k = Math.min(3, Math.floor(lb)); studyPanel(ctx, "panel", { x: 56, y: 790, w: 584, h: 160 }, kinds[k], b, th, seg(lb, 0, .6));
  hud(ctx, b, th);
}
/* ---------- S1 brand reveal (beats 7-10, Bone) ---------- */
function S1(ctx, b, lb, th) {
  fillBg(ctx, th); field(ctx, { ground: "bone", cx: 450, cy: 560, b, halo: 560, spacing: 96 });
  T(ctx, { s: COPY.eyebrow, x: 56, y: 232, f: "m", size: 12, ls: 4.5, col: th.fg3, max: 584, p: seg(lb, 0, .9), fx: "type", id: "eyebrow" });
  T(ctx, { s: COPY.hero[0], x: 56, y: 410, f: "d", w: 300, size: 176, max: 584, col: th.fg, p: seg(lb, 0, .6), fx: "rise", id: "h1" });
  T(ctx, { s: COPY.hero[1], x: 56, y: 570, f: "d", w: 300, size: 176, max: 584, col: th.fg, p: seg(lb, 1, .6), fx: "rise", id: "h2" });
  T(ctx, { s: COPY.hero[2], x: 56, y: 730, f: "d", w: 300, it: true, size: 176, max: 584, col: th.acc, p: seg(lb, 2, .6), fx: "rise", id: "h3" });
  VIS("mark", 76, 800, 236, 960, lb > 2.9); drawMark(ctx, 156, 880, 160, Math.max(0, lb - 2.9) * BT.period * 2.2, th.fg, C.diaInk);
  wrap(ctx, { s: COPY.lede, size: 21, w: 300, f: "s" }, 370).forEach((s, i) => T(ctx, { s, x: 270, y: 846 + i * 31, f: "s", w: 300, size: 21, col: th.fg2, p: seg(lb, 3 + i * .12, .7), fx: "fade", id: "lede" + i }));
  hud(ctx, b, th);
}
/* ---------- S3 services (two beats each, alternating ground) ---------- */
function service(k) {
  return (ctx, b, lb, th) => {
    const s = COPY.services[k]; fillBg(ctx, th);
    studyPanel(ctx, "panel", { x: 56, y: 200, w: 584, h: 300 }, s.study, b, th, seg(lb, 0, .6));
    line(ctx, 56, 514, 640, 514, th.strong, seg(lb, 0, .5));
    T(ctx, { s: s.lab[0], x: 56, y: 540, f: "m", size: 12, ls: 3, col: th.fg, p: seg(lb, .3, .5), fx: "fade", id: "lab0" });
    T(ctx, { s: s.lab[1], x: 640, y: 540, al: "r", f: "m", size: 11, ls: 2.5, col: th.fg3, max: 280, p: seg(lb, .45, .5), fx: "fade", id: "lab1" });
    const m = T(ctx, { s: `${pad2(k + 1)} / 04`, x: 56, y: 596, f: "m", size: 13, ls: 5, col: th.acc, p: seg(lb, 0, .4), fx: "fade", id: "idx" });
    rule(ctx, th, 56 + m.wd + 20, 640, 592, seg(lb, 0, .8));
    T(ctx, { s: s.t[0], x: 56, y: 686, f: "d", w: 300, size: 96, max: 584, col: th.fg, p: seg(lb, 0, .5), fx: "rise", id: "t0" });
    T(ctx, { s: s.t[1], x: 56, y: 782, f: "d", w: 300, it: true, size: 96, max: 584, col: th.acc, p: seg(lb, .25, .5), fx: "rise", id: "t1" });
    wrap(ctx, { s: s.tag, size: 22, w: 300, f: "s" }, 584).forEach((l, i) => T(ctx, { s: l, x: 56, y: 836 + i * 30, f: "s", w: 300, size: 22, col: th.fg2, p: seg(lb, 1 + i * .1, .6), fx: "rise", id: "tag" + i }));
    rule(ctx, th, 56, 640, 886, seg(lb, 1, .6), .8);
    s.out.forEach((o, i) => T(ctx, { s: o, x: 56 + (i % 2) * 300, y: 920 + Math.floor(i / 2) * 30, f: "m", size: 12, ls: .4, col: th.fg, max: 280, p: seg(lb, 1.05 + i * .2, .5), fx: "fade", id: "out" + i }));
    hud(ctx, b, th);
  };
}
/* ---------- S4 process (beats 19-22, Void) ---------- */
function S4(ctx, b, lb, th) {
  fillBg(ctx, th); tag(ctx, th, "THE PROCESS", lb, "eyebrow");
  T(ctx, { s: "Brief to final cut,", x: 56, y: 296, f: "d", w: 300, size: 68, max: 584, col: th.fg, p: seg(lb, 0, .6), fx: "rise", id: "head" });
  T(ctx, { s: "zero surprises.", x: 56, y: 366, f: "d", w: 300, it: true, size: 68, max: 584, col: th.acc, p: seg(lb, .3, .6), fx: "rise", id: "head2" });
  rule(ctx, th, 56, 640, 398, seg(lb, 0, 1));
  const act = Math.min(3, Math.floor(lb));
  COPY.steps.forEach(([n, ti, body, del], i) => {
    const y0 = 420 + i * 134, p = seg(lb, i, .6);
    T(ctx, { s: n, x: 56, y: y0 + 98, f: "d", w: 300, size: 92, col: i === act ? th.acc : th.fg, p, fx: "rise", id: "n" + i });
    T(ctx, { s: ti, x: 196, y: y0 + 44, f: "d", w: 400, it: true, size: 42, col: th.fg, p: seg(lb, i + .15, .6), fx: "rise", id: "ti" + i });
    wrap(ctx, { s: body, size: 17, w: 300, f: "s" }, 444).forEach((l, j) => T(ctx, { s: l, x: 196, y: y0 + 72 + j * 24, f: "s", w: 300, size: 17, col: th.fg2, p: seg(lb, i + .3 + j * .08, .6), fx: "fade", id: `b${i}${j}` }));
    T(ctx, { s: del, x: 196, y: y0 + 118, f: "m", size: 11, ls: 2, col: th.fg3, max: 444, p: seg(lb, i + .5, .5), fx: "fade", id: "d" + i });
    line(ctx, 56, y0 + 130, 56 + 584 * LIT(seg(lb, i + .4, .6)), y0 + 130, th.hair);
  });
  hud(ctx, b, th);
}
/* ---------- S6 one-beat hit (beat 23, Bone) ---------- */
function S6(ctx, b, lb, th) {
  fillBg(ctx, th); field(ctx, { ground: "bone", cx: 348, cy: 860, b, halo: 520, spacing: 90 });
  T(ctx, { s: "VISIT · ORDER · WATCH IT MOVE", x: 56, y: 232, f: "m", size: 12, ls: 4, col: th.fg3, max: 584, p: seg(lb, 0, .3), fx: "type", id: "eyebrow" });
  T(ctx, { s: "Order", x: 56, y: 470, f: "d", w: 300, size: 250, max: 584, col: th.fg, p: seg(lb, 0, .45), fx: "slam", id: "o1" });
  T(ctx, { s: "yours.", x: 56, y: 690, f: "d", w: 300, it: true, size: 250, max: 584, col: th.acc, p: seg(lb, .5, .45), fx: "slam", id: "o2" });
  VIS("mark", 238, 770, 458, 950, lb > .05); drawMark(ctx, 348, 860, 200, lb * BT.period * 3.2, th.fg, C.diaInk);
  hud(ctx, b, th);
}
/* ---------- S7 end card (beats 24-28, Void) ---------- */
function S7(ctx, b, lb, th) {
  fillBg(ctx, th); field(ctx, { ground: "void", cx: CX, cy: 390, b, halo: 560, spacing: 90 });
  T(ctx, { s: "START A PROJECT", x: CX, y: 226, al: "c", f: "m", size: 13, ls: 5, col: th.acc, p: seg(lb, 0, .6), fx: "type", id: "eyebrow" });
  VIS("mark", 238, 256, 458, 476, lb > .05); drawMark(ctx, CX, 366, 220, lb * BT.period * 1.6, th.fg, C.dia);
  const wmW = 380, wmh = WORD.cap * wmW / WORDMARK.width; VIS("wm", CX - 190, 514, CX + 190, 514 + wmh, lb > 1); drawWordmark(ctx, CX - 190, 514, wmW, seg(lb, 1, 1.2), th.fg);
  T(ctx, { s: "Visit. Order.", x: CX, y: 652, al: "c", f: "d", w: 300, size: 88, max: 584, col: th.fg, p: seg(lb, 1, .55), fx: "rise", id: "c1" });
  T(ctx, { s: "Watch it move.", x: CX, y: 744, al: "c", f: "d", w: 300, it: true, size: 88, max: 584, col: th.acc, p: seg(lb, 2, .55), fx: "rise", glow: 22, pulse: kickE(b), id: "c2" });
  const u = T(ctx, { s: COPY.url, x: CX, y: 806, al: "c", f: "s", w: 500, size: 24, ls: 4, col: th.fg, max: 584, p: seg(lb, 2.5, .6), fx: "wipe", id: "url" });
  line(ctx, u.x0, 822, u.x0 + u.wd * LIT(seg(lb, 2.8, .6)), 822, th.acc, 1, 1.5);
  const bp = LIT(seg(lb, 3, .5)), kk = kickE(b) * (lb > 3 ? 1 : 0), bx = CX - 170, by = 850;
  if (!DRY && bp > 0) { ctx.save(); ctx.beginPath(); ctx.rect(bx, by, 340 * bp, 58); ctx.clip(); ctx.fillStyle = C.bone; ctx.fillRect(bx, by, 340, 58); ctx.restore();
    ctx.save(); ctx.strokeStyle = rgba(C.dia, .55 * kk); ctx.lineWidth = 1; ctx.strokeRect(bx - 8 * kk, by - 8 * kk, 340 + 16 * kk, 58 + 16 * kk); ctx.restore(); }
  T(ctx, { s: "ORDER YOUR FILM", x: CX - 18, y: by + 36, al: "c", f: "s", w: 500, size: 17, ls: 5, col: C.void, p: seg(lb, 3.2, .4), fx: "fade", id: "btxt" });
  if (!DRY) { ctx.save(); ctx.globalAlpha = LIT(seg(lb, 3.3, .4)); ctx.strokeStyle = C.void; ctx.lineWidth = 1.6; const ax = bx + 312, ay = by + 29; ctx.beginPath(); ctx.moveTo(ax - 16, ay); ctx.lineTo(ax, ay); ctx.moveTo(ax - 6, ay - 6); ctx.lineTo(ax, ay); ctx.lineTo(ax - 6, ay + 6); ctx.stroke(); ctx.restore(); }
  T(ctx, { s: "LINKEDIN  ·  @ATELIERAURASTUDIO", x: CX, y: 942, al: "c", f: "m", size: 12, ls: 3.5, col: th.fg2, max: 584, p: seg(lb, 3.6, .5), fx: "fade", id: "contact" });
  hud(ctx, b, th);
}
const SCENES = [
  { id: "s5", a: 0, g: "bone", fn: S5 }, { id: "s2", a: 3, g: "void", fn: S2 }, { id: "s1", a: 7, g: "bone", fn: S1 },
  { id: "sv0", a: 11, g: "void", fn: service(0) }, { id: "sv1", a: 13, g: "bone", fn: service(1) }, { id: "sv2", a: 15, g: "void", fn: service(2) }, { id: "sv3", a: 17, g: "bone", fn: service(3) },
  { id: "s4", a: 19, g: "void", fn: S4 }, { id: "s6", a: 23, g: "bone", fn: S6 }, { id: "s7", a: 24, g: "void", fn: S7 },
];
