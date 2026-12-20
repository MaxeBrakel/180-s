# 180's

Dart-App für einen Abend mit Freunden: eine einzige `index.html`, kein Build-Schritt. Läuft im Browser auf Handy, Tablet und PC.

## Funktionen

- **Spiele:** X01 (301/501/701, Single/Double/Master Out, First to 1–7 Legs), Cricket, K.-o.-Turnier, Jeder gegen jeden
- **Gegner:** sechs Bots von „Kneipen-Kalle“ (Ø ~28) bis „Die Legende“ (Ø ~104), sie werfen mit echter Streuung
- **Training:** Rund um die Uhr (alle Felder/Doubles/Triples), Bob's 27, 121 Checkout, Finish-Training, Scoring 30, Halve-It, Bull-Training
- **Charakter:** eigener Avatar (Haut, Frisur, Haarfarbe, Bart, Brille), Outfits, Flights, Board-Designs, Titel
- **Motivation:** XP und Level mit Rängen (Kneipe bis Legende), Münzen, drei Tagesaufgaben, Tagesserie, 22 Erfolge, Bestwerte
- **Shop:** Kollektionen im Stil der Dart-Saison (Winter-Gala zur WM-Zeit, Masters, Premier-Nacht, Sommer-Matchplay, Euro-Tour, Grand Prix, Nordlicht). Die Winter-Gala gibt es nur vom 1. Dezember bis 10. Januar.
- **Statistik:** 3-Dart-Average, First-9-Average, Checkout-Quote, höchstes Finish, bestes Leg, 180er/140+/100+, Average-Verlauf, Trefferbild, Verteilung der Aufnahmen, häufigste Felder, Cricket-MPR
- **Ansage:** Punkte, Finish-Wege, „Game shot“, Rest
- **Kamera:** automatische Wurferkennung mit einem Handy (siehe unten)

Alle Daten bleiben im Browser des jeweiligen Geräts (localStorage).

## Vergleich mit Scolia, Autodarts und Dartsmind

| | Scolia Home 2 | Autodarts | Dartsmind | 180's |
|---|---|---|---|---|
| Kameras | 3 fest montiert | 3 am Ring | 1 Handy (optional 2) | 1 Handy |
| Erkennung | Bildverarbeitung, Triangulation | neuronales Netz am PC | KI-Modell auf dem Gerät | klassische Bildverarbeitung (Differenzbilder) |
| Genauigkeit (Herstellerangabe) | ~99,5 % | ~99 % | keine Zahl | Simulation ~85–88 % |
| Kosten | ab ca. 740 £, Flex mit Abo | Hardware + Abo | App mit Pro-Abo | kostenlos |

**Was die Großen gut machen:** Mehrere Kameras sehen jeden Pfeil von der Seite und finden die Spitze auch dann, wenn ein anderer Pfeil im Weg steckt. Dazu kommen Heatmaps, First-9-Average und Checkout-Quoten.
**Schwächen:** hoher Preis, teils Abos, Wackeln am Ständer stört die Erkennung, und eine einzelne Kamera hat Probleme mit dicht beieinander steckenden Pfeilen. Dartsmind löst das mit schneller Korrektur per Antippen.

**Folgerung für 180's:** Eine Kamera reicht für einen lockeren Abend, wenn das Korrigieren schnell geht. Darum lässt sich jeder Pfeil antippen und auf der Scheibe neu setzen. Jede Korrektur wird als Lernaufnahme gespeichert. Diese Aufnahmen (Kamera-Seite → „Als Datei speichern“) sind die Grundlage, um die Erkennung später an der echten Scheibe zu verbessern.

## Erkennung testen

```
node test/sim.js index.html 180 1
```

Der Test zeichnet eine Scheibe aus vier Kamerawinkeln, wirft simulierte Pfeile mit Spitze, Barrel, Schaft, Flight und Schatten und prüft das erkannte Feld.

| Stand | Seed 1 | Seed 7 |
|---|---|---|
| vorher | 116/180 | – |
| Schatten nicht mehr als Spitze, bessere Schattenerkennung auf dunklen Feldern | 159/180 | 149/180 |

Die übrigen Fehler sind vor allem verdeckte Spitzen (Pfeil hinter Pfeil) und Treffer direkt auf dem Draht. Die Simulation ersetzt keinen Test an der echten Scheibe.
