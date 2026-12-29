# Datenbank

Die Datenbank läuft bei Supabase. Hier liegt ihr kompletter Bauplan, ohne Spielerdaten und ohne Passwörter.

| Datei | Wofür |
|---|---|
| `migrations/` | Alle Schritte in der Reihenfolge, in der sie eingespielt wurden: Tabellen, Funktionen, Zugriffsrechte, Shop, Erfolge, Aufgaben |
| `nachbau.sh` | Baut alles in einem leeren, lokalen Postgres neu auf und vergleicht das Ergebnis mit `abdruck.txt` |
| `fingerabdruck.sql` | Die Abfrage für den Vergleich. Sie liest nur |
| `abdruck.txt` | Abdruck des Live-Servers vom 27.12.2026 |
| `bonus.sql` | Fertig, aber **noch nicht eingespielt** |
| `haertung.sql` | Eingespielt, bis auf Block 5 und 13. Die Datei erklärt jeden Block und wie man ihn zurücknimmt |
| `spiele_sperre.sql`, `spiele_sperre_test.sql` | Fertig und im Nachbau geprüft, aber **noch nicht eingespielt**: Spiele liest nur, wer mitgespielt hat. Ersetzt Block 13 |
| `vor_haertung.sql` | Alte Fassungen der Funktionen, zum Zurücknehmen |
| `seed.sql`, `wardrobe.sql`, `jubel_neu.sql`, `sammelbox.sql`, `checkin_auskunft.sql` | Einzelne Teile, alle auch in `migrations/` enthalten |
| `proposals/` | Alte Vorschläge, nicht einspielen |

## Etwas ändern

1. Neue Datei in `migrations/` anlegen: `JJJJMMTTHHMMSS_name.sql`. Alte Dateien nie ändern.
2. Mit `supabase/nachbau.sh` prüfen.
3. Am Live-Server einspielen, `fingerabdruck.sql` dort ausführen und `abdruck.txt` anpassen.

Nie etwas direkt am Server ändern, ohne es hier einzutragen. Genau so fehlte eine Korrektur, nachgetragen als `20261225142303_xp_name_nachtrag.sql`.

## Neu aufbauen

Leeres Supabase-Projekt anlegen und die Dateien aus `migrations/` der Reihe nach ausführen. `..._aufgaben_ziel.sql` prüft sich an einem echten Konto: davor in der App ein Konto anlegen. Danach Adresse und öffentlichen Schlüssel in der App eintragen.

Das stellt den Aufbau wieder her, **nicht die Daten** wie Konten, Spiele und Münzen. Dafür braucht es eine eigene Sicherung.
