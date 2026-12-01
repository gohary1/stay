# Trims the two variable fonts to the weights the site uses, so visitors download less:
#   DM Sans    (body):      weight 400-700 (opsz kept)       86.6 KB -> 51.0 KB
#   Sour Gummy (headlines): weight 400-900, width 100-112    59.0 KB -> 53.0 KB
# Reads the full fonts from design/fonts-full/ and writes app/fonts/. If the site starts using a weight outside
# these ranges, widen them here and run it again:
#
#   pip install "fonttools[woff]"      (a tool on your computer, not part of the site)
#   python scripts/trim-fonts.py
#
# The shapes at every kept weight are the same as the full font (letter widths within ~0.05%).
# Remember to keep the `weight` ranges in app/layout.tsx the same as here.
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

root = Path(__file__).resolve().parent.parent
for name, limits in [
    ("DMSans-Variable", {"wght": (400, 700)}),
    ("SourGummy-Variable", {"wght": (400, 900), "wdth": (100, 112)}),
]:
    font = TTFont(root / "design/fonts-full" / f"{name}.woff2")
    trimmed = instancer.instantiateVariableFont(font, limits)
    trimmed.flavor = "woff2"
    out = root / "app/fonts" / f"{name}.woff2"
    trimmed.save(out)
    print(f"{out.relative_to(root)}  {out.stat().st_size / 1024:.1f} KB")
