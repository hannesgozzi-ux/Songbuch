# Songbuch

Gitarren-Songs lernen: Akkorde mit Schlagmuster, Tabs zum Mitlesen und Abspielen, Pentatonik-Übungen, Loop-Pedal-Tipps, Sound-Einstellungen für Gitarre und Verstärker und ein Stimmgerät.

## Benutzen

Die Seite läuft im Browser, auch auf dem Handy (zum Startbildschirm hinzufügen). Deine Änderungen werden im Browser des jeweiligen Geräts gespeichert. Mit „Daten sichern“ unten auf der Seite lädst du sie als Datei herunter, mit „Daten laden“ holst du sie auf ein anderes Gerät.

`data/db.json` enthält die Startdaten: Akkorde, Tabs und Hinweise, ohne Liedtexte.

## Aufbau

- `index.html`: die ganze App (wird aus der Claude-Artifact-Version gebaut)
- `standalone.js`: Speicher im Browser, Export und Import
- `at/`: [alphaTab](https://alphatab.net) (MPL-2.0) mit Bravura-Font (OFL) und Sonivox-Soundfont
