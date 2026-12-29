# 180's Markenleitfaden

Gilt für alle, die an Aussehen, Texten oder Ton der App arbeiten. Was hier steht, hat Vorrang vor eigenem Geschmack.

## Idee

180's sieht aus wie der Abend am Board selbst: schwarzes Board, Sisal, rote und grüne Felder, Draht, die Kreidetafel neben dem Oche und die Bauchbinde im TV. Die App soll wirken wie von einem Designstudio für einen Sportsender gebaut: ruhig, selbstbewusst, eine klare Linie. Keine Effekte, die nur „modern“ aussehen sollen.

Das Erkennungszeichen ist die **Oche-Linie**: ein kräftiger roter Strich, 4 px, waagerecht. Er markiert den aktiven Spieler, den Titel einer Seite und den wichtigsten Knopf. Er wird nie dekorativ verstreut.

## Farben

Nur diese Farben, über die Variablen in `css/brand.css`.

| Rolle | Variable | Wert | Einsatz |
|---|---|---|---|
| Board-Schwarz | `--b-night` | #0e0f0d | Grund der App |
| Fläche | `--b-surface` | #171815 | Karten, Leisten |
| Fläche erhöht | `--b-raise` | #20211d | Gedrückt, Auswahl |
| Draht | `--b-wire` | #33342f | Linien, Rahmen |
| Sisal | `--b-sisal` | #efe7d4 | Haupttext, helle Flächen |
| Sisal gedämpft | `--b-sisal-2` | #a9a392 | Nebentext |
| Sisal leise | `--b-sisal-3` | #8a8574 | Hinweise, deaktiviert |
| Board-Rot | `--b-red` | #d3262f | Marke, aktiver Spieler, Hauptknopf |
| Board-Grün | `--b-green` | #17885a | Treffer, Checkout möglich, Erfolg |
| Messing | `--b-brass` | #c9a14a | Pokale, Rekorde, nur sparsam |
| Kreide | `--b-chalk` | #f7f4ec | Text auf Rot oder Grün |

Regeln: Text ist Sisal, nie reines Weiß. Kein Verlauf, kein Leuchten, kein Neon, kein Rauschen, kein Glas-Effekt. Rot und Grün nie als große Hintergrundfläche außer auf der Spielanzeige des aktiven Spielers.

## Schrift

Eine Familie: **Sofia Sans** (Open Font License), lokal eingebunden unter `css/fonts/`.

- Zahlen und Überschriften: Sofia Sans Extra Condensed, 800, Ziffern tabellarisch (`font-variant-numeric: tabular-nums`).
- Text: Sofia Sans, 400/600.
- Großbuchstaben nur für kurze Anzeigen im Scoreboard (z. B. RESTWERT), sonst normaler Satzbau.
- Kein Sperrsatz, keine Monospace-Schrift, keine Emojis.

Größen über Variablen: `--t-score` (Restwert im Spiel), `--t-h1`, `--t-h2`, `--t-body` 16 px, `--t-small` 13 px. Nichts unter 13 px.

## Form

- Ecken 4 px (`--b-r`), Knöpfe 6 px. Keine Pillen außer Status-Marken.
- Abstände im 8er-Raster (`--s1` 4 px bis `--s6` 48 px).
- Schatten nur einer: `--b-shadow` für schwebende Blätter und Dialoge.
- Linien 1 px Draht. Trennung lieber durch Abstand als durch Rahmen.
- Tippflächen mindestens 44 px.

## Bewegung

Kurz und sachlich: 160 ms für Zustände, 240 ms für Blätter und Seitenwechsel, Kurve `cubic-bezier(.2,.7,.2,1)`. Die großen Momente (180, Checkout, Matchgewinn) dürfen laut sein, alles andere nicht. Bei `prefers-reduced-motion` nur Überblendungen.

## Logo

Wortmarke „180's“ in Sofia Sans Extra Condensed 800, Sisal. Der Apostroph ist als kleiner roter Pfeil (Flight nach oben) gezeichnet. Darunter optional die Oche-Linie. App-Icon: Wortmarke auf Board-Schwarz, roter Apostroph.

## Texte und Ton

