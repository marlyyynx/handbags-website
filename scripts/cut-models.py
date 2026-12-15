#!/usr/bin/env python3
"""Cut full-body models out of neutral-backdrop generations.

Uses MediaPipe selfie segmentation for the person matte (it follows the whole
figure, including held bags and shoes), smooths the matte, replaces edge colours
with the subject's own colours so no backdrop tint survives, then crops to the figure.
"""
import sys
from pathlib import Path
import numpy as np
import cv2
import mediapipe as mp
from PIL import Image
from scipy.ndimage import gaussian_filter

ROOT = Path(__file__).resolve().parents[1]
import os
RAW = ROOT / "tmp-assets" / "raw" / os.environ.get("RAW_SET", "v3")
OUT = ROOT / "public" / "assets" / "models"
NAMES = ["crimson", "emerald", "ivory", "midnight", "rose", "golden"]


def cut(name: str):
    src = RAW / f"model-{name}.png"
    rgb = cv2.cvtColor(cv2.imread(str(src)), cv2.COLOR_BGR2RGB)
    seg = mp.solutions.selfie_segmentation.SelfieSegmentation(model_selection=0)
    mask = seg.process(rgb).segmentation_mask.astype(np.float32)
    seg.close()

    # smooth matte, then a soft threshold that keeps hair and fabric edges
    mask = gaussian_filter(mask, 1.0)
    lo = 0.42
    alpha = np.clip((mask - lo) / 0.32, 0.0, 1.0)

    # remove the neutral grey studio shadow: unsaturated, mid-luminance pixels
    r_, g_, b_ = rgb[..., 0].astype(np.float32), rgb[..., 1].astype(np.float32), rgb[..., 2].astype(np.float32)
    sat = np.max(np.stack([r_, g_, b_]), axis=0) - np.min(np.stack([r_, g_, b_]), axis=0)
    lum = 0.3 * r_ + 0.59 * g_ + 0.11 * b_
    shadow = (sat < 16) & (lum > 95) & (lum < 175)
    alpha = np.where(shadow, alpha * 0.0, alpha)

    # edge colour decontamination: pixels in the soft band take the colour of solid subject nearby
    solid = (alpha > 0.97).astype(np.float32)
    edge = (alpha > 0.02) & (alpha < 0.97)
    rgbf = rgb.astype(np.float32)
    if edge.any():
        w = gaussian_filter(solid, 4.0) + 1e-6
        clean = np.stack([gaussian_filter(rgbf[..., k] * solid, 4.0) / w for k in range(3)], axis=-1)
        rgbf = np.where(edge[..., None], clean, rgbf)

    # keep only the main figure; crop to it with a small margin
    binm = alpha > 0.5
    rows = binm.sum(axis=1)
    cols = binm.sum(axis=0)
    kr = np.where(rows > max(3, rows.max() * 0.01))[0]
    kc = np.where(cols > max(3, cols.max() * 0.01))[0]
    if len(kr) == 0 or len(kc) == 0:
        raise SystemExit(f"no figure in {src}")
    y0, y1, x0, x1 = kr.min(), kr.max(), kc.min(), kc.max()
    pad = int(0.02 * max(x1 - x0, y1 - y0))
    h, w_ = alpha.shape
    y0, x0 = max(0, y0 - pad), max(0, x0 - pad)
    y1, x1 = min(h - 1, y1 + pad), min(w_ - 1, x1 + pad)

    rgba = np.dstack([np.clip(rgbf, 0, 255), alpha * 255.0])[y0:y1 + 1, x0:x1 + 1].astype(np.uint8)
    img = Image.fromarray(rgba, "RGBA")
    if max(img.size) > 1400:
        img.thumbnail((1400, 1400), Image.LANCZOS)
    out = OUT / f"model-{name}.png"
    OUT.mkdir(parents=True, exist_ok=True)
    img.save(out, optimize=True)
    a = np.asarray(img)[..., 3]
    print(f"{out.relative_to(ROOT)} {img.size} opaque={np.mean(a > 250):.2f} transparent={np.mean(a < 5):.2f}")


if __name__ == "__main__":
    for n in (sys.argv[1:] or NAMES):
        cut(n)
