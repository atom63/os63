"""Draws the Ridgeline and Pleats wallpapers, in the light and paper of Daybreak (daybreak.py).

    pip install numpy pillow
    python3 scripts/wallpapers/ridgeline_pleats.py [folder]

Ridgeline is a stack of soft hills in haze. Pleats is one sheet, folded over itself on the diagonal.
Writes a light and a dark file of each, by default where the app serves them.
"""

import sys
from pathlib import Path

import numpy as np
from daybreak import HEIGHT, OUT, WIDTH, linear, ramp, save, smoothstep

RIDGELINE = {
    "light": {
        "sky": [(0, "#f3c9b4"), (0.35, "#f7dccb"), (0.7, "#e9dbe6")],
        "hills": ["#e5bcc6", "#cf9dbd", "#ad82b6", "#8369ab", "#5b5398", "#3b3f7f"],
        "haze": "#efd3e0",
        "sun": "#fff3df",
        "sun_strength": 0.55,
        "rim": "#fff1ea",
        "rim_strength": 0.55,
    },
    "dark": {
        "sky": [(0, "#0b0a1c"), (0.35, "#1c1636"), (0.7, "#4a2b52")],
        "hills": ["#43284f", "#352349", "#281d40", "#1c1734", "#121129", "#0a0b1c"],
        "haze": "#54305f",
        "sun": "#ff7d86",
        "sun_strength": 0.42,
        "rim": "#ffb7a4",
        "rim_strength": 0.4,
    },
}

PLEATS = {
    "light": {
        "sheet": [(0, "#0f6f73"), (0.35, "#2f9f98"), (0.65, "#8fcdb4"), (1, "#e8efcf")],
        "rim": "#ffffff",
        "rim_strength": 0.6,
        "fold": 0.42,
    },
    "dark": {
        "sheet": [(0, "#03181c"), (0.35, "#07343a"), (0.65, "#135a59"), (1, "#3f8c78")],
        "rim": "#bff5e0",
        "rim_strength": 0.45,
        "fold": 0.22,
    },
}


def grid(width, height):
    y, x = np.mgrid[0:height, 0:width].astype(np.float32)
    return (x + 0.5 - width / 2) / height, (y + 0.5) / height


def draw_ridgeline(look, width, height):
    x, y = grid(width, height)
    image = ramp(y, look["sky"])
    sun = np.exp(-((x - 0.34) ** 2 + (y - 0.40) ** 2) * 11)[..., None] * look["sun_strength"]
    image += (linear(look["sun"]) - image) * sun
    haze = linear(look["haze"])

    for i, color in enumerate(look["hills"]):
        phase = i * 2.1
        crest = 0.44 + 0.098 * i
        crest = crest + (0.052 + 0.006 * i) * np.sin(x * (2.3 + 0.35 * i) + phase)
        crest = crest + 0.020 * np.sin(x * (5.1 - 0.4 * i) + phase * 1.7)
        slope = np.gradient(crest[0], x[0])[None, :]
        inside = (y - crest) / np.sqrt(1 + slope**2)  # above 0 on the hill
        cover = smoothstep(-0.8 / height, 0.8 / height, inside)[..., None]

        # The side of a crest that faces the sun is the lit one.
        lit = np.clip(0.5 + 1.4 * slope * np.tanh((x - 0.34) * 5), 0, 1)
        shadow = np.exp(np.minimum(inside, 0) * 26) * 0.20 * (inside < 0)
        image = image * (1 - shadow[..., None])

        # Haze gathers at the foot of each hill, less of it the nearer the hill.
        depth = 1 - np.exp(-np.maximum(inside, 0) * 7)
        sheet = linear(color) * (1.12 - 0.22 * depth)[..., None]
        sheet += (haze - sheet) * (depth * (0.34 - 0.05 * i))[..., None]
        rim = np.exp(-np.abs(inside) * 420) * 0.7 + np.exp(-np.maximum(inside, 0) * 60) * 0.28
        rim = (rim * (0.15 + 0.85 * lit) * look["rim_strength"] * (1 - 0.09 * i))[..., None]
        sheet += (linear(look["rim"]) - sheet) * np.clip(rim, 0, 1)
        image = image * (1 - cover) + sheet * cover
    return image


def draw_pleats(look, width, height):
    x, y = grid(width, height)
    y = y - 0.5
    across = x * 0.80 + y * 0.60
    along = -x * 0.60 + y * 0.80
    # Folds bend a little and widen toward the lower right.
    position = across + 0.10 * np.sin(along * 1.7 + 0.6) + 0.035 * np.sin(along * 3.9 + across * 1.3)
    count = 4.6 * position - 0.75 * position**2 + 20.3
    pleat = np.floor(count)
    turn = count - pleat  # 0 at a pleat's lit edge, 1 where the next one covers it

    tone = np.clip(0.5 + position * 0.40 + 0.06 * np.sin(pleat * 2.4), 0, 1)
    color = ramp(tone, look["sheet"])
    shade = 1.10 - look["fold"] * turn**1.4 - 0.50 * np.exp(-(1 - turn) * 9)
    # Shadows go deeper in colour, not grey.
    image = color * shade[..., None] ** np.array([1.5, 0.95, 0.85], np.float32)

    gradient_y, gradient_x = np.gradient(count, 1 / height)
    distance = turn / np.hypot(gradient_x, gradient_y)
    light = 0.35 + 0.65 * (0.5 + 0.5 * np.sin(along * 2.2 + pleat * 0.9))
    rim = np.exp(-distance * 420) * 0.75 + np.exp(-distance * 40) * 0.30
    rim = (rim * light * look["rim_strength"])[..., None]
    image += (linear(look["rim"]) - image) * np.clip(rim, 0, 1)

    # One pixel of blend where a pleat meets the next.
    edge = np.clip((1 - turn) / np.hypot(gradient_x, gradient_y) * height, 0, 1)[..., None]
    return image * (0.6 + 0.4 * edge)


DRAWINGS = {"ridgeline": (draw_ridgeline, RIDGELINE), "pleats": (draw_pleats, PLEATS)}

if __name__ == "__main__":
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT
    for name, (draw, looks) in DRAWINGS.items():
        for mode, look in looks.items():
            save(draw(look, WIDTH, HEIGHT), folder / f"atom63-{name}-{mode}.webp")
