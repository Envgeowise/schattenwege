"""
Schattenwege – Übernahme der Untersuchungsdaten des Pilotgebiets Schillerkiez in die App

Liest die GeoPackage-Ergebnisse der Schillerkiez-Untersuchung (QGIS-Ordner „Output“) und
schreibt drei Dateien nach app/data/ (WGS 84, EPSG:4326):

    pilotgebiet.geojson   Abgrenzung des Pilotgebiets Schillerkiez
    hotspots.geojson      73 Hitze-Hotspots mit Hitze-Score
    massnahmen.geojson    geplante Klimaanpassungsmaßnahmen (Zustand B):
                          Straßenbäume, Urban Forest, Klimapark, Kühlinsel,
                          Mischpflanzung, Dach- und Fassadenbegrünung

Die geplanten Straßenbäume werden bewusst NICHT als vorhandener Baumbestand behandelt.
Die App nutzt sie nur im Szenario „nach Umsetzung“ und für die Validierung.

Aufruf (aus dem Hauptordner des Repositorys):
    python analyse/pilotdaten_uebernehmen.py analyse/daten
"""
import json
import sys
from pathlib import Path

import geopandas as gpd

ZIEL = Path(__file__).resolve().parent.parent / "app" / "data"

PLAN = "Klimaanpassungsplan_Schillerkiez.gpkg"
GRUNDLAGE = "Klimaplan_Schillerkiez.gpkg"

MASSNAHMEN = [  # (Layer, Schlüssel in der App)
    ("Strassenbaeume", "baum"),
    ("Urban_Forest", "urban_forest"),
    ("Klimapark", "klimapark"),
    ("Kuehlinsel", "kuehlinsel"),
    ("Mischpflanzung", "mischpflanzung"),
    ("Dachbegruenung", "dachbegruenung"),
    ("Fassadenbegruenung", "fassadenbegruenung"),
]


def runde(geom):
    def r(c):
        return [round(c[0], 6), round(c[1], 6)] if isinstance(c[0], (int, float)) else [r(x) for x in c]
    geom["coordinates"] = r(geom["coordinates"])
    return geom


def als_features(gdf, props):
    gdf = gdf.to_crs(4326)
    out = []
    for i, row in gdf.iterrows():
        g = row.geometry
        if g is None or not hasattr(g, "is_empty") or g.is_empty:
            continue
        out.append({"type": "Feature", "properties": props(row, i),
                    "geometry": runde(json.loads(gpd.GeoSeries([g]).to_json())["features"][0]["geometry"])})
    return out


def schreibe(name, features):
    ZIEL.mkdir(parents=True, exist_ok=True)
    (ZIEL / name).write_text(json.dumps({"type": "FeatureCollection", "features": features}, ensure_ascii=False),
                             encoding="utf-8")
    print(f"  {name}: {len(features)} Objekte")


def main(ordner):
    ordner = Path(ordner)
    plan, grundlage = ordner / PLAN, ordner / GRUNDLAGE

    # Pilotgebiet
    gebiet = gpd.read_file(grundlage, layer="Schillerkiez")
    schreibe("pilotgebiet.geojson", als_features(gebiet, lambda r, i: {"name": "Pilotgebiet Schillerkiez"}))

    # Hitze-Hotspots (Punkte des Analyserasters mit Hitze-Score)
    hs = gpd.read_file(plan, layer="Hitze_Hotspots")
    schreibe("hotspots.geojson", als_features(hs, lambda r, i: {
        "name": f"Hotspot {i + 1}", "hitze_score": round(float(r["HITZE_SCORE"]), 3),
        "versiegelung": round(float(r["VERSIEGELUNG_N"]), 3), "gruen": round(float(r["GRUEN_N"]), 3)}))

    # Geplante Maßnahmen; Flächen leicht vereinfacht (0,5 m), damit die Datei klein bleibt
    feats = []
    for layer, key in MASSNAHMEN:
        g = gpd.read_file(plan, layer=layer)
        if key != "baum":
            g["geometry"] = g.geometry.simplify(0.5, preserve_topology=True)
        props = (lambda k: (lambda r, i: {"massnahme": k, **({"flaeche_m2": round(float(r["FLAECHE_M2"]))} if "FLAECHE_M2" in r and r["FLAECHE_M2"] == r["FLAECHE_M2"] else {})}))(key)
        feats += als_features(g, props)
        print(f"    {layer}: {len(g)}")
    schreibe("massnahmen.geojson", feats)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent / "daten")
