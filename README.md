# Schattenwege – der kühlste Weg durch den Schillerkiez

Schattenwege ist ein Prototyp im Rahmen der Plattform **ENVGEOWISE**. Die Anwendung berechnet während Hitzewellen nicht den kürzesten, sondern den **kühlsten Fußweg** und zeigt schattige Ruhepunkte entlang des Weges. Entwickelt und erprobt im Pilotgebiet Schillerkiez (Berlin-Neukölln), nutzbar in jeder Stadt weltweit.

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

## Maßnahmenbedarf

Im Reiter **„🌳 Maßnahmenbedarf“** (direkt: https://envgeowise.github.io/schattenwege/app/#bedarf) wertet die App das ganze Quartier aus und zeigt, wo welche Klimaanpassungsmaßnahme am dringendsten gebraucht wird:

| Maßnahme | Wird vorgeschlagen, wenn … |
|---|---|
| Straßenbäume | ein Straßenabschnitt mindestens 40 m lang und zu weniger als 30 % beschattet ist |
| Klimapark / schattiger Ruhepunkt | im bewohnten Bereich mehr als 250 m kein schattiger Ruheort liegt (Park, Wald, Bank unter Bäumen) |
| Entsiegelung, Urban Forest, Mischpflanzung | ein versiegelter Parkplatz oder Platz ab 300 m² weniger als einen Baum je 150 m² hat |
| Dach- und Fassadenbegrünung | ein Gebäude ab 400 m² Grundfläche höchstens 2 Bäume im Umfeld hat (Eignung vor Ort prüfen) |
| Trinkbrunnen | eine Kita, Schule, ein Spielplatz oder eine Pflegeeinrichtung mehr als 400 m vom nächsten Trinkbrunnen entfernt ist |

**Priorität (0–100, je Maßnahme):** Hitzebelastung (Länge bzw. Fläche) × Betroffenheit (gewichtete Nähe zu Pflegeeinrichtungen, Kitas, Schulen, Spielplätzen, Arztpraxen und Apotheken im Umkreis von 200 m) × 2 an einem Hitze-Hotspot der eigenen Untersuchung. Stufen: hoch ≥ 66, mittel ≥ 33.

Jeder Ort zeigt seine Begründung; „Kühle Route hierher“ berechnet den Weg dorthin. Die Ergebnisse lassen sich als **GeoJSON für QGIS** exportieren. Schwellenwerte stehen in `app/js/bedarf.js` (`THRESH`). Die Ergebnisse sind Hinweise für die Planung und ersetzen keine Prüfung vor Ort.

## Bedienung

- **Start und Ziel** sind jeweils frei wählbar: über die Auswahllisten (eigener Standort per GPS, Beispielstart, Orte aus OpenStreetMap), durch Tippen auf die Karte (umschaltbar: Tippen setzt Start oder Ziel) oder durch Verschieben der Markierungen. „⇅“ tauscht Start und Ziel.
- **Sprachen:** Projektseite und App sind vollständig auf Deutsch, Englisch, Französisch, Türkisch und Arabisch (von rechts nach links) übersetzt, einschließlich Sprachausgabe. Alle weiteren Sprachen werden über das Sprachmenü automatisch mit Google Übersetzer angeboten. Die Texte stehen in `assets/i18n.js`.

## Gebiet: Pilotgebiet Schillerkiez, nutzbar weltweit

Die App startet im **Pilotgebiet Schillerkiez** (Berlin-Neukölln), wo eigene Felddaten die Methode prüfbar machen. Über die **Ortssuche** (OpenStreetMap Nominatim, weltweit), **„⟳ Diesen Kartenausschnitt laden“** oder den **eigenen Standort** wird ein Gebiet von etwa 2 × 2 km an jedem Ort der Welt geladen und ausgewertet. Das zuletzt genutzte Gebiet wird gespeichert.

**Datenqualität:** Die Schattenbewertung beruht auf den in OpenStreetMap erfassten Bäumen. In Berlin ist der Baumbestand sehr vollständig erfasst, in vielen anderen Städten nicht. Liegen weniger als 20 Bäume je Kilometer Weg vor, zeigt die App einen Hinweis, dass kühlste Route und Maßnahmenbedarf dort nur eingeschränkt aussagekräftig sind.

**Ausbaustufen**
1. **Pilotgebiet Schillerkiez:** eigene Hitze-Hotspots und Maßnahmen, Validierung der Methode.
2. **Berlin:** Berliner Fachdaten ergänzen (Straßenbaumkataster, Umweltatlas).
3. **Weltweit (technisch bereits nutzbar):** wo OpenStreetMap wenige Bäume enthält, Schatten aus Fernerkundungsdaten ableiten (z. B. Baumbedeckung aus Satellitendaten).

## Bezug zu OpenRouteService

OpenRouteService (ORS) ist die Plattform, deren Aufbau im Modul untersucht wird: Wegenetz aus OpenStreetMap, Profile für Fußgänger und Rollstuhl, Gewichtungen wie „green“ und „quiet“ und die Zusatzinformation „shadow“. Der Prototyp setzt dasselbe Prinzip (Gewichtung + Dijkstra) direkt im Browser um, damit die eigene Hitze-Schatten-Gewichtung mit den eigenen Daten erprobt werden kann. Der Vergleich mit der ORS-„green“-Route ist als nächster Schritt geplant.

## Daten

- **OpenStreetMap** (über die Overpass API, beim ersten Öffnen geladen und danach offline zwischengespeichert): Wegenetz, Bäume, Wälder, Bänke, Trinkbrunnen, Apotheken, Geschäfte, Parks. © OpenStreetMap-Mitwirkende, ODbL.
- **Eigene Untersuchung** (im Ordner `app/data/`):
  - `hotspots.geojson` – 73 Hitze-Hotspots des Pilotgebiets mit Hitze-Score (Layer `Hitze_Hotspots` aus `Klimaanpassungsplan_Schillerkiez.gpkg`)
  - `pilotgebiet.geojson` – Abgrenzung des Pilotgebiets Schillerkiez (0,73 km²)
  - `massnahmen.geojson` – geplante Maßnahmen des Klimaanpassungsplans: 1 434 Straßenbäume, 21 Urban-Forest-Flächen, 1 Klimapark, 1 Kühlinsel, 23 Mischpflanzungsflächen (von 113 Objekten haben 90 keine Geometrie), 27 Dach- und 30 Fassadenbegrünungen
  - `baeume.geojson` – zusätzlich kartierte, vorhandene Bäume als Punkte (derzeit leer)

  Übernahme aus den QGIS-Ergebnissen: `python analyse/pilotdaten_uebernehmen.py <Ordner Output>`.

## Pilotgebiet: Klimaanpassungsplan, Szenario und Abgleich

Geplante Maßnahmen werden **nicht als vorhandener Schatten** gewertet. Sie gehen an zwei Stellen ein:

1. **Szenario „nach Umsetzung“** (Reiter „Kühler Weg“): Für dieselbe Start-Ziel-Kombination wird die kühlste Route ein zweites Mal berechnet, mit den geplanten Straßenbäumen als zusätzlichen Bäumen und den Flächen Urban Forest und Klimapark als schattigen Flächen. Die Tabelle zeigt dann eine dritte Spalte; das Messprotokoll eine dritte Zeile `kuehlste_plan`. Dach- und Fassadenbegrünung, Mischpflanzung und Kühlinsel spenden im Modell keinen Wegeschatten.
2. **Abgleich** (Reiter „Maßnahmenbedarf“): Die automatisch ermittelten Bedarfsorte im Pilotgebiet werden mit den geplanten Maßnahmen verglichen. Ein Ort gilt als bestätigt, wenn eine geplante Maßnahme derselben Art höchstens 50 m entfernt liegt (Straßenbäume ↔ Straßenbaum; Klimapark ↔ Klimapark/Urban Forest; Entsiegelung ↔ Mischpflanzung/Urban Forest/Klimapark; Dach und Fassade ↔ Dach-/Fassadenbegrünung). Ausgewiesen werden die Trefferquote der App und der Anteil der Plan-Objekte, die von einem Bedarfsort erfasst werden. Trinkbrunnen sind nicht Teil des Plans.

Der Schalter **„Klimaanpassungsplan“** blendet die geplanten Maßnahmen und die Route nach Umsetzung auf der Karte ein.

  Export aus QGIS: Layer → Exportieren → Objekte speichern als → Format **GeoJSON**, KBS **EPSG:4326 (WGS 84)**. Die Dateien einfach im Ordner `app/data/` ersetzen; die App liest sie beim nächsten Öffnen automatisch ein.

## Experiment und Messprotokoll

Im Reiter „Kühler Weg“ protokolliert die App jede berechnete Route (kürzeste und kühlste) mit Länge, Gehzeit, Schattenanteil, durchquerten Hotspots, sonniger Strecke und Umweg. Unter **„Experiment und Messprotokoll“** lassen sich exportieren:

- **Messprotokoll als CSV** (Semikolon-getrennt, für Excel/LibreOffice): alle Berechnungen dieses Browsers
- **Routen als GeoJSON** (für QGIS): kürzeste und kühlste Route sowie Ruhepunkte der aktuellen Berechnung

## Lokal starten

Die App besteht nur aus statischen Dateien (HTML, CSS, JavaScript) und benötigt keinen Build-Schritt.

```bash
git clone https://github.com/Envgeowise/schattenwege.git
cd schattenwege
python -m http.server 8000
```

Danach im Browser öffnen: http://localhost:8000/ (Projektseite) bzw. http://localhost:8000/app/ (Prototyp). Für Karte und OpenStreetMap-Daten ist eine Internetverbindung nötig.

## Aufbau

```
index.html                Projektseite ENVGEOWISE
img/                      Vorher-Nachher-Bilder
assets/i18n.js            Übersetzungen (de, en, fr, tr, ar) und Sprachmenü
app/index.html            Prototyp Schattenwege (Oberfläche)
app/js/router.js          Wegenetz, Bewertung, Dijkstra, Auswertung, Wegbeschreibung
app/js/bedarf.js          Maßnahmenbedarf: Erkennung, Priorität, GeoJSON-Export
app/js/app.js             Karte, Standort, Ziel, Anzeige, Sprachausgabe
app/data/                 eigene Daten (GeoJSON)
analyse/                  Untersuchungsdaten (GeoPackage), Skripte, Übernahme in die App
docs/                     UML-Diagramm (SVG und PlantUML), Dokumentation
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
