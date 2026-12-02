/* Schattenwege – Oberfläche: Karte, Routenplanung, Auswertung, Sprachausgabe */
(function () {
  "use strict";
  var R = window.SWRouter;

  // Untersuchungsgebiet Schillerkiez (großzügig, damit Wege am Rand nicht abreißen)
  var BBOX = { s: 52.4655, w: 13.4120, n: 52.4830, e: 13.4360 };
  var CENTER = [52.4755, 13.4240];
  var OVERPASS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter"
  ];
  var b = BBOX.s + "," + BBOX.w + "," + BBOX.n + "," + BBOX.e;
  var QUERY = "[out:json][timeout:90];" +
    "way[\"highway\"](" + b + ");out body;>;out skel qt;" +
    "node[\"natural\"=\"tree\"](" + b + ");out body qt;" +
    "(way[\"natural\"=\"wood\"](" + b + ");way[\"landuse\"=\"forest\"](" + b + ");way[\"leisure\"=\"park\"][\"name\"](" + b + "););out geom qt;" +
    "(node[\"amenity\"~\"^(pharmacy|bench|drinking_water|doctors)$\"](" + b + ");node[\"shop\"~\"^(supermarket|convenience|bakery|chemist)$\"](" + b + "););out body qt;";

  var $ = function (id) { return document.getElementById(id); };
  var state = { net: null, start: null, startLabel: "", goal: null, goalLabel: "", routes: null, heat: false };

  // ---------- Karte ----------
  var map = L.map("map", { zoomControl: true, preferCanvas: true }).setView(CENTER, 16);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-Mitwirkende'
  }).addTo(map);
  var heatLayer = L.layerGroup();
  var routeLayer = L.layerGroup().addTo(map);
  var markerLayer = L.layerGroup().addTo(map);
  var hotspotLayer = L.layerGroup().addTo(map);

  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

  function pin(latlng, color, label) {
    return L.circleMarker(latlng, { radius: 9, color: "#fff", weight: 3, fillColor: color, fillOpacity: 1 })
      .bindTooltip(label, { direction: "top", offset: [0, -8] });
  }

  // ---------- Daten laden ----------
  function setStatus(msg, isError) {
    var el = $("status"); el.textContent = msg; el.classList.toggle("error", !!isError); el.hidden = !msg;
  }

  function fetchJSON(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  }

  function loadOSM() {
    var q = "?data=" + encodeURIComponent(QUERY);
    var i = 0;
    function next() {
      if (i >= OVERPASS.length) return Promise.reject(new Error("Kein OpenStreetMap-Server erreichbar"));
      var url = OVERPASS[i++] + q;
      return fetchJSON(url).catch(function () { return next(); });
    }
    return next();
  }

  function loadOptional(url) {
    return fetch(url).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }

  // ---------- Start, Ziel ----------
  function defaultStart(net) {
    // Beispielstart: nördliches Ende der Schillerpromenade (aus den OSM-Daten ermittelt)
    var best = null;
    net.edges.forEach(function (e) {
      if (e.name !== "Schillerpromenade") return;
      [e.a, e.b].forEach(function (id) {
        var ll = net.nodesLL.get(id);
        if (!best || ll[0] > best[0]) best = ll;
      });
    });
    return best || CENTER;
  }

  var TYPE = { pharmacy: "Apotheke", doctors: "Arztpraxis", supermarket: "Supermarkt", convenience: "Lebensmittel", bakery: "Bäckerei", chemist: "Drogerie", park: "Park" };
  function destinations(net) {
    var list = net.pois.filter(function (p) {
      var t = p.tags;
      return (t.amenity === "pharmacy" || t.amenity === "doctors" || t.shop || t.leisure === "park") && t.name;
    }).map(function (p) {
      var t = p.tags, ty = TYPE[t.amenity] || TYPE[t.shop] || TYPE[t.leisure] || "Ort";
      return { lat: p.lat, lon: p.lon, label: t.name, type: ty, rank: ty === "Apotheke" ? 0 : ty === "Park" ? 2 : 1 };
    });
    list.sort(function (a, b) { return a.rank - b.rank || a.type.localeCompare(b.type, "de") || a.label.localeCompare(b.label, "de"); });
    return list;
  }

  function fillDestinations(list) {
    var sel = $("goalSelect"); sel.innerHTML = "";
    var groups = {};
    list.forEach(function (d, i) {
      if (!groups[d.type]) { groups[d.type] = document.createElement("optgroup"); groups[d.type].label = d.type; sel.appendChild(groups[d.type]); }
      var o = document.createElement("option"); o.value = String(i); o.textContent = d.label; groups[d.type].appendChild(o);
    });
    var custom = document.createElement("option"); custom.value = "map"; custom.textContent = "Punkt auf der Karte"; custom.hidden = true;
    sel.appendChild(custom);
    state.destList = list;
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

  function inArea(lat, lon) { return lat >= BBOX.s && lat <= BBOX.n && lon >= BBOX.w && lon <= BBOX.e; }

  // ---------- Schritt 4 + 5: berechnen und anzeigen ----------
  function fmtM(m) { return m >= 1000 ? (m / 1000).toFixed(2).replace(".", ",") + " km" : Math.round(m) + " m"; }
  function fmtPct(x) { return Math.round(x * 100) + " %"; }

  function compute() {
    var net = state.net; if (!net || !state.start || !state.goal) return;
    var s = R.nearestNode(net, state.start[0], state.start[1]);
    var g = R.nearestNode(net, state.goal[0], state.goal[1]);
    if (!s || !g) { setStatus("Start oder Ziel liegt zu weit vom Wegenetz entfernt.", true); return; }
    var opts = { avoidSteps: $("avoidSteps").checked };
    var short = R.dijkstra(net, s.id, g.id, R.PROFILES.kuerzeste.cost, opts);
    var cool = R.dijkstra(net, s.id, g.id, R.PROFILES.kuehlste.cost, opts);
    if (!short || !cool) { setStatus("Zwischen Start und Ziel wurde kein Fußweg gefunden.", true); return; }
    setStatus("");
    state.routes = { short: short, cool: cool, evS: R.evaluate(net, short), evC: R.evaluate(net, cool), rest: R.restPoints(net, cool) };
    draw(); report();
  }

  function draw() {
    routeLayer.clearLayers(); markerLayer.clearLayers();
    var net = state.net, r = state.routes;
    if (r) {
      var sLL = R.routeLatLngs(net, r.short), cLL = R.routeLatLngs(net, r.cool);
      L.polyline(sLL, { color: "#6b6b6b", weight: 5, opacity: 0.85, dashArray: "2 9", lineCap: "round" })
        .bindTooltip("Kürzeste Route").addTo(routeLayer);
      L.polyline(cLL, { color: "#ffffff", weight: 9, opacity: 0.9 }).addTo(routeLayer);
      L.polyline(cLL, { color: "#2f7a3d", weight: 6, opacity: 1 }).bindTooltip("Kühlste Route").addTo(routeLayer);
      r.rest.forEach(function (p) {
        var t = p.tags, lbl = t.amenity === "bench" ? "Sitzbank" : t.amenity === "drinking_water" ? "Trinkbrunnen" : (t.name || "Park");
        L.circleMarker([p.lat, p.lon], { radius: 6, color: "#fff", weight: 2, fillColor: t.amenity === "drinking_water" ? "#2f6fa0" : "#8a9a4e", fillOpacity: 1 })
          .bindTooltip("Ruhepunkt: " + lbl).addTo(markerLayer);
      });
      map.fitBounds(L.latLngBounds(sLL.concat(cLL)).pad(0.15), { maxZoom: 18 });
    }
    if (state.start) pin(state.start, "#1b2419", "Start: " + state.startLabel).addTo(markerLayer);
    if (state.goal) pin(state.goal, "#c0532f", "Ziel: " + state.goalLabel).addTo(markerLayer);
  }

  function report() {
    var r = state.routes, S = r.evS, C = r.evC;
    var hasHot = state.net.hotspotCount > 0;
    var rows = [
      ["Länge", fmtM(S.length), fmtM(C.length)],
      ["Gehzeit (ruhiges Tempo)", Math.max(1, Math.round(S.minutes)) + " min", Math.max(1, Math.round(C.minutes)) + " min"],
      ["Anteil im Schatten", fmtPct(S.shadeShare), fmtPct(C.shadeShare)],
      hasHot ? ["Durchquerte Hitze-Hotspots", String(S.hotspots), String(C.hotspots)]
             : ["Abschnitte in voller Sonne", fmtM(S.sunnyLength), fmtM(C.sunnyLength)]
    ];
    var tb = $("evalBody"); tb.innerHTML = "";
    rows.forEach(function (row) {
      var tr = document.createElement("tr");
      row.forEach(function (c, i) { var td = document.createElement(i ? "td" : "th"); if (!i) td.scope = "row"; td.textContent = c; tr.appendChild(td); });
      tb.appendChild(tr);
    });
    var detour = C.length - S.length;
    var gain = C.shadeShare - S.shadeShare;
    $("evalSummary").textContent = detour < 5
      ? (gain > 0.05 ? "Gleich lang, aber schattiger: " + fmtPct(S.shadeShare) + " → " + fmtPct(C.shadeShare) + " im Schatten." : "Die kühlste Route ist hier auch die kürzeste.")
      : "Umweg für mehr Schatten: " + fmtM(detour) + " (+" + Math.round(detour / 70) + " min). Im Schatten: " + fmtPct(S.shadeShare) + " → " + fmtPct(C.shadeShare) + ".";
    $("restInfo").textContent = r.rest.length ? r.rest.length + " Ruhepunkte im Schatten entlang der kühlsten Route (Bänke, Trinkbrunnen, Parks)." : "Keine Ruhepunkte direkt an der Route verzeichnet.";
    var ol = $("steps"); ol.innerHTML = "";
    C.streets.forEach(function (s) { var li = document.createElement("li"); li.textContent = s.name + " (" + fmtM(s.len) + ")"; ol.appendChild(li); });
    $("resultCard").hidden = false; $("stepsCard").hidden = false;
  }

  // ---------- Sprachausgabe ----------
  function speak() {
    if (!state.routes || !("speechSynthesis" in window)) return;
    var C = state.routes.evC;
    var text = "Kühlste Route nach " + state.goalLabel + ": " + fmtM(C.length).replace(",", " Komma ") + ", etwa " + Math.max(1, Math.round(C.minutes)) + " Minuten. " +
      Math.round(C.shadeShare * 100) + " Prozent des Weges liegen im Schatten. ";
    text += "Der Weg führt über " + C.streets.map(function (s) { return s.name; }).join(", dann ") + ". ";
    if (state.routes.rest.length) text += "Unterwegs gibt es " + state.routes.rest.length + " Ruhepunkte.";
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text); u.lang = "de-DE"; u.rate = document.body.classList.contains("a11y") ? 0.85 : 1;
    window.speechSynthesis.speak(u);
  }

  // ---------- Hitzewellen-Modus: Bewertung aller Straßen sichtbar machen ----------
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
    if (on) { drawHeat(); heatLayer.addTo(map); routeLayer.eachLayer(function (l) { l.bringToFront && l.bringToFront(); }); }
    else map.removeLayer(heatLayer);
  }

  // ---------- Bedienung ----------
  $("heatToggle").addEventListener("click", function () { setHeat(!state.heat); });
  $("heatToggle").addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setHeat(!state.heat); } });

  $("goalSelect").addEventListener("change", function () {
    var v = this.value; if (v === "map") return;
    var d = state.destList[+v]; state.goal = [d.lat, d.lon]; state.goalLabel = d.label; compute();
  });
  $("avoidSteps").addEventListener("change", compute);
  $("speakBtn").addEventListener("click", speak);

  map.on("click", function (ev) {
    if (!state.net) return;
    if (!inArea(ev.latlng.lat, ev.latlng.lng)) { setStatus("Bitte ein Ziel im Schillerkiez wählen.", true); return; }
    state.goal = [ev.latlng.lat, ev.latlng.lng]; state.goalLabel = "gewählter Punkt";
    var sel = $("goalSelect"); sel.querySelector('option[value="map"]').hidden = false; sel.value = "map";
    compute();
  });

  $("gpsBtn").addEventListener("click", function () {
    if (!navigator.geolocation) { setStatus("Ihr Gerät unterstützt keine Standortbestimmung.", true); return; }
    setStatus("Standort wird bestimmt …");
    navigator.geolocation.getCurrentPosition(function (pos) {
      var la = pos.coords.latitude, lo = pos.coords.longitude;
      if (!inArea(la, lo)) {
        setStatus("Ihr Standort liegt außerhalb des Schillerkiez. Der Prototyp nutzt daher den Beispielstart.", true);
        return;
      }
      state.start = [la, lo]; state.startLabel = "Ihr Standort";
      $("startLabel").textContent = "Ihr Standort (GPS, ± " + Math.round(pos.coords.accuracy) + " m)";
      setStatus(""); compute();
    }, function () {
      setStatus("Standort nicht verfügbar. Bitte die Standortfreigabe erlauben oder den Beispielstart nutzen.", true);
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  });

  $("exampleBtn").addEventListener("click", function () {
    state.start = defaultStart(state.net); state.startLabel = "Beispielstart";
    $("startLabel").textContent = "Beispielstart: Schillerpromenade (Nord)";
    compute();
  });

  // Barrierefreier Modus vermeidet automatisch Treppen
  document.addEventListener("sw-a11y", function (e) { $("avoidSteps").checked = !!e.detail; compute(); });

  // ---------- Start ----------
  setStatus("Lade Straßen, Bäume und Ruhepunkte aus OpenStreetMap …");
  Promise.all([loadOSM(), loadOptional("data/hotspots.geojson"), loadOptional("data/baeume.geojson")])
    .then(function (res) {
      var net = R.buildNetwork(res[0], { hotspots: res[1], extraTrees: res[2] });
      if (!net.edges.length) throw new Error("Keine Wege gefunden");
      state.net = net;
      if (res[1] && res[1].features) {
        res[1].features.forEach(function (f) {
          var g = f.geometry; if (!g) return;
          var layer = g.type === "Point"
            ? L.circleMarker([g.coordinates[1], g.coordinates[0]], { radius: 7, color: "#b3261e", weight: 1, fillColor: "#e0662f", fillOpacity: 0.55 })
            : L.geoJSON(f, { style: { color: "#b3261e", weight: 1, fillColor: "#e0662f", fillOpacity: 0.35 } });
          layer.bindTooltip("Hitze-Hotspot" + (f.properties && f.properties.name ? ": " + f.properties.name : "")).addTo(hotspotLayer);
        });
      }
      $("dataInfo").textContent = net.edges.length.toLocaleString("de-DE") + " Wegabschnitte, " + net.treeCount.toLocaleString("de-DE") + " Bäume" +
        (net.hotspotCount ? ", " + net.hotspotCount + " Hitze-Hotspots aus der eigenen Untersuchung." : ". Eigene Hotspot-Daten sind noch nicht hinterlegt.");
      var list = destinations(net); fillDestinations(list);
      state.start = defaultStart(net); state.startLabel = "Beispielstart";
      // Beispielweg Wohnung → Apotheke: nächste Apotheke, die mindestens 350 m entfernt ist
      var di = nearestDest(list, state.start, "Apotheke", 350);
      if (di === null) di = nearestDest(list, state.start, "Apotheke");
      if (di === null) di = nearestDest(list, state.start);
      if (di !== null) { var d = list[di]; state.goal = [d.lat, d.lon]; state.goalLabel = d.label; $("goalSelect").value = String(di); }
      $("planner").classList.remove("loading");
      setStatus(""); compute();
    })
    .catch(function (err) {
      setStatus("Die Kartendaten konnten nicht geladen werden (" + err.message + "). Bitte Internetverbindung prüfen und die Seite neu laden.", true);
    });
})();
