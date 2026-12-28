"""Draws the Daybreak wallpaper, OS63's default: nested sheets around a warm core.

    pip install numpy pillow
    python3 scripts/wallpapers/daybreak.py [folder]

Writes atom63-daybreak-light.webp and atom63-daybreak-dark.webp, by default where the app serves them.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

WIDTH, HEIGHT = 3840, 2400
OUT = Path(__file__).resolve().parents[2] / "apps/web/public/wallpaper/abstract"

# Sheet radii in picture heights, outermost first.
RADII = [1.17, 0.975, 0.80, 0.64, 0.495, 0.365, 0.245]

LOOKS = {
    "light": {
        "sky": [(0, "#5f9fe8"), (0.5, "#9cc6f6"), (1, "#d9e6f5")],
        "sheets": ["#3f86e4", "#4f9cf0", "#74b6f7", "#a4cff8", "#e3d6dc", "#ffc3a0", "#ffab7c"],
        "rim": "#ffffff",
        "rim_strength": 0.8,
        "shadow": "#1d4f9c",
        "shadow_strength": 0.55,
        "far": 0.60,
        "core_glow": 1,
    },
    "dark": {
        "sky": [(0, "#04060e"), (0.55, "#0a1230"), (1, "#18245a")],
        "sheets": ["#0b1738", "#0f2254", "#15337c", "#1f4fb0", "#4a56b4", "#b0668e", "#f08a6c"],
        "rim": "#b4ceff",
        "rim_strength": 0.85,
        "shadow": "#010208",
        "shadow_strength": 0.85,
        "far": 0.42,
        "core_glow": 0.75,
    },
}


def linear(color):
    channels = [int(color[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return np.array(channels, np.float32) ** 2.2


def ramp(position, stops):
    at = [stop for stop, _ in stops]
    colors = np.array([linear(color) for _, color in stops])
    return np.stack([np.interp(position, at, colors[:, i]) for i in range(3)], -1).astype(np.float32)


def smoothstep(low, high, value):
    t = np.clip((value - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def draw(look, width, height):
    y, x = np.mgrid[0:height, 0:width].astype(np.float32)
    x = (x + 0.5 - width / 2) / height
    y = (y + 0.5) / height - 0.5

    image = ramp(y + 0.5, look["sky"])
    image *= (1 + 0.22 * np.exp(-((x - 0.25) ** 2 + (y + 0.05) ** 2) * 2.2))[..., None]
    rim_color, shadow_color = linear(look["rim"]), linear(look["shadow"])
    core_color = linear(look["sheets"][-1])

    for i, (color, radius) in enumerate(zip(look["sheets"], RADII)):
        center_x, center_y = 0.30 - 0.055 * i, 0.74 - 0.028 * i
        angle = np.arctan2(x - center_x, center_y - y)
        distance = np.hypot((x - center_x) * (0.90 + 0.012 * i), y - center_y)
        wobble = 0.030 * np.sin(angle * 1.9 + i * 0.75 + 0.4) + 0.010 * np.sin(angle * 3.7 - i * 1.1)
        inside = radius - distance - radius * wobble  # above 0 on the sheet
        cover = smoothstep(-0.8 / height, 0.8 / height, inside)[..., None]

        # The shadow this sheet drops on the one behind it.
        shadow = np.exp(np.minimum(inside, 0) * (10 + 3 * i)) * look["shadow_strength"] * (inside < 0)
        shadow = (shadow * (0.55 + 0.45 * np.cos(angle - 2.2) ** 2))[..., None]
        image = image * (1 - shadow) + shadow_color * shadow * 0.6

        # Brightest at the lit edge, deeper toward the next sheet.
        lit = 0.5 + 0.5 * np.cos(angle + 0.55)
        depth = np.exp(-np.maximum(inside, 0) * (4.2 + 1.2 * i))
        shade = look["far"] + (1.06 - look["far"]) * depth * (0.55 + 0.45 * lit) + 0.10 * lit
        sheet = linear(color) * shade[..., None]
        if i < len(RADII) - 1:
            glow = np.exp(-(x**2 + (y - 0.60) ** 2) * 3.6) * (0.10 + 0.055 * i) * look["core_glow"]
            sheet = sheet + core_color * glow[..., None]
        rim = np.exp(-np.abs(inside) * 420) * 0.75 + np.exp(-np.maximum(inside, 0) * 48) * 0.30
        rim = np.clip(rim * (0.12 + 0.88 * lit**2.2) * look["rim_strength"], 0, 1)[..., None]
        sheet += (rim_color - sheet) * rim

        image = image * (1 - cover) + sheet * cover

    return image / (1 + np.maximum(image - 0.82, 0) * 0.9)


def save(image, path):
    pixels = np.clip(image, 0, 1) ** (1 / 2.2) * 255
    # A little noise, so the long gradients do not band.
    noise = np.random.default_rng(63).random(pixels.shape[:2], dtype=np.float32) * 1.6 - 0.8
    pixels = np.clip(pixels + noise[..., None], 0, 255).astype(np.uint8)
    Image.fromarray(pixels).save(path, quality=86, method=6)


if __name__ == "__main__":
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT
    for mode, look in LOOKS.items():
        save(draw(look, WIDTH, HEIGHT), folder / f"atom63-daybreak-{mode}.webp")
