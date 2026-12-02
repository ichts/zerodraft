#!/usr/bin/env python3
"""drv script: the Store screenshots (packaging/LISTING.md), at 150% with the content at 1120x630 DIPs = 1680x945 px (16:9, above the Store's 1366x768 floor),
in the light and the dark Windows theme: the picker, the room while writing, the warning, the stopped screen, the kept
draft. Sets AppsUseLightTheme for each pass and leaves it at 1 (light), the test PC's setting.
usage: python3 scripts/mkstore.py OUTNAME EXE > s.txt && scripts/run-drv.sh OUTNAME s.txt 300
       each capture is the window; its content is the 1680x945 px under the title bar."""
import sys
out, exe = sys.argv[1:3]
img = exe.split('\\')[-1]
L = []
def w(*a): L.append(' '.join(str(x) for x in a))
def shot(theme, n, wait=300): w('sleep', wait); w('shotwin', f'{theme}-{n}', 'Write It Down')
THEME = r'reg add HKCU\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize /v AppsUseLightTheme /t REG_DWORD /f /d'
DRAFT = ['I keep trying to write the first line and never finish it.',
         'So tonight I type the next word, and the next, and I do not go back.',
         'The draft can be rough. It only has to exist.',
         'One more line, then another, until the clock runs out.',
         'Nothing here is saved, so I copy it before I leave.']
w('dpi 150'); w('tip en'); w('sleep 300')
for theme, light in (('light', 1), ('dark', 0)):
    w('run', f'{THEME} {light}'); w('sleep 1500')
    w('run', r'powershell -NoProfile -ExecutionPolicy Bypass -File C:\wid\qa\clearcred.ps1')
    # the 60 s room: picker, writing, warning, stopped
    w('setenv', 'WID_WINDOW=1120x630'); w('setenv', f'WID_LOG=C:\\wid\\out\\{out}\\app-{theme}-a.log')
    w('killall', img); w('launch', exe); w('sleep 4500'); w('focus Write It Down'); w('sleep 700'); w('tip en'); w('sleep 300')
    shot(theme, '1-picker', 600)
    w('vk enter'); w('sleep 900')
    for line in DRAFT[:2]:
        w('type', line); w('vk enter'); w('sleep 300')
    w('type', DRAFT[2]); shot(theme, '2-writing', 100)
    w('sleep 5150'); shot(theme, '3-warning', 0)
    w('sleep 3600'); shot(theme, '4-stopped', 0)
    w('killall', img)
    # a 15 s room reaches the kept draft: a line every 3 s, so no pause reaches the 8 s wipe
    w('setenv', 'WID_SESSION_SECONDS=15'); w('setenv', f'WID_LOG=C:\\wid\\out\\{out}\\app-{theme}-b.log')
    w('launch', exe); w('sleep 4500'); w('focus Write It Down'); w('sleep 700'); w('tip en'); w('sleep 300')
    w('vk enter'); w('sleep 900')
    for i, line in enumerate(DRAFT[:3]):   # the last key lands near 9 s: a key after 0:00 would press the focused Copy
        w('typefast', line); w('sleep 2500')
        if i < 2: w('vk enter')
    w('sleep 6000'); shot(theme, '5-kept', 600)
    w('killall', img); w('setenv', 'WID_SESSION_SECONDS=0')
w('run', f'{THEME} 1')
w('run', r'powershell -NoProfile -ExecutionPolicy Bypass -File C:\wid\qa\clearcred.ps1')
print('\n'.join(L))
