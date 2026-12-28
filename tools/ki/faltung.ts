// Rechenkern der Pfeil-KI. Selbst geschrieben, js/ki.js enthält ihn fertig übersetzt als WA (783 Byte, ohne fremde Bibliothek darin).
// Übersetzen: npm i assemblyscript@0.28.21 && npx asc tools/ki/faltung.ts --runtime stub --enable simd -O3 --noAssert --initialMemory 64 -o faltung.wasm && base64 -w0 faltung.wasm
// Der Übersetzer AssemblyScript wird nur dafür gebraucht und nicht mit ausgeliefert. Prüfung: test/kikern.js
// Faltung (SAME, Kanal zuletzt), vier Kanaele auf einmal. co ist immer durch 4 teilbar. Zeiger zeigen auf f32
export function conv(x: usize, y: usize, w: usize, b: usize, W: i32, ci: i32, co: i32, h: i32, s: i32, d: i32, p0: i32, O: i32): void {
  const cb = <usize>co << 2, ib = <usize>ci << 2;
  for (let Y = 0; Y < O; Y++) for (let X = 0; X < O; X++) {
    const o = y + <usize>(Y * O + X) * cb;
    for (let c: usize = 0; c < cb; c += 4) f32.store(o + c, f32.load(b + c));
    for (let ky = 0; ky < h; ky++) { const iy = Y * s - p0 + ky * d; if (iy < 0 || iy >= W) continue;
      for (let kx = 0; kx < h; kx++) { const ix = X * s - p0 + kx * d; if (ix < 0 || ix >= W) continue;
        const i = x + <usize>(iy * W + ix) * ib; let q = w + <usize>((ky * h + kx) * ci) * cb; let a = 0;
        for (; a < ci - 3; a += 4) {
          // Kein v128.any_true: Der Befehl überschreibt in Safari 16.4 bis 17.1 seinen Eingangswert (WebKit-Fehler), der Kern rechnete dort still falsch
          if ((load<u64>(i + (<usize>a << 2)) | load<u64>(i + (<usize>a << 2), 8)) == 0) { q += cb << 2; continue }
          const v = v128.load(i + (<usize>a << 2));
          const v0 = i8x16.shuffle(v, v, 0,1,2,3,0,1,2,3,0,1,2,3,0,1,2,3), v1 = i8x16.shuffle(v, v, 4,5,6,7,4,5,6,7,4,5,6,7,4,5,6,7), v2 = i8x16.shuffle(v, v, 8,9,10,11,8,9,10,11,8,9,10,11,8,9,10,11), v3 = i8x16.shuffle(v, v, 12,13,14,15,12,13,14,15,12,13,14,15,12,13,14,15);
          const q1 = q + cb, q2 = q1 + cb, q3 = q2 + cb;
          for (let c: usize = 0; c < cb; c += 16) v128.store(o + c, f32x4.add(v128.load(o + c), f32x4.add(f32x4.add(f32x4.mul(v0, v128.load(q + c)), f32x4.mul(v1, v128.load(q1 + c))), f32x4.add(f32x4.mul(v2, v128.load(q2 + c)), f32x4.mul(v3, v128.load(q3 + c))))));
          q = q3 + cb;
        }
        for (; a < ci; a++) { const v = f32x4.splat(f32.load(i + (<usize>a << 2))); for (let c: usize = 0; c < cb; c += 16) v128.store(o + c, f32x4.add(v128.load(o + c), f32x4.mul(v, v128.load(q + c)))); q += cb }
      } }
    const n = f32x4.splat(0); for (let c: usize = 0; c < cb; c += 16) v128.store(o + c, f32x4.max(v128.load(o + c), n));
  }
}
