#!/usr/bin/env python3
"""Versionsstempel vor jedem Push: hängt ?v=<stamp> an eigene Skripte/CSS und setzt <meta name="build">."""
import re,time,pathlib,hashlib
p=pathlib.Path(__file__).resolve().parent.parent/'index.html';s=p.read_text()
b=time.strftime('%y%m%d%H%M%S')
s=re.sub(r'((?:src|href)="(?:js|css)/[\w.-]+\.(?:js|css))(?:\?v=\w+)?"',lambda m:f'{m.group(1)}?v={b}"',s)
s=re.sub(r'<meta name="build" content="\w*">',f'<meta name="build" content="{b}">',s)
if '<meta name="build"' not in s:s=s.replace('<meta charset="utf-8">',f'<meta charset="utf-8">\n<meta name="build" content="{b}">',1)
# Fassung der Figuren: gespeicherte Figurenbilder bleiben gültig, solange sich diese Dateien nicht ändern
w=p.parent;f=hashlib.sha1(b''.join((w/d).read_bytes() for d in ['vendor/three.min.js',*('js/'+n+'.js' for n in ['avatar3d','figur-werk','human','rund','zahlen','jubel','zauber','stuecke','welle1','welle2','trikot','catalog','cheer','look']),*('css/fonts/'+n+'.woff2' for n in ['SofiaSansExtraCondensed-var','Anton','Figtree-600'])])).hexdigest()[:10]
s=re.sub(r'\n<meta name="figur" content="\w*">','',s);s=re.sub(r'(<meta name="build" content="\w*">)',lambda m:f'{m.group(1)}\n<meta name="figur" content="{f}">',s,count=1)
p.write_text(s);print(b)
