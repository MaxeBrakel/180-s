# Münz-Regeln

Münzen sind Spielgeld, es gibt keine Käufe mit echtem Geld. Ohne Konto rechnet `recordGame` (index.html) nach `js/coins.js` ab, mit Konto die Server-Funktion `submit_match`.

**Herkunft der Serverwerte:** Der Quelltext von `submit_match` liegt nicht im Projekt und wurde nicht aus der Datenbank gelesen. Die Werte stammen aus der bisherigen Münz-Hilfe (js/pro.js), `js/catalog.js`, `supabase/seed.sql`, `supabase/proposals/security_hardening.sql` und `docs/PLAN.md`. Mit (?) markierte Punkte sind daraus nicht eindeutig und vor einer Server-Änderung zu prüfen.

## Vergleich

| Ereignis | Ohne Konto, bisher | Mit Konto (Server) | Ohne Konto, neu |
|---|---|---|---|
| Grundbetrag | XP geteilt durch 5 (Pfeile, Aufnahmen, Finish, Legs) | keiner | keiner |
| Finish im X01 | in XP | 5 bis 300 | 2 bis 40: 5, bis 80: 10, bis 100: 20, bis 130: 40, bis 160: 80, bis 169: 150, 170: 300 (Staffel aus PLAN.md (?)) |
| Aufnahme 100+ / 140+ / 180 | 2 / 5 / 13 (über XP) | 5 / 15 / 50 | 5 / 15 / 50 |
| Drei 180er in einem Leg | nichts | 200 | 200 |
| Leg / Matchsieg | 3 / 25 und 12 über XP | 10 / 25 | 10 / 25 |
| Sieg gegen Bot | etwa 4 × Stufe, jedes Mal | 50 × Stufe, nur beim ersten Mal | 50 × Stufe, nur bei neuer höchster Stufe (?) |
| Übung beendet / neuer Bestwert | 8 / 12 zusätzlich | 40 / 100 | 40 / 100 |
| Serie | 10 je Tag, bis 70, einmal am Tag | +10 % je Tag, bis +50 % | +10 % je Tag, bis +50 %, erster Tag schon +10 % (?) |
| Kamera | kein Faktor | 1,5-fach | 1,5-fach ab 90 % Kamera-Pfeilen |
| 9-Darter / 10-Darter mit Kamera | nichts | 5000 / 1000 | 5000 / 1000 |
| Level-Aufstieg | 50 | 50 | 50 |
| Tagesaufgaben | 50 bis 100 | 50 bis 100, dazu Kamera, Cricket und Wochenaufgaben im Katalog (?) | 50 bis 100 |
| Coach-Tagesplan | 100 | 100 | 100 |
| Checkout-Quiz | bis 40, dreimal am Tag | nichts (verschwand beim Abgleich) | nichts, zählt für Tagesplan und Erfolg |
| Erfolge | 22 und 10 vom Coach, höchstens 3000 | 49 und 10 vom Coach, höchstens 10000 | wie Server, ohne „Weltmeister“ (Karriere gibt es nicht) |
| Großer Erfolg getippt | 50 | voll, außer 9-Darter und Average 100 | 50 |
| Tagesgrenze für Spiel-Münzen | keine | ab 2000 die Hälfte | ab 2000 die Hälfte, bei 6000 Schluss |
| Shop, alle Artikel zusammen | 131.670 | 246.950 (dieselben Artikel) | 246.950 |

Aufgaben, Level, Tagesplan, erste Bot-Siege, 9-Darter und Erfolge laufen nicht durch die Tagesgrenze.

## Schutz vor Farmen

- **Scoring** zahlt den Bonus fürs Beenden ab Ø 10 je Aufnahme. Das schafft, wer die Scheibe ein bis zweimal je Aufnahme trifft.
- **Bestwert-Bonus** je Übung einmal am Tag und höchstens dreimal am Tag. Der Bestwert selbst wird immer gespeichert.
- **Tagesplan und Aufgabe „Trainings“** brauchen eigene Pfeile in mindestens der Hälfte der Aufnahmen.
- **Coach-Erfolge für Verbesserung:** Startwert ab 40 Doppel-Versuchen, 40 Checkout-Versuchen oder 60 Pfeilen auf die T20. Danach zählen nur neue Würfe: mindestens 80, 60 oder 150 an drei verschiedenen Tagen. Höchstens einer dieser Erfolge pro Woche, der nächste folgt danach. Alte schwache Würfe bremsen ehrliche Verbesserung nicht mehr.
- **Formkurve** vergleicht mit den ersten zehn Matches, frühestens zwei Wochen später.

