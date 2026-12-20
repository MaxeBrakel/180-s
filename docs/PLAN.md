# 180's – Gesamtplan

Stand: 20.12.2026. Lebendes Dokument, wird mit jeder Entscheidung angepasst.

## 0. Vision

180's ist die Dart-App für Freundeskreise. Sie zählt per Kamera, wird mit jedem Wurf schlauer und motiviert über Monate. Wer übt, sieht seinen Fortschritt. Wer gut wirft, wird belohnt. Wer mit Freunden spielt, hat einen gemeinsamen Ort für Ranglisten, Turniere und Erinnerungen.

**Prinzipien**
1. Das Spiel steht im Mittelpunkt: große Zahlen, wenig Ablenkung, schnelle Korrektur.
2. Fortschritt fühlt sich verdient an: Belohnungen hängen an Leistung, die Kamera bestätigt sie.
3. Fair für alle Stärken: Belohnung relativ zur eigenen Leistung, nicht nur absolut.
4. Die Erkennung lernt nur aus bestätigten Daten.
5. Der Server entscheidet über Münzen und Rekorde, nie das Handy allein.

---

## 1. Architektur

| Teil | Technik | Aufgabe |
|---|---|---|
| App | PWA (später Capacitor für App Stores), TypeScript, Vite | Spiel, Kamera, Offline-Betrieb |
| Hosting | GitHub Pages über GitHub Actions (alternativ Cloudflare Pages) | https, nötig für die Kamera |
| Konten | Supabase Auth (E-Mail-Link, Apple, Google) | eigene Accounts |
| Daten | Supabase Postgres mit Row Level Security | Profile, Spiele, Würfe, Wirtschaft |
| Logik | Supabase Edge Functions | Belohnungen berechnen, Rekorde prüfen, Schummeln erkennen |
| Live | Supabase Realtime | Fernseh-Modus, Zuschauen, Online-Spiele |
| Dateien | Supabase Storage | Lernaufnahmen, KI-Modelle, Avatar-Teile |
| KI-Training | Python (PyTorch) offline, Export nach ONNX | eigenes Erkennungsmodell |
| KI im Browser | ONNX Runtime Web (WebGPU/WASM) | Erkennung auf dem Handy |

**Offline zuerst:** Ein Spiel läuft immer lokal. Ergebnisse gehen in eine Warteschlange und werden hochgeladen, sobald Netz da ist. Ein Turnier im Keller ohne WLAN funktioniert trotzdem.

### Datenmodell (Kern)

- `profiles` – Spieler: Name, Spitzname, Avatar, Wurfhand, Einlaufmusik
- `stations` – Geräte, die als Spielstation dienen (Tablet an der Scheibe)
- `station_sessions` – wer gerade an welcher Station eingecheckt ist
- `matches`, `match_players`, `legs`, `visits`, `throws` – jedes Spiel bis zum einzelnen Pfeil, mit Koordinate, Quelle (Kamera, Antippen, korrigiert) und Zeitpunkt
- `ledger` – jede Münzbuchung mit Grund (nie ein bloßer Kontostand ohne Herkunft)
- `items`, `inventory`, `loadouts` – Shop-Artikel, Besitz, angelegte Sachen
- `achievements`, `player_achievements`
- `quests`, `player_quests` – täglich, wöchentlich, monatlich
- `seasons`, `season_progress` – Saison-Pass
- `ratings` – Spielstärke je Modus
- `bots`, `career_progress` – Bot-Karriere
- `tournaments`, `tournament_entries`, `tournament_matches`
- `groups`, `group_members` – Freundeskreise und Stammtische
- `calibrations` – Kameraprofil je Gerät und Scheibe
- `learning_samples` – bestätigte Bildausschnitte für das gemeinsame Lernen
- `model_versions` – Erkennungsmodelle mit Testergebnissen

---

## 2. Konten am gemeinsamen Gerät („Spielstation“)

