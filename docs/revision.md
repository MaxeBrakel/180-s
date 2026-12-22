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

## Offene Befunde

### Shop und Ökonomie

1. **Neun-Darter per Hand zahlt 3000 Münzen** (hoch). index.html:483 (`ACH` `nine`), Wertung in `recordGame` index.html:734. Jeder getippte oder per Zahleneingabe eingegebene 501 in neun Pfeilen (180, 180, 141) zahlt den Erfolg aus. Gleiches Muster bei `co170` (1000), `avg100` (1500), `leg15` (250), `bot6` (1500). Die Münz-Hilfe in js/pro.js:149 verspricht sogar „9-Darter 5000, 10-Darter 1000 (nur mit Kamera)“.
   Vorschlag für eine faire Regel: Rekord-Erfolge (`nine`, `leg15`, `co170`, `avg100`) werden immer freigeschaltet (Titel und Abzeichen, das ist Ehre und kostet nichts), die Münzen gibt es aber nur, wenn die entscheidenden Pfeile von der Kamera kamen (`src==='cam'`, höchstens eine Korrektur im Leg). Ohne Kamera zahlt der Erfolg einen kleinen Festbetrag (z. B. 100). Pfeile aus der Zahleneingabe (`src==='key'`) zählen für Rekord-Erfolge nie. Das passt zur bestehenden Münz-Hilfe und braucht kein neues Speicherformat, weil `G.log` die Quelle je Pfeil schon enthält.
2. **Münz-Hilfe passt nicht zur lokalen Wertung** (mittel). js/pro.js:147 bis 150 beschreibt die Server-Ökonomie aus js/catalog.js (Finish 5 bis 300, Kamera 1,5-fach, Tageslimit 2000, Serie +10 % pro Tag). Die lokale Wertung in `recordGame` (index.html:722 bis 733) rechnet anders (XP/5, Siegbonus 25, Serie bis +70). Vorschlag: eine Quelle für die Regeln, Hilfe aus denselben Zahlen erzeugen.
3. **Farmen mit „Weiter“ nach einem Treffer** (mittel). index.html:659 füllt fehlende Pfeile mit `src:'auto'` auf, `s.thrown` (index.html:697) zählt sie als geworfen. Gemessen: Scoring 30 mit einem einzigen Pfeil und zehnmal „Weiter“ bringt 70 XP (30 für „Pfeile“ plus 40 Trainingsbonus), ehrlich gespielt 130 XP. Aufgabe „Wirf 150 Pfeile“ und die Erfolge `d1k`/`d10k` lassen sich so abarbeiten. Vorschlag: Aufnahmen, in denen nichts eingetragen wurde (leerer Zug beim Drücken von „Weiter“), zählen nicht als geworfene Pfeile. Trainingsbonus nur, wenn mindestens die Hälfte der Aufnahmen eigene Pfeile enthält.
4. **Training-Bonus bei Scoring schon mit Ø 2** (niedrig). `res.v>0` reicht für +40 XP. Vorschlag: Mindestwert je Übung.

### Modi und Spielablauf

1. **K.-o.-Turnier ab 17 Teilnehmern** (niedrig). index.html:1043: `nm(k)` kennt nur vier Rundennamen, ab der fünften Runde steht „undefined“ über der Spalte. Turniere haben keine Obergrenze. Vorschlag: Obergrenze 16 oder „Runde 1“, „Runde 2“ als Rückfall.
2. **Gleiche Namen im Turnier** (niedrig). Turniere schlüsseln Teilnehmer über den Namen (`T.pp`, `tourResult`, index.html:754). `addprof` (index.html:1185) prüft nicht, ob ein Gast schon so heißt. Vorschlag: beim Hinzufügen gegen alle Namen prüfen.
3. **Best of mit mehr als zwei Spielern** (niedrig). js/match.js `legsOf`: „Best of 5“ wird zu „First to 3“. Bei drei Spielern ist das kein Best of mehr. Vorschlag: Best of nur bei zwei Spielern anbieten.

### Spielbildschirm

1. **Textzeichen statt Icons** (niedrig). `★`, `▶`, `●`, `■`, `✕`, `↶`, `✓` werden als Textzeichen genutzt (index.html, js/caller.js:102, js/camauto.js). `▶` wird auf iOS als Emoji gezeichnet. Vorschlag: Icons aus dem Strich-Set.

### Kamera

1. **Speicher voll bei Lernaufnahmen** (niedrig). index.html:1055 `recSave`: Bei vollem Speicher werden Einträge gelöscht, aber nicht erneut gespeichert. Vorschlag: nach dem Kürzen nochmal speichern.

### Ansagen

1. „Los geht's“ als Füllsel (niedrig): index.html:638 (Trainingsstart) und der Startknopf index.html:879 „Los geht’s“. Der Leitfaden nennt genau diese Floskel. Vorschlag: „Anwerfen“ bzw. Ansage nur mit dem Namen der Übung.

### Statistik und Coach

1. **Coach stürzt bei unvollständigen Daten ab** (niedrig). js/coach.js:45 `metrics`: Fehlt in `st.co.T20` das Feld `nb` (z. B. nach einem alten oder beschädigten Backup), wirft die Startseite einen Fehler und bleibt leer. Vorschlag: `t?.nb?.[1]` statt `t.nb[1]`, Einträge ohne `n`/`nb` überspringen.

