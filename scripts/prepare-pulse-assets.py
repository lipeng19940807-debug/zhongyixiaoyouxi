"""Encode generated original pixels for H5; keep RGBA and the original PNGs."""
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parent.parent
for original in (root/'art-originals/pulse').glob('*.png'):
    image = Image.open(original)
    image.save(root/'public/assets/game/pulse'/(original.stem+'.webp'), 'WEBP', quality=90, method=6)