Problem: Alle sind am selben Ort, es gibt ein Gerät an der Scheibe, aber jeder will mit seinem eigenen Konto spielen.

**Lösung: Das Gerät an der Scheibe ist eine Station, die Spieler checken ein.**

1. Die Station ist mit dem Konto des Besitzers angemeldet und als Station registriert.
2. **Einchecken**, drei Wege:
   - **QR-Code:** Die Station zeigt einen Code. Der Spieler scannt ihn mit seinem eigenen Handy, auf dem er angemeldet ist, und bestätigt. Er ist eingecheckt, ohne sein Passwort am fremden Gerät einzugeben.
   - **PIN:** Jeder legt in seinem Konto eine 4-stellige Stations-PIN fest. An der Station: Name wählen, PIN eingeben.
   - **Gast:** ohne Konto. Ein Gast kann seine Ergebnisse später mit einem Code in ein neues Konto übernehmen.
3. Eine Station darf nur Spielergebnisse für eingecheckte Spieler schreiben, nichts anderes: keine Käufe, keine Profiländerungen.
4. **Auschecken** automatisch nach dem Turnier oder nach 12 Stunden.
5. Die Ergebnisse landen im Konto jedes Spielers. Statistiken, Münzen und Erfolge sieht jeder danach auf seinem eigenen Handy.

**Fernseh-Modus:** Ein zweiter Bildschirm (Fernseher, Laptop) öffnet eine Zuschauer-Adresse und zeigt den Spielstand live über Realtime.

---

## 3. Verifizierung

Jeder Pfeil hat eine Quelle: `kamera`, `kamera_korrigiert` oder `getippt`.

| Stufe | Bedingung | Wirkung |
|---|---|---|
| Getippt | Pfeile von Hand eingetragen | normale Münzen, keine Ranglisten-Rekorde |
| Verifiziert | mindestens 90 % der Pfeile per Kamera, Korrekturen erlaubt und protokolliert | Münzen ×1,5, zählt für Ranglisten, Rekorde und Prestige |
| Verifiziert plus | Kamera und kein einziger korrigierter Pfeil | zusätzlich nutzbar fürs gemeinsame Lernen |

Rekorde wie ein Neun-Darter oder Big Fish (170) zählen für Ranglisten und Prestige nur verifiziert. Getippt gibt es sie privat im eigenen Profil.

---

## 4. Wirtschaft (großer Teil der App)

### Währungen

- **Münzen:** werden verdient, damit wird im Shop gekauft
- **Saison-Sterne:** füllen den Saison-Pass, nicht kaufbar
- **Prestige:** Abzeichen, Rahmen und Outfits, die nur durch Leistung kommen. Nie kaufbar.

### Münzen verdienen

**Checkouts** (das Herzstück):

| Finish | Münzen |
|---|---|
| 2–40 | 5 |
| 41–80 | 10 |
| 81–100 | 20 |
| 101–130 | 40 |
| 131–160 | 80 |
| 161–169 | 150 |
| 170 (Big Fish) | 300 und Abzeichen |
| Finish auf Bull | +20 Bonus |
| D1 („Madhouse“) | +25 Bonus |
| Shanghai-Finish (Single, Double, Triple derselben Zahl) | +100 |

**Scoring**

| Aufnahme | Münzen |
|---|---|
| 100–139 | 5 |
| 140–179 | 15 |
| 180 | 50 |
| drei 180er in einem Leg | +200 |

**Spiel und Leistung**

| Ereignis | Münzen |
|---|---|
| Leg gewonnen | 10 |
| Match gewonnen | 25 (plus Stärke-Bonus gegen bessere Gegner) |
| 9-Darter | 5.000 |
| 10/11/12-Darter | 1.000 / 500 / 250 |
| neue persönliche Bestleistung (Average, Checkout-Quote, Trainingsrekord) | 50–150 |
| über dem eigenen 30-Tage-Average gespielt | +20 % auf alle Münzen des Matches |
| Bot-Stufe zum ersten Mal geschlagen | 50 × Stufe |
| Turnier gewonnen (Freunde) | Preisgeld aus dem Startgeld-Topf |

