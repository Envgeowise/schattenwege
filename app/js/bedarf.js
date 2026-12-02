/*
 * Schattenwege – Maßnahmenbedarf
 *
 * Findet im Schillerkiez die Orte, an denen Klimaanpassungsmaßnahmen am dringendsten gebraucht werden,
 * und ordnet jedem Ort eine passende Maßnahme zu:
 *
 *   trees     Straßenbäume            – lange, sonnige Straßenabschnitte ohne Baumschatten
 *   park      Klimapark / Ruhepunkt   – Bereiche, in denen kein schattiger Ruheort in Gehweite liegt
 *   unseal    Entsiegelung, Urban Forest, Mischpflanzung – versiegelte Parkplätze und Plätze ohne Bäume
 *   roof      Dach- und Fassadenbegrünung – große Gebäude in baumarmem Umfeld
 *   water     Trinkbrunnen            – Orte empfindlicher Gruppen ohne Trinkwasser in der Nähe
 *
 * Priorität = Hitzebelastung × Betroffenheit (Nähe zu Kitas, Schulen, Spielplätzen, Pflegeeinrichtungen,
 * Arztpraxen, Apotheken) × Lage an einem Hitze-Hotspot aus der eigenen Untersuchung.
 */
(function (root) {
  "use strict";

  var THRESH = {
    sunnyShade: 0.3,        // Abschnitt gilt als sonnig, wenn weniger als 30 % beschattet
    minRun: 40,             // m: kürzester sonniger Straßenabschnitt, der gemeldet wird
    restGap: 250,           // m: weiter als diese Entfernung zum nächsten schattigen Ruheort = Versorgungslücke
    cell: 50,               // m: Rastergröße für die Lückenanalyse
    sealedMinArea: 300,     // m²: kleinste versiegelte Fläche
    sealedTreeDensity: 150, // m² je Baum: darüber gilt eine Fläche als baumarm
    roofMinArea: 400,       // m²: Mindestgrundfläche für Dach-/Fassadenbegrünung
    roofTreeRadius: 30,     // m
    roofMaxTrees: 2,
    waterGap: 400,          // m: Entfernung zum nächsten Trinkbrunnen
    vulnRadius: 200,        // m: Einzugsbereich empfindlicher Orte
    hotRadius: 50           // m: Nähe zu einem eigenen Hitze-Hotspot
  };

  // Empfindliche Orte und ihr Gewicht
  function vulnWeight(tags) {
    var a = tags.amenity, l = tags.leisure, s = tags.social_facility;
    if (a === "social_facility" || a === "nursing_home" || s === "nursing_home" || s === "assisted_living") return { w: 1.5, k: "senior" };
    if (a === "kindergarten" || a === "childcare") return { w: 1.2, k: "kita" };
    if (a === "school") return { w: 1.0, k: "school" };
    if (l === "playground") return { w: 1.0, k: "playground" };
    if (a === "hospital" || a === "clinic" || a === "doctors") return { w: 0.8, k: "health" };
    if (a === "pharmacy") return { w: 0.6, k: "health" };
    return null;
  }

  function area(ring) {
    var s = 0;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) s += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
    return Math.abs(s / 2);
  }
  function centroid(ring) {
    var x = 0, y = 0; ring.forEach(function (p) { x += p[0]; y += p[1]; }); return [x / ring.length, y / ring.length];
  }

  /**
   * osm: Overpass-Antwort, net: Ergebnis von SWRouter.buildNetwork, R: SWRouter
   * Rückgabe: { sites: [...], counts: {...}, thresholds }
   */
  function analyze(osm, net, R, options) {
    options = options || {};
    var U = R.util, proj = net.proj;
    var toXY = function (ll) { return proj.toXY(ll[0], ll[1]); };
    var toLL = function (xy) { return proj.toLatLon(xy[0], xy[1]); };

    // ---------- Grundlagen aus OSM ----------
    var vuln = new U.GridIndex(100), vulnCount = 0;
    var water = new U.GridIndex(100), shadeRest = new U.GridIndex(60);
    var buildings = [], sealed = [];
    (osm.elements || []).forEach(function (e) {
      var t = e.tags; if (!t) return;
      var ll = e.type === "node" ? [e.lat, e.lon] : e.center ? [e.center.lat, e.center.lon] : null;
      var vw = vulnWeight(t);
      if (vw && ll) { vuln.add(toXY(ll), { w: vw.w, k: vw.k, name: t.name || "" }); vulnCount++; }
      if (t.amenity === "drinking_water" && ll) water.add(toXY(ll), 1);
      if (e.type === "way" && e.geometry && e.geometry.length > 2) {
        var ring = e.geometry.map(function (g) { return proj.toXY(g.lat, g.lon); });
        if (t.building) buildings.push({ ring: ring, area: area(ring), c: centroid(ring), levels: +t["building:levels"] || 0 });
        else if ((t.amenity === "parking" && !/grass|grass_paver|unpaved|ground/.test(t.surface || "") && t.parking !== "underground" && t.parking !== "multi-storey")
                 || t.place === "square" || (t.highway === "pedestrian" && t.area === "yes")) {
          sealed.push({ ring: ring, area: area(ring), c: centroid(ring), kind: t.amenity === "parking" ? "parking" : "square", name: t.name || "" });
        }
        if (t.leisure === "park" || t.natural === "wood" || t.landuse === "forest") {
          // schattiger Ruheort: Parks/Wälder (Ränder und Mitte)
          var c = centroid(ring); shadeRest.add(c, 1);
          ring.forEach(function (p, i) { if (i % 3 === 0) shadeRest.add(p, 1); });
        }
      }
    });
    // Bänke unter Bäumen zählen als schattiger Ruheort
    net.pois.forEach(function (p) {
      if (p.tags.amenity !== "bench") return;
      var xy = proj.toXY(p.lat, p.lon);
      if (net.treeIdx.near(xy, 10).length) shadeRest.add(xy, 1);
    });

    // eigene Hotspots
    var hot = new U.GridIndex(60);
    if (options.hotspots && options.hotspots.features) {
      options.hotspots.features.forEach(function (f) {
        var g = f.geometry; if (!g) return;
        if (g.type === "Point") hot.add(proj.toXY(g.coordinates[1], g.coordinates[0]), f.properties && f.properties.name || "");
        else if (g.type === "Polygon") hot.add(centroid(g.coordinates[0].map(function (c) { return proj.toXY(c[1], c[0]); })), f.properties && f.properties.name || "");
      });
    }

    function vulnAt(p) {
      var s = 0, kinds = {};
      vuln.near(p, THRESH.vulnRadius).forEach(function (v) {
        s += v.item.w * (1 - U.dist(v.xy, p) / THRESH.vulnRadius);
        kinds[v.item.k] = (kinds[v.item.k] || 0) + 1;
      });
      return { score: s, kinds: kinds };
    }
    function hotAt(p) { return hot.near(p, THRESH.hotRadius).length > 0; }
    function nearestDist(idx, p, maxR) {
      var r = 50, best = Infinity;
      while (r <= maxR * 2) {
        idx.near(p, r).forEach(function (c) { var d = U.dist(c.xy, p); if (d < best) best = d; });
        if (best < Infinity) break; r *= 2;
      }
      return best;
    }
    // Straßenname in der Nähe (für die Beschriftung)
    var named = new U.GridIndex(40);
    net.edges.forEach(function (e) {
      if (!e.name || e.nameInferred) return;
      var pa = net.nodeXY.get(e.a), pb = net.nodeXY.get(e.b);
      named.add([(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2], { e: e, pa: pa, pb: pb });
    });
    function streetNear(p) {
      var best = "", bd = 80;
      named.near(p, 120).forEach(function (c) { var d = U.distPointSegment(p, c.item.pa, c.item.pb); if (d < bd) { bd = d; best = c.item.e.name; } });
      return best;
    }
    function reasonsFor(p, base, linePts) {
      var r = base.slice(), v = vulnAt(p);
      if (linePts) linePts.forEach(function (q, i) {   // bei Straßen: Betroffenheit entlang der ganzen Strecke
        if (i % 4) return; var w = vulnAt(q); if (w.score > v.score) v = w;
      });
      Object.keys(v.kinds).forEach(function (k) { r.push({ key: "why.near." + k, n: v.kinds[k] }); });
      var h = linePts ? linePts.some(hotAt) : hotAt(p); if (h) r.push({ key: "why.hotspot" });
      return { reasons: r, vuln: v.score, hot: h };
    }

    function densify(pts, step) {
      var out = [pts[0]];
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(U.dist(a, b) / step));
        for (var k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
      }
      return out;
    }

    var sites = [];

    // ---------- 1. Straßenbäume: sonnige Straßenabschnitte ----------
    var ROAD = /^(residential|living_street|unclassified|tertiary|tertiary_link|secondary|secondary_link|primary|primary_link|pedestrian)$/;
    var run = null;
    function closeRun() {
      if (run && run.len >= THRESH.minRun) {
        var mid = run.pts[Math.floor(run.pts.length / 2)];
        var ctx = reasonsFor(mid, [{ key: "why.sunny", m: Math.round(run.sunLen), pct: Math.round(run.shade / run.len * 100) }], densify(run.pts, 20));
        sites.push({
          type: "trees", geom: "line", coords: run.pts.map(toLL), at: toLL(mid), name: run.name,
          raw: (run.sunLen / 100) * (1 + ctx.vuln) * (ctx.hot ? 2 : 1) * (run.major ? 1.3 : 1),
          metrics: { len: run.len, shade: run.shade / run.len }, reasons: ctx.reasons
        });
      }
      run = null;
    }
    net.edges.forEach(function (e) {
      var sunny = ROAD.test(e.highway) && e.shade < THRESH.sunnyShade;
      if (!sunny || (run && (run.way !== e.wayId || run.lastNode !== e.a))) closeRun();
      if (!sunny) return;
      var pa = net.nodeXY.get(e.a), pb = net.nodeXY.get(e.b);
      if (!run) run = { way: e.wayId, name: e.name, pts: [pa], len: 0, shade: 0, sunLen: 0, major: /primary|secondary|tertiary/.test(e.highway) };
      run.pts.push(pb); run.len += e.len; run.shade += e.len * e.shade; run.sunLen += e.len * (1 - e.shade); run.lastNode = e.b;
    });
    closeRun();

    // ---------- 2. Klimapark / schattiger Ruhepunkt: Versorgungslücken ----------
    var xs = [], ys = [];
    net.mainNodes.forEach(function (id) { var p = net.nodeXY.get(id); xs.push(p[0]); ys.push(p[1]); });
    if (xs.length) {
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
      var C = THRESH.cell, gap = new Map();
      var bIdx = new U.GridIndex(60); buildings.forEach(function (b) { bIdx.add(b.c, b); });
      for (var gx = x0; gx <= x1; gx += C) for (var gy = y0; gy <= y1; gy += C) {
        var p = [gx + C / 2, gy + C / 2];
        if (!net.nodeIdx.near(p, 40).length) continue;               // nur am Wegenetz
        if (buildings.length && !bIdx.near(p, 120).length) continue;    // nur bewohnte Bereiche
        var d = nearestDist(shadeRest, p, THRESH.restGap);
        if (d > THRESH.restGap) gap.set(Math.round(gx / C) + ":" + Math.round(gy / C), { p: p, d: d });
      }
      // benachbarte Lückenzellen zu Bereichen zusammenfassen
      var seen = new Set();
      gap.forEach(function (cell, key) {
        if (seen.has(key)) return;
        var stack = [key], cells = []; seen.add(key);
        while (stack.length) {
          var k = stack.pop(), c = gap.get(k); cells.push(c);
          var ij = k.split(":").map(Number);
          [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (o) {
            var nk = (ij[0] + o[0]) + ":" + (ij[1] + o[1]);
            if (gap.has(nk) && !seen.has(nk)) { seen.add(nk); stack.push(nk); }
          });
        }
        if (cells.length < 2) return;
        var cxy = centroid(cells.map(function (c) { return c.p; }));
        var maxD = Math.max.apply(null, cells.map(function (c) { return c.d; }));
        var ctx = reasonsFor(cxy, [{ key: "why.norest", m: Math.round(maxD) }]);
        sites.push({
          type: "park", geom: "cells", cells: cells.map(function (c) { return toLL([c.p[0] - C / 2, c.p[1] - C / 2]).concat(toLL([c.p[0] + C / 2, c.p[1] + C / 2])); }),
          at: toLL(cxy), name: streetNear(cxy),
          raw: (cells.length * C * C / 10000) * (1 + ctx.vuln) * (ctx.hot ? 2 : 1),
          metrics: { area: cells.length * C * C, dist: maxD }, reasons: ctx.reasons
        });
      });
    }

    // ---------- 3. Entsiegelung, Urban Forest, Mischpflanzung ----------
    sealed.forEach(function (s) {
      if (s.area < THRESH.sealedMinArea) return;
      var trees = 0;
      net.treeIdx.near(s.c, Math.sqrt(s.area) + 20).forEach(function (t) { if (U.pointInPolygon(t.xy, s.ring)) trees++; });
      if (trees > 0 && s.area / trees < THRESH.sealedTreeDensity) return;
      var ctx = reasonsFor(s.c, [{ key: s.kind === "parking" ? "why.parking" : "why.square", a: Math.round(s.area), n: trees }]);
      sites.push({
        type: "unseal", geom: "polygon", coords: s.ring.map(toLL), at: toLL(s.c), name: s.name || streetNear(s.c),
        raw: (s.area / 1000) * (1 + ctx.vuln) * (ctx.hot ? 2 : 1),
        metrics: { area: s.area, trees: trees }, reasons: ctx.reasons
      });
    });

    // ---------- 4. Dach- und Fassadenbegrünung ----------
    buildings.forEach(function (bd) {
      if (bd.area < THRESH.roofMinArea) return;
      var trees = net.treeIdx.near(bd.c, THRESH.roofTreeRadius + Math.sqrt(bd.area) / 2).length;
      if (trees > THRESH.roofMaxTrees) return;
      var ctx = reasonsFor(bd.c, [{ key: "why.roof", a: Math.round(bd.area), n: trees }]);
      sites.push({
        type: "roof", geom: "polygon", coords: bd.ring.map(toLL), at: toLL(bd.c), name: streetNear(bd.c),
        raw: (bd.area / 1000) * (1 + ctx.vuln) * (ctx.hot ? 2 : 1),
        metrics: { area: bd.area, trees: trees }, reasons: ctx.reasons
      });
    });

    // ---------- 5. Trinkbrunnen ----------
    var waterSites = [];
    vuln.map.forEach(function (arr) {
      arr.forEach(function (v) {
        if (v.item.w < 1) return;   // Kitas, Schulen, Spielplätze, Pflegeeinrichtungen
        var d = nearestDist(water, v.xy, THRESH.waterGap);
        if (d <= THRESH.waterGap) return;
        var near = waterSites.filter(function (w) { return U.dist(w.xy, v.xy) < 150; })[0];
        if (near) { near.n++; return; }
        waterSites.push({ xy: v.xy, n: 1, d: d, label: v.item.name });
      });
    });
    waterSites.forEach(function (w) {
      var ctx = reasonsFor(w.xy, [{ key: "why.nowater", m: isFinite(w.d) ? Math.round(w.d) : null }]);
      sites.push({
        type: "water", geom: "point", at: toLL(w.xy), name: w.label || streetNear(w.xy),
        raw: (1 + ctx.vuln) * (ctx.hot ? 2 : 1), metrics: { dist: w.d }, reasons: ctx.reasons
      });
    });

    // ---------- Priorität: je Maßnahme auf 0–100 normiert, dann gemeinsam sortiert ----------
    var counts = {};
    ["trees", "park", "unseal", "roof", "water"].forEach(function (ty) {
      var list = sites.filter(function (s) { return s.type === ty; });
      counts[ty] = list.length;
      var max = Math.max.apply(null, list.map(function (s) { return s.raw; }).concat([1e-9]));
      list.forEach(function (s) { s.score = Math.round(100 * s.raw / max); });
    });
    sites.sort(function (a, b) { return b.score - a.score || b.raw - a.raw; });
    sites.forEach(function (s, i) { s.id = i; s.level = s.score >= 66 ? "high" : s.score >= 33 ? "mid" : "low"; });
    return { sites: sites, counts: counts, thresholds: THRESH, vulnerablePlaces: vulnCount, hotspots: hot.map.size > 0 };
  }

  // Export als GeoJSON (z. B. für QGIS)
  function toGeoJSON(result, label) {
    return {
      type: "FeatureCollection",
      features: result.sites.map(function (s) {
        var g;
        if (s.geom === "line") g = { type: "LineString", coordinates: s.coords.map(function (c) { return [c[1], c[0]]; }) };
        else if (s.geom === "polygon") { var ring = s.coords.map(function (c) { return [c[1], c[0]]; }); ring.push(ring[0]); g = { type: "Polygon", coordinates: [ring] }; }
        else if (s.geom === "cells") g = { type: "MultiPolygon", coordinates: s.cells.map(function (c) { return [[[c[1], c[0]], [c[3], c[0]], [c[3], c[2]], [c[1], c[2]], [c[1], c[0]]]]; }) };
        else g = { type: "Point", coordinates: [s.at[1], s.at[0]] };
        return { type: "Feature", geometry: g, properties: { massnahme: s.type, bezeichnung: label ? label(s) : s.type, ort: s.name, prioritaet: s.score, stufe: s.level, kennwerte: s.metrics } };
      })
    };
  }

  var api = { analyze: analyze, toGeoJSON: toGeoJSON, THRESH: THRESH };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SWBedarf = api;
})(this);
