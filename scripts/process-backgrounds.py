#!/usr/bin/env python3
"""Resize collection backdrop generations to web-sized JPEGs in public/assets/backgrounds."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "tmp-assets" / "raw" / "v4"
OUT = ROOT / "public" / "assets" / "backgrounds"
MAP = {"crimson-muse": "crimson", "emerald-envy": "emerald", "ivory-grace": "ivory",
       "midnight-icon": "midnight", "rose-affair": "rose", "golden-heritage": "golden"}

OUT.mkdir(parents=True, exist_ok=True)
for slug, raw in MAP.items():
    src = RAW / f"bg-{raw}.png"
    if not src.exists():
        print(f"skip {slug} (not generated yet)")
        continue
    im = Image.open(src).convert("RGB")
    im.thumbnail((1920, 1920), Image.LANCZOS)
    out = OUT / f"{slug}.jpg"
    im.save(out, quality=84, optimize=True, progressive=True)
    print(f"{out.relative_to(ROOT)} {im.size}")
