"""
Schattenwege – Übernahme der eigenen Untersuchungsdaten (GeoPackage) in die App

Liest Layer aus einer oder mehreren GeoPackage-Dateien (.gpkg), transformiert sie nach
WGS 84 (EPSG:4326) und schreibt sie als GeoJSON in den Ordner app/data/, den die App beim
Start einliest:

    app/data/hotspots.geojson   Hitze-Hotspots (Punkte oder Polygone)
    app/data/baeume.geojson     zusätzlich kartierte Bäume (Punkte)

Aufruf (aus dem Hauptordner des Repositorys):

    python analyse/gpkg_zu_geojson.py --liste daten/schillerkiez.gpkg
    python analyse/gpkg_zu_geojson.py --hotspots daten/schillerkiez.gpkg:Hitze_Hotspots \
                                      --baeume   daten/schillerkiez.gpkg:Strassenbaeume

Voraussetzung: pip install geopandas pyogrio
"""
import argparse
import json
import sys
from pathlib import Path

import geopandas as gpd
import pyogrio

ZIEL = Path(__file__).resolve().parent.parent / "app" / "data"


def layer_liste(pfad):
    for name, geom in pyogrio.list_layers(pfad):
        n = pyogrio.read_info(pfad, layer=name)["features"]
        print(f"  {name:40s} {str(geom):20s} {n:6d} Objekte")


def lese(spec):
    """'datei.gpkg:layer' oder 'datei.gpkg' (erster Layer)"""
    if ":" in spec and not Path(spec).exists():
        pfad, layer = spec.rsplit(":", 1)
    else:
        pfad, layer = spec, None
    gdf = gpd.read_file(pfad, layer=layer)
    if gdf.crs is None:
        sys.exit(f"{spec}: kein Koordinatenbezugssystem hinterlegt. Bitte in QGIS zuweisen.")
    gdf = gdf.to_crs(4326)
    gdf = gdf[gdf.geometry.notna() & ~gdf.geometry.is_empty]
    return gdf


def schreibe(gdf, datei, nur_punkte=False):
    if nur_punkte:
        gdf = gdf.copy()
        gdf["geometry"] = gdf.geometry.representative_point()
    # Name übernehmen, falls eine passende Spalte existiert
    for spalte in ("name", "Name", "NAME", "bezeichnung", "Bezeichnung", "id", "ID", "fid"):
        if spalte in gdf.columns:
            gdf = gdf.assign(name=gdf[spalte].astype(str))
            break
    gdf = gdf[[c for c in ("name", "geometry") if c in gdf.columns]]
    gdf = gdf.explode(index_parts=False)   # Multi-Geometrien aufteilen
    daten = json.loads(gdf.to_json(drop_id=True))
    for f in daten["features"]:            # Koordinaten auf ca. 10 cm runden
        f["geometry"] = runde(f["geometry"])
    ZIEL.mkdir(parents=True, exist_ok=True)
    (ZIEL / datei).write_text(json.dumps(daten, ensure_ascii=False), encoding="utf-8")
    print(f"  {datei}: {len(daten['features'])} Objekte geschrieben")


def runde(g):
    def r(c):
        return [round(c[0], 6), round(c[1], 6)] if isinstance(c[0], (int, float)) else [r(x) for x in c]
    g["coordinates"] = r(g["coordinates"])
    return g


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--liste", help="Layer einer GeoPackage-Datei anzeigen")
    ap.add_argument("--hotspots", help="datei.gpkg:layer mit den Hitze-Hotspots")
    ap.add_argument("--baeume", help="datei.gpkg:layer mit kartierten Bäumen")
    a = ap.parse_args()
    if a.liste:
        print(f"Layer in {a.liste}:")
        layer_liste(a.liste)
    if a.hotspots:
        schreibe(lese(a.hotspots), "hotspots.geojson")
    if a.baeume:
        schreibe(lese(a.baeume), "baeume.geojson", nur_punkte=True)
    if not (a.liste or a.hotspots or a.baeume):
        ap.print_help()


if __name__ == "__main__":
    main()
