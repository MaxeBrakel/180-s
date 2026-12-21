# Baut die realistischen 180's-Figuren aus gemeinfreien MakeHuman-Daten (CC0).
# Eingaben: MakeHuman-Ziele (targets) aus dem MakeHuman-Repository, Körper und
# Zusatzteile (Augen, Brauen, Haare, Kleidung) aus dem Paket ara3d-data (CC0).
# Ausgabe: avatar/*.bin (eigenes kompaktes Format) und avatar/tex/* für js/avatar3d.js.
# Aufruf: python3 tools/build_avatars.py <makehuman/data> <ara3d-data/assets> <ausgabe>
import sys, os, json, gzip, struct, math
import numpy as np
from PIL import Image, ImageOps, ImageFilter

MH, ARA, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(OUT + '/tex', exist_ok=True)

def load_pack(f):
    b = gzip.decompress(open(f, 'rb').read()); assert b[:4] == b'MHP1'
    n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + n]); base = 8 + n; arr = {}
    for a in h['arrays']:
        dt = np.dtype({'Float32Array': 'float32', 'Uint32Array': 'uint32', 'Uint16Array': 'uint16', 'Uint8Array': 'uint8', 'Int16Array': 'int16', 'Int8Array': 'int8', 'Int32Array': 'int32'}[a['type']])
        o = base + a['offset']; arr[a['name']] = np.frombuffer(b[o:o + a['length'] * dt.itemsize], dtype=dt).copy()
    return h['meta'], arr

def target(name):
    D = np.zeros((NV, 3), np.float32)
    for ln in open(f'{MH}/targets/{name}.target'):
        if ln[0] == '#' or not ln.strip(): continue
        p = ln.split(); D[int(p[0])] += (float(p[1]), float(p[2]), float(p[3]))
    return D

bm, ba = load_pack(f'{ARA}/base.pack')
P0 = ba['positions'].reshape(-1, 3).astype(np.float32); NV = len(P0)
UV = ba['uvs'].reshape(-1, 2); FV = ba['faceVerts'].reshape(-1, 4); FU = ba['faceUVs'].reshape(-1, 4)
BONES = bm['bones']; BI = {b['name']: i for i, b in enumerate(BONES)}; HEADB = BI['head']
ARMB = {BI[n] for n in BI if n.startswith(('lowerarm', 'wrist', 'finger', 'metacarpal', 'upperarm02'))}
LEGB = {BI[n] for n in BI if n.startswith(('upperleg', 'lowerleg', 'foot', 'toe', 'pelvis'))}
# Gewichte (CSR)
wOff, wBone, wVal = ba['wOff'], ba['wBone'], ba['wVal']
def vweights(v):
    return {int(wBone[k]): float(wVal[k]) for k in range(wOff[v], wOff[v + 1])}

RACES = ['african', 'asian', 'caucasian']
def expr(u):
    return sum(target(f'expression/units/{r}/{u}') for r in RACES) / 3

def gender_base(g):
    P = P0 + target(f'macrodetails/universal-{g}-young-averagemuscle-averageweight')
    for r in RACES: P = P + target(f'macrodetails/{r}-{g}-young') / 3
    return P

def morphs(g):
    avg = target(f'macrodetails/universal-{g}-young-averagemuscle-averageweight')
    M = {
        'slim': target(f'macrodetails/universal-{g}-young-averagemuscle-minweight') - avg,
        'heavy': target(f'macrodetails/universal-{g}-young-averagemuscle-maxweight') - avg,
        'muscle': target(f'macrodetails/universal-{g}-young-maxmuscle-averageweight') - avg,
        'wide': target('head/head-square') * .8 + target('chin/chin-width-incr') * .6 + target('head/head-fat-incr') * .4,
        'narrow': target('head/head-oval') * .8 + target('chin/chin-width-decr') * .6 + target('head/head-fat-decr') * .3,
        'eyeBig': target('eyes/l-eye-scale-incr') + target('eyes/r-eye-scale-incr'),
        'eyeSmall': target('eyes/l-eye-scale-decr') + target('eyes/r-eye-scale-decr'),
        'smile': expr('mouth-corner-puller') * .9 + expr('eye-left-slit') * .25 + expr('eye-right-slit') * .25,
        'open': expr('mouth-open'),
        'blink': expr('eye-left-closure') + expr('eye-right-closure'),
        'browUp': expr('eyebrows-left-up') + expr('eyebrows-right-up'),
        'sad': expr('eyebrows-left-inner-up') + expr('eyebrows-right-inner-up') + expr('mouth-depression') * .8,
    }
    return M

