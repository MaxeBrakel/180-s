# 180's

Dart-App für einen Abend mit Freunden. Sie läuft im Browser auf Handy, Tablet und PC: https://maxebrakel.github.io/180-s/

- **Spielen:** X01, Cricket, Turniere, Bots, Online-Spiele, Training mit Dart-Coach
- **Kamera:** Ein Handy schaut auf die Scheibe und liest die Pfeile. Das geht mit einem Gerät allein oder mit einem zweiten Handy als Kamera
- **Drumherum:** eigene Figur, Trikot-Werkstatt, Jubel, Münzen, Level, Statistik, Ansagen auf Englisch und Deutsch

## Aufbau

Die App hat keinen Build-Schritt: Was hier liegt, wird genau so ausgeliefert. Sie ist in JavaScript ohne Framework geschrieben.

| Ordner | Inhalt |
|---|---|
| `index.html` | Einstieg mit Grundgerüst, Spielregeln und Pfeilerkennung |
| `js/` | Ein Baustein je Datei. Was er macht, steht in der ersten Zeile |
| `css/` | Aussehen, meist passend zum Baustein in `js/`, dazu die Schriften |
| `audio/` | Aufnahmen der Ansagen |
| `avatar/` | Daten und Bilder der Figuren |
| `vendor/` | Fremde Bibliotheken, fest mitgeliefert |
| `supabase/` | Bauplan der Datenbank, siehe [supabase/README.md](supabase/README.md) |
| `test/` | Automatische Tests |
| `tools/` | Werkzeuge: Versionsstempel, KI-Training, Ansagen, Figuren |
| `docs/` | Plan, Gestaltung, Münzregeln, Sammelbox, Durchsicht |
| `probe/` | Kleine Seite zum Ausprobieren der Figuren |

Die wichtigsten Bausteine in `js/`:

| Bereich | Dateien |
|---|---|
| Kamera und KI | `camauto`, `camzoom`, `camcheck`, `camlicht`, `licht`, `camlink` (zweites Handy), `scan`, `ki`, `ki-netz` |
| Spiel | `match`, `game`, `play`, `weg` (Finish-Wege), `bull`, `turnier`, `bots`, `abend`, `sieg` |
| Konto und Server | `start`, `cloud`, `online`, `sammel` |
| Figur und Shop | `rund`, `avatar3d`, `look`, `catalog`, `trikot`, `werkstatt`, `jubel`, `cheer` |
| Training | `coach`, `trainer`, `wurf`, `stil` |
| Ton | `caller`, `ton` |

## Wo liegen die Daten?

- **Auf dem Gerät:** Einstellungen, Gäste und Spiele, die noch nicht übertragen sind.
- **Auf dem Server (Supabase):** Konto mit Name und E-Mail, Spiele, Würfe, Statistik, Münzen, gekaufte Artikel. Zum Spielen braucht jeder ein eigenes Konto, Gäste am selben Gerät nicht.
- **Kamerabilder** bleiben auf dem Gerät. Sie gehen nur raus, wenn jemand „Würfe spenden“ oder den Servicemodus einschaltet, oder eine Kamera-Datei selbst verschickt.

Der Schlüssel im Quelltext ist der öffentliche. Geschützt sind die Daten durch die Zugriffsregeln in der Datenbank.

## Testen

```
python3 -m http.server 8099
node -r ./test/ohne-internet.js test/start.js http://localhost:8099/
```

Die Tests brauchen Node und Playwright. `ohne-internet.js` sorgt dafür, dass kein Test den echten Server berührt. Das gilt auch für alle anderen Dateien in `test/`. Die Datenbank prüft `supabase/nachbau.sh`.

## Live stellen

Jeder Push auf `claude/eloquent-gauss-s32m85` geht über GitHub Pages **sofort live**. Der Zweig `main` enthält nur den allerersten Stand.

1. Tests laufen lassen
2. Bei Änderungen an der App: `python3 tools/stamp.py`, damit jedes Gerät die neuen Dateien lädt
3. Committen und pushen
