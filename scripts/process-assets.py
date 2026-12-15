#!/usr/bin/env python3
"""Turn green-screen generations (tmp-assets/raw) into true-alpha PNGs.

Green-screen keying: alpha from green dominance, de-spill of green fringe,
then crop to the subject with a small margin. Output goes to public/assets.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "tmp-assets" / "raw"
OUT = ROOT / "public" / "assets"

JOBS = {
    "bag-crimson": "bags", "bag-emerald": "bags", "bag-ivory": "bags",
    "bag-midnight": "bags", "bag-rose": "bags", "bag-golden": "bags",
    "model-crimson": "models", "model-emerald": "models", "model-ivory": "models",
    "model-midnight": "models", "model-rose": "models", "model-golden": "models",
}


def key(path: Path, out: Path, max_side: int, pad_ratio: float = 0.03):
    im = np.asarray(Image.open(path).convert("RGB")).astype(np.float32)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    spill = g - np.maximum(r, b)              # high on green backdrop
    # estimate this backdrop's green strength from the frame border
    border = np.concatenate([spill[:6].ravel(), spill[-6:].ravel(),
                             spill[:, :6].ravel(), spill[:, -6:].ravel()])
    bg = float(np.median(border))
    if bg < 40:
        raise SystemExit(f"{path}: backdrop is not green enough (spill={bg:.0f})")
    # fully transparent at backdrop strength, fully opaque at 45% of it
    lo, hi = 0.45 * bg, 0.80 * bg
    alpha = 1.0 - np.clip((spill - lo) / (hi - lo), 0.0, 1.0)
    # de-spill: pull green down to the other channels' max where it leaks
    g2 = np.minimum(g, np.maximum(r, b) * 1.05 + 4)
    rgb = np.stack([r, g2, b], axis=-1)
    alpha8 = (alpha * 255).astype(np.uint8)
    # drop tiny stray specks of backdrop
    ys, xs = np.where(alpha > 0.5)
    if len(xs) == 0:
        raise SystemExit(f"no subject found in {path}")
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    h, w = alpha.shape
    pad = int(max(x1 - x0, y1 - y0) * pad_ratio)
    x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
    x1, y1 = min(w - 1, x1 + pad), min(h - 1, y1 + pad)
    rgba = np.dstack([np.clip(rgb, 0, 255), alpha8.astype(np.float32)])[y0:y1 + 1, x0:x1 + 1]
    img = Image.fromarray(rgba.astype(np.uint8), "RGBA")
    if max(img.size) > max_side:
        img.thumbnail((max_side, max_side), Image.LANCZOS)
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out, optimize=True)
    a = np.asarray(img)[..., 3]
    print(f"{out.relative_to(ROOT)} {img.size} opaque={np.mean(a > 250):.2f} transparent={np.mean(a < 5):.2f}")


if __name__ == "__main__":
    names = sys.argv[1:] or list(JOBS)
    for name in names:
        src = RAW / f"{name}.png"
        if not src.exists():
            print(f"skip missing {src.name}")
            continue
        key(src, OUT / JOBS[name] / f"{name}.png", max_side=1400 if JOBS[name] == "models" else 1100)