**Aufgaben**
- **Täglich:** 3 Aufgaben, zusammen etwa 150 Münzen. Eine darf pro Tag neu gewürfelt werden.
- **Wöchentlich:** 3 größere Aufgaben, zusammen etwa 600 Münzen
- **Monatlich:** eine Herausforderung, zum Beispiel „20 Checkouts über 80“, etwa 1.500 Münzen
- **Serie:** jeder Spieltag in Folge +10 %, höchstens +50 %. Ein Aussetzer pro Woche wird verziehen.

**Multiplikatoren:** Verifiziert ×1,5, Serie bis ×1,5, Saison-Event ×1,25.

**Schutz vor Farmen:** Ab 2.000 Münzen pro Tag gibt es nur noch die Hälfte. Bots unter der eigenen Stärke bringen weniger. Getippte Spiele haben eine eigene Tagesgrenze.

### Tempo

Ziel: Ein Gelegenheitsspieler (3 Abende pro Woche, je etwa eine Stunde) verdient etwa **1.500–2.500 Münzen pro Woche**.

| Seltenheit | Preis | Etwa so lange |
|---|---|---|
| Standard | 300–800 | wenige Abende |
| Selten | 1.500–3.000 | 1–2 Wochen |
| Episch | 5.000–9.000 | 3–5 Wochen |
| Legendär | 15.000–30.000 | 2–4 Monate |
| Prestige | nicht kaufbar | Leistung |

### Ausgaben

- Outfits, Flights, Board-Designs, Titel, Rahmen, Jubel-Animationen, Einlaufmusik, Caller-Stimmen
- **Outfit-Stufen:** Ein gekauftes Trikot lässt sich weiter aufwerten (Basis → Silber → Gold → schimmernd)
- **Turnier-Startgeld:** fließt in den Preistopf für die Besten
- Quest neu würfeln, Spitznamen ändern

### Shop

- **Tagesshop:** 6 wechselnde Artikel, um Mitternacht neu
- **Saison-Kollektion** zum echten Dart-Kalender: Winter-Gala zur WM-Zeit, Masters, Premier-Nacht, Sommer-Matchplay, Grand Prix
- **Sets:** komplette Outfits zum Sonderpreis
- Keine Echtgeld-Käufe, alles wird erspielt

### Saison-Pass

Jede Saison läuft 6–8 Wochen und hat 50 Stufen. Saison-Sterne gibt es fürs Spielen, für Aufgaben und Checkouts. Am Ende der Saison gibt es ein Saison-Abzeichen mit der erreichten Stufe für immer.

---

## 5. Fortschritt

- **Level 1–100**, danach Prestige-Stufen mit eigenem Rahmen. Level 100 erreicht man nach etwa einem Jahr regelmäßigem Spielen.
- **Ränge:** Kneipe, Verein, Kreisliga, Bezirksliga, Landesliga, Aufsteiger-Tour, Profi-Tour, Major-Bühne, Weltklasse, Legende
- **Spielstärke (180-Rating):** Elo-artige Wertung je Modus, nur aus verifizierten Spielen. Damit gibt es faire Paarungen und Ranglisten in der Gruppe.
- **Persönliche Ziele:** Die App schlägt passende Ziele vor, zum Beispiel „Checkout-Quote von 22 % auf 25 %“.
- **Erfolge:** über 100, in Stufen (Bronze, Silber, Gold), mit versteckten Erfolgen für Kurioses

---

## 6. Bots und Karriere

### Bot-Modell
Jeder Bot hat Stufe 1–20 und eigene Werte:
- **Scoring-Streuung** (wie genau er die Triple-20 trifft)
- **Double-Quote**, getrennt vom Scoring
- **Lieblings-Double und Wege:** Anfänger-Bots rechnen auch mal falsch
- **Druckfaktor:** schlechter, wenn er hinten liegt oder auf Matchdart steht
- **Form:** gute und schlechte Phasen, damit er nicht berechenbar ist
- **Tempo und Sprüche**
- Freier Modus: Ziel-Average von 20 bis 110 einstellen

