# Sammelbox
Spieler schalten „Würfe spenden“ über den Balken unten auf Start, Spielen, Ergebnis und Profil ein (auch unter Profil, Optionen). `js/sammel.js` lädt jede Aufnahme 90 Sekunden nach der letzten Änderung hoch, korrigierte erst, wenn kein Spiel läuft. Server: `supabase/sammelbox.sql`, Test: `node test/sammel.js`.
Grenzen: 300 MB je Spieler, 150 MB am Tag, 380 MB insgesamt. Bei vollem Speicher behält das Gerät bis zu 120 Aufnahmen.

Auswerten: befristeten Schlüssel hinterlegen, `python3 -I tools/sammelbox.py ORDNER SCHLUESSELDATEI`, Pfeile sichten (`tools/ki/lade.py`), trainieren (`tools/ki/ki.py`), mit zurückgelegten Aufnahmen gegen die laufende KI vergleichen (`tools/ki/ausw.py`). Nur wenn die neue besser liest und nicht öfter sicher falsch liegt, kommt sie in `js/ki-netz.js`. Danach Abgeholtes auf dem Server löschen, den Schlüssel auch. Bilder nie ins Repo.
