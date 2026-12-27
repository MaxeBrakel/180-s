#!/usr/bin/env python3
"""Erzeugt das Ansage-Paket "Thorsten" für den Caller (audio/caller/thorsten/).

Stimme: Piper TTS, Modell de_DE-thorsten-high (Datensatz CC0, Thorsten Müller).
Aufruf: python3 tools/caller_thorsten.py <pfad/zu/de_DE-thorsten-high.onnx> [zielordner] [teil/anzahl]
Vorhandene Dateien werden übersprungen. Mit z. B. 2/4 rechnet der Lauf nur jeden vierten Clip,
so können mehrere Läufe parallel arbeiten. Zum Schluss einmal ohne Teil starten: schreibt das Manifest.
Braucht piper-tts und ffmpeg (libmp3lame).
"""
import json, os, subprocess as S, sys, tempfile, wave

from piper_tts import PiperVoice, SynthesisConfig

MODEL = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', 'audio', 'caller', 'thorsten')
os.makedirs(OUT, exist_ok=True)
SHARD = tuple(map(int, sys.argv[3].split('/'))) if len(sys.argv) > 3 else None
_count = [0]


def mine(path):
    """True, wenn dieser Lauf die Datei erzeugen soll."""
    _count[0] += 1
    if os.path.exists(path):
        return False
    return SHARD is None or _count[0] % SHARD[1] == SHARD[0] - 1

TMP = tempfile.mkdtemp(prefix='thorsten_')
# Ein Rechen-Thread ohne Warteschleife: schneller, wenn mehrere Läufe parallel arbeiten
import onnxruntime as _ort
_SO = _ort.SessionOptions


def _single_thread():
    o = _SO()
    o.intra_op_num_threads = 1
    o.inter_op_num_threads = 1
    o.add_session_config_entry('session.intra_op.allow_spinning', '0')
    return o


_ort.SessionOptions = _single_thread
voice = PiperVoice.load(MODEL)
_ort.SessionOptions = _SO

# ---------- Zahlwörter ----------
ONES = ['', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf',
        'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn']
TENS = {20: 'zwanzig', 30: 'dreißig', 40: 'vierzig', 50: 'fünfzig', 60: 'sechzig', 70: 'siebzig', 80: 'achtzig', 90: 'neunzig'}


def below100(n):
    if n < 20:
        return ONES[n]
    t, u = n - n % 10, n % 10
    return TENS[t] if not u else ('ein' if u == 1 else ONES[u]) + 'und' + TENS[t]


def word(n):
    if n == 100:
        return 'Einhundert'
    w = ('hundert' + below100(n % 100)) if n > 100 else below100(n)
    return w[0].upper() + w[1:]


# ---------- mögliche Werte ----------
SEG = [0] + [m * n for n in range(1, 21) for m in (1, 2, 3)] + [25, 50]
VISIT = sorted({a + b + c for a in SEG for b in SEG for c in SEG})
DOUBLES = [2 * n for n in range(1, 21)] + [50]


def checkout(r):
    for a in SEG:
        for b in SEG:
            if r - a - b in DOUBLES:
                return True
    return False


FIN = [r for r in range(2, 171) if checkout(r)]

# ---------- Synthese und Klang ----------
def tts(text, wav, ls=1.0, ns=0.667, nw=0.8):
    cfg = SynthesisConfig(length_scale=ls, noise_scale=ns, noise_w_scale=nw)
    with wave.open(wav, 'wb') as w:
        voice.synthesize_wav(text, w, syn_config=cfg)


TRIM = 'silenceremove=start_periods=1:start_threshold=-48dB,areverse,silenceremove=start_periods=1:start_threshold=-48dB,areverse'


def fx(src, mp3, p=1.0, g=1.0, echo=False, big=False):
    tail = 0.45 if echo else 0.06
    # Hall der Halle; danach Pegel wieder anheben, damit große Ansagen nicht leiser wirken
    e = ',aecho=0.8:0.6:60|120:0.25|0.12,volume=1.7,alimiter=limit=0.94:level=false' if echo else ''
    if big:
        e = ',aecho=0.8:0.55:70|140|220:0.3|0.16|0.08,volume=1.85,alimiter=limit=0.94:level=false'
    af = (f'aresample=22050,{TRIM},asetrate=22050*{p},aresample=22050,atempo=1/{p},'
          f'acompressor=threshold=-18dB:ratio=4:makeup=4,volume={g},alimiter=limit=0.94:level=false,'
          f'apad=pad_dur={tail}{e}')
    S.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', src, '-af', af, '-ac', '1', '-ar', '22050',
           '-c:a', 'libmp3lame', '-b:a', '48k', mp3], check=True)