2. **Coach-Erfolge für „Verbesserung“ lassen sich erzeugen** (mittel). js/coach.js `checkFix` und `CACH` (`fixdbl`, `fix45`, `fixco`, `fixtr`, je 400 Münzen): Die Grundlinie wird aus den ersten getippten Pfeilen gebildet. Wer am Anfang absichtlich daneben tippt und später sauber, bekommt 1600 Münzen. Vorschlag: Grundlinie erst ab einer Mindestmenge (z. B. 100 Pfeile auf das Ziel) festschreiben und nur Kamera- oder gemischte Daten werten, oder die Belohnung klein halten.

### Design

1. **Altes Stylesheet widerspricht dem Leitfaden** (mittel, gehört zur laufenden Design-Umstellung). css/app.css:11 `body::after` ist ein Rausch-Overlay, dazu Verläufe, Leuchten (`filter:drop-shadow(... rgba(47,224,139,.8))` in js/cheer.js), Lila (`--violet`), Neon-Farben in Katalog und Konfetti.
2. **Schrift unter 13 px** (niedrig). css/app.css:38 `.label` 11 px, `.chip` 11 px, css/play.css `#scores.many ... 11.5px`, `table.ms td small` 11 px, dazu 12 px in js/coach.js, js/camzoom.js, js/camauto.js, index.html.
3. **Platzhalter „–“ für „kein Wert“** (niedrig, Entscheidung nötig). Kacheln und Tabellen zeigen einen einzelnen Gedankenstrich, wenn es noch keinen Wert gibt. Kein Satzzeichen im Text, aber optisch genau das, was der Leitfaden vermeiden will. Vorschlag: leeres Feld oder „noch nichts“.
4. **Ergebnis-Tabelle mit 4 Spielern** (niedrig). Nach der Reparatur passt sie auf 320 px, die Namen sind aber auf zwei Buchstaben gekürzt. Vorschlag: Spaltenkopf mit Figur oder Kürzel, voller Name darunter, oder die Tabelle bei vielen Spielern drehen (Spieler als Zeilen).

### Barrierefreiheit

1. **Dialoge ohne Fokusführung** (mittel). index.html:824 `openModal`: Fokus bleibt hinter dem Dialog, Tab läuft in die Seite dahinter, nach dem Schließen springt der Fokus nicht zurück. Vorschlag: ersten Knopf fokussieren, Fokus im Dialog halten, beim Schließen zurückgeben. Escape schließt bereits.
2. **Scheibe nur mit Zeiger bedienbar** (niedrig). `#board` ist ein Bild mit Klick. Tastatur geht nur über die Zahleneingabe. Vorschlag: im Hinweis auf die Zahleneingabe verweisen, wenn eine Taste gedrückt wird.

### Sicherheit

1. **Backup überschreibt beliebige `180.*`-Schlüssel** (niedrig). js/cloud.js:269 `restore`: Spielstand (`180.game`), Turnier und Einstellungen kommen ungeprüft zurück. Profile laufen jetzt durch `cleanProfile`/`cleanStats`. Vorschlag: auch `180.game` und `180.tour` beim Laden prüfen (Namen sind beim Anzeigen schon mit `esc()` geschützt, es geht um kaputte Daten, nicht um HTML).
2. **Speicherfehler werden verschluckt** (niedrig). index.html:273 `store.set`: Ist der Speicher voll, gehen Profiländerungen still verloren. Vorschlag: einmal pro Sitzung einen Hinweis zeigen.

### Architektur

1. **Erster Bildschirm wird mit den Altfassungen gezeichnet** (mittel). index.html:1232 ruft `go()` am Ende des Inline-Skripts auf, also bevor js/*.js geladen ist. Der erste Bildschirm (Startseite oder Einstieg) entsteht mit den Erstfassungen aus index.html und wird von js/look.js, js/pro.js usw. danach neu gezeichnet. Deshalb müssen `editorHtml`, `vHome` und Co. in index.html erhalten bleiben, obwohl sie später umhüllt oder ersetzt werden, und zwischen den Skripten kann kurz der alte Editor aufblitzen. Vorschlag: den Start in `document.addEventListener('DOMContentLoaded',()=>go(...))` verschieben, den erneuten `go()`-Aufruf beim Laden in js/look.js:100 entfernen, danach die Erstfassungen, die nur noch umhüllt werden, verkleinern.
2. **Umhüllungsketten** (niedrig). `go` wird sechsmal umhüllt, `throwDart` fünfmal, `updPlay` viermal, `settingsModal` fünfmal. Die Reihenfolge der Skript-Tags bestimmt die Logik. Vorschlag: kleine Ereignis-Haken (`on('dart')`, `on('view')`) statt immer neuer Hüllen, wenn ohnehin umgebaut wird.

### Online

Im Revisionsstand gibt es noch keinen Online-Spielmodus (nur Konto, Spielstation, Ergebnis-Abgleich). Für den Online-Agenten relevant: Daten anderer Spieler immer durch `cleanAv`/`cleanStats` schicken und Namen mit `esc()` ausgeben. Die Server-Härtung aus `supabase/proposals` ist noch nicht eingespielt, Münzen und Statistik können also vom Client gesetzt werden.

## Prüfstände

`node test/revision.js http://localhost:8141/index.html` prüft die Reparaturen oben. Die Prüfungen „Zurück nach Spielende“ in test/economy.js sind veraltet, weil js/play.js das Zurück nach Spielende absichtlich sperrt.
