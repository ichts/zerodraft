#!/usr/bin/env python3
"""Build the webfonts writeitdown.app serves from its own files.

[INPUT] Three upstream font releases, pinned by SHA-256 (see SOURCES): Allo 1.0.3's variable woff2 (npm
        package `allo-font`, SIL OFL 1.1, no Reserved Font Name), iA Writer Quattro V 2.000 (GitHub
        iaolo/iA-Fonts, SIL OFL 1.1, Reserved Font Name 'iA Writer') and LXGW WenKai Regular 1.501
        (GitHub lxgw/LxgwWenKai release v1.501, SIL OFL 1.1, Reserved Font Names '霞鹜' and 'LXGW').
        No source is committed: pass their paths with --allo, --draft and --kai.
[OUTPUT] writeitdown/fonts/allo-latin.woff2, fonts/draft-latin.woff2 and fonts/draft-cjk-gb2312.woff2,
        and the generated writeitdown/fonts.css (the faces every page links, with the committed
        fonts/reenie-beanie.woff2 hand accent and paper-mono.woff2 declared beside them) and
        writeitdown/fonts-cjk.css (the Chinese writing face, linked by index.html alone).
[POS]   The one font build step for the static site; the committed woff2 files are its product, and the Mac
        app bundles the same files. The licence texts are committed beside them as upstream wrote them:
        fonts/OFL-Allo.txt, fonts/OFL-iAWriter.txt and fonts/OFL-LXGWWenKai.txt.
[PROTOCOL] Run `python3 fonts/build-fonts.py --allo PATH --draft PATH --kai PATH` after a face changes
        (needs fonttools + brotli); commit the files and the generated CSS together. Never hand-edit
        fonts.css, fonts-cjk.css or a .woff2. `--list` prints the shipped files without sources.

The site serves every face itself: a third-party font host that fails must not decide what a page
renders (D-057). The tool and the paper take different faces (D-132): Allo is every role the tool owns
(the headings, the controls, the clock, the count, the numeral, every caption), and what the writer
writes - the draft, its history, the kept draft and the demo's draft - is the Write It Down Draft face:
iA Writer Quattro for Latin, LXGW WenKai for Chinese. Both are modified (subset, and Quattro pinned to
its Regular instance), so the OFL's Reserved Font Names forbid their own names: the files carry
'Write It Down Draft' and 'Write It Down Draft CJK', with the upstream copyright and licence records
kept. Reenie Beanie stays the landing's hand accent alone (D-057, D-121).
Allo is subset to the Latin ranges a writer types (Latin-1, Extended-A/B,
the Vietnamese block, combining marks, punctuation, currency, letterlike symbols, arrows) and pinned
at ROND 30, the roundness world A uses everywhere, with `wght` cut to 300-700 (the weights the site
sets: numeral 360, headings 540, labels 400-600) and `opsz` kept. Quattro is pinned to wght 400 and
SPCG 0, its Regular, and takes the same Latin ranges. Chinese is WenKai, subset to GB2312 as ONE file: the room takes
any character, so a sliced set only moves the bytes into the middle of a draft, where every late
slice repaints a character already on screen. The file is never requested on first paint: room.js
asks for it when Chinese input begins - an IME composition or a typed Chinese character (D-119), `font-display:swap` keeps text visible,
and room.js fixes the face at a draft's first Chinese character so a drawn character never changes
face (D-109).

The subset must keep the source's vertical metrics: the room's pitch is fixed in CSS, but where the
glyph sits inside that pitch comes from hhea/OS-2. A 1px shift would break the writing anchor.
"""

import argparse
import hashlib
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

SITE = Path(__file__).resolve().parents[1]
OUT = SITE / 'fonts'

SOURCES = {
    'allo': ('AlloVariable.woff2 from allo-font@1.0.3 (fonts/webfonts/)',
             '482bec1444dabaf1a493b34aa926bb7751ef5edc3e5a9f90a4111c7bb1e0c0ec'),
    'draft': ('iAWriterQuattroV.ttf from iaolo/iA-Fonts (iA Writer Quattro/Variable/)',
              '7e96e359a887bbcaadc71e3ae17e3146fb3a2c901aa5701181f37e9e650462f0'),
    'kai': ('LXGWWenKai-Regular.ttf from lxgw/LxgwWenKai release v1.501',
            'fea0004a42506f6b1583c4dfe35a13ce1cff0bbda32bb70629b3f9aafd8a8a6a'),
}

LATIN_RANGES = (
    'U+0000-024F,U+0300-036F,U+1E00-1EFF,U+2000-206F,U+20A0-20CF,U+2100-214F,U+2190-21FF,'
    'U+2212,U+2215,U+FEFF,U+FFFD'
)
ALLO_AXES = {'ROND': 30, 'wght': (300, 700)}
DRAFT_AXES = {'wght': 400, 'SPCG': 0}
DRAFT = 'Write It Down Draft'
DRAFT_CJK = 'Write It Down Draft CJK'
# The name records that carry a font's name; the copyright (0), trademark (7) and licence (13, 14) records stay,
# and so do the feature and axis labels from 256 up unless they spell a reserved name (Quattro's instance names).
NAME_IDS = (1, 3, 4, 6, 16, 17, 18, 21, 22, 25)
RESERVED = ('iA Writer', 'iAWriter', 'LXGW', '霞鹜')

