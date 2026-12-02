/* Schattenwege – Oberfläche: Karte, Start und Ziel, Auswertung, Sprachausgabe, Mehrsprachigkeit */
(function () {
  "use strict";
  var R = window.SWRouter;
  var I = window.SWI18N;
  var t = I.t;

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
    "(node[\"amenity\"~\"^(pharmacy|bench|drinking_water|doctors)$\"](" + b + ");node[\"shop\"~\"^(supermarket|convenience|bakery|chemist)$\"](" + b + "););out body qt;" +
    // für den Maßnahmenbedarf: Gebäude, versiegelte Flächen, empfindliche Orte
    "(way[\"building\"](" + b + ");way[\"amenity\"=\"parking\"](" + b + ");way[\"place\"=\"square\"](" + b + "););out geom qt;" +
    "(nwr[\"amenity\"~\"^(kindergarten|childcare|school|social_facility|nursing_home|hospital|clinic)$\"](" + b + ");nwr[\"leisure\"=\"playground\"](" + b + "););out center qt;";

  var $ = function (id) { return document.getElementById(id); };

  // Ein Punkt ist { ll:[lat,lon], kind:'gps'|'example'|'map'|'dest', idx, acc }
  var state = { net: null, start: null, goal: null, routes: null, heat: false, tapTarget: "goal", destList: [], statusKey: null, statusParams: null,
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
  function loadOSM() {
    var q = "?data=" + encodeURIComponent(QUERY), i = 0;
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
    return best || CENTER;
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

  function inArea(lat, lon) { return lat >= BBOX.s && lat <= BBOX.n && lon >= BBOX.w && lon <= BBOX.e; }

  function pointLabel(p) {
    if (!p) return "";
    if (p.kind === "gps") return p.acc ? t("label.gpsAcc", { n: Math.round(p.acc) }) : t("label.gps");
    if (p.kind === "example") return t("opt.example");
    if (p.kind === "map") return t("opt.map");
    if (p.kind === "site") return p.label || t("need.unnamed");
    return state.destList[p.idx] ? state.destList[p.idx].label : "";
  }

  // ---------- Auswahllisten für Start und Ziel ----------
  function fillSelect(sel, which) {
    sel.innerHTML = "";
    var own = document.createElement("optgroup"); own.label = t("opt.group.own");
    [["gps", t("opt.gps")], ["example", t("opt.example")], ["map", t("opt.map")]].forEach(function (o) {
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
      if (!inArea(la, lo)) { setStatus("st.gpsOutside", null, true); setPoint("start", { ll: exampleStart(state.net), kind: "example" }); return; }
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
    draw(true); report();
  }

  function draw(fit) {
    routeLayer.clearLayers(); restLayer.clearLayers();
    var net = state.net, r = state.routes;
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
    var S = r.evS, C = r.evC, hasHot = state.net.hotspotCount > 0;
    var mins = function (ev) { return t("unit.min", { n: I.fmt(Math.max(1, Math.round(ev.minutes))) }); };
    var rows = [
      [t("row.len"), fmtM(S.length), fmtM(C.length)],
      [t("row.time"), mins(S), mins(C)],
      [t("row.shade"), fmtPct(S.shadeShare), fmtPct(C.shadeShare)],
      hasHot ? [t("row.hot"), I.fmt(S.hotspots), I.fmt(C.hotspots)] : [t("row.sunny"), fmtM(S.sunnyLength), fmtM(C.sunnyLength)]
    ];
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
    $("restInfo").textContent = r.rest.length ? t("rest.some", { n: I.fmt(r.rest.length) }) : t("rest.none");
    var ol = $("steps"); ol.innerHTML = "";
    directions(fmtM).forEach(function (line) { var li = document.createElement("li"); li.textContent = line; ol.appendChild(li); });
    $("resultCard").hidden = false; $("stepsCard").hidden = false;
  }

  function renderDataInfo() {
    var net = state.net; if (!net) return;
    $("dataInfo").textContent = t("data.info", { e: I.fmt(net.edges.length), t: I.fmt(net.treeCount) }) +
      (net.hotspotCount ? t("data.hot", { n: I.fmt(net.hotspotCount) }) : t("data.nohot"));
  }

  // Wegbeschreibung als Sätze (für Liste und Sprachausgabe)
  function directions(lenFmt) {
    var C = state.routes.evC;
    var lines = C.instructions.map(function (ins) { return t("dir." + ins.turn, { s: wayName(ins), d: lenFmt(ins.len) }); });
    lines.push(t("dir.arrive", { x: pointLabel(state.goal) }));
    return lines;
  }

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
    if (state.net) { fillSelect($("startSelect"), "start"); fillSelect($("goalSelect"), "goal"); syncSelects(); renderDataInfo(); }
    renderStatus(); if (state.mode === "route") draw(); report();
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
    [routeLayer, restLayer, startMarker, goalMarker].forEach(function (l) { if (need) map.removeLayer(l); });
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
      routeLayer.addTo(map); restLayer.addTo(map);
      draw(true);
    }
  }
  $("tabRoute").addEventListener("click", function () { setMode("route"); });
  $("tabNeed").addEventListener("click", function () { setMode("need"); });
  [$("tabRoute"), $("tabNeed")].forEach(function (tab) {
    tab.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); var o = tab.id === "tabRoute" ? $("tabNeed") : $("tabRoute"); o.focus(); o.click(); }
    });
  });

  // ---------- Start ----------
  setStatus("st.loading");
  Promise.all([loadOSM(), loadOptional("data/hotspots.geojson"), loadOptional("data/baeume.geojson")])
    .then(function (res) {
      var net = R.buildNetwork(res[0], { hotspots: res[1], extraTrees: res[2] });
      if (!net.edges.length) throw new Error("OpenStreetMap");
      state.net = net;
      if (res[1] && res[1].features) {
        res[1].features.forEach(function (f) {
          var g = f.geometry; if (!g) return;
          var layer = g.type === "Point"
            ? L.circleMarker([g.coordinates[1], g.coordinates[0]], { radius: 7, color: "#b3261e", weight: 1, fillColor: "#e0662f", fillOpacity: 0.55 })
            : L.geoJSON(f, { style: { color: "#b3261e", weight: 1, fillColor: "#e0662f", fillOpacity: 0.35 } });
          layer.bindTooltip(function () { return t("lg.hot") + (f.properties && f.properties.name ? ": " + f.properties.name : ""); }).addTo(hotspotLayer);
        });
      }
      state.need = window.SWBedarf.analyze(res[0], net, R, { hotspots: res[1] });
      state.destList = destinations(net);
      fillSelect($("startSelect"), "start"); fillSelect($("goalSelect"), "goal");
      renderDataInfo();
      // Beispielweg Wohnung → Apotheke: nächste Apotheke, die mindestens 350 m entfernt ist
      state.start = { ll: exampleStart(net), kind: "example" };
      var di = nearestDest(state.destList, state.start.ll, "pharmacy", 350);
      if (di === null) di = nearestDest(state.destList, state.start.ll, "pharmacy");
      if (di === null) di = nearestDest(state.destList, state.start.ll);
      if (di !== null) state.goal = { ll: [state.destList[di].lat, state.destList[di].lon], kind: "dest", idx: di };
      syncSelects();
      $("planner").classList.remove("loading");
      setStatus(null); compute();
      if (location.hash === "#bedarf") setMode("need");
    })
    .catch(function (err) { setStatus("st.loadFail", { e: err.message }, true); });
})();
