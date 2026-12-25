# Prüfstand Treffererkennung

Maßstab für die Kamera-Erkennung (`Vision` und `Watcher` in `index.html`). Er erzeugt realistische
Handy-Bildfolgen mit festen Seeds, spielt sie Bild für Bild durch die echte Erkennung und wertet jeden Pfeil aus.

```
python3 -m http.server 8146 &
node test/bench/run.js http://localhost:8146/                    # alle Szenarien, schreibt test/bench/last.json
node test/bench/run.js http://localhost:8146/ --compare alt.json # Vergleich mit einem früheren Lauf
node test/bench/run.js http://localhost:8146/ --only segmentgrenze:3 --dump /tmp/bench -v   # einen Fall genau ansehen
```

Optionen: `--only name[:k]` (Komma-getrennt), `--quick` (3 Fälle je Szenario), `--jobs n` (parallele
Browser, Standard 3), `--dump dir` (vergrößerte Ausschnitte jedes Fehlers, grün = Soll, magenta = erkannt),
`--out datei`, `--verbose`, `--app` (ganze App-Seite statt nur des Erkennungsblocks laden).

Die Erkennung wird wie in `test/sim.js` aus der ausgelieferten `index.html` geschnitten (zwischen
`/* ---------- Scheibe` und `/* ---------- ENDE ERKENNUNG`) und in einer leeren Seite derselben Herkunft
ausgeführt. Ablauf wie in der App: vier Kalibrierpunkte mit etwas Tippfehler, `Vision.refine` auf der leeren
Scheibe, `Vision.calibrate`, dann `new Watcher(cal, {state, dart, takeout, blind})` und `feed()` mit RGBA-Bildern
in 1280×720 (so groß ist das Arbeitsbild der App).

## Dateien

- `scene.js` Bildgenerator (Browser): Turnierscheibe (Reihenfolge 20 1 18 … 5, Bull 6,35 / 15,9, Triple 99–107,
  Double 162–170 mm) als Textur mit Sisal, Einstichlöchern, Spinne mit Drahtschatten und Zahlenring; Kamera mit
  Perspektive und leichter Objektivverzeichnung; Pfeile als 3D-Körper (Spitze, Barrel mit Rändelung, Schaft,
  vier Flight-Flügel) mit Tiefenpuffer und Schlagschatten je Lampe; Hand mit Arm; Licht (Ringlicht, Deckenlicht,
  Dämmerung, Gegenlicht mit Schleier, Farbstich mit Flackern); Belichtungs- und Weißabgleich-Nachregelung,
  helligkeitsabhängiges Rauschen, Farbrauschen, echte JPEG-Kompression, Bewegungsunschärfe, Bildversatz.
- `scenarios.js` Szenarien und Seeds (Node). Jeder Fall ist vollständig festgelegt, gleiche Seeds geben gleiche Bilder.
- `runner.js` läuft in der Seite: baut die Bildfolge (Flug, Einschlag mit Nachschwingen, Ruhe, Ziehen) und füttert den Watcher.
- `run.js` startet alles, wertet aus, druckt Tabellen, schreibt JSON.

## Szenarien

| Name | Inhalt |
|---|---|
| alltag | normale Würfe, Ringlicht oder Deckenlicht, Kamera 20–50° seitlich |
| segmentgrenze | Spitze 0,8–1,5 mm neben einem Segmentdraht |
| ringkante | Spitze 0,8–1,5 mm innen/außen an Triple-, Double- und Bull-Ring |
| verdeckt | zweiter Pfeil verdeckt die Spitze des ersten bzw. landet hinter ihm |
| t20-gruppe | drei Pfeile dicht im Triple 20 |
| abpraller | Pfeil prallt ab oder steckt kurz und fällt heraus (darf nicht zählen) |
| (eigenes Skript) abpraller.js | Abpraller mit Flugbahn, normale Würfe, Hand, Schatten, Wackeln, Licht: Wie oft kommt die Frage „Abgeprallt?“ |
| hand | Hand im Bild beim Herausziehen, auch langsam |
| licht | Dämmerung, Gegenlicht, Farbstich, Flackern, Belichtungssprünge |
| wackeln | Stativ verrutscht beim Einschlag um 1–3 px, leichtes Zittern |
| steil | 50–60° seitlich, 35–60° von oben, leicht von unten |

