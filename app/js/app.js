/* Schattenwege – Oberfläche: Karte, Start und Ziel, Auswertung, Sprachausgabe, Mehrsprachigkeit */
(function () {
  "use strict";
  var R = window.SWRouter;
  var I = window.SWI18N;
  var t = I.t;

  // Gebiete: Start im Pilotgebiet Schillerkiez, danach jeder Ort weltweit (OpenStreetMap)
  // Ausschnitt umfasst die Abgrenzung des Pilotgebiets (52,472–52,482 N, 13,408–13,424 O) mit Rand für Wege und Ziele
  var SCHILLERKIEZ = { s: 52.4655, w: 13.4040, n: 52.4850, e: 13.4360, label: "Schillerkiez", home: true };
  var CENTER = [52.4755, 13.4240];
  var HALF_M = 1000;          // halbe Kantenlänge eines geladenen Gebiets (2 × 2 km)
  var OVERPASS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter"
  ];
  function buildQuery(A) {
    var b = A.s + "," + A.w + "," + A.n + "," + A.e;
    return "[out:json][timeout:120];" +
      "way[\"highway\"](" + b + ");out body;>;out skel qt;" +
      "node[\"natural\"=\"tree\"](" + b + ");out body qt;" +
      "(way[\"natural\"=\"wood\"](" + b + ");way[\"landuse\"=\"forest\"](" + b + ");way[\"leisure\"=\"park\"][\"name\"](" + b + "););out geom qt;" +
      "(node[\"amenity\"~\"^(pharmacy|bench|drinking_water|doctors)$\"](" + b + ");node[\"shop\"~\"^(supermarket|convenience|bakery|chemist)$\"](" + b + "););out body qt;" +
      // für den Maßnahmenbedarf: Gebäude, versiegelte Flächen, empfindliche Orte
      "(way[\"building\"](" + b + ");way[\"amenity\"=\"parking\"](" + b + ");way[\"place\"=\"square\"](" + b + "););out geom qt;" +
      "(nwr[\"amenity\"~\"^(kindergarten|childcare|school|social_facility|nursing_home|hospital|clinic)$\"](" + b + ");nwr[\"leisure\"=\"playground\"](" + b + "););out center qt;";
  }
  // Gebiet um einen Punkt; auf ein Raster gerundet, damit gleiche Gebiete aus dem Offline-Speicher kommen
  function areaAround(lat, lon, label) {
    var dLat = HALF_M / 111195, dLon = HALF_M / (111195 * Math.cos(lat * Math.PI / 180));
    var r = function (v) { return Math.round(v * 400) / 400; };
    lat = r(lat); lon = r(lon);
    return { s: +(lat - dLat).toFixed(4), w: +(lon - dLon).toFixed(4), n: +(lat + dLat).toFixed(4), e: +(lon + dLon).toFixed(4), label: label };
  }
  function validLL(lat, lon) { return isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 85 && Math.abs(lon) <= 180; }

  var $ = function (id) { return document.getElementById(id); };

  // Ein Punkt ist { ll:[lat,lon], kind:'gps'|'example'|'map'|'dest', idx, acc }
  var state = { area: SCHILLERKIEZ, osm: null, hot: null, trees: null, net: null, start: null, goal: null, routes: null, heat: false, tapTarget: "goal", destList: [], statusKey: null, statusParams: null,
    mode: "route", need: null, needFilter: { trees: true, park: true, unseal: true, roof: true, water: true }, needSel: null };

  // ---------- Karte ----------
  var map = L.map("map", { zoomControl: true, preferCanvas: true }).setView(CENTER, 16);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);
  var heatLayer = L.layerGroup();
  var routeLayer = L.layerGroup().addTo(map);
  var restLayer = L.layerGroup().addTo(map);
  var hotspotLayer = L.layerGroup().addTo(map);
  var pilotLayer = L.layerGroup().addTo(map);
  var planLayer = L.layerGroup();
  var planRouteLayer = L.layerGroup();

  function pinIcon(cls) { return L.divIcon({ className: "", html: '<div class="pin ' + cls + '"></div>', iconSize: [22, 22], iconAnchor: [11, 11] }); }
  var startMarker = L.marker(CENTER, { icon: pinIcon("start"), draggable: true, keyboard: true, zIndexOffset: 1000 });
  var goalMarker = L.marker(CENTER, { icon: pinIcon("goal"), draggable: true, keyboard: true, zIndexOffset: 1000 });

  // ---------- Status (übersetzbar) ----------
  function setStatus(key, params, isError) {
    state.statusKey = key; state.statusParams = params; state.statusError = !!isError;
    renderStatus();
  }
  function renderStatus() {
    var el = $("status");
    if (!state.statusKey) { el.hidden = true; el.textContent = ""; return; }
    el.textContent = t(state.statusKey, state.statusParams); el.classList.toggle("error", state.statusError); el.hidden = false;
  }

  // ---------- Daten laden ----------
  function fetchJSON(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  }
  function loadOSM(A) {
    var q = "?data=" + encodeURIComponent(buildQuery(A)), i = 0;
    function next() {
      if (i >= OVERPASS.length) return Promise.reject(new Error("OpenStreetMap"));
      return fetchJSON(OVERPASS[i++] + q).catch(function () { return next(); });
    }
    return next();
  }
  function loadOptional(url) {
    return fetch(url).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }

  // ---------- Orte ----------
  function exampleStart(net) {
    var best = null;
    net.edges.forEach(function (e) {
      if (e.name !== "Schillerpromenade") return;
      [e.a, e.b].forEach(function (id) { var ll = net.nodesLL.get(id); if (!best || ll[0] > best[0]) best = ll; });
    });
    if (best) return best;
    var A = state.area; return [(A.s + A.n) / 2, (A.w + A.e) / 2];   // sonst Mitte des Gebiets
  }

  var TYPEKEY = { pharmacy: "pharmacy", doctors: "doctors", supermarket: "supermarket", convenience: "convenience", bakery: "bakery", chemist: "chemist", park: "park" };
  function destinations(net) {
    var list = net.pois.filter(function (p) {
      var tg = p.tags;
      return (tg.amenity === "pharmacy" || tg.amenity === "doctors" || tg.shop || tg.leisure === "park") && tg.name;
    }).map(function (p) {
      var tg = p.tags, ty = TYPEKEY[tg.amenity] || TYPEKEY[tg.shop] || TYPEKEY[tg.leisure] || "place";
      return { lat: p.lat, lon: p.lon, label: tg.name, type: ty, rank: ty === "pharmacy" ? 0 : ty === "park" ? 2 : 1 };
    });
    list.sort(function (a, b) { return a.rank - b.rank || a.type.localeCompare(b.type) || a.label.localeCompare(b.label, "de"); });
    return list;
  }

  // nächstgelegenes Ziel eines Typs, mindestens minM Meter Luftlinie entfernt
  function nearestDest(list, ll, type, minM) {
    var best = null, bd = Infinity;
    list.forEach(function (d, i) {
      if (type && d.type !== type) return;
      var dm = Math.sqrt(Math.pow((d.lat - ll[0]) * 111195, 2) + Math.pow((d.lon - ll[1]) * 67700, 2));
      if (minM && dm < minM) return;
      if (dm < bd) { bd = dm; best = i; }
    });
    return best;
  }

  function inArea(lat, lon) { var A = state.area; return lat >= A.s && lat <= A.n && lon >= A.w && lon <= A.e; }
  function hasExample() { return state.net && state.net.edges.some(function (e) { return e.name === "Schillerpromenade" && !e.nameInferred; }); }

  function pointLabel(p) {
    if (!p) return "";
    if (p.kind === "gps") return p.acc ? t("label.gpsAcc", { n: Math.round(p.acc) }) : t("label.gps");
    if (p.kind === "example") return hasExample() ? t("opt.example") : t("opt.center");
    if (p.kind === "map") return t("opt.map");
    if (p.kind === "site") return p.label || t("need.unnamed");
    return state.destList[p.idx] ? state.destList[p.idx].label : "";
  }

  // ---------- Auswahllisten für Start und Ziel ----------
  function fillSelect(sel, which) {
    sel.innerHTML = "";
    var own = document.createElement("optgroup"); own.label = t("opt.group.own");
    [["gps", t("opt.gps")], ["example", hasExample() ? t("opt.example") : t("opt.center")], ["map", t("opt.map")]].forEach(function (o) {
      if (which === "goal" && o[0] !== "map") return;   // GPS und Beispielstart sind nur als Start sinnvoll
      var op = document.createElement("option"); op.value = o[0]; op.textContent = o[1]; own.appendChild(op);
    });
    sel.appendChild(own);
    var groups = {};
    state.destList.forEach(function (d, i) {
      if (!groups[d.type]) { groups[d.type] = document.createElement("optgroup"); groups[d.type].label = t("type." + d.type); sel.appendChild(groups[d.type]); }
      var o = document.createElement("option"); o.value = "d" + i; o.textContent = d.label; groups[d.type].appendChild(o);
    });
  }
  function selectValue(p) { return !p ? "" : p.kind === "dest" ? "d" + p.idx : p.kind; }
  function syncSelects() {
    var s = $("startSelect"), g = $("goalSelect");
    s.value = selectValue(state.start);
    // Nach einem Tausch kann GPS oder Beispielstart als Ziel vorkommen: dann „Punkt auf der Karte“ anzeigen
    g.value = selectValue(state.goal); if (g.selectedIndex < 0) g.value = "map";
  }

  function fromSelect(value, which) {
    if (value === "gps") { useGPS(); return; }
    if (value === "example") { setPoint(which, { ll: exampleStart(state.net), kind: "example" }); return; }
    if (value === "map") { setTap(which); return; }   // der nächste Tipp auf die Karte setzt diesen Punkt
    if (value.charAt(0) === "d") {
      var i = +value.slice(1), d = state.destList[i];
      setPoint(which, { ll: [d.lat, d.lon], kind: "dest", idx: i });
    }
  }

  function setPoint(which, p) {
    state[which] = p;
    syncSelects();
    compute();
  }

  function setTap(which) {
    state.tapTarget = which;
    $("tapStart").setAttribute("aria-pressed", which === "start" ? "true" : "false");
    $("tapGoal").setAttribute("aria-pressed", which === "goal" ? "true" : "false");
  }

  // ---------- Standort ----------
  function useGPS() {
    if (!navigator.geolocation) { setStatus("st.gpsNo", null, true); syncSelects(); return; }
    setStatus("st.gpsWait");
    navigator.geolocation.getCurrentPosition(function (pos) {
      var la = pos.coords.latitude, lo = pos.coords.longitude;
      if (!inArea(la, lo)) {
        // Umgebung des Standorts laden (überall auf der Welt), dann den Standort als Start setzen
        loadArea(areaAround(la, lo, t("area.gps")), { start: { ll: [la, lo], kind: "gps", acc: pos.coords.accuracy } });
        return;
      }
      setStatus(null);
      setPoint("start", { ll: [la, lo], kind: "gps", acc: pos.coords.accuracy });
    }, function () {
      setStatus("st.gpsFail", null, true); syncSelects();
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  }

  // ---------- Berechnen ----------
  // geschütztes Leerzeichen, damit Zahl und Einheit nicht getrennt werden
  function fmtM(m) { return m >= 1000 ? I.fmt(m / 1000, 2) + "\u00a0km" : I.fmt(Math.round(m)) + "\u00a0m"; }
  function fmtPct(x) { return I.fmt(Math.round(x * 100)) + "\u00a0%"; }
  function wayName(s) {
    if (s.name) return s.name;
    var k = "way." + s.hw, v = t(k);
    return v === k ? t("way.other") : v;
  }

  function compute() {
    var net = state.net; if (!net || !state.start || !state.goal) { draw(); return; }
    var s = R.nearestNode(net, state.start.ll[0], state.start.ll[1]);
    var g = R.nearestNode(net, state.goal.ll[0], state.goal.ll[1]);
    if (!s || !g) { setStatus("st.far", null, true); state.routes = null; draw(); report(); return; }
    var opts = { avoidSteps: $("avoidSteps").checked };
    var short = R.dijkstra(net, s.id, g.id, R.PROFILES.kuerzeste.cost, opts);
    var cool = R.dijkstra(net, s.id, g.id, R.PROFILES.kuehlste.cost, opts);
    if (!short || !cool) { setStatus("st.noroute", null, true); state.routes = null; draw(); report(); return; }
    if (state.statusKey && state.statusKey !== "st.gpsOutside") setStatus(null);
    state.routes = { short: short, cool: cool, evS: R.evaluate(net, short), evC: R.evaluate(net, cool), rest: R.restPoints(net, cool) };
    // Szenario „nach Umsetzung“: gleiches Wegenetz, zusätzlich geplante Bäume und Waldflächen als Schatten
    var NP = state.netPlan;
    if (NP) {
      var ps = R.nearestNode(NP, state.start.ll[0], state.start.ll[1]), pg = R.nearestNode(NP, state.goal.ll[0], state.goal.ll[1]);
      var pc = ps && pg ? R.dijkstra(NP, ps.id, pg.id, R.PROFILES.kuehlste.cost, opts) : null;
      if (pc) { state.routes.plan = pc; state.routes.evP = R.evaluate(NP, pc); }
    }
    logRun();
    draw(true); report();
  }

  function draw(fit) {
    routeLayer.clearLayers(); restLayer.clearLayers(); planRouteLayer.clearLayers();
    var net = state.net, r = state.routes;
    if (r && r.plan) {
      L.polyline(R.routeLatLngs(state.netPlan, r.plan), { color: "#00897b", weight: 4, opacity: 0.95, dashArray: "8 7" })
        .bindTooltip(function () { return t("lg.planRoute"); }).addTo(planRouteLayer);
    }
    if (r) {
      var sLL = R.routeLatLngs(net, r.short), cLL = R.routeLatLngs(net, r.cool);
      L.polyline(sLL, { color: "#6b6b6b", weight: 5, opacity: 0.85, dashArray: "2 9", lineCap: "round" }).bindTooltip(t("lg.short")).addTo(routeLayer);
      L.polyline(cLL, { color: "#ffffff", weight: 9, opacity: 0.9 }).addTo(routeLayer);
      L.polyline(cLL, { color: "#2f7a3d", weight: 6, opacity: 1 }).bindTooltip(t("lg.cool")).addTo(routeLayer);
      r.rest.forEach(function (p) {
        var tg = p.tags, lbl = tg.amenity === "bench" ? t("rest.bench") : tg.amenity === "drinking_water" ? t("rest.water") : (tg.name || t("rest.park"));
        L.circleMarker([p.lat, p.lon], { radius: 6, color: "#fff", weight: 2, fillColor: tg.amenity === "drinking_water" ? "#2f6fa0" : "#8a9a4e", fillOpacity: 1 })
          .bindTooltip(t("tt.rest", { x: lbl })).addTo(restLayer);
      });
      if (fit && state.mode === "route") map.fitBounds(L.latLngBounds(sLL.concat(cLL)).pad(0.15), { maxZoom: 18 });
    }
    if (state.mode !== "route") return;   // im Bedarfsmodus keine Start-/Zielmarkierung
    if (state.start) { startMarker.setLatLng(state.start.ll).bindTooltip(t("tt.start", { x: pointLabel(state.start) })); if (!map.hasLayer(startMarker)) startMarker.addTo(map); }
    if (state.goal) { goalMarker.setLatLng(state.goal.ll).bindTooltip(t("tt.goal", { x: pointLabel(state.goal) })); if (!map.hasLayer(goalMarker)) goalMarker.addTo(map); }
  }

  function report() {
    var r = state.routes;
    if (!r) { $("resultCard").hidden = true; $("stepsCard").hidden = true; return; }
    var S = r.evS, C = r.evC, P = r.evP, hasHot = state.net.hotspotCount > 0;
    var mins = function (ev) { return t("unit.min", { n: I.fmt(Math.max(1, Math.round(ev.minutes))) }); };
    var rows = [
      [t("row.len"), fmtM(S.length), fmtM(C.length)].concat(P ? [fmtM(P.length)] : []),
      [t("row.time"), mins(S), mins(C)].concat(P ? [mins(P)] : []),
      [t("row.shade"), fmtPct(S.shadeShare), fmtPct(C.shadeShare)].concat(P ? [fmtPct(P.shadeShare)] : []),
      (hasHot ? [t("row.hot"), I.fmt(S.hotspots), I.fmt(C.hotspots)] : [t("row.sunny"), fmtM(S.sunnyLength), fmtM(C.sunnyLength)])
        .concat(P ? [hasHot ? I.fmt(P.hotspots) : fmtM(P.sunnyLength)] : [])
    ];
    var hd = $("evalHead"); hd.innerHTML = "";
    ["", t("col.short"), t("col.cool")].concat(P ? [t("col.plan")] : []).forEach(function (c, i) {
      var th = document.createElement("th"); if (i) th.scope = "col"; th.textContent = c; if (i === 3) th.className = "plan"; hd.appendChild(th);
    });
    var tb = $("evalBody"); tb.innerHTML = "";
    rows.forEach(function (row) {
      var tr = document.createElement("tr");
      row.forEach(function (c, i) { var td = document.createElement(i ? "td" : "th"); if (!i) td.scope = "row"; td.textContent = c; tr.appendChild(td); });
      tb.appendChild(tr);
    });
    var detour = C.length - S.length, gain = C.shadeShare - S.shadeShare;
    var a = fmtPct(S.shadeShare), bb = fmtPct(C.shadeShare);
    $("evalSummary").textContent = detour < 5
      ? (gain > 0.05 ? t("sum.sameShade", { a: a, b: bb }) : t("sum.same"))
      : t("sum.detour", { d: fmtM(detour), m: I.fmt(Math.round(detour / 70)), a: a, b: bb });
    $("planInfo").hidden = !P;
    $("planInfo").textContent = P ? t("sum.plan", { a: fmtPct(C.shadeShare), b: fmtPct(P.shadeShare) }) : "";
    $("restInfo").textContent = r.rest.length ? t("rest.some", { n: I.fmt(r.rest.length) }) : t("rest.none");
    var ol = $("steps"); ol.innerHTML = "";
    directions(fmtM).forEach(function (line) { var li = document.createElement("li"); li.textContent = line; ol.appendChild(li); });
    $("resultCard").hidden = false; $("stepsCard").hidden = false;
  }

  // Datenqualität: Bäume je Kilometer Weg (in Berlin meist mehrere Hundert)
  function treeDensity(net) {
    var km = 0; net.edges.forEach(function (e) { km += e.len; }); km /= 1000;
    return km ? net.treeCount / km : 0;
  }
  function renderDataInfo() {
    var net = state.net; if (!net) return;
    $("dataInfo").textContent = t("data.info", { e: I.fmt(net.edges.length), t: I.fmt(net.treeCount) }) +
      (net.hotspotCount ? t("data.hot", { n: I.fmt(net.hotspotCount) }) : t("data.nohot")) +
      (state.netPlan ? t("data.plan", { n: I.fmt(state.planInArea) }) : "");
    var warn = $("qualityWarn"), few = treeDensity(net) < 20;
    warn.hidden = !few; warn.textContent = few ? t("data.fewTrees") : "";
  }

  // Wegbeschreibung als Sätze (für Liste und Sprachausgabe)
  function directions(lenFmt) {
    var C = state.routes.evC;
    var lines = C.instructions.map(function (ins) { return t("dir." + ins.turn, { s: wayName(ins), d: lenFmt(ins.len) }); });
    lines.push(t("dir.arrive", { x: pointLabel(state.goal) }));
    return lines;
  }

  // ---------- Experiment: Messprotokoll und Export ----------
  // Jede berechnete Route wird mit ihren Kennwerten protokolliert (lokal im Browser gespeichert).
  var runLog = [];
  try { runLog = JSON.parse(localStorage.getItem("sw_runlog") || "[]") || []; } catch (e) { runLog = []; }
  function saveLog() { try { localStorage.setItem("sw_runlog", JSON.stringify(runLog.slice(-500))); } catch (e) {} }
  function r1(v, d) { var f = Math.pow(10, d || 0); return Math.round(v * f) / f; }
  function logRun() {
    var r = state.routes; if (!r) return;
    var base = {
      zeit: new Date().toISOString(), gebiet: state.area.label || "", start: pointLabel(state.start), ziel: pointLabel(state.goal),
      start_lat: r1(state.start.ll[0], 6), start_lon: r1(state.start.ll[1], 6), ziel_lat: r1(state.goal.ll[0], 6), ziel_lon: r1(state.goal.ll[1], 6),
      treppen_vermeiden: $("avoidSteps").checked ? 1 : 0, eigene_hotspots: state.net.hotspotCount
    };
    var key = [base.start_lat, base.start_lon, base.ziel_lat, base.ziel_lon, base.treppen_vermeiden].join("|");
    if (runLog.length && runLog[runLog.length - 1].key === key) return;   // gleiche Berechnung nicht doppelt
    var S = r.evS, C = r.evC;
    function row(name, ev) {
      return Object.assign({ key: key, route: name, laenge_m: r1(ev.length), gehzeit_min: r1(ev.minutes, 1), schattenanteil_pct: r1(ev.shadeShare * 100, 1),
        hotspots: ev.hotspots, sonnig_m: r1(ev.sunnyLength), umweg_m: name === "kuerzeste" ? 0 : r1(ev.length - S.length) }, base);
    }
    runLog.push(row("kuerzeste", S)); runLog.push(row("kuehlste", C));
    if (r.evP) runLog.push(row("kuehlste_plan", r.evP));
    saveLog(); renderLogCount();
  }
  function renderLogCount() {
    var keys = {}; runLog.forEach(function (r) { keys[r.key] = 1; });
    $("expCsv").textContent = t("exp.csv", { n: I.fmt(Object.keys(keys).length) });
  }
  function download(name, text, type) {
    var blob = new Blob([text], { type: type });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  var COLS = ["zeit", "gebiet", "start", "ziel", "route", "laenge_m", "gehzeit_min", "schattenanteil_pct", "hotspots", "sonnig_m", "umweg_m",
    "treppen_vermeiden", "eigene_hotspots", "start_lat", "start_lon", "ziel_lat", "ziel_lon"];
  $("expCsv").addEventListener("click", function () {
    var esc = function (v) { v = v === undefined || v === null ? "" : String(v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var lines = [COLS.join(";")].concat(runLog.map(function (r) { return COLS.map(function (c) { return esc(r[c]); }).join(";"); }));
    download("schattenwege_messprotokoll.csv", "\ufeff" + lines.join("\r\n"), "text/csv;charset=utf-8");
  });
  $("expGeo").addEventListener("click", function () {
    var r = state.routes; if (!r) return;
    var S = r.evS, C = r.evC;
    function feat(name, route, ev, nw) {
      return { type: "Feature", geometry: { type: "LineString", coordinates: R.routeLatLngs(nw || state.net, route).map(function (ll) { return [ll[1], ll[0]]; }) },
        properties: { route: name, laenge_m: r1(ev.length), gehzeit_min: r1(ev.minutes, 1), schattenanteil_pct: r1(ev.shadeShare * 100, 1),
          hotspots: ev.hotspots, sonnig_m: r1(ev.sunnyLength), umweg_m: name === "kuerzeste" ? 0 : r1(ev.length - S.length),
          start: pointLabel(state.start), ziel: pointLabel(state.goal), gebiet: state.area.label || "", zeit: new Date().toISOString() } };
    }
    var fc = { type: "FeatureCollection", features: [feat("kuerzeste", r.short, S), feat("kuehlste", r.cool, C)].concat(r.evP ? [feat("kuehlste_plan", r.plan, r.evP, state.netPlan)] : [], 
      r.rest.map(function (p) { return { type: "Feature", geometry: { type: "Point", coordinates: [p.lon, p.lat] }, properties: { ruhepunkt: p.tags.amenity || p.tags.leisure || "", name: p.tags.name || "" } }; })) };
    download("schattenwege_routen.geojson", JSON.stringify(fc, null, 1), "application/geo+json");
  });
  $("expClear").addEventListener("click", function () { runLog = []; saveLog(); renderLogCount(); });
  renderLogCount();

  // ---------- Sprachausgabe ----------
  function spokenLen(m) { return m >= 1000 ? t("sp.km", { n: I.fmt(m / 1000, 1) }) : t("sp.m", { n: I.fmt(Math.round(m / 10) * 10) }); }
  function speak() {
    if (!state.routes || !("speechSynthesis" in window)) return;
    var C = state.routes.evC;
    var text = t("sp.main", { goal: pointLabel(state.goal), len: spokenLen(C.length), min: I.fmt(Math.max(1, Math.round(C.minutes))), pct: I.fmt(Math.round(C.shadeShare * 100)) });
    if (state.routes.rest.length) text += t("sp.rest", { n: I.fmt(state.routes.rest.length) }) + " ";
    text += directions(spokenLen).join(" ");
    if (window.speechSynthesis.speaking) { window.speechSynthesis.cancel(); setSpeakLabel(false); return; }
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text); u.lang = I.speech; u.rate = document.body.classList.contains("a11y") ? 0.85 : 1;
    var voice = window.speechSynthesis.getVoices().filter(function (v) { return v.lang && v.lang.slice(0, 2) === I.lang; })[0];
    if (voice) u.voice = voice;
    u.onend = u.onerror = function () { setSpeakLabel(false); };
    setSpeakLabel(true);
    window.speechSynthesis.speak(u);
  }
  function setSpeakLabel(on) {
    var btn = $("speakBtn");
    btn.setAttribute("data-i18n", on ? "sp.stop" : "app.speak");
    btn.textContent = t(on ? "sp.stop" : "app.speak");
  }

  // ---------- Hitzewellen-Modus ----------
  function drawHeat() {
    heatLayer.clearLayers();
    if (!state.net) return;
    var net = state.net;
    net.edges.forEach(function (e) {
      var col = e.hot > 0.3 ? "#b3261e" : e.shade >= 0.6 ? "#2f7a3d" : e.shade >= 0.25 ? "#c9a227" : "#e0662f";
      L.polyline([net.nodesLL.get(e.a), net.nodesLL.get(e.b)], { color: col, weight: 4, opacity: 0.75, interactive: false }).addTo(heatLayer);
    });
  }
  function setHeat(on) {
    state.heat = on;
    $("heatToggle").setAttribute("aria-pressed", on ? "true" : "false");
    document.body.classList.toggle("heat-on", on);
    if (on) { drawHeat(); heatLayer.addTo(map); routeLayer.eachLayer(function (l) { if (l.bringToFront) l.bringToFront(); }); }
    else map.removeLayer(heatLayer);
  }


  // ---------- Pilotgebiet: Abgrenzung, Klimaanpassungsplan, Szenario, Abgleich ----------
  // Geplante Maßnahmen sind KEIN Bestand: Sie erscheinen als eigene Ebene und gehen nur in das Szenario „nach Umsetzung“ ein.
  var PLANCOL = { baum: "#2e7d32", urban_forest: "#1b5e20", klimapark: "#00897b", kuehlinsel: "#4fc3f7",
    mischpflanzung: "#9ccc65", dachbegruenung: "#7b4fa0", fassadenbegruenung: "#ab47bc" };
  var SHADE_AREAS = { urban_forest: 1, klimapark: 1 };   // nur Gehölzflächen spenden Schatten im Szenario
  function bboxOf(f) {
    var b = [90, 180, -90, -180];
    (function walk(c) { if (typeof c[0] === "number") { if (c[1] < b[0]) b[0] = c[1]; if (c[1] > b[2]) b[2] = c[1]; if (c[0] < b[1]) b[1] = c[0]; if (c[0] > b[3]) b[3] = c[0]; } else c.forEach(walk); })(f.geometry.coordinates);
    return b;
  }
  function featInArea(f, A) { var b = bboxOf(f); return b[2] >= A.s && b[0] <= A.n && b[3] >= A.w && b[1] <= A.e; }
  function planFeatures(A) {
    if (!state.plan || !state.plan.features) return [];
    return state.plan.features.filter(function (f) { return f.geometry && featInArea(f, A); });
  }
  function buildPlanNet(osm, A) {
    var feats = planFeatures(A);
    state.planInArea = feats.length;
    if (!feats.length) return null;
    var trees = (state.trees && state.trees.features ? state.trees.features : []).concat(feats.filter(function (f) { return f.properties.massnahme === "baum"; }));
    var shade = feats.filter(function (f) { return SHADE_AREAS[f.properties.massnahme]; });
    return R.buildNetwork(osm, { hotspots: state.hot || null, extraTrees: { type: "FeatureCollection", features: trees }, extraShade: { type: "FeatureCollection", features: shade } });
  }
  function drawPilot() {
    pilotLayer.clearLayers(); planLayer.clearLayers();
    var hasPilot = !!(state.pilot && state.pilot.features && state.pilot.features.some(function (f) { return featInArea(f, state.area); }));
    document.body.classList.toggle("has-pilot", hasPilot);
    if (hasPilot) {
      L.geoJSON(state.pilot, { interactive: false, style: { color: "#1f4e3d", weight: 2.5, dashArray: "6 6", fill: false } }).addTo(pilotLayer);
    }
    if (!state.netPlan) return;
    planFeatures(state.area).forEach(function (f) {
      var k = f.properties.massnahme, col = PLANCOL[k] || "#2e7d32", g = f.geometry, layer;
      if (g.type === "Point") layer = L.circleMarker([g.coordinates[1], g.coordinates[0]], { radius: 3, stroke: false, fillColor: col, fillOpacity: 0.9 });
      else layer = L.geoJSON(f, { style: { color: col, weight: 1.2, fillColor: col, fillOpacity: k === "kuehlinsel" ? 0.06 : 0.4, dashArray: k === "kuehlinsel" ? "4 6" : null } });
      layer.bindTooltip(function () { return t("pm." + k); }).addTo(planLayer);
    });
  }
  function setPlan(on) {
    state.planOn = on;
    $("planToggle").setAttribute("aria-pressed", on ? "true" : "false");
    document.body.classList.toggle("plan-on", on);
    if (on) { planLayer.addTo(map); if (state.mode === "route") planRouteLayer.addTo(map); }
    else { map.removeLayer(planLayer); map.removeLayer(planRouteLayer); }
    routeLayer.eachLayer(function (l) { if (l.bringToFront) l.bringToFront(); });
  }
  $("planToggle").addEventListener("click", function () { setPlan(!state.planOn); });
  $("planToggle").addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPlan(!state.planOn); } });

  // Abgleich: Bedarfsorte der App im Pilotgebiet gegen die geplanten Maßnahmen (Abstand ≤ 50 m)
  var VAL_MATCH = { trees: ["baum"], park: ["klimapark", "urban_forest"], unseal: ["mischpflanzung", "urban_forest", "klimapark"],
    roof: ["dachbegruenung", "fassadenbegruenung"], water: [] };
  var VAL_DIST = 50;
  function validate() {
    var net = state.net, need = state.need;
    if (!net || !need || !state.netPlan || !state.pilot || !state.pilot.features || !state.pilot.features.length) return null;
    var P = net.proj, U = R.util;
    var pilotRings = [];
    state.pilot.features.forEach(function (f) {
      var g = f.geometry, polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
      polys.forEach(function (pg) { pilotRings.push(pg[0].map(function (c) { return P.toXY(c[1], c[0]); })); });
    });
    function inPilot(xy) { return pilotRings.some(function (r) { return U.pointInPolygon(xy, r); }); }
    // Geplante Maßnahmen projizieren: Punkte oder Ringe
    var plan = planFeatures(state.area).map(function (f) {
      var g = f.geometry, k = f.properties.massnahme;
      if (g.type === "Point") return { k: k, pt: P.toXY(g.coordinates[1], g.coordinates[0]) };
      var polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
      return { k: k, rings: polys.map(function (pg) { return pg[0].map(function (c) { return P.toXY(c[1], c[0]); }); }) };
    });
    function distTo(xy, m) {
      if (m.pt) return U.dist(xy, m.pt);
      var best = Infinity;
      m.rings.forEach(function (r) {
        if (U.pointInPolygon(xy, r)) best = 0;
        for (var i = 0; i + 1 < r.length && best > 0; i++) { var d = U.distPointSegment(xy, r[i], r[i + 1]); if (d < best) best = d; }
      });
      return best;
    }
    // Stützpunkte eines Bedarfsorts (Linie: alle Punkte, Zellen: Mittelpunkte, sonst Bezugspunkt)
    function sitePts(s) {
      var lls = s.geom === "line" ? s.coords : s.geom === "cells" ? s.cells.map(function (c) { return [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2]; }) : [s.at];
      return lls.map(function (ll) { return P.toXY(ll[0], ll[1]); });
    }
    var rows = [];
    TYPES.forEach(function (ty) {
      var kinds = VAL_MATCH[ty];
      var sites = need.sites.filter(function (s) { return s.type === ty; }).map(function (s) { return sitePts(s); })
        .filter(function (pts) { return pts.some(inPilot); });
      if (!kinds.length) { rows.push({ type: ty, app: sites.length, none: true }); return; }
      var cand = plan.filter(function (m) { return kinds.indexOf(m.k) >= 0; });
      var hit = 0, covered = {};
      sites.forEach(function (pts) {
        var ok = false;
        cand.forEach(function (m, j) {
          if (pts.some(function (xy) { return distTo(xy, m) <= VAL_DIST; })) { ok = true; covered[j] = 1; }
        });
        if (ok) hit++;
      });
      rows.push({ type: ty, app: sites.length, hit: hit, plan: cand.length, cov: Object.keys(covered).length });
    });
    return rows;
  }
  function renderValidation() {
    var card = $("valCard"), rows = state.val;
    card.hidden = !state.netPlan;
    if (!state.netPlan) return;
    var tb = $("valBody"); tb.innerHTML = "";
    $("valHead").innerHTML = "";
    [t("val.colType"), t("val.colApp"), t("val.colHit"), t("val.colPlan")].forEach(function (c) { var th = document.createElement("th"); th.scope = "col"; th.textContent = c; $("valHead").appendChild(th); });
    if (!rows) { $("valNote").textContent = t("val.outside"); return; }
    $("valNote").textContent = "";
    var pc = function (a, b) { return b ? " (" + I.fmt(Math.round(100 * a / b)) + " %)" : ""; };
    rows.forEach(function (r) {
      var tr = document.createElement("tr");
      var cells = [t("m." + r.type), I.fmt(r.app)].concat(r.none ? [t("val.water"), "–"] : [I.fmt(r.hit) + pc(r.hit, r.app), I.fmt(r.cov) + " / " + I.fmt(r.plan) + pc(r.cov, r.plan)]);
      cells.forEach(function (c, i) { var td = document.createElement(i ? "td" : "th"); if (!i) td.scope = "row"; td.textContent = c; tr.appendChild(td); });
      tb.appendChild(tr);
    });
  }

  // ---------- Bedienung ----------
  $("heatToggle").addEventListener("click", function () { setHeat(!state.heat); });
  $("heatToggle").addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setHeat(!state.heat); } });
  $("startSelect").addEventListener("change", function () { fromSelect(this.value, "start"); });
  $("goalSelect").addEventListener("change", function () { fromSelect(this.value, "goal"); });
  $("tapStart").addEventListener("click", function () { setTap("start"); });
  $("tapGoal").addEventListener("click", function () { setTap("goal"); });
  $("swapBtn").addEventListener("click", function () {
    var s = state.start; state.start = state.goal; state.goal = s; syncSelects(); compute();
  });
  $("avoidSteps").addEventListener("change", compute);
  $("speakBtn").addEventListener("click", speak);

  map.on("click", function (ev) {
    if (!state.net || state.mode !== "route") return;
    if (!inArea(ev.latlng.lat, ev.latlng.lng)) { setStatus("st.outside", null, true); return; }
    setPoint(state.tapTarget, { ll: [ev.latlng.lat, ev.latlng.lng], kind: "map" });
  });
  function onDrag(which, marker) {
    marker.on("dragend", function () {
      var ll = marker.getLatLng();
      if (!inArea(ll.lat, ll.lng)) { setStatus("st.outside", null, true); draw(); return; }
      setPoint(which, { ll: [ll.lat, ll.lng], kind: "map" });
    });
  }
  onDrag("start", startMarker); onDrag("goal", goalMarker);

  document.addEventListener("sw-a11y", function (e) { $("avoidSteps").checked = !!e.detail; compute(); });

  // Sprache wechseln: alle dynamischen Texte neu aufbauen
  I.onChange(function () {
    if (state.net) { fillSelect($("startSelect"), "start"); fillSelect($("goalSelect"), "goal"); syncSelects(); renderDataInfo(); renderAreaLabels(); }
    renderStatus(); if (state.mode === "route") draw(); report(); renderLogCount();
    if (state.netPlan) renderValidation();
    if (state.need && state.needDrawn) { buildFilters(); renderNeedList(); if (state.needSel !== null && !$("needDetail").hidden) selectSite(state.needSel, false); }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setSpeakLabel(false);
  });

  // ---------- Maßnahmenbedarf ----------
  var COLORS = { trees: "#2e7d32", park: "#00897b", unseal: "#ef6c00", roof: "#7b4fa0", water: "#1e88e5" };
  var OPAC = { high: 0.9, mid: 0.55, low: 0.3 };
  var TYPES = ["trees", "park", "unseal", "roof", "water"];
  var needLayer = L.layerGroup(), needShapes = {};

  function reasonText(r) {
    var k = r.key;
    if (k === "why.norest" && (r.m === null || r.m === undefined)) k = "why.norestFar";
    if (k === "why.nowater" && (r.m === null || r.m === undefined)) k = "why.nowaterFar";
    var p = {}; Object.keys(r).forEach(function (q) { if (q !== "key") p[q] = typeof r[q] === "number" ? I.fmt(r[q]) : r[q]; });
    return t(k, p);
  }
  function siteName(s) { return s.name || t("need.unnamed"); }

  function drawNeed() {
    needLayer.clearLayers(); needShapes = {};
    if (!state.need) return;
    state.need.sites.slice().reverse().forEach(function (s) {   // hohe Priorität zuletzt = oben
      if (!state.needFilter[s.type]) return;
      var col = COLORS[s.type], op = OPAC[s.level], layer;
      if (s.geom === "line") layer = L.polyline(s.coords, { color: col, weight: 7, opacity: op, lineCap: "round" });
      else if (s.geom === "polygon") layer = L.polygon(s.coords, { color: col, weight: 1.5, fillColor: col, fillOpacity: op * 0.75, opacity: op });
      else if (s.geom === "cells") layer = L.featureGroup(s.cells.map(function (c) { return L.rectangle([[c[0], c[1]], [c[2], c[3]]], { stroke: false, fillColor: col, fillOpacity: op * 0.6 }); }));
      else layer = L.circleMarker(s.at, { radius: 9, color: "#fff", weight: 2, fillColor: col, fillOpacity: Math.max(op, 0.6) });
      layer.bindTooltip(function () { return t("m." + s.type) + " · " + siteName(s); });
      layer.on("click", function () { selectSite(s.id, false); });
      layer.addTo(needLayer); needShapes[s.id] = layer;
    });
  }

  function buildFilters() {
    var box = $("needFilters"); box.innerHTML = "";
    TYPES.forEach(function (ty) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.setAttribute("aria-pressed", state.needFilter[ty] ? "true" : "false");
      b.innerHTML = '<span class="sq" style="background:' + COLORS[ty] + '"></span>';
      b.appendChild(document.createTextNode(t("m." + ty) + " (" + I.fmt(state.need ? state.need.counts[ty] : 0) + ")"));
      b.addEventListener("click", function () { state.needFilter[ty] = !state.needFilter[ty]; buildFilters(); drawNeed(); renderNeedList(); });
      box.appendChild(b);
    });
  }

  function renderNeedList() {
    var ol = $("needList"); ol.innerHTML = "";
    if (!state.need) return;
    var list = state.need.sites.filter(function (s) { return state.needFilter[s.type]; });
    $("needCount").textContent = list.length ? t("need.showing", { n: I.fmt(Math.min(30, list.length)), t: I.fmt(list.length) }) : t("need.empty");
    list.slice(0, 30).forEach(function (s) {
      var li = document.createElement("li"), b = document.createElement("button");
      b.type = "button"; if (state.needSel === s.id) b.setAttribute("aria-current", "true");
      var sq = document.createElement("span"); sq.className = "sq"; sq.style.background = COLORS[s.type];
      var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = t("m." + s.type);
      var lv = document.createElement("span"); lv.className = "lvl " + s.level; lv.textContent = t("lvl." + s.level);
      var sub = document.createElement("span"); sub.className = "sub"; sub.textContent = siteName(s) + " · " + reasonText(s.reasons[0]);
      b.appendChild(sq); b.appendChild(nm); b.appendChild(lv); b.appendChild(sub);
      b.addEventListener("click", function () { selectSite(s.id, true); });
      li.appendChild(b); ol.appendChild(li);
    });
  }

  function selectSite(id, zoom) {
    var s = state.need.sites[id]; if (!s) return;
    state.needSel = id;
    $("needDetail").hidden = false;
    $("ndName").textContent = siteName(s);
    $("ndMeasure").textContent = t("m." + s.type);
    $("ndPrio").textContent = t("need.priority", { n: I.fmt(s.score) }) + " · " + t("lvl." + s.level);
    var ul = $("ndReasons"); ul.innerHTML = "";
    s.reasons.forEach(function (r) { var li = document.createElement("li"); li.textContent = reasonText(r); ul.appendChild(li); });
    renderNeedList();
    var shape = needShapes[s.id];
    if (zoom) {
      if (shape && shape.getBounds) map.fitBounds(shape.getBounds().pad(0.6), { maxZoom: 18 });
      else map.setView(s.at, 18);
    }
    if (shape && shape.openTooltip) shape.openTooltip(s.at);
    if (zoom && window.matchMedia("(max-width:760px)").matches) $("map").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  $("ndRoute").addEventListener("click", function () {
    var s = state.need && state.need.sites[state.needSel]; if (!s) return;
    state.goal = { ll: s.at, kind: "site", label: t("m." + s.type) + " · " + siteName(s) };
    setMode("route"); syncSelects(); compute();
  });

  $("exportBtn").addEventListener("click", function () {
    if (!state.need) return;
    var gj = window.SWBedarf.toGeoJSON({ sites: state.need.sites.filter(function (s) { return state.needFilter[s.type]; }) },
      function (s) { return t("m." + s.type); });
    var blob = new Blob([JSON.stringify(gj, null, 1)], { type: "application/geo+json" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "schattenwege_massnahmenbedarf.geojson";
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  });

  function setMode(mode) {
    state.mode = mode;
    var need = mode === "need";
    $("tabRoute").setAttribute("aria-selected", need ? "false" : "true");
    $("tabNeed").setAttribute("aria-selected", need ? "true" : "false");
    $("routePanel").hidden = need; $("needPanel").hidden = !need;
    document.body.classList.toggle("need-on", need);
    [routeLayer, restLayer, startMarker, goalMarker, planRouteLayer].forEach(function (l) { if (need) map.removeLayer(l); });
    if (need) {
      if (state.heat) setHeat(false);
      if (!state.needDrawn) { buildFilters(); drawNeed(); renderNeedList(); state.needDrawn = true; }
      needLayer.addTo(map);
      if (state.net && state.net.mainNodes.length) {   // ganzes Quartier zeigen
        var s = 90, w = 180, n = -90, e = -180;
        state.net.mainNodes.forEach(function (id) { var ll = state.net.nodesLL.get(id); if (ll[0] < s) s = ll[0]; if (ll[0] > n) n = ll[0]; if (ll[1] < w) w = ll[1]; if (ll[1] > e) e = ll[1]; });
        map.fitBounds([[s, w], [n, e]], { padding: [10, 10] });
      }
    } else {
      map.removeLayer(needLayer);
      routeLayer.addTo(map); restLayer.addTo(map); if (state.planOn) planRouteLayer.addTo(map);
      if (!state.routes) compute(); else draw(true);
    }
  }
  $("tabRoute").addEventListener("click", function () { setMode("route"); });
  $("tabNeed").addEventListener("click", function () { setMode("need"); });
  [$("tabRoute"), $("tabNeed")].forEach(function (tab) {
    tab.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); var o = tab.id === "tabRoute" ? $("tabNeed") : $("tabRoute"); o.focus(); o.click(); }
    });
  });

  // ---------- Gebiet laden (Berlin) ----------
  function resetLayers() {
    [routeLayer, restLayer, hotspotLayer, needLayer, heatLayer, planRouteLayer].forEach(function (l) { l.clearLayers(); });
    state.routes = null; state.needDrawn = false; state.needSel = null; $("needDetail").hidden = true;
    report();
  }

  function loadArea(A, opts) {
    opts = opts || {};
    state.loading = true;
    $("planner").classList.add("loading");
    setStatus("area.loading", { area: A.label || t("area.view") });
    var own = state.hot !== null ? Promise.resolve([state.hot, state.trees, state.pilot, state.plan])
      : Promise.all([loadOptional("data/hotspots.geojson"), loadOptional("data/baeume.geojson"),
        loadOptional("data/pilotgebiet.geojson"), loadOptional("data/massnahmen.geojson")]);
    return Promise.all([loadOSM(A), own]).then(function (res) {
      var osm = res[0]; state.hot = res[1][0] || false; state.trees = res[1][1] || false;
      state.pilot = res[1][2] || false; state.plan = res[1][3] || false;
      var net = R.buildNetwork(osm, { hotspots: state.hot || null, extraTrees: state.trees || null });
      if (!net.edges.length) throw new Error("OpenStreetMap");
      state.area = A; state.osm = osm; state.net = net;
      state.netPlan = buildPlanNet(osm, A);
      resetLayers();
      drawPilot();
      $("planToggle").hidden = !state.netPlan;
      if (!state.netPlan && state.planOn) setPlan(false); else if (state.planOn) setPlan(true);
      if (state.hot && state.hot.features) {
        state.hot.features.forEach(function (f) {
          var g = f.geometry; if (!g) return;
          var layer = g.type === "Point"
            ? L.circleMarker([g.coordinates[1], g.coordinates[0]], { radius: 7, color: "#b3261e", weight: 1, fillColor: "#e0662f", fillOpacity: 0.55 })
            : L.geoJSON(f, { style: { color: "#b3261e", weight: 1, fillColor: "#e0662f", fillOpacity: 0.35 } });
          var pr = f.properties || {};
          layer.bindTooltip(function () {
            return t("lg.hot") + (pr.name ? ": " + pr.name : "") + (typeof pr.hitze_score === "number" ? " · " + t("tt.hotScore", { n: I.fmt(pr.hitze_score, 2) }) : "");
          }).addTo(hotspotLayer);
        });
      }
      state.need = window.SWBedarf.analyze(osm, net, R, { hotspots: state.hot || null });
      state.val = validate(); renderValidation();
      state.destList = destinations(net);
      fillSelect($("startSelect"), "start"); fillSelect($("goalSelect"), "goal");
      renderDataInfo(); renderAreaLabels();
      // Start: übergebener Punkt, sonst Beispielstart / Mitte; Ziel: nächste Apotheke ab 350 m
      state.start = opts.start || { ll: exampleStart(net), kind: "example" };
      var di = nearestDest(state.destList, state.start.ll, "pharmacy", 350);
      if (di === null) di = nearestDest(state.destList, state.start.ll, "pharmacy");
      if (di === null) di = nearestDest(state.destList, state.start.ll);
      state.goal = di !== null ? { ll: [state.destList[di].lat, state.destList[di].lon], kind: "dest", idx: di } : null;
      syncSelects();
      $("planner").classList.remove("loading");
      state.loading = false;
      setStatus(null);
      if (state.mode === "need") { setMode("need"); } else { compute(); if (!state.routes) map.fitBounds([[A.s, A.w], [A.n, A.e]]); }
      try { localStorage.setItem("sw_area", JSON.stringify(A)); } catch (e) {}
    }).catch(function (err) {
      state.loading = false; $("planner").classList.remove("loading");
      setStatus("st.loadFail", { e: err.message }, true);
    });
  }

  function renderAreaLabels() {
    var lbl = state.area.label || t("area.view");
    $("mapTitle").textContent = t("area.mapH", { area: lbl });
    $("needTitle").textContent = t("area.needH", { area: lbl });
  }

  // Ortssuche weltweit (OpenStreetMap Nominatim); Ergebnisse nahe der aktuellen Karte zuerst
  function search(q) {
    var box = $("searchResults"); box.innerHTML = ""; box.hidden = true;
    if (!q) return;
    var bb = map.getBounds();
    var url = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6" +
      "&viewbox=" + bb.getWest().toFixed(3) + "," + bb.getNorth().toFixed(3) + "," + bb.getEast().toFixed(3) + "," + bb.getSouth().toFixed(3) +
      "&accept-language=" + encodeURIComponent(I.lang) + "&q=" + encodeURIComponent(q);
    fetch(url).then(function (r) { return r.json(); }).then(function (list) {
      list = (list || []).filter(function (it) { return validLL(+it.lat, +it.lon); });
      if (!list.length) { setStatus("area.noResult", null, true); return; }
      setStatus(null);
      list.forEach(function (it) {
        var b = document.createElement("button"); b.type = "button"; b.className = "result";
        var parts = it.display_name.split(",");
        b.textContent = parts.length > 5 ? parts.slice(0, 4).concat(parts.slice(-1)).join(",") : it.display_name;
        b.addEventListener("click", function () {
          box.hidden = true; $("searchInput").value = "";
          var label = (it.name || it.display_name.split(",")[0]).trim();
          loadArea(areaAround(+it.lat, +it.lon, label));
        });
        box.appendChild(b);
      });
      box.hidden = false;
    }).catch(function () { setStatus("area.noResult", null, true); });
  }
  $("searchForm").addEventListener("submit", function (e) { e.preventDefault(); search($("searchInput").value.trim()); });
  $("loadViewBtn").addEventListener("click", function () {
    var c = map.getCenter();
    if (map.getZoom() < 12) { setStatus("area.zoomIn", null, true); return; }
    loadArea(areaAround(c.lat, c.lng, null));
  });
  // Hinweis, wenn die Karte aus dem geladenen Gebiet herausbewegt wurde
  map.on("moveend", function () {
    var c = map.getCenter();
    $("loadViewBtn").classList.toggle("attention", !state.loading && !!state.net && !inArea(c.lat, c.lng));
  });

  // ---------- Start ----------
  var startArea = SCHILLERKIEZ;
  try { var saved = JSON.parse(localStorage.getItem("sw_area") || "null"); if (saved && validLL((saved.s + saved.n) / 2, (saved.w + saved.e) / 2)) startArea = saved.home ? SCHILLERKIEZ : saved; } catch (e) {}
  if (location.hash === "#bedarf") state.mode = "need";
  loadArea(startArea);
})();
