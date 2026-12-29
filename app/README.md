# Songbuch als Handy-App

Expo-App (SDK 58) für iPhone und Android. Setlist, Suche, Navigation und Datensicherung sind nativ. Songansicht, Tabs, Partitur, Stimmgerät, CAGED und Equipment laufen in der vorhandenen Songbuch-Engine, die komplett in der App liegt und ohne Internet funktioniert.

## Starten

```sh
cd app
npm install
npx expo start
```

Dann mit der App „Expo Go“ den QR-Code scannen (iPhone: Kamera-App). Handy und Computer müssen im selben WLAN sein, sonst `npx expo start --tunnel`.

## Eigene Songs und Texte

`assets/data/seed.json` enthält nur öffentliche Startdaten ohne geschützte Liedtexte. Private Songs kommen in der App über **Daten → Songbuch-Datei laden** dazu und bleiben auf dem Gerät.

## Aufbau

- `src/app/`: Bildschirme (Expo Router)
- `src/store.ts`: Songs und Einstellungen, gespeichert werden nur Änderungen gegenüber den Startdaten
- `src/engine/`: Einbettung der Engine in eine WebView, im Browser in ein iframe
- `engine/songbuch.html`: unveränderte Kopie der Songbuch-Seite
- `scripts/build-engine.mjs`: baut daraus `src/engine/html.ts` (nach Änderungen `npm run engine`)

Lizenzen der Klänge und Schriften liegen in `assets/engine/`.