# GB2312's Chinese: 6763 hanzi and the CJK symbol rows, one file, with the CJK punctuation block and the
# full-width forms. The Latin, Greek and Cyrillic rows GB2312 also carries stay out: the Latin face draws
# Latin, and a Greek letter must never pull 1.6 MB of Chinese onto the page.
CJK_EXTRA_RANGES = 'U+3000-303F,U+FF01-FF60'


def gb2312_charset():
    """Every CJK character GB2312 can decode (codepoints from U+2E80 up)."""
    characters = []
    for row in range(0xA1, 0xFF):
        for cell in range(0xA1, 0xFF):
            try:
                character = bytes([row, cell]).decode('gb2312')
            except UnicodeDecodeError:
                continue
            if ord(character) >= 0x2E80:
                characters.append(character)
    return characters


def unicode_range(characters):
    """The shortest `unicode-range` covering these characters, as compressed codepoint runs."""
    runs, start, previous = [], None, None
    for codepoint in sorted(ord(character) for character in characters):
        if start is None:
            start = previous = codepoint
        elif codepoint == previous + 1:
            previous = codepoint
        else:
            runs.append((start, previous))
            start = previous = codepoint
    if start is not None:
        runs.append((start, previous))
    return ','.join(f'U+{first:04X}' if first == last else f'U+{first:04X}-{last:04X}' for first, last in runs)


def vertical_metrics(font):
    os2 = font['OS/2']
    return (font['head'].unitsPerEm, font['hhea'].ascent, font['hhea'].descent,
            os2.sTypoAscender, os2.sTypoDescender, os2.usWinAscent, os2.usWinDescent)


def pinned(name, path):
    label, expected = SOURCES[name]
    digest = hashlib.sha256(Path(path).read_bytes()).hexdigest()
    if digest != expected:
        raise SystemExit(f'--{name}: expected {label} ({expected}), got {digest}')
    return Path(path)


def subset(source, destination, unicodes, flavor='woff2'):
    subprocess.run([sys.executable, '-m', 'fontTools.subset', str(source),
                    f'--output-file={destination}', f'--flavor={flavor}' if flavor else '--no-hinting',
                    '--layout-features=*', '--name-IDs=*', '--name-languages=*', '--notdef-outline',
                    f'--unicodes={unicodes}'], check=True)
    return destination


def check(destination, source, unicodes):
    """Refuse a subset that moved the em box or dropped a character it was asked to carry."""
    built, original = TTFont(destination), TTFont(source)
    if vertical_metrics(built) != vertical_metrics(original):
        raise SystemExit(f'{destination.name}: vertical metrics moved '
                         f'{vertical_metrics(original)} -> {vertical_metrics(built)}')
    covered = set(built.getBestCmap())
    missing = [f'U+{codepoint:04X}' for codepoint in sorted(original.getBestCmap())
               if codepoint not in covered and _in_ranges(codepoint, unicodes)]
    if missing:
        raise SystemExit(f'{destination.name}: subset dropped {missing[:8]}')
    return destination.stat().st_size


def _in_ranges(codepoint, ranges):
    for item in ranges.split(','):
        item = item.strip().removeprefix('U+')
        low, _, high = item.partition('-')
        if int(low, 16) <= codepoint <= int(high or low, 16):
            return True
    return False


def face(family, weight, file, ranges):
    return (f"@font-face{{font-family:'{family}';font-style:normal;font-weight:{weight};"
            f"font-display:swap;src:url(fonts/{file.name}) format('woff2');unicode-range:{ranges}}}\n")


# size-adjust: the face's mean advance over Arial's, English letter frequency with the space, so a swap moves no line.
FALLBACK_LOCAL = "local('Arial'),local('Helvetica Neue'),local('Segoe UI')"
FALLBACKS = (('Allo Fallback', '105.35%'), (DRAFT + ' Fallback', '121.48%'))


def fonts_css(allo_file, draft_file):
    return ('/* GENERATED by fonts/build-fonts.py - do not hand-edit.\n'
            '   The faces writeitdown.app serves from its own files (D-057, D-132): Allo, pinned at ROND 30, for\n'
            '   every role the tool owns, Write It Down Draft (iA Writer Quattro) for what the writer writes,\n'
            '   Reenie Beanie for the landing\'s hand accent only, and Paper Mono for literal strings (a license\n'
            '   key). Every page links this sheet. Licence texts sit beside the files in fonts/. The two\n'
            '   Fallback faces stand in for Allo and the draft face until they land, at their measured width.\n'
            '   Rebuild: python3 fonts/build-fonts.py --allo PATH --draft PATH --kai PATH */\n'
            + face('Allo', '300 700', Path(allo_file), LATIN_RANGES)
            + face(DRAFT, '400', Path(draft_file), LATIN_RANGES)
            + ''.join(f"@font-face{{font-family:'{family}';src:{FALLBACK_LOCAL};size-adjust:{adjust};"
                      f"unicode-range:{LATIN_RANGES}}}\n" for family, adjust in FALLBACKS)
            + "@font-face{font-family:'Reenie Beanie';font-style:normal;font-weight:400;"
              "font-display:swap;src:url(fonts/reenie-beanie.woff2) format('woff2')}\n"
            + "@font-face{font-family:'Paper Mono';font-style:normal;font-weight:100 900;"
              "font-display:swap;src:url(fonts/paper-mono.woff2) format('woff2')}\n")


