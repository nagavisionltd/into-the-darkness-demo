#!/usr/bin/env python3
"""Slice the 11 Gemini Lord Soul v2 character sheets into per-animation frames.

Sheets live in assets/sprites/lord_soul_v2/sheets/ (gray studio background).
Pipeline per sheet:
  1. build foreground mask (background = low-saturation mid-gray studio wall)
  2. find rows (horizontal bands) and, within each band, columns (vertical gaps)
  3. crop each cell, remove residual background inside the crop, trim to alpha bbox
  4. save trimmed frame to _frames/<sheet_id>_<index>.png
Then map chosen frames into animations under assets/sprites/lord_soul_v2/<anim>/.
"""
import json
import os
import shutil
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
BASE = ROOT / "assets" / "sprites" / "lord_soul_v2"
SHEETS = BASE / "sheets"
FRAMES = BASE / "_frames"
ANIMS = BASE  # per-animation folders live directly under lord_soul_v2/

SHEET_FILES = {
    "idle": "Gemini_Generated_Image_6f17de96be1f05b1.png",            # 3x2 stance
    "jump": "Gemini_Generated_Image_6f17de96be1f05b1 (1).png",        # 3x2 jump / land
    "guard": "Gemini_Generated_Image_f50f00056792a9b1.png",           # 3x2 braced stance
    "walk": "Gemini_Generated_Image_e1b59201f12d6091.png",            # 1x6 walk cycle
    "dash": "Gemini_Generated_Image_e1b59201f12d6091 (1).png",        # 2x2 dash lunges
    "punch": "Gemini_Generated_Image_5bfc7eb273f6d1f2.png",           # 3x2 punches
    "combo": "Gemini_Generated_Image_7d32f89c47064819.png",           # 4x2 punches / uppercut
    "sweep": "Gemini_Generated_Image_4d148f4688ef7aba.png",           # 3x2 sweeps / kicks / blast kick
    "kick": "Gemini_Generated_Image_56f85b12302e0ae2.png",            # 3x2 kicks (rows overlap)
    "power": "Gemini_Generated_Image_86f5e698d8d0143c.png",           # 3x2 aura / charge / slam
    "blast": "Gemini_Generated_Image_0aae839d08bed8bc.png",           # 3x2 energy blasts
}

# Sheets whose two rows overlap vertically in projection: fixed 2-row equal split.
FIXED_ROWS = {"kick": 2, "power": 2}


def fg_mask(rgb):
    r, g, b = rgb[..., 0].astype(np.int16), rgb[..., 1].astype(np.int16), rgb[..., 2].astype(np.int16)
    lum = (r + g + b) / 3.0
    sat = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    bg = (sat <= 18) & (lum >= 100) & (lum <= 176)
    return ~bg


def segments(counts, min_count, min_len, gap=1):
    segs, in_s, start, gap_run = [], False, 0, 0
    for i, c in enumerate(counts):
        if c >= min_count:
            if not in_s:
                in_s, start = True, i
            gap_run = 0
        elif in_s:
            gap_run += 1
            if gap_run >= gap:
                end = i - gap_run + 1
                if end - start >= min_len:
                    segs.append((start, end))
                in_s = False
    if in_s:
        end = len(counts)
        if end - start >= min_len:
            segs.append((start, end))
    return segs


def detect_cells(sheet_key, fg):
    h, w = fg.shape
    if sheet_key in FIXED_ROWS:
        n = FIXED_ROWS[sheet_key]
        cols = segments(fg.sum(axis=0), 2, 40, gap=3)
        cells = []
        for r in range(n):
            y0, y1 = r * h // n, (r + 1) * h // n
            for (x0, x1) in cols:
                cells.append((x0, y0, x1, y1))
        return cells
    row_counts = fg.sum(axis=1)
    bands = segments(row_counts, 2, 60, gap=3)
    cells = []
    for (y0, y1) in bands:
        cols = segments(fg[y0:y1].sum(axis=0), 2, 40, gap=3)
        for (x0, x1) in cols:
            cells.append((x0, y0, x1, y1))
    return cells


