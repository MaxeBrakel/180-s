# Interne Revision

Stand: Durchsicht von `index.html`, `js/*.js` und `css/*.css` auf dem Branch `claude/eloquent-gauss-s32m85` (Commit 986cefa und folgende).
Ziel: toten Code entfernen, Fehler finden, Befunde an die zuständigen Bereiche geben.

Schwere: **hoch** = falsches Ergebnis, Datenverlust, Sicherheitslücke oder Münz-Exploit mit großer Wirkung. **mittel** = sichtbarer Fehler oder Exploit mit begrenzter Wirkung. **niedrig** = Schönheitsfehler, Aufräumen, Randfall.

Zeilenangaben beziehen sich auf den Stand nach den Revisions-Commits.

## Bereits erledigt (in diesem Branch, mit Test in `test/revision.js`)

| Bereich | Stelle | Problem | Lösung |
|---|---|---|---|
| Kamera | index.html `recShot`, `throwDart` | Lernaufnahmen wurden über ihre Position in `REC` angesprochen. Ab 80 Aufnahmen schiebt `recSave` vorne heraus, nach dem Senden wird `REC` geleert. Danach landete eine Korrektur bei einer anderen Aufnahme oder ging verloren. Die Lerndaten waren damit falsch beschriftet. | Jede Aufnahme bekommt eine feste `id`, die Korrektur sucht danach. |
| Spielbildschirm / Bots | js/match.js `botStep` | Bot warf weiter, während das Menü („Spiel pausieren“), ein anderer Dialog oder der Jubel offen war. | `halted()`: Bot wartet bei offenem `#modal`, laufendem `#cheer` und bei `body.intro`. |
| Spielerkarte | js/match.js `halted()` | Einlauf hält das Spiel nicht an. | Vertrag für den Spielerkarten-Agenten: während des Einlaufs `document.body.classList.add('intro')`, danach entfernen. Dann wartet der Bot. Wird der Einlauf als `#modal` gezeigt, greift es ohnehin. |
| Sicherheit | index.html `cleanStats`, `cleanProfile`; js/cloud.js `mirror` | Statistik vom Server (`cp.stats`) und aus einem Backup ging ungeprüft in `p.st`. Werte wie `v180`, `best`, `hiCo`, Feldnamen in `seg`, Trainingswerte in `prac` und die Serie landen ohne `esc()` im HTML (Startseite, Profil). Ein manipuliertes Online-Profil konnte so an einer fremden Spielstation HTML einschleusen. | Bekannte Felder nur noch als Zahl, Feldnamen nur echte Felder, unbekannte Felder bleiben erhalten. Serie und Bot-Bestwert als Zahl. |
| Design | css/play.css | Match-Statistik mit 4 Spielern lief bei 320 px über (nur seitlich scrollbar, Beschriftung scrollte weg). Langer Name überdeckte auf der Ergebnisseite die XP-Marke. | Bis 4 Spieler feste Spaltenbreite, Namen gekürzt. Ab 5 Spielern scrollt die Tabelle mit fester Beschriftungsspalte. Name mit Auslassungspunkten. |
| Online / Ökonomie | js/cloud.js `payload` | Bot-Stufe wurde noch mit der alten 6-Stufen-Tabelle `BOTLV=[2,5,8,12,16,20]` an den Server gemeldet, obwohl `pt.bot` seit den 20 Stufen schon 1 bis 20 ist. Ein Sieg gegen Stufe 5 (Vereins-Vera, Schnitt um 42) kam als Stufe 16 an und schaltete auf dem Server „Tourschreck“ (1500 Münzen) frei, Stufe 20 wurde zu 21. | Stufe direkt senden, auf 1 bis 20 begrenzt. |
| Online | js/cloud.js `payload`, index.html `next` | Die Pfeile je Aufnahme wurden mit `v.n` aus `G.log` geschnitten. Bei Überworfen ist `n` immer 3, im Log stehen aber nur die wirklich geworfenen Pfeile. Nach jedem frühen Überworfen rutschten alle folgenden Pfeile in die falsche Aufnahme. Die geplante Server-Prüfung (Neuberechnung aus den Pfeilen, `supabase/proposals`) hätte falsche Werte bekommen. | Jede Aufnahme merkt sich in `u` die eingetragenen Pfeile, `payload` schneidet danach. Alte Spielstände ohne `u` verhalten sich wie bisher. |
| Texte | index.html, js/*.js | Rund 50 sichtbare Texte mit Gedankenstrich, Kamera-Hilfe in Ich-Form („schick ihn mir“), Coach in Ich-Form („erkenne ich“), Caller-Studio meldete „Fehlende Clips bleiben stumm“, obwohl seit 10ccd43 die Computerstimme einspringt. Zahlenbereiche „100–139“. | Umformuliert nach `docs/brand.md`, Bereiche als „100 bis 139“. |

Toter Code entfernt: Altfassungen von `botModal` und `botTick` in index.html (beide werden in js/bots.js bzw. js/match.js komplett ersetzt), alte 6-Stufen-Bot-Tabelle (js/bots.js leert sie beim Laden), `PERS` in js/match.js (Ersatz durch `botPers`), `miniBoard`, `H0` in `Vision.refine`, eine leere Anweisung in `next()`, `del()` im Caller-Studio (kein Knopf ruft es auf), `hairBin` in js/human.js, CSS `.flash b.hotc` und `.res-big`.

Bewusst stehen gelassen: `editorHtml` und die anderen Erstfassungen in index.html, die von js/*.js umhüllt werden. Der erste Aufruf von `go()` am Ende des Inline-Skripts läuft, bevor js/*.js geladen ist, und braucht sie (siehe Architektur). `js/catalog.js` wird nicht von der App geladen, ist aber die Quelle für `tools/seed.js`. Avatar-Texturen werden per Name zusammengesetzt und sind alle in Gebrauch.

## Zweite Durchsicht (Dezember 2026)

Behoben, wo nicht anders genannt mit Test in `test/revision.js` (Abschnitte 7 bis 10, 9b):

| Bereich | Problem | Lösung |
|---|---|---|
| Einstieg | Antwortete die Online-Anmeldung erst, während der neue Spieler seinen Namen tippte, zeichnete js/cloud.js `refresh` den Einstieg neu: Name weg, Fokus weg. Das war auch die Ursache des flackernden `test/audio.js` (kein Spieler angelegt, `me()` leer, Absturz in `settingsModal`). | `refresh` lässt den Einstieg und ausgefüllte Eingabefelder stehen, `go` behält den getippten Namen. |
| Spielerkarte | Einlauf setzte `body.intro` nicht, der Bot warf hinter der Einblendung. | Klasse wird beim Einlauf gesetzt und beim Schließen entfernt, auch die Wurfuhr wartet (Wurfuhr ohne eigenen Test). Bei Satzformaten zeigt der Einlauf das richtige Format (ohne eigenen Test). |
| X01 | Single Out zählte Checkout-Treffer ohne Versuch (`coH` ohne `coA`) und hob so die Checkout-Quote. | Treffer nur, wenn es Versuche gab. Schon gespeicherte Werte werden nicht korrigiert. |
| Cricket online | Wer aufgegeben hatte, konnte am Rundenlimit noch gewinnen, seine Punkte blockierten den Sieg der anderen, und auf seinen offenen Feldern wurde weiter gepunktet. | Ausgestiegene zählen in `run` und `crLimitWinner` nicht mehr mit. |
| Online | „Rückgängig“ ließ den gezählten Doppel-Versuch stehen. | Stand vor dem Pfeil wird samt Doppelquote und Coach-Daten zurückgeholt. |
| Online | Nach dem Neuladen fehlten Doppelquote und Coach-Daten, und die Pfeile je Aufnahme (`u`) waren nach Überworfen falsch zugeordnet. | `rebuild` übernimmt die Daten, `step` setzt `u`. |
| Ökonomie | Farmen mit leerem „Weiter“. | Aufnahmen ganz ohne eigene Eingabe zählen nicht als geworfen. Trainingsbonus nur mit eigenen Pfeilen in mindestens der Hälfte der Aufnahmen. |
| Ökonomie | Ergebnisseite zeigte beim Erfolg die volle Summe (+3000), gutgeschrieben wurden 50. | Zeigt den gezahlten Betrag. |
| Ökonomie | Münz-Hilfe beschrieb auch ohne Konto die Server-Regeln. | Ohne Konto stehen dort die Regeln aus `recordGame` (ohne eigenen Test). |
| Coach | Checkout-Quiz fror die App ein: Bei Resten wie 170 oder 167 fanden sich keine vier Antworten, `qNew` lief endlos. | Suche nach Nachbar-Finishes wird ausgeweitet und ist begrenzt. |
| Turnier | „undefined“ über der Spalte ab 17 Teilnehmern. | „Runde 1“ als Rückfall. Gleiche Namen löst `uniqParts` in `startSetup` auf (Zweig team/bots). |
| Formate | Best of mit mehr als zwei Spielern. | Nur noch im Duell und im Turnier, sonst First to. |
| Speicher | Voller Speicher blieb unbemerkt, gekürzte Lernaufnahmen wurden nicht erneut gespeichert. | Ein Hinweis je Sitzung, `recSave` speichert nach dem Kürzen nochmal. |
| Ansagen | Floskel „Los geht's“ beim Trainingsstart und auf den Startknöpfen unter Spielen. | Name der Übung, Knopf „Anwerfen“ (ohne eigenen Test). |
| Aufräumen | `js/tip.js` und `test/tip.js` wurden nicht mehr gebraucht, die doppelte Vorgabe-Logik der Revanche in js/play.js auch nicht. | Entfernt. |

Schon vorher erledigt, Befund gestrichen: Neun-Darter und andere große Erfolge zahlen eingetippt nur 50 Münzen (`achPay`), Dialoge führen den Fokus, Coach-Daten ohne `nb` werden beim Laden repariert (`fixStats`), Spielstand und Turnier werden beim Start auf Grundform geprüft, fast alle Textzeichen sind Icons.

## Münz-Regeln (Dezember 2026)

Eine Regelquelle ohne Konto (`js/coins.js`) mit den Beträgen des Servers, Shop-Preise wie im Server-Katalog, Coach-Erfolge für Verbesserung nicht mehr mit ein paar absichtlichen Fehlwürfen erreichbar, Scoring-Bonus ab Ø 10. Regeln, Vergleich und Simulation: docs/muenzen.md. Tests in `test/economy.js`.

## Offene Befunde

### Shop und Ökonomie

1. **Server zahlt noch nach eigenen Bedingungen** (mittel). Beträge ohne Konto entsprechen jetzt denen des Servers (docs/muenzen.md). Mindestwert beim Scoring, Grenzen für Bestwerte, Tagesgrenze und halbe Auszahlung getippter Erfolge gelten bisher nur ohne Konto. Offen, weil `submit_match` geändert werden muss (`supabase/proposals/muenzen_regeln.sql`).
2. **`claim_bonus` ohne Nachweis** (hoch). Der Client fordert Coach-Erfolge erst nach den neuen Bedingungen an, direkte Aufrufe prüft der Server nicht. Vorschlag liegt in `supabase/proposals/muenzen_regeln.sql`, nicht eingespielt.
3. **Quelle von `submit_match` liegt nicht im Projekt** (mittel). Die Serverbeträge stammen aus Münz-Hilfe, Katalog und Planung. Die offenen Einzelfragen stehen in docs/muenzen.md.

### Statistik

1. **Zu hohe Checkout-Quote in alten Profilen** (niedrig). Treffer aus früheren Single-Out-Spielen stecken in der Summe `coH` und lassen sich nicht mehr herausrechnen.

### Spielbildschirm

1. **Textzeichen statt Icon** (niedrig). Nur noch der Stern im Jubel-Effekt `swirl` (js/cheer.js). Offen, gehört zur Darstellung.

### Design

1. **Altes Stylesheet widerspricht dem Leitfaden** (mittel, gehört zur laufenden Design-Umstellung). Das Rausch-Overlay und das Lila (`--violet`) in css/app.css sind weg, übrig sind Leuchten in js/cheer.js und Neon-Farben im Konfetti (`confetti`).
2. **Schrift unter 13 px** (niedrig). Einzelne Beschriftungen in css/ und in js/coach.js.
3. **Platzhalter „–“ für „kein Wert“** (niedrig, Entscheidung nötig).
4. **Ergebnis-Tabelle mit 4 Spielern** (niedrig). Namen sind auf 320 px stark gekürzt.

Design-Punkte wurden in dieser Durchsicht nicht einzeln nachgemessen und nicht geändert, weil parallel an der Darstellung gearbeitet wird.

### Barrierefreiheit

1. **Scheibe nur mit Zeiger bedienbar** (niedrig). Tastatur geht nur über die Zahleneingabe.

### Sicherheit

1. **Backup überschreibt beliebige `180.*`-Schlüssel** (niedrig). Anmeldung, Warteschlange und Spielstation sind ausgenommen, Spielstand und Turnier werden beim Start nur grob geprüft (zum Beispiel nicht `T.pp` und `T.o`).
2. **Server-Härtung** (hoch, Entscheidung und Eingriff in die Datenbank nötig). Ob `supabase/proposals/security_hardening.sql` eingespielt ist, wurde nicht geprüft.

### Architektur

1. **Erster Bildschirm wird mit den Altfassungen gezeichnet** (mittel). `go()` läuft am Ende des Inline-Skripts, bevor js/*.js geladen ist. Offen, weil der Umbau die Ladereihenfolge aller Skripte betrifft.
2. **Umhüllungsketten** (niedrig). `go`, `throwDart`, `updPlay` und `settingsModal` werden mehrfach umhüllt, die Reihenfolge der Skript-Tags bestimmt die Logik.

## Prüfstände

`node test/revision.js http://localhost:8141/index.html` prüft die Reparaturen oben. `test/economy.js` prüft beim Zurück nach Spielende, dass js/play.js es sperrt und die Wertung genau einmal zählt.