# ---------- Zusatzteile anpassen ----------
def fit(P, meta, a):
    n = meta['vertexCount']; R = a['refs'].reshape(n, 3); W = a['weights'].reshape(n, 3); O = a['offsets'].reshape(n, 3)
    s = np.array([abs(P[i][k] - P[j][k]) / f for k, (i, j, f) in enumerate(meta['scale'])], np.float32)
    V = (P[R] * W[..., None]).sum(1) + O * s
    return V, R, W

def proxy_weights(R, W):
    out = []
    for r, w in zip(R, W):
        acc = {}
        for v, ww in zip(r, w):
            if ww <= 0: continue
            for b, x in vweights(int(v)).items(): acc[b] = acc.get(b, 0) + x * ww
        out.append(acc)
    return out

def top4(ws):
    I = np.zeros((len(ws), 4), np.uint8); Wt = np.zeros((len(ws), 4), np.float32)
    for i, d in enumerate(ws):
        if not d or sum(d.values()) < 1e-6: d = {HEADB: 1.0}
        it = [t for t in sorted(d.items(), key=lambda t: -t[1])[:4] if t[1] > 0]; s = sum(x for _, x in it) or 1
        for k, (b, x) in enumerate(it): I[i, k] = b; Wt[i, k] = x / s
    return I, Wt

def split_uv(fv, fu, uvs, nsides, pos=None):
    """Ecken mit verschiedenen UVs trennen und triangulieren (Vierecke an der kürzeren Diagonale teilen)."""
    key = {}; vsrc = []; uvo = []; tris = []
    for f in range(len(fv)):
        n = nsides[f] if nsides is not None else 4; ids = []
        for k in range(n):
            kk = (int(fv[f][k]), int(fu[f][k]))
            if kk not in key: key[kk] = len(vsrc); vsrc.append(kk[0]); uvo.append(uvs[kk[1]])
            ids.append(key[kk])
        if n == 4 and pos is not None:
            a, b, c, d = (pos[int(fv[f][k])] for k in range(4))
            if np.sum((a - c) ** 2) > np.sum((b - d) ** 2): tris += [(ids[0], ids[1], ids[3]), (ids[1], ids[2], ids[3])]; continue
        for k in range(1, n - 1): tris.append((ids[0], ids[k], ids[k + 1]))
    return np.array(vsrc), np.array(uvo, np.float32), np.array(tris, np.uint32)

def faces_of(a):
    fs = a['faceSizes'].astype(np.int64); off = np.concatenate([[0], np.cumsum(fs)]).astype(np.int64)
    fv = [a['faceVerts'][off[i]:off[i + 1]] for i in range(len(fs))]; fu = [a['faceUVs'][off[i]:off[i + 1]] for i in range(len(fs))]
    return fv, fu, fs

# ---------- Ausgabeformat ----------
class Pack:
    def __init__(self): self.h = {'meshes': []}; self.buf = bytearray()
    def arr(self, x):
        x = np.ascontiguousarray(x)
        while len(self.buf) % 4: self.buf.append(0)
        o = len(self.buf); self.buf += x.tobytes(); return [o, int(x.size), str(x.dtype)]
    def save(self, f):
        hb = json.dumps(self.h, separators=(',', ':')).encode()
        while (len(hb) + 8) % 4: hb += b' '
        open(f, 'wb').write(b'A3D1' + struct.pack('<I', len(hb)) + hb + bytes(self.buf))