STYLE = {  # Länge, Rauschen, Tonhöhe, Lautstärke, Hall
    'calm': (1.0, 0.667, 0.8, 1.0, 1.0, False),
    'lift': (0.95, 0.72, 0.85, 1.03, 1.2, False),
    'big': (0.92, 0.8, 1.0, 1.06, 1.4, True),
}
clips = {}


def make(key, text, style='calm', ls_add=0.0, variant=1):
    ls, ns, nw, p, g, ec = STYLE[style]
    name = key + ('' if variant == 1 else f'_{variant}') + '.mp3'
    clips.setdefault(key, []).append(name)
    if not mine(os.path.join(OUT, name)):
        return
    wav = os.path.join(TMP, name + '.wav')
    tts(text, wav, ls + ls_add, ns, nw)
    fx(wav, os.path.join(OUT, name), p, g, ec)


def make_split(key, parts, gap, p, g, lss, ns=0.8, nw=1.0):
    """Mehrteilige Ansage mit Pause, z. B. Einhundert ... achtzig!"""
    clips[key] = [key + '.mp3']
    if not mine(os.path.join(OUT, key + '.mp3')):
        return
    wavs = []
    for i, (t, ls) in enumerate(zip(parts, lss)):
        w = os.path.join(TMP, f'{key}_{i}.wav')
        tts(t, w, ls, ns, nw)
        wavs.append(w)
    joined = os.path.join(TMP, key + '_j.wav')
    ins = sum([['-i', w] for w in wavs], [])
    chain = ''.join(f'[{i}]aresample=22050,{TRIM}' + (f',apad=pad_dur={gap}' if i < len(wavs) - 1 else '') + f'[a{i}];'
                    for i in range(len(wavs)))
    chain += ''.join(f'[a{i}]' for i in range(len(wavs))) + f'concat=n={len(wavs)}:v=0:a=1'
    S.run(['ffmpeg', '-loglevel', 'error', '-y', *ins, '-filter_complex', chain, joined], check=True)
    name = key + '.mp3'
    fx(joined, os.path.join(OUT, name), p, g, True, big=True)


# Ansagen
make('start', 'Spielbeginn!', 'lift')
make('first', 'Erster Pfeil.', 'calm')
make('noscore', 'Keine Punkte.', 'calm', 0.05)
make('bust', 'Überworfen!', 'lift', 0.15)
make('bull', 'Bull!', 'lift', 0.1)
make('leg', 'Game Shot! Und das Leg!', 'big', -0.02)
make('set', 'Game Shot! Und der Satz!', 'big', 0.0)
make_split('match', ['Game Shot!', 'Und das Match!'], 0.18, 1.07, 1.5, [0.92, 1.15])

# Punktzahlen
VAR = {26, 41, 45, 60, 81, 85, 100}
for n in VISIT:
    key = f's{n:03d}'
    if n == 0:
        clips[key] = clips['noscore']
        continue
    if n == 180:
        make_split(key, ['Einhundert', 'achtzig!'], 0.22, 1.08, 1.5, [1.3, 1.9])
        continue
    st = 'big' if n >= 140 else 'lift' if n >= 100 else 'calm'
    txt = word(n) + ('!' if n >= 100 else '.')
    make(key, txt, st)
    if n in VAR:
        make(key, txt, st, 0.06, variant=2)

# Restwerte
for r in FIN:
    make(f'n{r:03d}', f'Du brauchst {word(r).lower() if r != 100 else "einhundert"}.', 'calm')
for r in [x for x in range(1, 171) if x not in FIN]:
    make(f'r{r:03d}', f'Noch {word(r).lower() if r != 100 else "einhundert"}.', 'calm')

if SHARD:
    sys.exit(0)
size = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT) if f.endswith('.mp3'))
# Ende der Sprache bei Ansagen mit Hall: der nächste Satz darf in den Ausklang hinein beginnen (js/caller.js)
def ende(f):
    d = float(S.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', os.path.join(OUT, f)],
                    capture_output=True, text=True, check=True).stdout)
    return round(d - 0.47, 2)


BIG = {'leg', 'set', 'match'}
enden = {f: ende(f) for k, v in clips.items() for f in v if k in BIG or (k[0] == 's' and k[1:].isdigit() and int(k[1:]) >= 140)}
man = {'voice': 'Thorsten', 'model': 'de_DE-thorsten-high (Piper, Datensatz CC0)', 'version': 2,
       'bytes': size, 'clips': clips, 'enden': enden}
# Lautheit angeglichen mit tools/mp3laut.py, je Datei in Schritten von 1,5 dB (Ziel ruhig -11,5, ab 100 -11, ab 140 -10,5)
with open(os.path.join(OUT, 'manifest.json'), 'w', encoding='utf-8') as f:
    json.dump(man, f, ensure_ascii=False, separators=(',', ':'))
print(len(clips), 'Ansagen,', sum(len(v) for v in clips.values()), 'Dateien,', round(size / 1e6, 2), 'MB')
