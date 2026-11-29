#!/usr/bin/env python3
"""Derives the Windows faces from the Mac app's own Allo and Write It Down Draft files (derived assets, never edited
by hand; D-125, D-132).

The Mac draws the tool's roles in Allo (ROND already pinned at 30 in the bundled file) at one weight per role, and
CoreText sets the optical size to the point size (the file's opsz axis runs 9 to 32). mygo picks a face by family and
DirectWrite by the font's own name table, so each Allo role gets a fully static instance - weight and optical size
pinned, no fvar left - with its own family name. The draft faces are already static and named; they only change
container. Everything is saved as TrueType because mygo does not read woff2:

  Allo-Display.ttf            Allo Display   wght 540, opsz 32   the kept heading and the stopped headline (32-48 pt)
  Allo-Numeral.ttf            Allo Numeral   wght 360, opsz 32   the warning numeral (upright, tabular digits)
  Draft.ttf                   as is                              what the writer writes (Write It Down Draft)
  DraftCJK.ttf                as is                              its Chinese (Write It Down Draft CJK, GB2312 subset)

usage: gen_fonts.py [MAC_RESOURCES_DIR] [OUT_DIR]   (needs fonttools and brotli; CI pins them in .github/workflows/windows.yml)"""
import os, sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

here = os.path.dirname(os.path.abspath(__file__))
mac = sys.argv[1] if len(sys.argv) > 1 else os.path.normpath(os.path.join(here, '..', '..', 'macos', 'FirstLine', 'Sources', 'FirstLine', 'Resources'))
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(here, '..', 'fonts')
FACES = [
    ('Allo-Display.ttf', 'Allo Display', {'wght': 540, 'opsz': 32}),
    ('Allo-Numeral.ttf', 'Allo Numeral', {'wght': 360, 'opsz': 32}),
]
for dst, family, loc in FACES:
    font = TTFont(os.path.join(mac, 'allo-latin.woff2'), recalcTimestamp=False)
    inst = instancer.instantiateVariableFont(font, loc, inplace=False)
    assert 'fvar' not in inst, f'{dst} still has variation axes'
    name = inst['name']
    for nid in (16, 17, 25):
        name.removeNames(nameID=nid)
    for nid in (1, 2, 4, 6):
        name.removeNames(nameID=nid, platformID=1)
    name.setName(family, 1, 3, 1, 0x409); name.setName('Regular', 2, 3, 1, 0x409)
    name.setName(family, 4, 3, 1, 0x409); name.setName(family.replace(' ', '') + '-Regular', 6, 3, 1, 0x409)
    inst['OS/2'].usWeightClass = loc['wght']
    inst.flavor = None
    inst.save(os.path.join(out, dst))
    print('wrote', dst, family, loc)
for src, dst in (('draft-latin.woff2', 'Draft.ttf'), ('draft-cjk-gb2312.woff2', 'DraftCJK.ttf')):
    face = TTFont(os.path.join(mac, src), recalcTimestamp=False)
    face.flavor = None
    face.save(os.path.join(out, dst))
    print('wrote', dst)
