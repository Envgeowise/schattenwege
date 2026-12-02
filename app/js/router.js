/*
 * Schattenwege – Routing-Kern
 *
 * Umsetzung der fünf Schritte aus der Projektskizze:
 *   1. Standort      – liefert die App (GPS oder Beispielstart)
 *   2. Ziel          – liefert die App (Auswahlliste oder Tipp auf die Karte)
 *   3. Straßen bewerten – rateEdges(): Schatten aus Baumbestand, Hitze aus Hotspots
 *   4. Route berechnen  – dijkstra(): kürzester Weg mit wählbarer Kostenfunktion
 *   5. Anzeige          – liefert die App (Karte, Auswertung, Sprachausgabe)
 *
 * Grundprinzip: Der Routenplaner sucht immer den „günstigsten“ Weg.
 * Heiße Straßenabschnitte werden „teurer“, schattige „günstiger“.
 */
(function (root) {
  "use strict";

  var R_EARTH = 6371008.8;
  var DEG = Math.PI / 180;

  // ---------- Geometrie: lokale Projektion in Metern ----------
  function makeProjection(lat0, lon0) {
    var kx = R_EARTH * DEG * Math.cos(lat0 * DEG);
    var ky = R_EARTH * DEG;
    return {
      toXY: function (lat, lon) { return [(lon - lon0) * kx, (lat - lat0) * ky]; },
      toLatLon: function (x, y) { return [y / ky + lat0, x / kx + lon0]; }
    };
  }

  function dist(a, b) { var dx = a[0] - b[0], dy = a[1] - b[1]; return Math.sqrt(dx * dx + dy * dy); }

  function distPointSegment(p, a, b) {
    var vx = b[0] - a[0], vy = b[1] - a[1];
    var L2 = vx * vx + vy * vy;
    var t = L2 ? ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / L2 : 0;
    t = Math.max(0, Math.min(1, t));
    return dist(p, [a[0] + t * vx, a[1] + t * vy]);
  }

  // ---------- Raster-Index für schnelle Nachbarschaftssuche ----------
  function GridIndex(cell) { this.cell = cell; this.map = new Map(); }
  GridIndex.prototype.key = function (x, y) { return Math.floor(x / this.cell) + ":" + Math.floor(y / this.cell); };
  GridIndex.prototype.add = function (xy, item) {
    var k = this.key(xy[0], xy[1]);
    var arr = this.map.get(k); if (!arr) { arr = []; this.map.set(k, arr); }
    arr.push({ xy: xy, item: item });
  };
  GridIndex.prototype.near = function (xy, r) {
    var out = [], c = this.cell;
    var x0 = Math.floor((xy[0] - r) / c), x1 = Math.floor((xy[0] + r) / c);
    var y0 = Math.floor((xy[1] - r) / c), y1 = Math.floor((xy[1] + r) / c);
    for (var i = x0; i <= x1; i++) for (var j = y0; j <= y1; j++) {
      var arr = this.map.get(i + ":" + j); if (!arr) continue;
      for (var n = 0; n < arr.length; n++) if (dist(arr[n].xy, xy) <= r) out.push(arr[n]);
    }
    return out;
  };

  function pointInPolygon(p, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > p[1]) !== (yj > p[1])) && (p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }

  // ---------- Wegenetz aus OpenStreetMap ----------
  var WALKABLE = /^(footway|pedestrian|path|living_street|residential|service|unclassified|tertiary|tertiary_link|secondary|secondary_link|primary|primary_link|steps|cycleway|track|corridor)$/;
  var MAJOR = /^(primary|primary_link|secondary|secondary_link|tertiary|tertiary_link)$/;

  /**
   * Baut aus einer Overpass-Antwort (JSON) das Wegenetz und die Bewertungsgrundlagen.
   * options.hotspots: GeoJSON FeatureCollection (Punkte oder Polygone) aus der eigenen Untersuchung
   * options.extraTrees: GeoJSON FeatureCollection mit zusätzlich kartierten Bäumen (Punkte)
   */
  function buildNetwork(osm, options) {
    options = options || {};
    var nodesLL = new Map();
    var ways = [], trees = [], woods = [], pois = [];
    var els = osm.elements || [];
    var i, e;
    for (i = 0; i < els.length; i++) {
      e = els[i];
      if (e.type === "node") {
        if (e.tags && e.tags.natural === "tree") trees.push([e.lat, e.lon]);
        else if (e.tags && (e.tags.amenity || e.tags.shop || e.tags.leisure)) pois.push({ lat: e.lat, lon: e.lon, tags: e.tags, id: e.id });
        nodesLL.set(e.id, [e.lat, e.lon]);
      } else if (e.type === "way" && e.tags) {
        var t = e.tags;
        if (t.highway && WALKABLE.test(t.highway) && t.foot !== "no" && t.access !== "private" && t.access !== "no" && e.nodes) {
          ways.push(e);
        } else if ((t.natural === "wood" || t.landuse === "forest") && e.geometry) {
          woods.push(e.geometry.map(function (g) { return [g.lat, g.lon]; }));
        } else if (t.leisure === "park" && e.geometry && t.name) {
          var c = centroid(e.geometry);
          pois.push({ lat: c[0], lon: c[1], tags: t, id: e.id, isArea: true });
        }
      }
    }
    if (options.extraTrees && options.extraTrees.features) {
      options.extraTrees.features.forEach(function (f) {
        if (f.geometry && f.geometry.type === "Point") trees.push([f.geometry.coordinates[1], f.geometry.coordinates[0]]);
      });
    }
    // options.extraShade: Flächen, die wie Wald als schattig gelten (z. B. geplanter Urban Forest im Szenario)
    if (options.extraShade && options.extraShade.features) {
      options.extraShade.features.forEach(function (f) {
        var g = f.geometry; if (!g) return;
        var polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
        polys.forEach(function (pg) { woods.push(pg[0].map(function (c) { return [c[1], c[0]]; })); });
      });
    }

    // Projektion um den Mittelpunkt des Datensatzes
    var latSum = 0, lonSum = 0, n = 0;
    nodesLL.forEach(function (ll) { latSum += ll[0]; lonSum += ll[1]; n++; });
    var proj = makeProjection(n ? latSum / n : 52.475, n ? lonSum / n : 13.424);

    var nodeXY = new Map();
    function xyOf(id) {
      var v = nodeXY.get(id); if (v) return v;
      var ll = nodesLL.get(id); if (!ll) return null;
      v = proj.toXY(ll[0], ll[1]); nodeXY.set(id, v); return v;
    }

    var treeIdx = new GridIndex(15);
    trees.forEach(function (ll) { treeIdx.add(proj.toXY(ll[0], ll[1]), 1); });
    var woodPolys = woods.map(function (poly) { return poly.map(function (ll) { return proj.toXY(ll[0], ll[1]); }); });

    // Hotspots (eigene Daten): Punkte mit Radius, Polygone als Flächen
    var hotPts = new GridIndex(30), hotPolys = [];
    var hsList = [];
    if (options.hotspots && options.hotspots.features) {
      options.hotspots.features.forEach(function (f, k) {
        var g = f.geometry; if (!g) return;
        if (g.type === "Point") { hotPts.add(proj.toXY(g.coordinates[1], g.coordinates[0]), k); hsList.push(k); }
        else if (g.type === "Polygon") { hotPolys.push({ k: k, ring: g.coordinates[0].map(function (c) { return proj.toXY(c[1], c[0]); }) }); hsList.push(k); }
        else if (g.type === "MultiPolygon") { g.coordinates.forEach(function (pg) { hotPolys.push({ k: k, ring: pg[0].map(function (c) { return proj.toXY(c[1], c[0]); }) }); }); hsList.push(k); }
      });
    }

    // Kanten
    var adj = new Map();
    var edges = [];
    ways.forEach(function (w) {
      for (var j = 0; j + 1 < w.nodes.length; j++) {
        var a = w.nodes[j], b = w.nodes[j + 1];
        var pa = xyOf(a), pb = xyOf(b); if (!pa || !pb) continue;
        var len = dist(pa, pb); if (len <= 0) continue;
        var edge = { id: edges.length, a: a, b: b, len: len, highway: w.tags.highway, name: w.tags.name || "", wayId: w.id,
          crossing: w.tags.footway === "crossing" || w.tags.highway === "crossing" };
        edges.push(edge);
        if (!adj.has(a)) adj.set(a, []);
        if (!adj.has(b)) adj.set(b, []);
        adj.get(a).push(edge); adj.get(b).push(edge);
      }
    });

    var net = {
      proj: proj, nodesLL: nodesLL, nodeXY: nodeXY, xyOf: xyOf, adj: adj, edges: edges,
      treeIdx: treeIdx, woodPolys: woodPolys, hotPts: hotPts, hotPolys: hotPolys,
      hotspotCount: hsList.length, treeCount: trees.length, pois: pois
    };
    rateEdges(net);
    inferNames(net);
    markLargestComponent(net);
    return net;
  }

  function centroid(geom) {
    var la = 0, lo = 0; geom.forEach(function (g) { la += g.lat; lo += g.lon; });
    return [la / geom.length, lo / geom.length];
  }

  // ---------- Schritt 3: Straßen bewerten ----------
  var SHADE_RADIUS = 9;     // m: Baumkrone über dem Gehweg
  var HOT_RADIUS = 25;      // m: Einflussbereich eines Hotspot-Punktes
  var SAMPLE_STEP = 6;      // m: Abtastabstand entlang der Kante

  function rateEdges(net) {
    net.edges.forEach(function (e) {
      var pa = net.nodeXY.get(e.a), pb = net.nodeXY.get(e.b);
      var steps = Math.max(1, Math.round(e.len / SAMPLE_STEP));
      var shaded = 0, hot = 0;
      var hotIds = new Set();
      for (var s = 0; s <= steps; s++) {
        var t = s / steps;
        var p = [pa[0] + t * (pb[0] - pa[0]), pa[1] + t * (pb[1] - pa[1])];
        var inShade = net.treeIdx.near(p, SHADE_RADIUS).length > 0;
        if (!inShade) for (var w = 0; w < net.woodPolys.length; w++) if (pointInPolygon(p, net.woodPolys[w])) { inShade = true; break; }
        if (inShade) shaded++;
        var nearHot = net.hotPts.near(p, HOT_RADIUS);
        var isHot = nearHot.length > 0;
        nearHot.forEach(function (h) { hotIds.add(h.item); });
        for (var h = 0; h < net.hotPolys.length; h++) if (pointInPolygon(p, net.hotPolys[h].ring)) { isHot = true; hotIds.add(net.hotPolys[h].k); }
        if (isHot) hot++;
      }
      e.shade = shaded / (steps + 1);                 // 0 = Sonne, 1 = vollständig beschattet
      e.hot = hot / (steps + 1);                      // Anteil im Hotspot-Bereich
      e.hotIds = Array.from(hotIds);
      e.major = MAJOR.test(e.highway);               // breite, versiegelte Straße
    });
  }

  // ---------- Namen für unbenannte Gehwege ----------
  // In Berlin sind Gehwege in OSM oft als eigene, unbenannte Wege erfasst.
  // Für die Wegbeschreibung erhält ein solcher Gehweg den Namen der Straße, neben der er verläuft.
  var FOOTISH = /^(footway|path|cycleway|pedestrian|steps|corridor|service|track)$/;
  function inferNames(net) {
    var idx = new GridIndex(25);
    net.edges.forEach(function (e) {
      if (!e.name || FOOTISH.test(e.highway)) return;
      var pa = net.nodeXY.get(e.a), pb = net.nodeXY.get(e.b);
      idx.add([(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2], { e: e, pa: pa, pb: pb });
    });
    net.edges.forEach(function (e) {
      if (e.name || e.crossing) return;
      var pa = net.nodeXY.get(e.a), pb = net.nodeXY.get(e.b);
      var mid = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2];
      var vx = pb[0] - pa[0], vy = pb[1] - pa[1], vl = Math.sqrt(vx * vx + vy * vy) || 1;
      var best = null, bd = 22;
      idx.near(mid, 80).forEach(function (c) {
        var d = distPointSegment(mid, c.item.pa, c.item.pb);
        if (d >= bd) return;
        // nur parallel verlaufende Straßen (Gehweg neben der Straße), nicht kreuzende
        var wx = c.item.pb[0] - c.item.pa[0], wy = c.item.pb[1] - c.item.pa[1], wl = Math.sqrt(wx * wx + wy * wy) || 1;
        if (Math.abs((vx * wx + vy * wy) / (vl * wl)) < 0.7 && e.len > 8) return;
        bd = d; best = c.item.e;
      });
      if (best) { e.name = best.name; e.nameInferred = true; }
    });
  }

  // ---------- Kostenfunktionen ----------
  var PROFILES = {
    kuerzeste: { label: "Kürzeste Route", cost: function (e) { return e.len; } },
    kuehlste: {
      label: "Kühlste Route",
      // Sonne verteuert einen Abschnitt, Schatten macht ihn günstiger, Hotspots sind deutlich teurer.
      cost: function (e) {
        var sun = 1 - e.shade;
        return e.len * (1 + 2.0 * sun + (e.major ? 0.5 * sun : 0) + 4.0 * e.hot);
      }
    }
  };

  // ---------- Komponenten: nur das zusammenhängende Hauptnetz verwenden ----------
  function markLargestComponent(net) {
    var seen = new Map(), best = null, bestSize = 0, comp = 0;
    net.adj.forEach(function (_, start) {
      if (seen.has(start)) return;
      comp++; var stack = [start], size = 0; seen.set(start, comp);
      while (stack.length) {
        var u = stack.pop(); size++;
        net.adj.get(u).forEach(function (e) { var v = e.a === u ? e.b : e.a; if (!seen.has(v)) { seen.set(v, comp); stack.push(v); } });
      }
      if (size > bestSize) { bestSize = size; best = comp; }
    });
    net.mainNodes = [];
    seen.forEach(function (c, id) { if (c === best) net.mainNodes.push(id); });
    net.nodeIdx = new GridIndex(40);
    net.mainNodes.forEach(function (id) { net.nodeIdx.add(net.nodeXY.get(id), id); });
  }

  function nearestNode(net, lat, lon, maxDist) {
    var p = net.proj.toXY(lat, lon);
    var r = 40, best = null, bestD = Infinity;
    while (r <= (maxDist || 2000)) {
      net.nodeIdx.near(p, r).forEach(function (c) { var d = dist(c.xy, p); if (d < bestD) { bestD = d; best = c.item; } });
      if (best !== null) break;
      r *= 2;
    }
    return best === null ? null : { id: best, dist: bestD };
  }

  // ---------- Schritt 4: Route berechnen (Dijkstra mit Binär-Heap) ----------
  function Heap() { this.a = []; }
  Heap.prototype.push = function (k, v) {
    var a = this.a; a.push([k, v]); var i = a.length - 1;
    while (i > 0) { var p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; var t = a[p]; a[p] = a[i]; a[i] = t; i = p; }
  };
  Heap.prototype.pop = function () {
    var a = this.a; if (!a.length) return null; var top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last; var i = 0;
      for (;;) {
        var l = 2 * i + 1, r = l + 1, m = i;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (r < a.length && a[r][0] < a[m][0]) m = r;
        if (m === i) break; var t = a[m]; a[m] = a[i]; a[i] = t; i = m;
      }
    }
    return top;
  };

  function dijkstra(net, from, to, costFn, opts) {
    opts = opts || {};
    var D = new Map(), prev = new Map(), done = new Set();
    var heap = new Heap();
    D.set(from, 0); heap.push(0, from);
    while (true) {
      var top = heap.pop(); if (!top) break;
      var u = top[1]; if (done.has(u)) continue; done.add(u);
      if (u === to) break;
      var du = D.get(u);
      var list = net.adj.get(u) || [];
      for (var k = 0; k < list.length; k++) {
        var e = list[k];
        if (opts.avoidSteps && e.highway === "steps") continue;
        var v = e.a === u ? e.b : e.a;
        var nd = du + costFn(e);
        if (!D.has(v) || nd < D.get(v)) { D.set(v, nd); prev.set(v, e); heap.push(nd, v); }
      }
    }
    if (!done.has(to)) return null;
    var path = [], cur = to;
    while (cur !== from) { var pe = prev.get(cur); path.push(pe); cur = pe.a === cur ? pe.b : pe.a; }
    path.reverse();
    // Knotenfolge für die Darstellung
    var seq = [from]; cur = from;
    path.forEach(function (e) { cur = e.a === cur ? e.b : e.a; seq.push(cur); });
    return { edges: path, nodes: seq };
  }

  // ---------- Auswertung einer Route ----------
  function evaluate(net, route) {
    var len = 0, shadeLen = 0, hotLen = 0, sunnyLen = 0, hot = new Set(), streets = [];
    route.edges.forEach(function (e) {
      len += e.len; shadeLen += e.len * e.shade; hotLen += e.len * e.hot;
      if (e.shade < 0.2) sunnyLen += e.len;
      e.hotIds.forEach(function (h) { hot.add(h); });
      var key = e.crossing ? "#crossing" : (e.name || ("#" + e.highway));
      if (!streets.length || streets[streets.length - 1].key !== key) streets.push({ key: key, name: e.crossing ? "" : e.name, hw: e.crossing ? "crossing" : e.highway, crossing: e.crossing, len: e.len });
      else streets[streets.length - 1].len += e.len;
    });
    var all = streets;
    var announced = turnInstructions(net, route, all);
    return {
      length: len,
      shadeShare: len ? shadeLen / len : 0,
      sunnyLength: sunnyLen,
      hotspots: hot.size,
      hotLength: hotLen,
      minutes: len / 70,               // ca. 70 m/min: ruhiges Gehtempo
      streets: all.filter(function (s) { return s.len >= 15; }),
      instructions: announced
    };
  }

  // Abbiegehinweise: Richtungsänderung beim Wechsel auf einen neuen Straßenabschnitt
  function turnInstructions(net, route, groups) {
    var pts = route.nodes.map(function (id) { return net.nodeXY.get(id); });
    var cum = [0];
    for (var i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
    var total = cum[cum.length - 1];
    function pointAt(d) {
      d = Math.max(0, Math.min(total, d));
      for (var k = 1; k < cum.length; k++) if (cum[k] >= d) {
        var seg = cum[k] - cum[k - 1], f = seg ? (d - cum[k - 1]) / seg : 0;
        return [pts[k - 1][0] + f * (pts[k][0] - pts[k - 1][0]), pts[k - 1][1] + f * (pts[k][1] - pts[k - 1][1])];
      }
      return pts[pts.length - 1];
    }
    function vec(d0, d1) { var a = pointAt(d0), b = pointAt(d1); return [b[0] - a[0], b[1] - a[1]]; }
    var out = [], pos = 0, carry = 0;
    groups.forEach(function (g, idx) {
      var start = pos; pos += g.len;
      // Querungen und kurze Stücke nicht ansagen, sondern dem vorherigen Abschnitt zurechnen
      if ((g.len < 25 || g.crossing) && idx < groups.length - 1) { if (out.length) out[out.length - 1].len += g.len; else carry += g.len; return; }
      // Richtung beim Verlassen des letzten angesagten Abschnitts (vor eingeschobenen Querungen)
      var turn = "start";
      if (out.length) {
        var end = out[out.length - 1].ownEnd;
        var vin = vec(end - 20, end), vout = vec(start, start + 20);
        var ang = Math.atan2(vin[0] * vout[1] - vin[1] * vout[0], vin[0] * vout[0] + vin[1] * vout[1]) * 180 / Math.PI;
        var aa = Math.abs(ang);
        turn = aa < 30 ? "straight" : aa < 60 ? (ang > 0 ? "slightLeft" : "slightRight") : aa < 150 ? (ang > 0 ? "left" : "right") : "uturn";
      }
      var prev = out[out.length - 1];
      if (prev && prev.key === g.key) { prev.len += g.len; prev.ownEnd = pos; return; }   // gleiche Straße (z. B. nach Querung): zusammenfassen
      out.push({ turn: turn, key: g.key, name: g.name, hw: g.hw, len: g.len + carry, ownEnd: pos });
      carry = 0;
    });
    return out;
  }

  function routeLatLngs(net, route) {
    return route.nodes.map(function (id) { return net.nodesLL.get(id); });
  }

  // Ruhepunkte entlang einer Route (Bänke, Trinkbrunnen, Parks)
  function restPoints(net, route, radius) {
    radius = radius || 30;
    var pts = route.nodes.map(function (id) { return net.nodeXY.get(id); });
    return net.pois.filter(function (p) {
      var t = p.tags;
      if (!(t.amenity === "bench" || t.amenity === "drinking_water" || t.leisure === "park")) return false;
      var xy = net.proj.toXY(p.lat, p.lon);
      var r = p.isArea ? radius * 3 : radius;
      for (var i = 0; i + 1 < pts.length; i++) if (distPointSegment(xy, pts[i], pts[i + 1]) <= r) return true;
      return false;
    });
  }

  var api = {
    buildNetwork: buildNetwork, nearestNode: nearestNode, dijkstra: dijkstra, evaluate: evaluate,
    routeLatLngs: routeLatLngs, restPoints: restPoints, PROFILES: PROFILES, makeProjection: makeProjection,
    util: { GridIndex: GridIndex, dist: dist, distPointSegment: distPointSegment, pointInPolygon: pointInPolygon }
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SWRouter = api;
})(this);