Münzen, Artikel, Titel und erreichte Erfolge bleiben allen erhalten. Frühere Erfolge ohne Gegenstück auf dem Server („Ton-Maschine“ mit 50 Aufnahmen, „Tour-Schreck“ Stufe 13) bleiben sichtbar, wenn man sie hat.

## Simulation

`node test/coinsim.js http://localhost:8132/ 6` spielt sechs Wochen mit der echten Abrechnung ohne Konto, Mittel aus drei Läufen. „Farmer“ tippt täglich 60 erfundene 9-Darter, 20 Scoring-Runden mit Ø um 3 und wirft am ersten Tag absichtlich daneben.

| Spieler | Bisher je Woche | Neu je Woche | Alles kaufen bisher | Alles kaufen neu |
|---|---|---|---|---|
| Gelegentlich, 3 Abende, Ø 43 | 762 | 997 | 173 Wochen | 248 Wochen |
| Täglich, 4 Matches und Plan, Ø 48 | 3381 | 5240 | 39 Wochen | 47 Wochen |
| Täglich mit Kamera | 4036 | 7643 | 33 Wochen | 32 Wochen |
| Farmer | 76294 | 50590 | 1,7 Wochen | 4,9 Wochen |

Preise zum Vergleich: Standard 300 bis 900, Selten 1.200 bis 3.500, Episch 5.000 bis 12.000, Legendär 15.000 bis 25.000. Einmalige Erfolge sind in den Wochenwerten enthalten und werden später seltener. Ohne sie sind es neu 721, 3414, 4832 und 47675.

## Was mit Konto noch abweicht

Nur eine Änderung am Server kann das angleichen, Vorschlag in `supabase/proposals/muenzen_regeln.sql` (nicht eingespielt): Mindestwert beim Scoring, Grenze für Bestwerte, Tagesgrenze 6000, getippte große Erfolge und der Nachweis in `claim_bonus`. Außerdem wählt der Server die Tagesaufgaben selbst aus, die Startseite zeigt die Auswahl des Geräts.

## Packs und tägliche Belohnung

Gerechnet mit `ZIEL=1 node test/packsim.js` über 52 Wochen, angenommen 250 Stücke im Schrank, davon 40 nur in Packs. Verdienst aus `test/coinsim.js` über 26 Wochen.

| | gelegentlich | täglich | täglich mit Kamera | nur einloggen |
|---|---|---|---|---|
| Kneipen-Pack, 1.500: ein gekauftes alle | 1,5 Wochen | 0,3 | 0,2 | 7,4 |
| Tour-Pack, 3.500: ein gekauftes alle | 3,7 Wochen | 0,8 | 0,6 | 17,3 |
| Schrank nach 26 Wochen, nur Tour-Packs | 21 % | 55 % | 62 % | 12 % |
| Schrank nach 52 Wochen, nur Tour-Packs | 38 % | 77 % | 85 % | 24 % |

Die tägliche Belohnung gibt 20, 20, 30, 30, 40 und 60 Münzen und am siebten Tag ein einzelnes Stück. Ausgelassene Tage kosten nichts.

Neue Packs, Chancen, Stufen und Belohnungen sind Zeilen in den Tabellen `packs`, `pack_chancen`, `leistungs_stufen` und `tages_reihe`. Verdiente Stücke kommen als `items` mit `quelle` `verdient` und ohne Preis, Stücke nur für Packs mit `quelle` `pack`. Danach die Stufe auf das Stück zeigen lassen: `update leistungs_stufen set item = ...`. Wer sie schon erreicht hat, bekommt es sofort.

### Preise der Artikel

Die Preise stehen in den Listen der App. `node tools/artikel-sql.js DATEI` macht daraus die Migration, `test/preise.js` vergleicht alles. Neue Wellen kommen als `js/welle3.js` mit `Stuecke.WELLE3=[…]` dazu und hängen sich selbst an `ITEMS`.

| | Standard | Selten | Episch | Legendär |
|---|---|---|---|---|
| Preis im Shop | 300 bis 1.000 | 1.200 bis 4.000 | 4.200 bis 10.000 | 15.000 bis 22.000 |

Jede Seltenheit kostet mehr als die darunter. Ein Pack ist im Schnitt 1,3 bis 1,8 Mal so viel wert wie sein Preis, das Stück darin bestimmt aber der Zufall. Wer ein bestimmtes Stück will, kauft es im Shop.

`node test/packsim.js 26 kurz` rechnet mit den Artikeln aus der App und zeigt für jedes Themen-Pack, wie viele Packs sich lohnen. Mit `ZIEL=1` davor rechnet es mit 250 Stücken wie in der Tabelle oben.
