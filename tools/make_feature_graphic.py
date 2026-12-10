#!/usr/bin/env python3
"""Play 스토어 등록정보용 그래픽 — 특징 그래픽(1024×500) — 여행 공금 지갑."""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

FONT_B = "/workspace/tools/Pretendard-Bold.otf"
FONT_M = "/workspace/tools/Pretendard-Medium.otf"
OUT = "/workspace/downloads/여행공금지갑-feature-1024x500.png"
ICON = "/workspace/downloads/여행공금지갑-icon-512.png"

W, H = 1024, 500
SS = 2  # supersample

TOP, MID, BOT = (15, 118, 110), (13, 148, 136), (2, 132, 199)


def gradient(w, h):
    img = Image.new("RGB", (w, h))
    px = img.load()
    for y in range(h):
        for x in range(w):
            t = (x / (w - 1)) * 0.35 + (y / (h - 1)) * 0.65
            if t < 0.55:
                k = t / 0.55
                a, b = TOP, MID
            else:
                k = (t - 0.55) / 0.45
                a, b = MID, BOT
            px[x, y] = tuple(round(a[i] + (b[i] - a[i]) * k) for i in range(3))
    return img


canvas = gradient(W * SS, H * SS).convert("RGBA")

# soft light in the top-right corner
glow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
dg = ImageDraw.Draw(glow)
dg.ellipse([W * SS * 0.60, -H * SS * 0.55, W * SS * 1.12, H * SS * 0.75], fill=(255, 255, 255, 46))
glow = glow.filter(ImageFilter.GaussianBlur(60 * SS))
canvas.alpha_composite(glow)

# faint boarding-pass perforation line, kept clear of the text
line = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
dl = ImageDraw.Draw(line)
x = W * SS * 0.292
y = H * SS * 0.10
while y < H * SS * 0.90:
    dl.rounded_rectangle([x, y, x + 2.2 * SS, y + 9 * SS], radius=1.1 * SS, fill=(255, 255, 255, 60))
    y += 20 * SS
canvas.alpha_composite(line)

# app icon on the left
icon = Image.open(ICON).convert("RGBA").resize((int(190 * SS), int(190 * SS)), Image.LANCZOS)
# rounded corners for the icon plate
mask = Image.new("L", icon.size, 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, icon.size[0] - 1, icon.size[1] - 1], radius=int(190 * SS * 0.225), fill=255)
icon.putalpha(mask)
shadow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
ds = ImageDraw.Draw(shadow)
ix, iy = int(78 * SS), int((H / 2 - 95) * SS)
ds.rounded_rectangle([ix + 4 * SS, iy + 14 * SS, ix + icon.size[0] + 4 * SS, iy + icon.size[1] + 14 * SS],
                     radius=int(190 * SS * 0.225), fill=(3, 34, 40, 110))
shadow = shadow.filter(ImageFilter.GaussianBlur(14 * SS))
canvas.alpha_composite(shadow)
canvas.alpha_composite(icon, (ix, iy))

# text block (drawn on an overlay so translucent fills blend)
overlay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
d = ImageDraw.Draw(overlay)

title = ImageFont.truetype(FONT_B, int(74 * SS))
sub = ImageFont.truetype(FONT_M, int(31 * SS))
chips = ImageFont.truetype(FONT_M, int(23 * SS))

tx = int(345 * SS)
d.text((tx, int(150 * SS)), "여행 공금 지갑", font=title, fill=(255, 255, 255, 255))
d.text((tx, int(250 * SS)), "함께 걷은 공금, 여행 마지막 날 한 번에 정산", font=sub, fill=(255, 255, 255, 210))

labels = ["공금 기록", "사설 환전 환율", "만남 장소", "더치페이"]
cx = tx
cy = int(332 * SS)
pad_x, pad_y = int(18 * SS), int(9 * SS)
for lab in labels:
    tw = d.textlength(lab, font=chips)
    box = [cx, cy, cx + tw + pad_x * 2, cy + int(23 * SS) + pad_y * 2]
    d.rounded_rectangle(box, radius=int((box[3] - box[1]) / 2), fill=(255, 255, 255, 34),
                        outline=(255, 255, 255, 78), width=max(1, int(1.2 * SS)))
    d.text((cx + pad_x, cy + pad_y - int(1 * SS)), lab, font=chips, fill=(255, 255, 255, 235))
    cx = box[2] + int(10 * SS)

canvas.alpha_composite(overlay)

out = canvas.resize((W, H), Image.LANCZOS).convert("RGB")
os.makedirs(os.path.dirname(OUT), exist_ok=True)
out.save(OUT, optimize=True)
print("saved", OUT, out.size)
