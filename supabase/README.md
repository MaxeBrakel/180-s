# Datenbank

Die Datenbank läuft bei Supabase. Hier liegt ihr kompletter Bauplan, ohne Spielerdaten und ohne Passwörter.

| Datei | Wofür |
|---|---|
| `migrations/` | Alle Schritte in der Reihenfolge, in der sie eingespielt wurden: Tabellen, Funktionen, Zugriffsrechte, Shop, Erfolge, Aufgaben |
| `nachbau.sh` | Baut alles in einem leeren, lokalen Postgres neu auf und vergleicht das Ergebnis mit `abdruck.txt` |
| `fingerabdruck.sql` | Die Abfrage für den Vergleich. Sie liest nur |
| `migrations/20270101080000_coach_bonus.sql` | Noch nicht eingespielt: Der Coach-Bonus richtet sich nach den übertragenen Spielen. Test `coach_bonus_test.sql`, Rückweg `coach_bonus_zurueck.sql` |
| `abdruck.txt` | Abdruck des Live-Servers vom 31.12.2026. Mit `zauberschule`, dazu schon `coach_bonus`, `packs`, `start_trikot`, `stuecke` und `artikel` |
| `haertung.sql` | Eingespielt, bis auf Block 5. Block 13 ist durch `spiele_sperre.sql` ersetzt. Die Datei erklärt jeden Block und wie man ihn zurücknimmt |
| `spiele_sperre_test.sql` | Prüft im Nachbau, dass ein fremdes Konto keine Spiele liest: `supabase/nachbau.sh spiele_sperre_test.sql` |
| `freunde_test.sql` | Prüft im Nachbau den ganzen Ablauf der Freunde, dazu Fremde, Blockierte, Beendete und gelöschte Konten: `supabase/nachbau.sh freunde_test.sql` |
| `freunde_zurueck.sql` | Rückweg für `20261230112738_freunde.sql` |
| `migrations/20261230140117_freund_profil.sql` | Eingespielt am 30.12.2026: Profil eines Freundes nach dessen Ja und die Werte aus gemeinsamen Spielen. Rückweg `freund_profil_zurueck.sql`, vor `freunde_zurueck.sql` |
| `migrations/20261230172650_freundesfreunde.sql` | Eingespielt am 30.12.2026: Freunde von Freunden, nur wenn beide Seiten zugestimmt haben. Rückweg `freundesfreunde_zurueck.sql`, vor `freund_profil_zurueck.sql` |
| `migrations/20261230142058_namen.sql` | Eingespielt am 30.12.2026: Regeln für Spielernamen. Die Liste gesperrter Namen steht nur in der Tabelle `namen_sperre` und kommt nie ins Repo. Erst die App live stellen, dann einspielen: Eine alte App behält einen abgelehnten Namen auf dem Gerät und kann die Figur dann nicht mehr speichern |
| `namen_test.sql` | Prüft die Regeln mit harmlosen Ersatzwörtern: `supabase/nachbau.sh namen_test.sql` |
| `namen_zurueck.sql` | Rückweg für `20261230142058_namen.sql` |
| `migrations/20261229231127_summen_nur_intern.sql` | Eingespielt am 29.12.2026: `player_stats` und `get_profile` rufen nur noch andere Serverfunktionen auf |
| `spendernummer_zurueck.sql` | Rückweg zu `spendernummer.sql` |
| `spendernummer_test.sql` | Prüft die Spendernummer und ihren Rückweg im Nachbau: `supabase/nachbau.sh spendernummer_test.sql` |
| `migrations/20261230235051_sammelbox_platz.sql` | Eingespielt am 30.12.2026: Sammelbox je Spieler 380 statt 300 MB. Test `sammelbox_platz_test.sql`, Rückweg `sammelbox_platz_zurueck.sql`, erst nach `sammelbox_mehr_platz_zurueck.sql` |
| `migrations/20261231153245_sammelbox_mehr_platz.sql` | Eingespielt am 31.12.2026: Sammelbox 2 GB insgesamt, 1 GB je Spieler, 400 MB am Tag. Rückweg `sammelbox_mehr_platz_zurueck.sql`, erst nach `sammelbox_tag_zurueck.sql` |
| `migrations/20261231163201_sammelbox_tag.sql` | Tagesmenge der Sammelbox zählt jede Übertragung ganz, Bilder nur als JPEG. Rückweg `sammelbox_tag_zurueck.sql`, vor `sammelbox_mehr_platz_zurueck.sql` |
| `migrations/20261231163246_pin_antwort.sql` | Eine Antwort für jeden Fehlversuch beim Einchecken. Rückweg `pin_antwort_zurueck.sql` |
| `migrations/20261231163248_neue_tabellen.sql` | Neue Tabellen starten ohne Rechte für die App. Rückweg `neue_tabellen_zurueck.sql` |
| `serverpflege_test.sql` | Prüft diese drei und ihre Rückwege: `supabase/nachbau.sh serverpflege_test.sql` |
| `migrations/20261231165125_zauberschule.sql` | Eingespielt am 31.12.2026: zwölf Artikel der Zauberschule. Rückweg mit Münzen zurück `zauberschule_zurueck.sql` |
| `migrations/20270101090000_packs.sql` | Noch nicht eingespielt: Packs, verdiente Stücke mit Stufen, tägliche Belohnung. Packs, Chancen, Stufen und Belohnungen sind Zeilen in Tabellen. Tests `packs_test.sql` (rund fünf Minuten), `packs_gleichzeitig_test.sql` und `packs_rueckweg_test.sh`, Rückweg `packs_zurueck.sql`: Was Spieler schon bekommen haben, bleibt gespeichert |
| `migrations/20270101093000_start_trikot.sql` | Noch nicht eingespielt: Neue Konten starten in einem kostenlosen Trikot. Test `start_trikot_test.sql`, Rückweg `start_trikot_zurueck.sql` |
| `migrations/20270101094000_stuecke.sql` | Noch nicht eingespielt: verdiente Stücke, erzeugt aus `js/stuecke.js` mit `tools/stuecke-sql.js`. Nicht von Hand ändern, `node tools/stuecke-sql.js --pruefen` vergleicht beide. Solange sie nicht eingespielt ist, neu erzeugen, danach eine neue Datei anlegen. Nach `packs.sql` |
| `migrations/20270101095000_artikel.sql` | Noch nicht eingespielt: alle Preise und die neuen Artikel, erzeugt aus den Listen der App mit `tools/artikel-sql.js`. Nicht von Hand ändern, `node tools/artikel-sql.js --pruefen` vergleicht. Vor der App einspielen, nach `packs.sql`. Artikel, die die App nicht zeichnen kann, ruhen. Tests `artikel_test.sql` und `test/preise.js`, Rückweg `artikel_zurueck.sql`, er kommt vor `packs_zurueck.sql` |
| `zauberschule_test.sql` | Prüft Kauf, Anlegen und Rückweg im Nachbau: `supabase/nachbau.sh zauberschule_test.sql` |
| `vor_haertung.sql` | Alte Fassungen der Funktionen, zum Zurücknehmen |
| `seed.sql`, `wardrobe.sql`, `jubel_neu.sql`, `sammelbox.sql`, `checkin_auskunft.sql`, `karneval.sql`, `spiele_sperre.sql`, `spendernummer.sql` | Einzelne Teile, alle auch in `migrations/` enthalten |
| `proposals/` | Alte Vorschläge, nicht einspielen |

