"""Glass shatter / re-assemble. A frozen frame (the texture) is cut into ~200 Delaunay shards that fly off the impact
point with gravity, spin and a push toward the camera (drop 1, 10.0 s), or the same motion run backwards so the
shards fly in and re-form the picture (drop 2, 26.45-27.0 s: "send it back").

    draw(F, tex, age)   F, tex: float32 HxWx3 (RGB). age in seconds since impact (0 = intact glass).
"""
import math

import cv2
import numpy as np
from scipy.spatial import Delaunay

W, H = 720, 1280
IMPACT = np.array([360.0, 520.0])


def _build(seed=11):
    rng = np.random.default_rng(seed)
    pts = []
    nx, ny = 9, 15
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = i * W / nx, j * H / ny
            if 0 < i < nx:
                x += rng.uniform(-24, 24)
            if 0 < j < ny:
                y += rng.uniform(-30, 30)
            pts.append((x, y))
    # extra dense points near the impact so the glass is finest where it was hit
    for _ in range(60):
        a, r = rng.uniform(0, 6.283), rng.uniform(10, 260) ** 1.0
        pts.append((IMPACT[0] + r * math.cos(a), IMPACT[1] + r * math.sin(a)))
    pts = np.array(pts, np.float64)
    tri = Delaunay(pts)
    S = []
    for s in tri.simplices:
        p = pts[s]
        c = p.mean(0)
        d = c - IMPACT
        dist = float(np.hypot(*d)) + 1e-3
        u = d / dist
        S.append(dict(p=p, c=c, u=u, dist=dist, v=rng.uniform(380, 1250) / (1 + dist / 520), g=rng.uniform(1500, 3300), w=rng.uniform(-7, 7),
                      z=rng.uniform(0.2, 1.2), delay=dist / 5200 + rng.uniform(0, 0.03)))
    edges = set()
    for s in tri.simplices:
        for a, b in ((0, 1), (1, 2), (2, 0)):
            e = tuple(sorted((int(s[a]), int(s[b]))))
            edges.add(e)
    E = [(pts[a], pts[b], float(np.hypot(*((pts[a] + pts[b]) / 2 - IMPACT)))) for a, b in edges]
    return S, E


SHARDS, EDGES = _build()


def cracks(F, radius, alpha=0.8):
    """thin white fracture lines out to `radius` from the impact"""
    img = np.zeros((H, W), np.uint8)
    for a, b, d in EDGES:
        if d < radius:
            cv2.line(img, (int(a[0]), int(a[1])), (int(b[0]), int(b[1])), int(255 * max(0.25, 1 - d / (radius + 1))), 1, cv2.LINE_AA)
    m = img.astype(np.float32)[..., None] / 255.0 * alpha
    F += m * np.array([0.9, 0.95, 1.0], np.float32)


def draw(F, tex, age):
    """composite the glass at `age` seconds after impact onto F (in place). age <= 0 = intact (tex shown as-is)."""
    if age <= 0:
        F[:] = tex
        return
    if age < 0.05:
        F[:] = tex
        cracks(F, 2400 * (age / 0.05) ** 0.7, 0.9)
        return
    for s in SHARDS:
        u = max(0.0, age - 0.05 - s["delay"])
        al = 1.0 - min(1.0, max(0.0, (age - 0.55) / 0.5))
        if al <= 0.01:
            continue
        off = s["u"] * s["v"] * u + np.array([0.0, 0.5 * s["g"] * u * u])
        rot = s["w"] * u
        sc = 1.0 + s["z"] * u * 0.9
        cs, sn = math.cos(rot) * sc, math.sin(rot) * sc
        A = np.array([[cs, -sn], [sn, cs]])
        c = s["c"]
        p = s["p"]
        src_min = np.floor(p.min(0)).astype(int) - 3
        src_max = np.ceil(p.max(0)).astype(int) + 3
        x0, y0 = max(src_min[0], 0), max(src_min[1], 0)
        x1, y1 = min(src_max[0], W), min(src_max[1], H)
        if x1 <= x0 or y1 <= y0:
            continue
        msk = np.zeros((y1 - y0, x1 - x0), np.uint8)
        cv2.fillConvexPoly(msk, np.round(p - [x0, y0]).astype(np.int32), 255, cv2.LINE_AA)
        sub = np.dstack([tex[y0:y1, x0:x1], msk.astype(np.float32) / 255.0])
        corners = np.array([[x0, y0], [x1, y0], [x0, y1], [x1, y1]], np.float64)
        dst = (corners - c) @ A.T + c + off
        ox0, oy0 = int(math.floor(dst[:, 0].min())) - 1, int(math.floor(dst[:, 1].min())) - 1
        ox1, oy1 = int(math.ceil(dst[:, 0].max())) + 1, int(math.ceil(dst[:, 1].max())) + 1
        cx0, cy0, cx1, cy1 = max(ox0, 0), max(oy0, 0), min(ox1, W), min(oy1, H)
        if cx1 <= cx0 or cy1 <= cy0:
            continue
        t = A @ (np.array([x0, y0]) - c) + c + off - [cx0, cy0]
        M = np.hstack([A, t[:, None]]).astype(np.float32)
        wv = cv2.warpAffine(sub, M, (cx1 - cx0, cy1 - cy0), flags=cv2.INTER_LINEAR, borderValue=0)
        a = wv[..., 3:4] * al
        edge = np.clip(wv[..., 3] - cv2.erode(wv[..., 3], np.ones((3, 3), np.uint8)), 0, 1)[..., None] * al
        roi = F[cy0:cy1, cx0:cx1]
        roi *= 1 - a
        roi += wv[..., :3] * a + edge * np.array([0.55, 0.62, 0.7], np.float32)