def add_mesh(pk, name, V, uv, tris, skI, skW, morph=None, extra=None, color=None):
    m = {'name': name, 'pos': pk.arr(V.astype(np.float32).ravel()), 'uv': pk.arr(np.clip(np.round(uv * 65535), 0, 65535).astype(np.uint16).ravel()),
         'idx': pk.arr(tris.astype(np.uint16 if len(V) < 65536 else np.uint32).ravel()), 'si': pk.arr(skI.ravel()), 'sw': pk.arr(np.round(skW * 255).astype(np.uint8).ravel())}
    if color is not None: m['col'] = pk.arr(np.round(np.clip(color, 0, 1) * 255).astype(np.uint8).ravel())
    if morph:
        m['morph'] = {}
        for k, D in morph.items():
            nz = np.where(np.abs(D).max(1) > 1e-4)[0]
            if len(nz) == 0: continue
            sc = float(np.abs(D[nz]).max()) / 32000 or 1e-6
            m['morph'][k] = {'i': pk.arr(nz.astype(np.uint16 if len(V) < 65536 else np.uint32)), 'd': pk.arr(np.round(D[nz] / sc).astype(np.int16).ravel()), 's': sc}
    if extra: m.update(extra)
    pk.h['meshes'].append(m)

# ---------- Textur-Helfer ----------
def save_tex(img, name, size=1024, q=82):
    if img.size[0] > size: img = img.resize((size, size * img.size[1] // img.size[0]), Image.LANCZOS)
    if img.mode == 'RGBA': img.save(f'{OUT}/tex/{name}.webp', 'WEBP', quality=q, method=6)
    else: img.convert('RGB').save(f'{OUT}/tex/{name}.jpg', 'JPEG', quality=q, optimize=True, progressive=True)

def gray_tint(img, target=.72):
    """Haar-/Stofftextur in Helligkeit umwandeln, damit die Farbe frei wählbar ist."""
    a = img.split()[-1] if img.mode == 'RGBA' else None
    L = np.asarray(img.convert('L'), np.float32) / 255
    m = L[np.asarray(a) > 128].mean() if a is not None else L.mean()
    L = np.clip(L / max(m, 1e-3) * target, 0, 1)
    g = Image.fromarray((L * 255).astype(np.uint8))
    if a is not None: g = Image.merge('RGBA', (g, g, g, a))
    return g

T = f'{ARA}/textures'
# Häute: jung, je Geschlecht drei Typen; Ton wird in der App feinjustiert
for s in ['young_caucasian_male', 'young_caucasian_female', 'young_african_male', 'young_african_female', 'young_asian_male', 'young_asian_female']:
    save_tex(Image.open(f'{T}/skin_{s}.jpg'), 'skin_' + s, 1024, 84)
for e in ['brown', 'darkbrown', 'blue', 'green', 'grey', 'lightblue', 'bluegreen', 'blackbrown']:
    save_tex(Image.open(f'{T}/eyes_{e}.png').convert('RGB'), 'eye_' + e, 512, 85)
save_tex(gray_tint(Image.open(f'{T}/eyebrows_eyebrow001.png').convert('RGBA'), .5), 'brow1', 512)
save_tex(gray_tint(Image.open(f'{T}/eyebrows_eyebrow006.png').convert('RGBA'), .5), 'brow6', 512)
save_tex(Image.open(f'{T}/eyelashes_eyelashes02.png').convert('RGBA'), 'lash', 512)
save_tex(Image.open(f'{T}/teeth_teeth_base.png').convert('RGB'), 'teeth', 256)
jeans = Image.open(f'{T}/outfit_male_casualsuit02.jpg').convert('RGB')
save_tex(gray_tint(jeans, .62), 'jeans', 1024, 80)
CATALOG = json.load(open(f'{ARA}/catalog.json'))

HAIRS = {  # 180's-Frisur -> MakeHuman-Frisur
    'kurz': 'short02', 'seite': 'short03', 'buzz': 'short04', 'locken': 'short01', 'spikes': 'culturalibre_hair_01',
    'afro': 'afro01', 'lang': 'long01', 'zopf': 'ponytail01', 'dutt': 'rehmanpolanski_hair_bun_brown', 'bob': 'bob02', 'iro': 'culturalibre_hair_05', 'cap': 'short04',
}
hcat = {h['id']: h for h in CATALOG['hair']}
done = set()
for k, hid in HAIRS.items():
    if hid in done: continue
    done.add(hid)
    src = hcat[hid]['material']['diffuse']
    save_tex(gray_tint(Image.open(f'{T}/{src}').convert('RGBA')), 'hair_' + hid, 1024, 80)
shoecat = {s['id']: s for s in CATALOG['shoes']}

for G, g in [('m', 'male'), ('f', 'female')]:
    P = gender_base(g); MO = morphs(g)
    J = bm['joints']; jp = lambda n: P[J[n]].mean(0)
    pk = Pack()
    pk.h['bones'] = [{'n': b['name'], 'p': BI.get(b['parent'], -1) if b['parent'] else -1, 'h': [round(float(x), 4) for x in jp(b['head'])], 't': [round(float(x), 4) for x in jp(b['tail'])]} for b in BONES]
    # Kleidung zuerst: was sie verdeckt, wird am Körper entfernt
    WAIST = jp('spine05____head')[1] + .35 if 'spine05____head' in J else 1.0
    om, oa = load_pack(f'{ARA}/proxies/outfit_male_casualsuit02.pack')
    sm, sa = load_pack(f'{ARA}/proxies/shoes_shoes02.pack')
    armv = {v for v in range(13380) if sum(x for b, x in vweights(v).items() if b in ARMB) > .25}
    hidden = (set(map(int, oa['deleteVerts'])) - armv) | set(map(int, sa['deleteVerts']))
    # Körper
    body_faces = [f for f in range(len(FV)) if not all(int(v) in hidden for v in FV[f])]
    vsrc, uvo, tris = split_uv(FV[body_faces], FU[body_faces], UV, None, P)
    skI, skW = top4([vweights(v) for v in vsrc])
    add_mesh(pk, 'body', P[vsrc], uvo, tris, skI, skW, {k: D[vsrc] for k, D in MO.items()})

    # Bärte: Schale aus der Gesichtshaut, folgt Kiefer und Ausdrücken
    BV = P[vsrc]; BN = np.zeros_like(BV)
    for t in tris:
        a, b, c = BV[t]; n = np.cross(b - a, c - a); BN[t] += n
    BN /= np.linalg.norm(BN, axis=1, keepdims=True) + 1e-9
    # Normalen über UV-Nähte mitteln
    keyp = {}
    for i, v in enumerate(vsrc): keyp.setdefault(int(v), []).append(i)
    for ids in keyp.values():
        if len(ids) > 1: n = BN[ids].sum(0); BN[ids] = n / (np.linalg.norm(n) + 1e-9)
    LT, LB = jp('oris05____head'), jp('oris01____head'); NB = jp('levator06.L____head'); CH = jp('special04____head')
    my = (LT[1] + LB[1]) / 2
    def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
    x, y, z = BV[:, 0], BV[:, 1], BV[:, 2]; ax = np.abs(x)
    headish = (y > CH[1] - .75) & (y < NB[1] + .7) & (z > -.2)
    top = NB[1] - .12 + .4 * sm(.26, .64, ax)
    front = sm(.25, .6, z - .25 * sm(.5, .8, ax))
    lips = np.exp(-((x / .36) ** 2 + ((y - my) / .2) ** 2) * 2.2)
    under = sm(CH[1] - .36, CH[1] - .18, y) * (1 - sm(CH[1] + .05, CH[1] - .2, y) * sm(.95, .55, z))
    full = sm(top + .05, top - .07, y) * front * under * (1 - sm(.35, .8, lips)) * headish
    must = np.clip(sm(LT[1] + .0, LT[1] + .06, y) * sm(NB[1] - .02, NB[1] - .1, y) * sm(.36, .26, ax) * sm(.8, 1.1, z), 0, 1)
    chin = full * sm(.38, .28, ax) * sm(LB[1] + .02, LB[1] - .06, y)
    BEARDS = {'voll': (full, lambda: .05 + .11 * sm(my, CH[1] - .25, y)), 'kinn': (np.maximum(chin, must), lambda: .05 + .08 * sm(LB[1], CH[1] - .2, y)),
              'schnauz': (must, lambda: .045 + 0 * y), 'stoppel': (np.maximum(full, must), lambda: .007 + 0 * y)}
    for bn, (mask, th) in BEARDS.items():
        mask = np.clip(mask, 0, 1); tt = th()
        sel = np.array([t for t in tris if mask[t].max() > .02], np.uint32)
        if not len(sel): continue
        used = np.unique(sel); remap = -np.ones(len(BV), np.int64); remap[used] = np.arange(len(used))
        off = np.where(mask[used] > .02, tt[used] * np.clip(mask[used] * 1.4, 0, 1), -.004)
        V2 = BV[used] + BN[used] * off[:, None]
        add_mesh(pk, 'beard_' + bn, V2, (uvo[used] * 9) % 1.0 * 0 + uvo[used], remap[sel].astype(np.uint32), skI[used], skW[used], {k: D[vsrc][used] for k, D in MO.items()}, {'alpha': [round(float(v), 3) for v in []]}, np.repeat(np.clip(mask[used] * 1.6, 0, 1)[:, None], 3, 1))

    # Lippen- und Wangen-Masken im UV-Raum der Haut (färbt die Lippen, Hauch Röte auf den Wangen)
    lh = max(.05, (LT[1] - LB[1]))
    lipm = np.exp(-((x / .27) ** 2 + ((y - my) / (lh * .62 + .015)) ** 2) * 1.6) * sm(LT[2] - .25, LT[2] - .08, z) * headish
    chk = np.exp(-(((ax - .43) / .2) ** 2 + ((y - (NB[1] - .12)) / .17) ** 2) * 1.5) * sm(.2, .5, z) * headish
    print(G, 'lip height', round(float(lh), 3))
    # Kopfhaut: Haaransatz vorn ca. 6–7 cm über den Augen, nach hinten tiefer (Nacken)
    EY = jp('eye.L____head')[1] if 'eye.L____head' in J else NB[1] + .35
    hlz = EY + .4 - .85 * sm(.35, -.7, z)
    scalp = sm(hlz - .16, hlz + .26, y) ** 1.4 * (y > EY - 1.4)
    print(G, 'eye y', round(float(EY), 2))
    from PIL import ImageDraw, ImageFilter
    for mn, mv in (('lips', lipm), ('cheek', chk), ('scalp', scalp)):
        S = 512; im = Image.new('L', (S, S), 0); dr = ImageDraw.Draw(im)
        for t in tris:
            v = float(mv[t].mean())
            if v < .02: continue
            dr.polygon([(float(uvo[i][0]) * S, (1 - float(uvo[i][1])) * S) for i in t], fill=int(min(1, v * 1.15) * 255))
        im = im.filter(ImageFilter.GaussianBlur(1.5))
        rgba = Image.merge('RGBA', (Image.new('L', (S, S), 255),) * 3 + (im,))
        rgba.save(f'{OUT}/tex/{mn}_{G}.webp', quality=90)

    def proxy(name, file, extra=None, keep=None, uvfun=None, colfun=None, out=None):
        meta, a = load_pack(file); V, R, W = fit(P, meta, a); fv, fu, fs = faces_of(a)
        uvs = a['uvs'].reshape(-1, 2)
        PW = proxy_weights(R, W) if keep else None
        sel = [i for i in range(len(fs)) if keep is None or keep(np.mean([uvs[u] for u in fu[i]], 0), [PW[v] for v in fv[i]], V[fv[i]].mean(0))]
        fv = [fv[i] for i in sel]; fu = [fu[i] for i in sel]; fs = np.array([fs[i] for i in sel])
        vs, uo, tr = split_uv(fv, fu, uvs, fs, V)
        V2 = V[vs]; col = None
        if uvfun: uo, tr, vs, V2 = uvfun(V2, uo, tr, vs)
        if colfun: col = colfun(uo, vs)
        skI, skW = top4(proxy_weights(R[vs], W[vs]))
        mo = {k: (D[R[vs]] * W[vs][..., None]).sum(1) for k, D in MO.items()}
        add_mesh(out or pk, name, V2, uo, tr, skI, skW, mo, extra, col)

    corn = lambda c, ws=None, p=None: c[0] > .85 and c[1] < .17
    proxy('eyes', f'{ARA}/proxies/eyes_high-poly.pack', keep=lambda c, ws, p: not corn(c))
    proxy('cornea', f'{ARA}/proxies/eyes_high-poly.pack', keep=lambda c, ws, p: corn(c))
    proxy('brows', f'{ARA}/proxies/eyebrows_eyebrow001.pack')
    proxy('lashes', f'{ARA}/proxies/eyelashes_eyelashes02.pack')
    proxy('teeth', f'{ARA}/proxies/teeth_teeth_base.pack')
    # Shirt: obere Texturhälfte; Zylinder-UV für unsere Trikotmuster, Falten aus der Originaltextur als Schattierung
    jarr = np.asarray(jeans.convert('L'), np.float32) / 255
    def shirt_uv(V2, uo, tr, vs):
        y0, y1 = jp('spine04____head')[1] if 'spine04____head' in J else V2[:, 1].min(), V2[:, 1].max()
        y0 = V2[:, 1].min()
        u = np.arctan2(V2[:, 0], V2[:, 2]) / (2 * np.pi) + .5; v = (V2[:, 1] - y0) / (y1 - y0)
        # Naht hinten: Dreiecke über die Naht bekommen eigene Ecken
        newV = list(range(len(V2))); U = list(u); Vv = list(v); T2 = []
        for t in tr:
            us = u[t]
            if us.max() - us.min() > .5:
                nt = []
                for i in t:
                    if u[i] < .5: newV.append(i); U.append(u[i] + 1); Vv.append(v[i]); nt.append(len(newV) - 1)
                    else: nt.append(i)
                T2.append(nt)
            else: T2.append(list(t))
        idx = np.array(newV)
        return np.stack([np.array(U), np.array(Vv)], 1).astype(np.float32), np.array(T2, np.uint32), vs[idx], V2[idx]
    def shirt_col(uo, vs):
        return None
    def wsum(ws, B): return np.mean([sum(x for b, x in w.items() if b in B) for w in ws])
    # Waagerechter Saum: Shirt hängt über die Jeans bis knapp über den Schritt
    CROTCH = jp('upperleg01.L____head')[1]
    HEM = CROTCH + .45 * (WAIST - CROTCH)
    print(G, 'waist', round(float(WAIST), 2), 'crotch', round(float(CROTCH), 2), 'hem', round(float(HEM), 2))
    def is_shirt(c, ws, p):
        return p[1] > HEM
    proxy('shirt', f'{ARA}/proxies/outfit_male_casualsuit02.pack', keep=lambda c, ws, p: is_shirt(c, ws, p) and wsum(ws, ARMB) < .3, uvfun=shirt_uv)
    proxy('pants', f'{ARA}/proxies/outfit_male_casualsuit02.pack', keep=lambda c, ws, p: not is_shirt(c, ws, p))
    proxy('shoes', f'{ARA}/proxies/shoes_shoes02.pack')
    pk.save(f'{OUT}/{G}.bin')
    # Frisuren als eigene Dateien
    done = set()
    for k, hid in HAIRS.items():
        if hid in done: continue
        done.add(hid); hp = Pack(); hp.h['bones'] = []
        proxy('hair', f'{ARA}/proxies/hair_{hid}.pack', out=hp, extra={'tex': 'hair_' + hid})
        hp.save(f'{OUT}/hair_{hid}_{G}.bin')
    print(G, 'ok', len(vsrc), 'Körperpunkte')
save_tex(Image.open(f'{T}/{shoecat["shoes02"]["material"]["diffuse"]}').convert('RGB'), 'shoes', 512, 82)
json.dump({'hair': HAIRS}, open(f'{OUT}/index.json', 'w'))
print('fertig')