## Etwas ändern

1. Neue Datei in `migrations/` anlegen: `JJJJMMTTHHMMSS_name.sql`. Alte Dateien nie ändern. Eine neue Tabelle braucht `enable row level security` und ein eigenes `grant`, von selbst darf die App dort nichts.
2. Mit `supabase/nachbau.sh` prüfen.
3. Am Live-Server einspielen, `fingerabdruck.sql` dort ausführen und `abdruck.txt` anpassen.

Nie etwas direkt am Server ändern, ohne es hier einzutragen. Genau so fehlte eine Korrektur, nachgetragen als `20261225142303_xp_name_nachtrag.sql`. Ebenso die 13 Artikel vom Karneval: direkt eingespielt, nachgetragen als `20261227213000_karneval.sql`. Die Nummer ist geschätzt, in der Liste der Migrationen am Server steht dieser Schritt nicht.

## Neu aufbauen

Leeres Supabase-Projekt anlegen und die Dateien aus `migrations/` der Reihe nach ausführen. `..._aufgaben_ziel.sql` prüft sich an einem echten Konto: davor in der App ein Konto anlegen. Danach Adresse und öffentlichen Schlüssel in der App eintragen.

Das stellt den Aufbau wieder her, **nicht die Daten** wie Konten, Spiele und Münzen. Dafür braucht es eine eigene Sicherung.