def build_allo(source):
    """Subset first (the variable tables still name every glyph), then pin ROND and cut wght."""
    destination = OUT / 'allo-latin.woff2'
    with tempfile.TemporaryDirectory() as scratch:
        latin = subset(source, Path(scratch) / 'allo-latin.ttf', LATIN_RANGES, flavor=None)
        # The source's head.modified is kept, so the same inputs always build the same bytes.
        font = instancer.instantiateVariableFont(TTFont(latin, recalcTimestamp=False), ALLO_AXES)
        font.flavor = 'woff2'
        font.save(destination)
    return destination, check(destination, source, LATIN_RANGES)


def rename(font, family):
    """Give a modified face its own name in every record that names it (the OFL's Reserved Font Name rule)."""
    table = font['name']
    table.names = [record for record in table.names if record.nameID not in NAME_IDS
                   and not (record.nameID >= 256 and any(name in record.toUnicode() for name in RESERVED))]
    postscript = family.replace(' ', '') + '-Regular'
    for platform, encoding, language in ((3, 1, 0x409), (1, 0, 0)):
        for name_id, value in ((1, family), (2, 'Regular'), (3, postscript), (4, family), (6, postscript)):
            table.setName(value, name_id, platform, encoding, language)
    return font


def build_draft(source):
    """Pin Quattro to its Regular, subset to the Latin ranges, then give it its own name."""
    destination = OUT / 'draft-latin.woff2'
    with tempfile.TemporaryDirectory() as scratch:
        latin = subset(source, Path(scratch) / 'draft-latin.ttf', LATIN_RANGES, flavor=None)
        font = rename(instancer.instantiateVariableFont(TTFont(latin, recalcTimestamp=False), DRAFT_AXES), DRAFT)
        font.flavor = 'woff2'
        font.save(destination)
    return destination, check(destination, source, LATIN_RANGES)


def build_kai(source, ranges):
    destination = OUT / 'draft-cjk-gb2312.woff2'
    with tempfile.TemporaryDirectory() as scratch:
        cjk = subset(source, Path(scratch) / 'draft-cjk.ttf', ranges, flavor=None)
        font = rename(TTFont(cjk, recalcTimestamp=False), DRAFT_CJK)
        font.flavor = 'woff2'
        font.save(destination)
    return destination, check(destination, source, ranges)


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--list', action='store_true', help='print the shipped font files and sizes')
    parser.add_argument('--allo', help=SOURCES['allo'][0])
    parser.add_argument('--draft', help=SOURCES['draft'][0])
    parser.add_argument('--kai', help=SOURCES['kai'][0])
    arguments = parser.parse_args()
    if arguments.list:
        for path in sorted(OUT.glob('*.woff2')):
            print(f'{path.stat().st_size:>9} B  fonts/{path.name}')
        return
    if not (arguments.allo and arguments.draft and arguments.kai):
        parser.error('a rebuild needs --allo, --draft and --kai (see SOURCES for the pinned files)')

    OUT.mkdir(exist_ok=True)
    allo, allo_size = build_allo(pinned('allo', arguments.allo))
    draft, draft_size = build_draft(pinned('draft', arguments.draft))
    cjk_ranges = unicode_range(gb2312_charset()) + ',' + CJK_EXTRA_RANGES
    kai, kai_size = build_kai(pinned('kai', arguments.kai), cjk_ranges)

    (SITE / 'fonts.css').write_text(fonts_css(allo.name, draft.name))
    (SITE / 'fonts-cjk.css').write_text(
        '/* GENERATED by fonts/build-fonts.py - do not hand-edit.\n'
        '   Write It Down Draft CJK (LXGW WenKai), the Chinese writing face, GB2312-subset as one file and\n'
        '   linked by index.html alone, the only page that can render Chinese. Nothing asks for the file\n'
        '   on first paint: room.js requests it when the room opens or a trial link shows intent (D-109).\n'
        '   font-display:swap keeps text visible; room.js fixes the face at a draft\'s first Chinese\n'
        '   character and keeps it until the sheet is empty again, so a drawn character never changes\n'
        '   face (D-109). Rebuild: python3 fonts/build-fonts.py --allo PATH --draft PATH --kai PATH */\n'
        + face(DRAFT_CJK, '400', kai, cjk_ranges))

    for name, size in ((allo.name, allo_size), (draft.name, draft_size), (kai.name, kai_size)):
        print(f'{size:>9} B  fonts/{name}')


if __name__ == '__main__':
    main()
