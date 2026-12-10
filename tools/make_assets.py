#!/usr/bin/env python3
"""여행 공금 지갑 — app icon / splash / Play Store icon generator.

Draws one design at any size:
  * background: deep-ocean gradient (teal -> sky), same as the app's accent
  * glyph: a white travel wallet with a sky-blue card peeking out and a
    teal clasp, so it still reads at 48px.

Outputs
  android/app/src/main/res/mipmap-*/ic_launcher.png          (legacy, rounded)
  android/app/src/main/res/mipmap-*/ic_launcher_round.png    (circular mask)
  android/app/src/main/res/mipmap-*/ic_launcher_foreground.png (adaptive fg)
  android/app/src/main/res/drawable*/splash.png              (launch screen)
  ../downloads/여행공금지갑-icon-512.png                      (Play Console)
"""
import os
from PIL import Image, ImageDraw

GRAD_TOP = (15, 118, 110)     # #0F766E
GRAD_MID = (13, 148, 136)     # #0D9488
GRAD_BOT = (2, 132, 199)      # #0284C7
WHITE = (255, 255, 255, 255)
CARD = (125, 211, 252, 255)   # sky-300
CLASP = (11, 95, 89, 255)     # #0B5F59

RES = "android/app/src/main/res"
PLAY_ICON = "../../downloads/여행공금지갑-icon-512.png"

SUPERSAMPLE = 4


def gradient_square(size):
    """Diagonal 3-stop gradient, drawn per-pixel then scaled."""
    small = Image.new("RGB", (64, 64))
    px = small.load()
    for y in range(64):
        for x in range(64):
            t = (x * 0.42 + y * 0.58) / 63.0
            if t < 0.5:
                k = t / 0.5
                a, b = GRAD_TOP, GRAD_MID
            else:
                k = (t - 0.5) / 0.5
                a, b = GRAD_MID, GRAD_BOT
            px[x, y] = tuple(round(a[i] + (b[i] - a[i]) * k) for i in range(3))
    return small.resize((size, size), Image.BICUBIC).convert("RGBA")


def draw_glyph(img, box, shadow=True, color_shift=0):
    """Wallet glyph inside `box` = (left, top, size) of a square area."""
    l, t, s = box

    def P(x, y):
        return (l + x * s, t + y * s)

    def R(x0, y0, x1, y1, r, fill):
        d.rounded_rectangle([P(x0, y0), P(x1, y1)], radius=r * s, fill=fill)

    d = ImageDraw.Draw(img)

    # soft shadow under the wallet so it lifts off the gradient
    if shadow:
      sh = Image.new("RGBA", img.size, (0, 0, 0, 0))
      ds = ImageDraw.Draw(sh)
      ds.rounded_rectangle([P(0.155, 0.375), P(0.845, 0.875)], radius=0.135 * s, fill=(4, 40, 44, 90))
      from PIL import ImageFilter
      sh = sh.filter(ImageFilter.GaussianBlur(max(1, int(0.035 * s))))
      img.alpha_composite(sh)

    # card peeking out of the wallet (behind the body)
    card = Image.new("RGBA", img.size, (0, 0, 0, 0))
    dc = ImageDraw.Draw(card)
    dc.rounded_rectangle(
        [P(0.235, 0.145), P(0.765, 0.44)],
        radius=0.075 * s,
        fill=CARD,
    )
    # chip on the card
    dc.rounded_rectangle(
        [P(0.285, 0.225), P(0.395, 0.275)],
        radius=0.022 * s,
        fill=(2, 132, 199, 255),
    )
    img.alpha_composite(card)

    # wallet body
    R(0.145, 0.33, 0.855, 0.835, 0.135, WHITE)
    # clasp on the right edge
    R(0.66, 0.50, 0.855, 0.665, 0.082, CLASP)
    R(0.735, 0.552, 0.795, 0.612, 0.030, (220, 242, 239, 255))


def icon(size, rounded=True, circle=False, inset=0.0, background=True, glyph_scale=1.0, shadow=True):
    canvas = size * SUPERSAMPLE
    if background:
        base = gradient_square(canvas)
    else:
        base = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))

    glyph_layer = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
    gs = canvas * glyph_scale * (1 - inset * 2)
    off = (canvas - gs) / 2
    draw_glyph(glyph_layer, (off, off, gs), shadow=shadow)
    base.alpha_composite(glyph_layer)

    if background and (rounded or circle):
        mask = Image.new("L", (canvas, canvas), 0)
        dm = ImageDraw.Draw(mask)
        if circle:
            dm.ellipse([0, 0, canvas - 1, canvas - 1], fill=255)
        else:
            dm.rounded_rectangle([0, 0, canvas - 1, canvas - 1], radius=canvas * 0.225, fill=255)
        base.putalpha(mask)

    return base.resize((size, size), Image.LANCZOS)


# ---- launcher icons -------------------------------------------------------
DENSITIES = {
    "mdpi": (48, 108),
    "hdpi": (72, 162),
    "xhdpi": (96, 216),
    "xxhdpi": (144, 324),
    "xxxhdpi": (192, 432),
}
for name, (legacy, fg) in DENSITIES.items():
    d = os.path.join(RES, "mipmap-" + name)
    os.makedirs(d, exist_ok=True)
    icon(legacy, rounded=True).save(os.path.join(d, "ic_launcher.png"))
    # circular launchers crop to a circle: pull the wallet in so nothing is cut
    icon(legacy, circle=True, glyph_scale=0.80).save(os.path.join(d, "ic_launcher_round.png"))
    # Adaptive foreground: transparent, glyph kept inside the 66dp safe circle
    icon(fg, background=False, glyph_scale=0.66, shadow=False).save(
        os.path.join(d, "ic_launcher_foreground.png")
    )

# legacy square-ish fallback used by some launchers for API 24/25
icon(192, rounded=True).save(os.path.join(RES, "drawable", "ic_launcher_square.png"))

# ---- splash ---------------------------------------------------------------
SPLASH = {
    "drawable": (480, 320),
    "drawable-land-mdpi": (480, 320),
    "drawable-land-hdpi": (800, 480),
    "drawable-land-xhdpi": (1280, 720),
    "drawable-land-xxhdpi": (1600, 960),
    "drawable-land-xxxhdpi": (1920, 1280),
    "drawable-port-mdpi": (320, 480),
    "drawable-port-hdpi": (480, 800),
    "drawable-port-xhdpi": (720, 1280),
    "drawable-port-xxhdpi": (960, 1600),
    "drawable-port-xxxhdpi": (1280, 1920),
}
for folder, (w, h) in SPLASH.items():
    canvas = Image.new("RGBA", (w, h), (246, 248, 251, 255))  # #F6F8FB, the app page colour
    mark = min(w, h) * 0.30
    logo = icon(int(mark), rounded=True)
    canvas.alpha_composite(logo, (int((w - mark) / 2), int((h - mark) / 2)))
    os.makedirs(os.path.join(RES, folder), exist_ok=True)
    canvas.convert("RGB").save(os.path.join(RES, folder, "splash.png"))

# ---- Play Console icon (512, full-bleed square, no transparency) ----------
os.makedirs(os.path.dirname(PLAY_ICON), exist_ok=True)
icon(512, rounded=False).convert("RGB").save(PLAY_ICON, optimize=True)

print("done")
