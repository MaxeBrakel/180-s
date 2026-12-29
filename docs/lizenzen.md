# Stimmen und Töne: woher, welche Lizenz

Stand 29.12.2026. Gelesen auf den Modellseiten, keine Rechtsberatung. Was dort nicht steht, heißt hier ungeklärt.

| Was | Modell | Grundmodell | Lizenz | Ungeklärt |
|---|---|---|---|---|
| George (alle Ansagen außer der 180) | Kokoro 82M v1.0, Stimme `bm_george` | StyleTTS2-LJSpeech | Apache 2.0, laut Modellseite auch für kommerzielle Apps. Grundmodell: künstliche Stimmen als künstlich kennzeichnen, wenn keine Erlaubnis des Sprechers vorliegt | Trainiert laut Anbieter nur mit freien Aufnahmen und mit künstlicher Sprache großer Anbieter. Welche das sind und wessen Stimme `bm_george` nahe kommt, steht dort nicht |
| 180, Stimme | Qwen3-TTS 1.7B VoiceDesign (Stimme aus einer Beschreibung) und 0.6B Base | keins genannt | Apache 2.0, Modell und Code | Womit trainiert wurde, steht auf der Modellseite nicht |
| 180, Publikum | keins, echte Aufnahmen | keins | CC0, Freesound-Nummern in `brand.md` | nichts |
| Geräusche der Oberfläche | keins, in `js/caller.js` berechnet | keins | eigene | nichts |

Bei der Auswahl des Callers steht „Stimme künstlich erzeugt“. Deutsche fertige Ansagen gibt es nicht mehr. Nicht nehmen: Piper-Stimmen thorsten-high (Grundmodell Lessac, Lizenz ungeklärt), kerstin, karlsson und thorsten-low (Grundmodell Ryan, nicht kommerziell), pavoque (nicht kommerziell).