def clean_cell(sheet_rgb, cell, pad=6):
    x0, y0, x1, y1 = cell
    H, W = sheet_rgb.shape[:2]
    x0 = max(0, x0 - pad); y0 = max(0, y0 - pad)
    x1 = min(W, x1 + pad); y1 = min(H, y1 + pad)
    rgb = sheet_rgb[y0:y1, x0:x1].astype(np.int16)
    fg = fg_mask(rgb)
    rgba = np.dstack([sheet_rgb[y0:y1, x0:x1], (fg * 255).astype(np.uint8)])
    img = Image.fromarray(rgba, "RGBA")
    bbox = img.getbbox()
    if bbox:
        img = img.crop((max(0, bbox[0] - 2), max(0, bbox[1] - 2), min(img.width, bbox[2] + 2), min(img.height, bbox[3] + 2)))
    return img


# Which sliced frames feed each in-game animation (indices are 0-based in reading order).
# A (sheet, [indices]) tuple uses one sheet; a list of (sheet, index) pairs mixes
# sheets (used for the air-combo finisher).
ANIM_MAP = {
    "idle":        ("idle",  [0, 1, 2, 3, 4, 5]),
    "guard":       ("guard", [0, 1, 2, 3, 4, 5]),
    "run":         ("walk",  [0, 1, 2, 3, 4, 5]),          # normal walk speed
    "dash":        ("dash",  [0, 1, 2, 3]),                 # Space dash
    "sprint":      ("dash",  [0, 1, 2, 3]),                 # top-speed run cycle (looped)
    "flashStep":   ("dash",  [0, 1, 2, 3]),
    "jumpNeutral": ("jump",  [1, 2, 3, 4]),
    "jumpMove":    ("jump",  [1, 2, 3, 4]),
    "fall":        ("jump",  [3, 4]),
    "somersault":  ("jump",  [2, 3]),
    "dodge":       ("sweep", [0, 1]),
    "guardBreak":  ("sweep", [0, 1]),
    "hurt":        ("jump",  [0]),
    "combo1":      ("punch", [0, 1, 3, 5]),
    "combo2":      ("combo", [4, 5]),
    "combo3":      ("combo", [6, 7]),
    "combo4":      ("power", [2, 4, 5]),
    "airCombo1":   ("kick",  [0, 1, 2]),
    "airCombo2":   [("kick", 3), ("kick", 4), ("blast", 4)],  # flying energy kick finisher
    "airBlast":    ("blast", [2]),      # two-hand blast push
    "iceBlast":    ("blast", [2]),      # same push pose; ice projectile
    "iceFloor":    ("blast", [5]),      # low ground blast kick
    "energyCharge":     ("power", [0]), # aura stance while charging
    "energyChargeFull": ("power", [3]), # wind-up glowing fist from half charge
    "energyFire":       ("blast", [2]), # two-hand blast push
    "energyOneHand":    ("blast", [0, 2, 2]),  # gather -> quick blast push
}


def main():
    FRAMES.mkdir(parents=True, exist_ok=True)
    manifest = {}
    for key, fname in SHEET_FILES.items():
        path = SHEETS / fname
        img = Image.open(path).convert("RGB")
        rgb = np.asarray(img)
        fg = fg_mask(rgb.astype(np.int16))
        cells = detect_cells(key, fg)
        saved = []
        for i, cell in enumerate(cells):
            frame = clean_cell(rgb, cell)
            out = FRAMES / f"{key}_{i}.png"
            frame.save(out)
            saved.append({"file": f"{key}_{i}.png", "w": frame.width, "h": frame.height})
        manifest[key] = saved
        print(f"{key:7s} {len(cells)} frames  dims: " + ", ".join(f"{c[2]-c[0]}x{c[3]-c[1]}" for c in cells))

    # Build per-animation folders
    for anim, spec in ANIM_MAP.items():
        picks = [(spec[0], idx) for idx in spec[1]] if isinstance(spec, tuple) else spec
        d = ANIMS / anim
        if d.exists():
            for f in d.iterdir():
                if f.is_file():
                    f.unlink()
        d.mkdir(parents=True, exist_ok=True)
        for n, (sheet_key, idx) in enumerate(picks):
            src = FRAMES / f"{sheet_key}_{idx}.png"
            if not src.exists():
                raise SystemExit(f"missing frame {src}")
            shutil.copyfile(src, d / f"frame_{n:02d}.png")
    (BASE / "slice_manifest.json").write_text(json.dumps(manifest, indent=2))
    print("anims written:", ", ".join(
        f"{a}({len(v[1]) if isinstance(v, tuple) else len(v)})" for a, v in ANIM_MAP.items()
    ))


if __name__ == "__main__":
    main()
