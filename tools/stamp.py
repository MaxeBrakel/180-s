#!/usr/bin/env python3
"""Versionsstempel vor jedem Push: hängt ?v=<stamp> an eigene Skripte/CSS und setzt <meta name="build">."""
import re,time,pathlib
p=pathlib.Path(__file__).resolve().parent.parent/'index.html';s=p.read_text()
b=time.strftime('%y%m%d%H%M%S')
s=re.sub(r'((?:src|href)="(?:js|css)/[\w.-]+\.(?:js|css))(?:\?v=\w+)?"',lambda m:f'{m.group(1)}?v={b}"',s)
s=re.sub(r'<meta name="build" content="\w*">',f'<meta name="build" content="{b}">',s)
if '<meta name="build"' not in s:s=s.replace('<meta charset="utf-8">',f'<meta charset="utf-8">\n<meta name="build" content="{b}">',1)
p.write_text(s);print(b)
