"""Draws the app icon and splash images into assets/. Needs Pillow.
Run from the project root: python scripts/build-icons.py"""
import math
from PIL import Image, ImageDraw

S = 4  # drawn larger, then shrunk for smooth edges
BACK, BACK_LIGHT = (10, 20, 18), (24, 62, 51)
GOLD, TEXT, MUTED = (227, 181, 91, 255), (242, 245, 239, 255), (157, 176, 168, 255)
CLEAR = (0, 0, 0, 0)


def ground(size):
    """Deep green, a little lighter in the middle."""
    small = Image.new('RGB', (256, 256))
    for y in range(256):
        for x in range(256):
            k = max(0, 1 - math.hypot(x - 128, y - 128) / 170)
            small.putpixel((x, y), tuple(round(a + (b - a) * k) for a, b in zip(BACK, BACK_LIGHT)))
    return small.resize((size, size), Image.BICUBIC)


def mark(size, diameter, mono=False):
    """A compass ring with the Kaaba in the middle and a gold pointer at the top."""
    image = Image.new('RGBA', (size * S, size * S), CLEAR)
    d = ImageDraw.Draw(image)
    c = size * S / 2
    u = diameter * S / 200  # the mark is 200 units wide
    white = (255, 255, 255, 255)
    gold, text, muted = (white,) * 3 if mono else (GOLD, TEXT, MUTED)

    r = 90
    d.ellipse([c - r * u, c - r * u, c + r * u, c + r * u], outline=muted, width=round(5 * u))
    for deg in range(0, 360, 30):
        if deg == 0:
            continue
        major = deg % 90 == 0
        a = math.radians(deg - 90)
        r1, r2 = 78, 62 if major else 69
        d.line([c + r1 * u * math.cos(a), c + r1 * u * math.sin(a), c + r2 * u * math.cos(a), c + r2 * u * math.sin(a)],
               fill=text if major else muted, width=round((7 if major else 4) * u))
    # Pointer: clears the ring behind it, then sits on top
    point = lambda grow: [(c, c - (100 + grow) * u), (c + (23 + grow) * u, c - (57 - grow) * u), (c, c - (67 - grow) * u), (c - (23 + grow) * u, c - (57 - grow) * u)]
    d.polygon(point(7), fill=CLEAR)
    d.polygon(point(0), fill=gold)
    # Kaaba
    h = 36
    d.rounded_rectangle([c - h * u, c - (h - 6) * u, c + h * u, c + (h + 6) * u], radius=4 * u, fill=text)
    band = CLEAR if mono else GOLD
    d.rectangle([c - h * u, c - 16 * u, c + h * u, c - 5 * u], fill=band)
    d.rectangle([c + 7 * u, c + 10 * u, c + 22 * u, c + 42 * u], fill=band)
    return image.resize((size, size), Image.LANCZOS)


icon = ground(1024).convert('RGBA')
icon.alpha_composite(mark(1024, 760))
icon.convert('RGB').save('assets/icon.png')  # iOS allows no transparency

# Android crops the outer third of adaptive icons, so the mark is smaller.
ground(1024).save('assets/android-icon-background.png')
mark(1024, 600).save('assets/android-icon-foreground.png')
mark(1024, 600, mono=True).save('assets/android-icon-monochrome.png')
# Android 12 also crops the splash image to a circle.
mark(1024, 660).save('assets/splash-icon.png')
