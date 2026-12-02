# Schattenwege – der kühlste Weg durch den Schillerkiez

Schattenwege ist ein Prototyp im Rahmen der Plattform **ENVGEOWISE**. Die Anwendung berechnet während Hitzewellen nicht den kürzesten, sondern den **kühlsten Fußweg** durch den Schillerkiez (Berlin-Neukölln) und zeigt schattige Ruhepunkte entlang des Weges.

- Projektseite: https://envgeowise.github.io/schattenwege/
- Prototyp (auch als App installierbar): https://envgeowise.github.io/schattenwege/app/

## Logik in fünf Schritten

| Schritt | Umsetzung im Prototyp |
|---|---|
| 1. Standort | GPS des Smartphones (`navigator.geolocation`) oder Beispielstart am nördlichen Ende der Schillerpromenade |
| 2. Ziel | Auswahl aus Apotheken, Lebensmittelgeschäften, Arztpraxen und Parks aus OpenStreetMap oder Tipp auf die Karte |
| 3. Straßen bewerten | Jeder Wegabschnitt wird alle 6 m abgetastet: Steht ein Baum (OSM `natural=tree` oder eigene Kartierung) näher als ca. 9 m, gilt die Stelle als beschattet. Liegt sie im Einflussbereich eines Hitze-Hotspots aus der eigenen Untersuchung, gilt sie als heiß. |
| 4. Route berechnen | Dijkstra-Algorithmus auf dem Wegenetz aus OpenStreetMap, einmal mit der Länge als Kosten (kürzeste Route) und einmal mit der Hitze-Schatten-Gewichtung (kühlste Route) |
| 5. Anzeige | Karte mit beiden Routen, Vergleich (Länge, Gehzeit, Anteil im Schatten, Hotspots, Umweg), Ruhepunkte (Bänke, Trinkbrunnen, Parks), Wegbeschreibung und Sprachausgabe |

**Prinzip:** Der Routenplaner sucht immer den „günstigsten“ Weg. Heiße Straßenabschnitte werden „teurer“, schattige „günstiger“. So wird der kühlste Weg zum besten Weg.

Kostenfunktion der kühlsten Route je Abschnitt:

```
Kosten = Länge × (1 + 2,0 × Sonnenanteil + 0,5 × Sonnenanteil (nur Hauptstraßen) + 4,0 × Hotspot-Anteil)
```

Im barrierefreien Modus werden Treppen automatisch gemieden.

## Bedienung

- **Start und Ziel** sind jeweils frei wählbar: über die Auswahllisten (eigener Standort per GPS, Beispielstart, Orte aus OpenStreetMap), durch Tippen auf die Karte (umschaltbar: Tippen setzt Start oder Ziel) oder durch Verschieben der Markierungen. „⇅“ tauscht Start und Ziel.
- **Sprachen:** Projektseite und App sind vollständig auf Deutsch, Englisch, Französisch, Türkisch und Arabisch (von rechts nach links) übersetzt, einschließlich Sprachausgabe. Alle weiteren Sprachen werden über das Sprachmenü automatisch mit Google Übersetzer angeboten. Die Texte stehen in `assets/i18n.js`.

## Bezug zu OpenRouteService

OpenRouteService (ORS) ist die Plattform, deren Aufbau im Modul untersucht wird: Wegenetz aus OpenStreetMap, Profile für Fußgänger und Rollstuhl, Gewichtungen wie „green“ und „quiet“ und die Zusatzinformation „shadow“. Der Prototyp setzt dasselbe Prinzip (Gewichtung + Dijkstra) direkt im Browser um, damit die eigene Hitze-Schatten-Gewichtung mit den eigenen Daten erprobt werden kann. Der Vergleich mit der ORS-„green“-Route ist als nächster Schritt geplant.

## Daten

- **OpenStreetMap** (über die Overpass API, beim ersten Öffnen geladen und danach offline zwischengespeichert): Wegenetz, Bäume, Wälder, Bänke, Trinkbrunnen, Apotheken, Geschäfte, Parks. © OpenStreetMap-Mitwirkende, ODbL.
- **Eigene Untersuchung** (optional, im Ordner `app/data/`):
  - `hotspots.geojson` – Hitze-Hotspots als Punkte oder Polygone
  - `baeume.geojson` – zusätzlich kartierte Bäume als Punkte

  Export aus QGIS: Layer → Exportieren → Objekte speichern als → Format **GeoJSON**, KBS **EPSG:4326 (WGS 84)**. Die Dateien einfach im Ordner `app/data/` ersetzen; die App liest sie beim nächsten Öffnen automatisch ein.

## Aufbau

```
index.html                Projektseite ENVGEOWISE
img/                      Vorher-Nachher-Bilder
assets/i18n.js            Übersetzungen (de, en, fr, tr, ar) und Sprachmenü
app/index.html            Prototyp Schattenwege (Oberfläche)
app/js/router.js          Wegenetz, Bewertung, Dijkstra, Auswertung
app/js/app.js             Karte, Standort, Ziel, Anzeige, Sprachausgabe
app/data/                 eigene Daten (GeoJSON)
app/vendor/leaflet/       Kartenbibliothek Leaflet 1.9.4 (BSD-2-Clause)
app/manifest.webmanifest  App-Installation
app/sw.js                 Offline-Nutzung
```

## Grenzen des Prototyps

- Schatten wird aus dem Baumbestand geschätzt; Gebäudeschatten und Sonnenstand (Tageszeit) sind noch nicht berücksichtigt.
- Die Qualität hängt von der Vollständigkeit der OpenStreetMap-Daten ab.
- Die Gewichtungsfaktoren sind erste Annahmen und werden im Experiment (Beispielweg Wohnung → Apotheke) überprüft.

---

Konzept und Umsetzung: Ruth Tchami · 2026
