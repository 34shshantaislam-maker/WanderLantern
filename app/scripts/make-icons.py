#!/usr/bin/env python3
"""Generate app icon/splash PNGs locally (binary files are not pushed to git).
Run: python3 scripts/make-icons.py   (needs Pillow)"""
from PIL import Image, ImageDraw
import os
OUT = os.path.join(os.path.dirname(__file__), "..", "assets")
os.makedirs(OUT, exist_ok=True)

def lantern(size, bg=(7, 51, 43), pad=0.18):
    img = Image.new("RGB", (size, size), bg)
    d = ImageDraw.Draw(img, "RGBA")
    # sky glow + hills
    for i in range(size):
        t = i / size
        d.line([(0, i), (size, i)], fill=(int(7+10*t), int(51+70*t), int(43+90*t)))
    d.polygon([(0, size), (size*0.35, size*0.62), (size*0.62, size)], fill=(6, 78, 59))
    d.polygon([(size*0.4, size), (size*0.75, size*0.58), (size, size)], fill=(4, 60, 46))
    cx, cy = size/2, size*0.46
    r = size*(0.5-pad)*0.62
    d.ellipse([cx-r*1.7, cy-r*1.7, cx+r*1.7, cy+r*1.7], fill=(255, 190, 60, 60))
    # lantern body
    w, h = r*1.15, r*1.5
    d.rounded_rectangle([cx-w/2, cy-h/2, cx+w/2, cy+h/2], radius=w*0.28, fill=(255, 176, 32), outline=(120, 70, 0), width=max(2, size//128))
    for fx in (-0.28, 0, 0.28):
        d.line([(cx+fx*w, cy-h/2+6), (cx+fx*w, cy+h/2-6)], fill=(180, 100, 0), width=max(2, size//170))
    d.rectangle([cx-w*0.32, cy-h/2-size*0.045, cx+w*0.32, cy-h/2], fill=(60, 40, 10))
    d.rectangle([cx-w*0.32, cy+h/2, cx+w*0.32, cy+h/2+size*0.045], fill=(60, 40, 10))
    d.line([(cx, cy-h/2-size*0.045), (cx, cy-h/2-size*0.11)], fill=(255, 220, 130), width=max(3, size//110))
    d.ellipse([cx-size*0.035, cy-h/2-size*0.17, cx+size*0.035, cy-h/2-size*0.10], outline=(255, 220, 130), width=max(3, size//110))
    return img

lantern(1024).save(os.path.join(OUT, "icon.png"))
lantern(1024, pad=0.30).save(os.path.join(OUT, "adaptive-icon.png"))
splash = Image.new("RGB", (1242, 2436), (7, 51, 43))
icon = lantern(760)
splash.paste(icon, ((1242-760)//2, (2436-760)//2 - 160))
splash.save(os.path.join(OUT, "splash.png"))
print("icons written to", OUT)