### Karriere
- Ligen von der Kneipe bis zur Weltspitze, mit Auf- und Abstieg
- Turniere nach dem echten Kalender, mit Sets und Legs wie im Fernsehen
- Jeder Bot ist eine Figur mit Avatar, Herkunft und Rivalitäten
- Belohnungen: Münzen, Titel, Prestige für den Weltmeistertitel

---

## 7. Spielmodi und Varianten (alle mit Stufen)

**Matches:** X01 (101–1001, Single/Double/Master In und Out, Legs und Sets), Cricket (Standard, Cut-Throat, ohne Punkte), Shanghai, Killer, Baseball, Gotcha, Around the World, Doppel-Teams

**Training** (je 3–5 Stufen):
- Rund um die Uhr: Single, Double, Triple, äußeres Single
- Bob's 27: klassisch und „Hard“
- 121 Checkout, Finish-Training (41–60, 61–100, 101–170), Doppel-Training, Scoring 30/60/99, Halve-It, Bull-Training, „Catch 40“, „JDC-Challenge“
- **Trainingspläne:** zum Beispiel „4 Wochen Doubles“ mit Fortschrittsanzeige

**Turniere:** K.-o., Jeder gegen jeden, Gruppen mit K.-o.-Runde, Doppel-K.-o., Ligasaison über Wochen

---

## 8. Kamera und Lernen

### Einrichtungs-Assistent
Live-Ampel mit konkreten Hinweisen:
- Helligkeit und Schatten
- Winkel: wird aus der Kalibrierung berechnet
- Bildfüllung
- Wackeln
- Testwurf mit Setup-Note
- Später automatische Kalibrierung über die Erkennung des Double-Rings

### Lernen in drei Stufen
1. **Auf dem Gerät:** Korrekturen stimmen das Kameraprofil ab (Spitzen-Versatz, Schwellwerte, Licht). Sofort, offline.
2. **Datensammlung:** Jeder Wurf mit kleinem Bildausschnitt der Scheibe (keine Personen) und Ergebnis.
3. **Gemeinsames Modell:** nur aus verifizierten Daten. Freiwillige Freigabe pro Konto.

### Regeln fürs gemeinsame Lernen
- Nur Würfe aus verifizierten Spielen. Pfeile ohne Korrektur zählen als bestätigt, korrigierte Pfeile als besonders wertvoll („die Kamera lag falsch, das ist richtig“).
- Qualitätsprüfung: unscharfe oder verdeckte Bilder fliegen raus. Konto-übergreifende Ausreißer werden geprüft.
- Nur der Ausschnitt mit der Scheibe wird gespeichert, keine Gesichter.
- **Ein neues Modell wird nur ausgerollt, wenn es auf einem festen Testsatz besser ist als das alte.**
- Jeder sieht, wie viele seiner Würfe zum Modell beigetragen haben, mit eigenem Erfolg dafür.

---

## 9. Charakter

- 2D-Illustration in Ebenen, festes Zeichenset (Vorlage von einem Zeichner oder aus einem passenden Asset-Paket)
- **Körper:** Statur, Größe, Schultern (Regler)
- **Gesicht:** Form, Augen, Brauen, Nase, Mund, Ohren, Größe und Position
- **Haare:** vorn und hinten getrennt, Bart, freie Farben
- **Haut:** freier Farbregler, Tattoos, Sommersprossen, Narben
- **Kleidung:** Trikot, Hose, Schuhe, Kappe, Brille, Schmuck, Armband, Handtuch
- **Auftritt:** Jubel-Animation, Einlaufmusik, Spitzname für den Caller, Rahmen, Titel
- Vorschau in Szenen: auf der Bühne, beim Wurf, beim Jubeln

---

