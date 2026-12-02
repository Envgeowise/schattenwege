# Analyse – eigene Untersuchungsdaten des Pilotgebiets Schillerkiez

Dieser Ordner enthält die Arbeitsmaterialien der Schillerkiez-Untersuchung und die Übernahme in die App.

## Inhalt

| Datei / Ordner | Zweck |
|---|---|
| `daten/` | GeoPackage-Dateien der Untersuchung (Hitze-Hotspots, Straßenbäume, Maßnahmen) |
| `gpkg_zu_geojson.py` | überträgt Layer aus GeoPackage in die App (`app/data/*.geojson`, EPSG:4326) |
| eigene Python-Skripte | Datenaufbereitung und Hotspot-Analyse (GeoPandas) |

## Daten in die App übernehmen

```bash
pip install geopandas pyogrio
python analyse/gpkg_zu_geojson.py --liste analyse/daten/<datei>.gpkg
python analyse/gpkg_zu_geojson.py --hotspots analyse/daten/<datei>.gpkg:<Layer_Hotspots> \
                                  --baeume   analyse/daten/<datei>.gpkg:<Layer_Baeume>
```

Das Skript transformiert die Daten aus dem Ausgangssystem (z. B. EPSG:25833, ETRS89 / UTM 33N wie ALKIS Berlin) nach WGS 84 und schreibt `app/data/hotspots.geojson` und `app/data/baeume.geojson`. Beim nächsten Öffnen liest die App die Daten automatisch ein.

### Ergebnisse des Pilotgebiets Schillerkiez

```bash
python analyse/pilotdaten_uebernehmen.py <Ordner mit den GeoPackages aus QGIS „Output“>
```

Liest `Klimaplan_Schillerkiez.gpkg` (Layer `Schillerkiez`) und `Klimaanpassungsplan_Schillerkiez.gpkg` (Layer `Hitze_Hotspots`, `Strassenbaeume`, `Urban_Forest`, `Klimapark`, `Kuehlinsel`, `Mischpflanzung`, `Dachbegruenung`, `Fassadenbegruenung`) und schreibt `app/data/pilotgebiet.geojson`, `app/data/hotspots.geojson` und `app/data/massnahmen.geojson`.

## Methodik der Untersuchung (Kurzfassung)

1. Datengrundlagen: ALKIS- und OSM-Geodaten (Gebäude, Straßen, Flächennutzung, Gewässer) im GPKG-/SHP-Format
2. Datenaufbereitung, Filterung und räumliche Analyse mit Python (GeoPandas)
3. Identifikation der Hitze-Hotspots und Ableitung geeigneter Klimaanpassungsmaßnahmen
4. Kartierung der Maßnahmen (Straßenbäume, Kühlinsel, Klimapark, Urban Forest, Mischpflanzungen, Dach- und Fassadenbegrünung)
5. Speicherung aller Ergebnisse im GeoPackage-Format
6. Quartiersplan und Layout in QGIS