- Du-Form, kurz, wie ein Kumpel am Board, der sich auskennt. Darts-Begriffe wie im Verein: Leg, Satz, Checkout, Bust heißt „Überworfen“, Average heißt „Schnitt“.
- **Keine Gedankenstriche** (— oder –) und keine Spiegelstriche in sichtbaren Texten. Stattdessen Punkt, Komma oder Doppelpunkt. Ausnahme: Zahlenbereiche wie „30 bis 90 s“ ausschreiben.
- Keine Aufzählungen mit Strich oder Punkt in Oberflächen. Wenn mehrere Dinge, dann kurze Sätze oder eine echte Liste mit Symbolen aus dem Icon-Set.
- Keine Emojis, keine Ausrufezeichen-Ketten, keine Werbesprache („Erlebe“, „nahtlos“, „revolutionär“, „Entdecke die Welt von“).
- Keine Floskeln, die nach Maschine klingen: „Gerne!“, „Super!“, „Los geht's!“ als Füllsel, „Hier kannst du…“ am Anfang jeder Hilfe.
- Zahlen als Ziffern, Einheiten mit Leerzeichen („60 s“, „3 Pfeile“).

## Icons

Eigenes Strich-Set, 24 px Raster, 1,75 px Strich, runde Enden, in `js/icons.js`. Keine Emojis, keine fremden Icon-Bibliotheken.

## Verboten

Lila oder Neon-Verläufe, Glassmorphism, Glühen, Rausch-Overlay, Emojis als Icons, generische Hero-Illustrationen, Inter/Roboto/Arial als sichtbare Schrift, Pillen-Knöpfe überall, Karten mit farbigem Seitenbalken, Gedankenstriche im Text.

## Aktueller Look (gilt vor allem darüber)
Kräftiges Blau als Grund, bunte Kacheln, Schrift Anton (Überschriften, Zahlen, Knöpfe) und Figtree (Text). Alle Werte stehen in `css/farbe.css`.
Eigene Motive kommen von der Dartscheibe: Segmentstrahlen in den Kacheln, Figur im Ring aus 20 Feldern, rollende Ziffern und Restbalken beim Herunterzählen (`js/runter.js`).

## Bedienung (`js/bedienung.js`, gilt für alle Ansichten)
Umschalten lässt die Seite stehen, Zurück führt an die vorige Stelle, jedes Fenster hat ein sichtbares Schließen, Unterseiten haben oben links Zurück.
Neue Knöpfe prüft `node test/springen.js`, verschluckte Tipps und schnelle Wechsel prüft `node test/tipp.js`.

## Stimme
Der Caller ist George und ruft englisch (`audio/caller/george`, erzeugt mit `tools/caller_george.py`). Deutsche Ansagen gibt es nicht. Die Sprachausgabe des Geräts nutzt die App nirgends: Was George nicht kann, bleibt still oder bekommt einen Ton, und die Frage steht groß auf dem Bildschirm (`node test/keine-sprachausgabe.js`). Eigene Aufnahmen sind erlaubt, fehlende ruft George.
Regel: Ansagen sind knapp. Punktzahlen ab 100 höchstens 1,6 s, ab 140 höchstens 1,9 s, Leg, Satz und Match höchstens 2 s Sprache. Steigern über Tonhöhe und Druck, nie über Dehnen.
Das Ende der Sprache je Datei steht als `enden` im Manifest, die nächste Ansage beginnt 0,12 s danach. Nach jedem neuen Paket `version` erhöhen. Lautstärke fertiger Dateien ändert `tools/mp3laut.py`.
Die 180 (`s180.mp3`) ist eine eigene Mischung aus Stimme, Hall und Publikum und kommt nicht aus dem Skript. Nicht neu erzeugen. Stimme: Qwen3-TTS (Apache 2.0), keine echte Person. Publikum: nur CC0 von Freesound, Nummern 62375, 62378, 81194, 124996, 130568, 139971, 182571, 182825, 196562, 196563, 221567, 321129, 333404, 333405, 333418, 333421, 353185, 354036, 354037, 354057, 360702, 361551, 381356, 381358, 381359, 397435, 399070, 403057, 412162, 424866. Die App spielt zur 180 kein weiteres Publikum, sonst wäre es doppelt. Der Pfeileinschlag vom Anfang der Mischung fehlt in der Datei mit Absicht: den spielt die App beim dritten Pfeil selbst.
