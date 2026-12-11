"use strict";
const cx = stage.getContext("2d"), L2 = document.createElement("canvas"); L2.width = W; L2.height = H; const c2 = L2.getContext("2d");
const TRANS = 0.6, LEAD = 0.05;   // apex wipe length in beats; visuals lead the audio by ~20 ms
const grain = document.createElement("canvas"); grain.width = grain.height = 256; (() => { const g = grain.getContext("2d"), d = g.createImageData(256, 256); let s = 7; for (let i = 0; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = (s / 2147483647) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); })();

function paint(ctx, sc, b) {
  SCENE = sc.id; const th = theme(sc.g), lb = b - sc.a;
  REG = REG.filter(r => r.scene !== sc.id); DRY = true; sc.fn(ctx, b, lb, th);
  KNOCK = REG.filter(r => r.scene === sc.id && !r.hud && r.kind !== "none"); REG = REG.filter(r => r.scene !== sc.id); DRY = false;
  ctx.save(); sc.fn(ctx, b, lb, th); ctx.restore();
}
function violations() {
  const v = [], by = {};
  for (const r of REG) (by[r.scene] = by[r.scene] || []).push(r);
  for (const [sc, items] of Object.entries(by)) {
    const vis = items.filter(r => r.vis);
    for (const r of vis) {
      const out = r.hud ? (r.x0 < 28 || r.x1 > W - 28 || r.y0 < 20 || r.y1 > H - 14) : (r.x0 < SAFE.x0 - 3 || r.x1 > SAFE.x1 + 3 || r.y0 < SAFE.y0 - 3 || r.y1 > SAFE.y1 + 3);
      if (out) v.push(`${sc}:${r.id} outside safe area [${r.x0 | 0},${r.y0 | 0},${r.x1 | 0},${r.y1 | 0}]`);
    }
    for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) {
      const a = vis[i], c = vis[j]; if (a.kind === "vis" && c.kind === "vis") continue;
      if (hit(a, c, a.kind === "vis" || c.kind === "vis" ? 8 : 4)) v.push(`${sc}: ${a.id} x ${c.id}`);
    }
  }
  return v;
}
window.renderFrame = function (f, wantPixels) {
  const t = f / FPS, b = Math.max(0, beatAt(t)) + LEAD; REG = [];
  let idx = 0; for (let i = 0; i < SCENES.length; i++) if (b >= SCENES[i].a) idx = i;
  const sc = SCENES[idx], p = idx > 0 ? (b - sc.a) / TRANS : 1;
  if (idx > 0 && p < 1) {
    paint(cx, SCENES[idx - 1], b); paint(c2, sc, b);
    const A = lerp(H + 24, -(SLOPE * W / 2 + 40), o3(p)), edge = x => A + SLOPE * Math.abs(x - W / 2);
    cx.save(); cx.beginPath(); cx.moveTo(-10, edge(-10)); cx.lineTo(W / 2, A); cx.lineTo(W + 10, edge(W + 10)); cx.lineTo(W + 10, H + 10); cx.lineTo(-10, H + 10); cx.closePath(); cx.clip(); cx.drawImage(L2, 0, 0); cx.restore();
    cx.save(); cx.strokeStyle = rgba(C.diaPeak, .95 * (1 - p * .6)); cx.lineWidth = 2; cx.shadowColor = rgba(C.dia, 1); cx.shadowBlur = 18;
    cx.beginPath(); cx.moveTo(-10, edge(-10)); cx.lineTo(W / 2, A); cx.lineTo(W + 10, edge(W + 10)); cx.stroke(); cx.restore();
  } else paint(cx, sc, b);
  cx.save(); cx.globalAlpha = sc.g === "void" ? .018 : .015; cx.globalCompositeOperation = sc.g === "void" ? "screen" : "multiply";
  for (let x = -(f * 53 % 256); x < W; x += 256) for (let y = -(f * 97 % 256); y < H; y += 256) cx.drawImage(grain, x, y);
  cx.restore();
  const v = violations();
  return { v, png: wantPixels ? stage.toDataURL("image/png").slice(22) : null };
};