## Auswertung

Je Pfeil: richtig oder Fehlerart `Nachbarsegment`, `falscher Ring` (gleiche Zahl, anderer Ring, auch Double ↔
daneben), `Nachbar + Ring`, `weit daneben`, `nicht erkannt`, `gesehen, nicht verortet` (Watcher meldet `blind`).
Dazu `Phantom` (Meldung beim Abpraller, beim Ziehen oder doppelt), ob das Ziehen erkannt wurde, Abstand der
erkannten Spitze zur echten in mm (Median, 90 %) und die Laufzeit von `Watcher.feed` je Bild. Am Ende stehen die
häufigsten Fehler mit Fall und Seed zum Nachstellen (`--only name:k --dump dir`).

`basis.json` ist der gemessene Ausgangsstand (Commit 7309d92: 123 von 210 richtig), `last.json` der letzte Lauf (nicht eingecheckt). Beide enthalten jede Zeile; `--compare test/bench/basis.json` zeigt je Szenario die Änderung und welche Pfeile neu richtig oder
neu falsch sind.

## Eigene Fotos der Scheibe (`test/bench/real/`)

Echte Aufnahmen werden bei jedem Lauf automatisch mit ausgewertet. Nötig ist je Aufnahme-Serie ein Foto der
leeren Scheibe und danach je ein Foto nach jedem Pfeil, alle vom selben Stativplatz, ohne das Handy zu bewegen
(am besten Serienbilder oder Standbilder aus einem Video, Querformat).

Variante 1, nur Dateinamen:

```
test/bench/real/abend1-0.jpg        leere Scheibe
test/bench/real/abend1-1-T20.jpg    nach Pfeil 1: Triple 20
test/bench/real/abend1-2-5.jpg      nach Pfeil 2: Single 5
test/bench/real/abend1-3-Bull.jpg   nach Pfeil 3: Bull (25 = Single-Bull, 0 = daneben, D16, T19 …)
```

Variante 2, JSON mit gleichem Namen wie die Serie, z. B. `test/bench/real/abend1.json`:

```json
{
  "leer": "abend1-0.jpg",
  "pfeile": [ {"bild": "abend1-1.jpg", "feld": "T20"},
              {"bild": "abend1-2.jpg", "feld": "5"},
              {"bild": "abend1-3.jpg", "feld": "Bull"} ],
  "punkte": [[812,231],[1402,610],[1010,1188],[420,805]],
  "punkteSkala": 1
}
```

`punkte` ist optional: die vier Kalibrierpunkte auf der Außenkante des Double-Rings in Pixeln des Originalfotos
(Draht zwischen 20 und 1, 6 und 10, 3 und 19, 11 und 14, in dieser Reihenfolge). Ohne `punkte` sucht
`Vision.auto` die Scheibe selbst. Die Fotos werden wie in der App auf höchstens 1280 Pixel verkleinert. Zwischen
zwei Fotos wird ein Bild mit Bewegung eingeschoben, danach jedes Foto mehrmals mit leichtem Rauschen gezeigt, damit
der Watcher wie bei echten Würfen erst Bewegung und dann Ruhe sieht. Nach dem letzten Pfeil wird wieder das leere
Foto gezeigt (Ziehen).

Die Lernaufnahmen der App („Als Datei speichern“) reichen dafür nicht: sie enthalten nur kleine Ausschnitte um
die erkannte Spitze, nicht das ganze Bild vorher und nachher.