## 9a. Was wir von Dartom übernehmen

Dartom (DARTOM GmbH, Duisburg) ist ein Kamera-Ring mit drei Kameras, laut Händler etwa 849 € oder 399 € plus Abo. Laut eigener Website gibt es dort Liga, Turniere, einen Weekend Cup, Minigames und einen eigenen Charakter, für den man Items freischaltet, mit Animationen für Sieg und Niederlage.

Übernehmen und ausbauen:
- **Charakter mit Reaktionen:** Jubel nach Sieg, 180 und Big Fish, Ärger nach Bust oder Niederlage, sichtbar auf dem Spielbildschirm
- **Wochenend-Cup:** jedes Wochenende ein automatisches Turnier in der eigenen Gruppe, mit Preistopf
- **Minigames:** kurze, lustige Modi für zwischendurch (Killer, Baseball, Shanghai, Zielscheiben-Challenges)
- **Liga:** Gruppen-Liga über mehrere Wochen mit Spieltagen

Besser machen als Dartom: Es reicht ein Handy statt eines Kamera-Rings für mehrere hundert Euro, und die Erkennung lernt gemeinsam aus bestätigten Würfen.

## 10. Design und UX

- **Eigene Marke:** Logo, eine Signaturfarbe, ein Schriftsystem, eigener Ton in den Texten
- **Spielbildschirm zuerst:** Querformat, riesige Restpunktzahl, animiertes Herunterzählen, Finish-Weg groß
- **Fernseh-Modus** über eine Zuschauer-Adresse
- **Echte Grafiken:** fotorealistische Scheibe, eigene Icons, keine gleichförmigen Kacheln
- **Sound:** Caller-Stimmen, Publikum, Einlaufmusik
- **Vorgehen:** klickbare Entwürfe der wichtigsten Bildschirme, Feedback, danach erst Umsetzung

---

## 11. Gemeinschaft

- Freunde und Gruppen („Stammtisch“) mit eigener Rangliste
- Direkter Vergleich: Bilanz gegen jeden Freund
- Live zuschauen und reagieren
- Online-Matches mit Kamera auf beiden Seiten (später)
- Gruppen-Ligen über mehrere Wochen

---

## 12. Fahrplan

| Phase | Inhalt |
|---|---|
| 0 – sofort | Turnier-Test mit der jetzigen App, lokale Profile, Backup-Export |
| 1 – Fundament | Projektstruktur (TypeScript, Vite), Supabase-Projekt, Konten, Spielstation mit QR und PIN, Synchronisierung, Übernahme der lokalen Profile |
| 2 – Wirtschaft | Münzbuch auf dem Server, Checkout-Belohnungen, Aufgaben, Serie, Tagesshop, Verifizierung |
| 3 – Kamera | Einrichtungs-Assistent, Lernen auf dem Gerät, Datensammlung |
| 4 – Design | Marke, Entwürfe, neuer Spielbildschirm, Fernseh-Modus |
| 5 – Charakter | Ebenen-Baukasten, Assets, Jubel-Animationen |
| 6 – Bots | Bot-Modell, 20 Stufen, Karriere |
| 7 – Saisons | Saison-Pass, Kollektionen, Ranglisten, Gruppen-Ligen |
| 8 – Gemeinsames Lernen | Trainingspipeline, erstes eigenes Modell, Ausrollen nach Test |
| 9 – Online | Online-Matches, App Stores über Capacitor |

---

## 13. Offene Entscheidungen

- Eigenes Supabase-Projekt „180s“ anlegen (beim Pro-Plan etwa 10 $ pro Monat zusätzlich) oder ins bestehende Projekt?
- Dartom: Screenshots vom Charakter-Editor und vom Spielbildschirm fehlen noch (die Website ist von hier nicht erreichbar)
- Zeichenstil der Charaktere: eigener Zeichner, gekauftes Asset-Paket oder Entwürfe von Claude als Ausgangspunkt?
- App-Name endgültig „180's“?
