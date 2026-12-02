/*
 * ENVGEOWISE / Schattenwege – Mehrsprachigkeit
 * Vollständig übersetzt: Deutsch, English, Français, Türkçe, العربية.
 * Alle weiteren Sprachen: automatische Übersetzung über Google Übersetzer.
 */
(function (root) {
  "use strict";

  var BUILTIN = [
    { code: "de", name: "Deutsch", speech: "de-DE" },
    { code: "en", name: "English", speech: "en-GB" },
    { code: "fr", name: "Français", speech: "fr-FR" },
    { code: "tr", name: "Türkçe", speech: "tr-TR" },
    { code: "ar", name: "العربية", speech: "ar-SA", rtl: true }
  ];
  // Weitere Sprachen über Google Übersetzer (Eigenbezeichnung)
  var MORE = [
    ["es", "Español"], ["it", "Italiano"], ["pt", "Português"], ["nl", "Nederlands"], ["pl", "Polski"],
    ["cs", "Čeština"], ["ro", "Română"], ["bg", "Български"], ["el", "Ελληνικά"], ["hu", "Magyar"],
    ["sq", "Shqip"], ["sr", "Српски"], ["hr", "Hrvatski"], ["bs", "Bosanski"], ["ru", "Русский"],
    ["uk", "Українська"], ["ku", "Kurdî (Kurmancî)"], ["ckb", "کوردی (سۆرانی)"], ["fa", "فارسی"], ["ps", "پښتو"],
    ["ur", "اردو"], ["hi", "हिन्दी"], ["bn", "বাংলা"], ["vi", "Tiếng Việt"], ["zh-CN", "中文（简体）"],
    ["ja", "日本語"], ["ko", "한국어"], ["ti", "ትግርኛ"], ["am", "አማርኛ"], ["so", "Soomaali"],
    ["sw", "Kiswahili"], ["ha", "Hausa"], ["yo", "Yorùbá"], ["ig", "Igbo"], ["ln", "Lingála"], ["zu", "isiZulu"]
  ];

  var D = {};
  D.de = {
    "lang.label": "Sprache",
    "lang.more": "Weitere Sprachen (Google Übersetzer)",

    "home.title": "Klimaangepasste Quartiere planen und erlebbar machen",
    "home.tagline": "ENVGEOWISE verbindet Geodatenanalyse, eigene Felduntersuchungen, Begrünungs- und Freiraumplanung sowie konkrete Anwendungen, um Klimaanpassungsmaßnahmen für Stadtquartiere nicht nur zu planen, sondern auch im Alltag der Menschen nutzbar zu machen.",
    "home.bg.h": "Der Hintergrund",
    "home.bg.p": "Hitzewellen treffen dicht bebaute, stark versiegelte Stadtquartiere besonders hart, und innerhalb dieser Quartiere besonders ältere Menschen, Menschen mit Behinderung und Schwangere. ENVGEOWISE beruht auf einer Untersuchung des Schillerkiez in Berlin-Neukölln: 303 Gebäude, 702 Straßen und 143 Flächennutzungen wurden analysiert, 73 Hitze-Hotspots identifiziert und konkrete Maßnahmen kartiert, von Straßenbäumen über Klimaparks bis zu begrünten Dächern und Fassaden.",
    "home.vn.h": "Vorher und Nachher",
    "home.vn.p": "So soll sich die Schillerpromenade verändern: beidseitige Straßenbäume, begrünte Dächer und Fassaden, ein kleiner Stadtwald und eine klimaangepasste Mischpflanzung. Schieben Sie den Regler, um den heutigen und den geplanten Zustand zu vergleichen.",
    "home.vn.altBefore": "Schillerpromenade heute: versiegelte Straßen, kahle Bäume, graue Dächer",
    "home.vn.altAfter": "Geplanter Zustand: Straßenbäume, begrünte Dächer und Fassaden, Stadtwald um die Kirche",
    "home.vn.planned": "Geplant (KI-Visualisierung)",
    "home.vn.today": "Heute",
    "home.vn.aria": "Vergleich: nach links mehr heutiger Zustand, nach rechts mehr geplanter Zustand",
    "home.vn.valuetext": "{n} Prozent geplanter Zustand",
    "home.vn.hint": "Bedienung auch mit den Pfeiltasten möglich.",
    "home.stat.hot": "Hitze-Hotspots",
    "home.stat.trees": "geplante Straßenbäume",
    "home.stat.roofs": "begrünte Dächer und Fassaden",
    "home.stat.forest": "Urban-Forest-Flächen und Klimaparks",
    "home.vn.note": "Der geplante Zustand ist eine KI-gestützte Visualisierung der geplanten Maßnahmen, kein umgesetzter Zustand.",
    "home.mod.h": "Module",
    "home.mod.desc": "Eine App und Web-Anwendung, die während Hitzewellen nicht den kürzesten, sondern den kühlsten Fußweg durch den Schillerkiez berechnet: Schattige Straßenabschnitte werden bevorzugt, Hitze-Hotspots gemieden, Ruhepunkte unterwegs angezeigt. Barrierefrei gestaltet für alle, vor allem für ältere Menschen, Menschen mit Behinderung und Schwangere.",
    "tag.a11y": "Barrierefreiheit", "tag.heat": "Hitzeschutz", "tag.data": "Kiez-genaue Daten", "tag.install": "Als App installierbar",
    "home.btn.open": "Schattenwege öffnen →",
    "home.btn.install": "⤓ Als App installieren",
    "home.about.h": "Über das Projekt",
    "home.about.p1": "ENVGEOWISE verbindet Geodaten, eigene Erhebungen und Freiraumplanung, um Klimaanpassung im Quartier sichtbar und nutzbar zu machen. Grundlage ist eine Untersuchung des Schillerkiez: Mit amtlichen ALKIS-Daten, OpenStreetMap, Python und QGIS wurden Gebäude, Straßen und Flächennutzungen analysiert, Hitze-Hotspots identifiziert sowie konkrete Begrünungs- und Freiraummaßnahmen geplant und georeferenziert. Eine KI-gestützte 3D-Visualisierung zeigt, wie das Quartier nach der Umsetzung aussehen kann.",
    "home.about.p2": "Schattenwege macht diese Daten im Alltag nutzbar. Die Anwendung zeigt nicht den kürzesten, sondern den kühlsten Weg: Straßenabschnitte unter Baumkronen werden bevorzugt, Hitze-Hotspots gemieden, und unterwegs erscheinen schattige Ruhepunkte. Die Methode ist so angelegt, dass sie sich auf andere Berliner Quartiere übertragen lässt.",
    "home.footer": "ENVGEOWISE · Konzept und Umsetzung: Ruth Tchami · 2026",

    "app.a11y": "Aa Barrierefreier Modus", "app.contrast": "◐ Hoher Kontrast", "app.install": "⤓ App installieren",
    "app.eyebrow": "Prototyp",
    "app.h2": "Der kühlste Weg durch den Schillerkiez",
    "app.intro": "Schattenwege sucht nicht den kürzesten, sondern den kühlsten Weg. Jeder Straßenabschnitt wird bewertet: Abschnitte unter Baumkronen werden „günstiger“, sonnige Abschnitte und Hitze-Hotspots „teurer“. Ein Routenplaner (Dijkstra) sucht dann den günstigsten Weg. Zum Vergleich zeigt die Karte auch die kürzeste Route.",
    "app.map.h": "Karte Schillerkiez", "app.map.region": "Karte mit kürzester und kühlster Route",
    "app.map.aria": "Interaktive Karte. Tippen Sie auf die Karte, um Start oder Ziel zu setzen.",
    "app.heat": "Hitzewellen-Modus", "app.heat.aria": "Hitzewellen-Modus: Bewertung aller Straßen anzeigen",
    "lg.cool": "Kühlste Route", "lg.short": "Kürzeste Route", "lg.rest": "Ruhepunkt", "lg.hot": "Hitze-Hotspot",
    "lg.shady": "schattig", "lg.partly": "teils", "lg.sunny": "sonnig",
    "pl.label": "1 · 2 Standort und Ziel", "pl.start": "Start", "pl.goal": "Ziel",
    "pl.tap": "Tippen auf die Karte setzt:", "pl.swap": "⇅ Start und Ziel tauschen",
    "pl.drag": "Start- und Zielmarkierung lassen sich auf der Karte verschieben.",
    "pl.steps": "Treppen vermeiden",
    "opt.gps": "📍 Mein Standort (GPS)", "opt.example": "Beispielstart: Schillerpromenade (Nord)", "opt.map": "Punkt auf der Karte",
    "opt.group.own": "Standort", "opt.loading": "Wird geladen …",
    "type.pharmacy": "Apotheke", "type.doctors": "Arztpraxis", "type.supermarket": "Supermarkt", "type.convenience": "Lebensmittel",
    "type.bakery": "Bäckerei", "type.chemist": "Drogerie", "type.park": "Park", "type.place": "Ort",
    "res.label": "3 · 4 Bewertung und Vergleich", "col.short": "Kürzeste", "col.cool": "Kühlste",
    "row.len": "Länge", "row.time": "Gehzeit (ruhiges Tempo)", "row.shade": "Anteil im Schatten",
    "row.hot": "Durchquerte Hitze-Hotspots", "row.sunny": "Abschnitte in voller Sonne", "unit.min": "{n} min",
    "sum.same": "Die kühlste Route ist hier auch die kürzeste.",
    "sum.sameShade": "Gleich lang, aber schattiger: {a} → {b} im Schatten.",
    "sum.detour": "Umweg für mehr Schatten: {d} (+{m} min). Im Schatten: {a} → {b}.",
    "rest.some": "{n} Ruhepunkte im Schatten entlang der kühlsten Route (Bänke, Trinkbrunnen, Parks).",
    "rest.none": "Keine Ruhepunkte direkt an der Route verzeichnet.",
    "app.speak": "🔊 Route vorlesen",
    "steps.label": "5 · Wegbeschreibung (kühlste Route)",
    "basis.label": "Grundlage", "basis.h": "Woher die Bewertung kommt",
    "basis.p": "Straßen, Bäume, Bänke und Trinkbrunnen stammen aus OpenStreetMap. Ein Abschnitt gilt als schattig, wenn ein Baum weniger als etwa 9 m entfernt steht. Hitze-Hotspots aus der eigenen Untersuchung werden zusätzlich als „teuer“ bewertet.",
    "data.info": "{e} Wegabschnitte, {t} Bäume", "data.hot": ", {n} Hitze-Hotspots aus der eigenen Untersuchung.", "data.nohot": ". Eigene Hotspot-Daten sind noch nicht hinterlegt.",
    "st.loading": "Lade Straßen, Bäume und Ruhepunkte aus OpenStreetMap …",
    "st.far": "Start oder Ziel liegt zu weit vom Wegenetz entfernt.",
    "st.noroute": "Zwischen Start und Ziel wurde kein Fußweg gefunden.",
    "st.outside": "Bitte einen Punkt im Schillerkiez wählen.",
    "st.gpsNo": "Ihr Gerät unterstützt keine Standortbestimmung.",
    "st.gpsWait": "Standort wird bestimmt …",
    "st.gpsOutside": "Ihr Standort liegt außerhalb des Schillerkiez. Der Prototyp nutzt daher den Beispielstart.",
    "st.gpsFail": "Standort nicht verfügbar. Bitte die Standortfreigabe erlauben oder einen anderen Start wählen.",
    "st.loadFail": "Die Kartendaten konnten nicht geladen werden ({e}). Bitte Internetverbindung prüfen und die Seite neu laden.",
    "tt.start": "Start: {x}", "tt.goal": "Ziel: {x}", "tt.rest": "Ruhepunkt: {x}",
    "rest.bench": "Sitzbank", "rest.water": "Trinkbrunnen", "rest.park": "Park",
    "label.gps": "Mein Standort", "label.gpsAcc": "Mein Standort (± {n} m)",
    "way.footway": "Fußweg", "way.path": "Weg", "way.pedestrian": "Fußgängerzone", "way.steps": "Treppe", "way.service": "Zufahrt",
    "way.cycleway": "Rad- und Fußweg", "way.track": "Weg", "way.living_street": "Spielstraße", "way.crossing": "Fußgängerüberweg", "way.other": "unbenannte Straße",
    "sp.main": "Kühlste Route nach {goal}: {len}, etwa {min} Minuten. {pct} Prozent des Weges liegen im Schatten. ",
    "sp.via": "Der Weg führt über {streets}. ", "sp.join": ", dann ", "sp.rest": "Unterwegs gibt es {n} Ruhepunkte.",
    "sp.m": "{n} Meter", "sp.km": "{n} Kilometer",
    "dir.start": "Start: {s}, {d} geradeaus.",
    "dir.straight": "Geradeaus weiter: {s}, {d}.",
    "dir.left": "Links abbiegen: {s}, dann {d} geradeaus.",
    "dir.right": "Rechts abbiegen: {s}, dann {d} geradeaus.",
    "dir.slightLeft": "Leicht links halten: {s}, {d}.",
    "dir.slightRight": "Leicht rechts halten: {s}, {d}.",
    "dir.uturn": "Umkehren: {s}, {d}.",
    "dir.arrive": "Ziel erreicht: {x}.",
    "sp.stop": "⏹ Vorlesen stoppen",
    "app.ft1": "Schattenwege ist ein Konzeptprototyp im Rahmen der Plattform ENVGEOWISE und beruht auf einer Untersuchung zum Schillerkiez, Berlin-Neukölln.",
    "app.ft2": "Konzept und Umsetzung: Ruth Tchami · 2026",
    "app.ft3": "← Zur Projektseite ENVGEOWISE",
    "inst.close": "Hinweis schließen",
    "inst.ios": "iPhone/iPad: In Safari unten auf <strong>Teilen</strong> tippen, dann <strong>„Zum Home-Bildschirm“</strong> wählen.",
    "inst.androidFx": "Android (Firefox): Menü <strong>⋮</strong> öffnen und <strong>„Installieren“</strong> bzw. <strong>„Zum Startbildschirm hinzufügen“</strong> wählen.",
    "inst.android": "Android: Im Browser das Menü <strong>⋮</strong> öffnen und <strong>„App installieren“</strong> bzw. <strong>„Zum Startbildschirm hinzufügen“</strong> wählen.",
    "inst.safari": "Mac (Safari): Im Menü <strong>Ablage</strong> auf <strong>„Zum Dock hinzufügen“</strong> klicken.",
    "inst.firefox": "Firefox am Computer kann Web-Apps nicht installieren. Öffnen Sie diese Seite in <strong>Chrome</strong> oder <strong>Edge</strong> und klicken Sie dort in der Adressleiste auf das Installieren-Symbol.",
    "inst.desktop": "Computer (Chrome/Edge): In der Adressleiste rechts auf das <strong>Installieren-Symbol</strong> klicken, oder im Menü <strong>⋮</strong> „Schattenwege installieren“ wählen."
  };

  D.en = {
    "lang.label": "Language",
    "lang.more": "More languages (Google Translate)",
    "home.title": "Planning climate-adapted neighbourhoods and making them tangible",
    "home.tagline": "ENVGEOWISE combines geodata analysis, its own field surveys, greening and open-space planning and practical applications, so that climate adaptation measures for urban neighbourhoods are not only planned but also become useful in people's everyday lives.",
    "home.bg.h": "Background",
    "home.bg.p": "Heatwaves hit densely built, heavily sealed urban neighbourhoods particularly hard, and within them especially older people, people with disabilities and pregnant women. ENVGEOWISE is based on a study of the Schillerkiez in Berlin-Neukölln: 303 buildings, 702 streets and 143 land uses were analysed, 73 heat hotspots identified and concrete measures mapped, from street trees and climate parks to green roofs and façades.",
    "home.vn.h": "Before and after",
    "home.vn.p": "This is how the Schillerpromenade is meant to change: street trees on both sides, green roofs and façades, a small urban forest and climate-adapted mixed planting. Move the slider to compare today's state with the planned one.",
    "home.vn.altBefore": "Schillerpromenade today: sealed streets, bare trees, grey roofs",
    "home.vn.altAfter": "Planned state: street trees, green roofs and façades, urban forest around the church",
    "home.vn.planned": "Planned (AI visualisation)",
    "home.vn.today": "Today",
    "home.vn.aria": "Comparison: further left shows more of today's state, further right more of the planned state",
    "home.vn.valuetext": "{n} percent planned state",
    "home.vn.hint": "You can also use the arrow keys.",
    "home.stat.hot": "heat hotspots",
    "home.stat.trees": "planned street trees",
    "home.stat.roofs": "green roofs and façades",
    "home.stat.forest": "urban forest areas and climate parks",
    "home.vn.note": "The planned state is an AI-assisted visualisation of the planned measures, not an implemented state.",
    "home.mod.h": "Modules",
    "home.mod.desc": "An app and web application that, during heatwaves, calculates not the shortest but the coolest walking route through the Schillerkiez: shaded street sections are preferred, heat hotspots avoided and resting places shown along the way. Accessible for everyone, especially older people, people with disabilities and pregnant women.",
    "tag.a11y": "Accessibility", "tag.heat": "Heat protection", "tag.data": "Neighbourhood-level data", "tag.install": "Installable as an app",
    "home.btn.open": "Open Schattenwege →",
    "home.btn.install": "⤓ Install as app",
    "home.about.h": "About the project",
    "home.about.p1": "ENVGEOWISE combines geodata, its own surveys and open-space planning to make climate adaptation in the neighbourhood visible and usable. It is based on a study of the Schillerkiez: using official ALKIS data, OpenStreetMap, Python and QGIS, buildings, streets and land uses were analysed, heat hotspots identified, and concrete greening and open-space measures planned and georeferenced. An AI-assisted 3D visualisation shows what the neighbourhood could look like once implemented.",
    "home.about.p2": "Schattenwege makes this data useful in everyday life. The application shows not the shortest but the coolest route: street sections under tree canopies are preferred, heat hotspots avoided, and shaded resting places appear along the way. The method is designed to be transferable to other Berlin neighbourhoods.",
    "home.footer": "ENVGEOWISE · Concept and development: Ruth Tchami · 2026",

    "app.a11y": "Aa Accessible mode", "app.contrast": "◐ High contrast", "app.install": "⤓ Install app",
    "app.eyebrow": "Prototype",
    "app.h2": "The coolest route through the Schillerkiez",
    "app.intro": "Schattenwege looks for the coolest rather than the shortest route. Every street section is rated: sections under tree canopies become “cheaper”, sunny sections and heat hotspots “more expensive”. A route planner (Dijkstra) then finds the cheapest route. For comparison, the map also shows the shortest route.",
    "app.map.h": "Map of the Schillerkiez", "app.map.region": "Map with shortest and coolest route",
    "app.map.aria": "Interactive map. Tap the map to set the start or destination.",
    "app.heat": "Heatwave mode", "app.heat.aria": "Heatwave mode: show the rating of all streets",
    "lg.cool": "Coolest route", "lg.short": "Shortest route", "lg.rest": "Resting place", "lg.hot": "Heat hotspot",
    "lg.shady": "shady", "lg.partly": "partly", "lg.sunny": "sunny",
    "pl.label": "1 · 2 Start and destination", "pl.start": "Start", "pl.goal": "Destination",
    "pl.tap": "Tapping the map sets:", "pl.swap": "⇅ Swap start and destination",
    "pl.drag": "You can drag the start and destination markers on the map.",
    "pl.steps": "Avoid stairs",
    "opt.gps": "📍 My location (GPS)", "opt.example": "Example start: Schillerpromenade (north)", "opt.map": "Point on the map",
    "opt.group.own": "Location", "opt.loading": "Loading …",
    "type.pharmacy": "Pharmacy", "type.doctors": "Doctor's practice", "type.supermarket": "Supermarket", "type.convenience": "Grocery",
    "type.bakery": "Bakery", "type.chemist": "Drugstore", "type.park": "Park", "type.place": "Place",
    "res.label": "3 · 4 Rating and comparison", "col.short": "Shortest", "col.cool": "Coolest",
    "row.len": "Length", "row.time": "Walking time (gentle pace)", "row.shade": "Share in shade",
    "row.hot": "Heat hotspots crossed", "row.sunny": "Sections in full sun", "unit.min": "{n} min",
    "sum.same": "Here the coolest route is also the shortest.",
    "sum.sameShade": "Same length, but shadier: {a} → {b} in shade.",
    "sum.detour": "Detour for more shade: {d} (+{m} min). In shade: {a} → {b}.",
    "rest.some": "{n} shaded resting places along the coolest route (benches, drinking fountains, parks).",
    "rest.none": "No resting places recorded directly on the route.",
    "app.speak": "🔊 Read route aloud",
    "steps.label": "5 · Directions (coolest route)",
    "basis.label": "Basis", "basis.h": "Where the rating comes from",
    "basis.p": "Streets, trees, benches and drinking fountains come from OpenStreetMap. A section counts as shaded if a tree stands less than about 9 m away. Heat hotspots from our own study are additionally rated as “expensive”.",
    "data.info": "{e} path sections, {t} trees", "data.hot": ", {n} heat hotspots from our own study.", "data.nohot": ". Our own hotspot data has not been added yet.",
    "st.loading": "Loading streets, trees and resting places from OpenStreetMap …",
    "st.far": "The start or destination is too far from the path network.",
    "st.noroute": "No walking route was found between start and destination.",
    "st.outside": "Please choose a point in the Schillerkiez.",
    "st.gpsNo": "Your device does not support location services.",
    "st.gpsWait": "Determining your location …",
    "st.gpsOutside": "Your location is outside the Schillerkiez, so the prototype uses the example start.",
    "st.gpsFail": "Location unavailable. Please allow location access or choose another start.",
    "st.loadFail": "The map data could not be loaded ({e}). Please check your internet connection and reload the page.",
    "tt.start": "Start: {x}", "tt.goal": "Destination: {x}", "tt.rest": "Resting place: {x}",
    "rest.bench": "Bench", "rest.water": "Drinking fountain", "rest.park": "Park",
    "label.gps": "My location", "label.gpsAcc": "My location (± {n} m)",
    "way.footway": "Footpath", "way.path": "Path", "way.pedestrian": "Pedestrian zone", "way.steps": "Stairs", "way.service": "Access road",
    "way.cycleway": "Cycle and footpath", "way.track": "Track", "way.living_street": "Play street", "way.crossing": "pedestrian crossing", "way.other": "unnamed street",
    "sp.main": "Coolest route to {goal}: {len}, about {min} minutes. {pct} percent of the route is in the shade. ",
    "sp.via": "The route goes via {streets}. ", "sp.join": ", then ", "sp.rest": "There are {n} resting places along the way.",
    "sp.m": "{n} metres", "sp.km": "{n} kilometres",
    "dir.start": "Start on {s} and walk {d}.",
    "dir.straight": "Continue straight on {s} for {d}.",
    "dir.left": "Turn left onto {s} and walk {d}.",
    "dir.right": "Turn right onto {s} and walk {d}.",
    "dir.slightLeft": "Bear left onto {s} and walk {d}.",
    "dir.slightRight": "Bear right onto {s} and walk {d}.",
    "dir.uturn": "Turn around on {s} and walk {d}.",
    "dir.arrive": "You have arrived: {x}.",
    "sp.stop": "⏹ Stop reading",
    "app.ft1": "Schattenwege is a concept prototype within the ENVGEOWISE platform and is based on a study of the Schillerkiez, Berlin-Neukölln.",
    "app.ft2": "Concept and development: Ruth Tchami · 2026",
    "app.ft3": "← Back to the ENVGEOWISE project page",
    "inst.close": "Close hint",
    "inst.ios": "iPhone/iPad: in Safari, tap <strong>Share</strong> at the bottom, then choose <strong>“Add to Home Screen”</strong>.",
    "inst.androidFx": "Android (Firefox): open the menu <strong>⋮</strong> and choose <strong>“Install”</strong> or <strong>“Add to Home screen”</strong>.",
    "inst.android": "Android: open the browser menu <strong>⋮</strong> and choose <strong>“Install app”</strong> or <strong>“Add to Home screen”</strong>.",
    "inst.safari": "Mac (Safari): in the <strong>File</strong> menu, click <strong>“Add to Dock”</strong>.",
    "inst.firefox": "Firefox on desktop cannot install web apps. Open this page in <strong>Chrome</strong> or <strong>Edge</strong> and click the install icon in the address bar.",
    "inst.desktop": "Computer (Chrome/Edge): click the <strong>install icon</strong> on the right of the address bar, or choose “Install Schattenwege” in the menu <strong>⋮</strong>."
  };

  D.fr = {
    "lang.label": "Langue",
    "lang.more": "Autres langues (Google Traduction)",
    "home.title": "Planifier des quartiers adaptés au climat et les rendre concrets",
    "home.tagline": "ENVGEOWISE associe l'analyse de géodonnées, des relevés de terrain propres, la planification de la végétalisation et des espaces libres ainsi que des applications concrètes, afin que les mesures d'adaptation au climat des quartiers urbains ne soient pas seulement planifiées, mais deviennent aussi utiles dans la vie quotidienne des habitants.",
    "home.bg.h": "Contexte",
    "home.bg.p": "Les vagues de chaleur frappent particulièrement durement les quartiers denses et fortement imperméabilisés, et dans ces quartiers surtout les personnes âgées, les personnes en situation de handicap et les femmes enceintes. ENVGEOWISE repose sur une étude du Schillerkiez à Berlin-Neukölln : 303 bâtiments, 702 rues et 143 usages du sol ont été analysés, 73 points chauds identifiés et des mesures concrètes cartographiées, des arbres d'alignement aux parcs climatiques en passant par les toits et façades végétalisés.",
    "home.vn.h": "Avant et après",
    "home.vn.p": "Voici comment la Schillerpromenade doit évoluer : arbres d'alignement des deux côtés, toits et façades végétalisés, une petite forêt urbaine et une plantation mixte adaptée au climat. Faites glisser le curseur pour comparer l'état actuel et l'état prévu.",
    "home.vn.altBefore": "La Schillerpromenade aujourd'hui : rues imperméabilisées, arbres dénudés, toits gris",
    "home.vn.altAfter": "État prévu : arbres d'alignement, toits et façades végétalisés, forêt urbaine autour de l'église",
    "home.vn.planned": "Prévu (visualisation IA)",
    "home.vn.today": "Aujourd'hui",
    "home.vn.aria": "Comparaison : vers la gauche davantage l'état actuel, vers la droite davantage l'état prévu",
    "home.vn.valuetext": "{n} pour cent d'état prévu",
    "home.vn.hint": "Utilisable aussi avec les touches fléchées.",
    "home.stat.hot": "points chauds",
    "home.stat.trees": "arbres d'alignement prévus",
    "home.stat.roofs": "toits et façades végétalisés",
    "home.stat.forest": "surfaces de forêt urbaine et parcs climatiques",
    "home.vn.note": "L'état prévu est une visualisation, assistée par IA, des mesures planifiées, et non un état réalisé.",
    "home.mod.h": "Modules",
    "home.mod.desc": "Une application mobile et web qui, pendant les vagues de chaleur, calcule non pas le chemin le plus court mais le plus frais à travers le Schillerkiez : les tronçons ombragés sont privilégiés, les points chauds évités et des lieux de repos indiqués en chemin. Accessible à tous, en particulier aux personnes âgées, aux personnes en situation de handicap et aux femmes enceintes.",
    "tag.a11y": "Accessibilité", "tag.heat": "Protection contre la chaleur", "tag.data": "Données à l'échelle du quartier", "tag.install": "Installable comme application",
    "home.btn.open": "Ouvrir Schattenwege →",
    "home.btn.install": "⤓ Installer l'application",
    "home.about.h": "À propos du projet",
    "home.about.p1": "ENVGEOWISE associe géodonnées, relevés propres et planification des espaces libres pour rendre l'adaptation au climat visible et utile dans le quartier. Le projet repose sur une étude du Schillerkiez : à l'aide des données officielles ALKIS, d'OpenStreetMap, de Python et de QGIS, les bâtiments, les rues et les usages du sol ont été analysés, les points chauds identifiés, et des mesures concrètes de végétalisation et d'aménagement planifiées et géoréférencées. Une visualisation 3D assistée par IA montre à quoi pourrait ressembler le quartier une fois les mesures réalisées.",
    "home.about.p2": "Schattenwege rend ces données utiles au quotidien. L'application montre non pas le chemin le plus court mais le plus frais : les tronçons sous la canopée des arbres sont privilégiés, les points chauds évités, et des lieux de repos ombragés apparaissent en chemin. La méthode est conçue pour être transposable à d'autres quartiers de Berlin.",
    "home.footer": "ENVGEOWISE · Conception et réalisation : Ruth Tchami · 2026",

    "app.a11y": "Aa Mode accessible", "app.contrast": "◐ Contraste élevé", "app.install": "⤓ Installer l'app",
    "app.eyebrow": "Prototype",
    "app.h2": "Le chemin le plus frais à travers le Schillerkiez",
    "app.intro": "Schattenwege ne cherche pas le chemin le plus court mais le plus frais. Chaque tronçon de rue est évalué : les tronçons sous les arbres deviennent « moins chers », les tronçons ensoleillés et les points chauds « plus chers ». Un calculateur d'itinéraire (Dijkstra) cherche ensuite le chemin le moins cher. Pour comparaison, la carte montre aussi le chemin le plus court.",
    "app.map.h": "Carte du Schillerkiez", "app.map.region": "Carte avec le chemin le plus court et le plus frais",
    "app.map.aria": "Carte interactive. Touchez la carte pour définir le départ ou la destination.",
    "app.heat": "Mode canicule", "app.heat.aria": "Mode canicule : afficher l'évaluation de toutes les rues",
    "lg.cool": "Chemin le plus frais", "lg.short": "Chemin le plus court", "lg.rest": "Lieu de repos", "lg.hot": "Point chaud",
    "lg.shady": "ombragé", "lg.partly": "en partie", "lg.sunny": "ensoleillé",
    "pl.label": "1 · 2 Départ et destination", "pl.start": "Départ", "pl.goal": "Destination",
    "pl.tap": "Toucher la carte définit :", "pl.swap": "⇅ Inverser départ et destination",
    "pl.drag": "Les repères de départ et de destination peuvent être déplacés sur la carte.",
    "pl.steps": "Éviter les escaliers",
    "opt.gps": "📍 Ma position (GPS)", "opt.example": "Départ d'exemple : Schillerpromenade (nord)", "opt.map": "Point sur la carte",
    "opt.group.own": "Position", "opt.loading": "Chargement …",
    "type.pharmacy": "Pharmacie", "type.doctors": "Cabinet médical", "type.supermarket": "Supermarché", "type.convenience": "Épicerie",
    "type.bakery": "Boulangerie", "type.chemist": "Droguerie", "type.park": "Parc", "type.place": "Lieu",
    "res.label": "3 · 4 Évaluation et comparaison", "col.short": "Plus court", "col.cool": "Plus frais",
    "row.len": "Longueur", "row.time": "Temps de marche (allure calme)", "row.shade": "Part à l'ombre",
    "row.hot": "Points chauds traversés", "row.sunny": "Tronçons en plein soleil", "unit.min": "{n} min",
    "sum.same": "Ici, le chemin le plus frais est aussi le plus court.",
    "sum.sameShade": "Même longueur, mais plus ombragé : {a} → {b} à l'ombre.",
    "sum.detour": "Détour pour plus d'ombre : {d} (+{m} min). À l'ombre : {a} → {b}.",
    "rest.some": "{n} lieux de repos ombragés le long du chemin le plus frais (bancs, fontaines, parcs).",
    "rest.none": "Aucun lieu de repos répertorié directement sur le chemin.",
    "app.speak": "🔊 Lire l'itinéraire",
    "steps.label": "5 · Itinéraire (chemin le plus frais)",
    "basis.label": "Base", "basis.h": "D'où vient l'évaluation",
    "basis.p": "Les rues, les arbres, les bancs et les fontaines proviennent d'OpenStreetMap. Un tronçon est considéré comme ombragé si un arbre se trouve à moins d'environ 9 m. Les points chauds issus de notre propre étude sont en plus évalués comme « chers ».",
    "data.info": "{e} tronçons, {t} arbres", "data.hot": ", {n} points chauds issus de notre propre étude.", "data.nohot": ". Nos propres données de points chauds ne sont pas encore intégrées.",
    "st.loading": "Chargement des rues, arbres et lieux de repos depuis OpenStreetMap …",
    "st.far": "Le départ ou la destination est trop éloigné du réseau de chemins.",
    "st.noroute": "Aucun chemin piéton n'a été trouvé entre le départ et la destination.",
    "st.outside": "Veuillez choisir un point dans le Schillerkiez.",
    "st.gpsNo": "Votre appareil ne prend pas en charge la localisation.",
    "st.gpsWait": "Localisation en cours …",
    "st.gpsOutside": "Votre position est en dehors du Schillerkiez ; le prototype utilise donc le départ d'exemple.",
    "st.gpsFail": "Position indisponible. Autorisez l'accès à la localisation ou choisissez un autre départ.",
    "st.loadFail": "Les données cartographiques n'ont pas pu être chargées ({e}). Vérifiez votre connexion Internet et rechargez la page.",
    "tt.start": "Départ : {x}", "tt.goal": "Destination : {x}", "tt.rest": "Lieu de repos : {x}",
    "rest.bench": "Banc", "rest.water": "Fontaine d'eau potable", "rest.park": "Parc",
    "label.gps": "Ma position", "label.gpsAcc": "Ma position (± {n} m)",
    "way.footway": "Chemin piéton", "way.path": "Sentier", "way.pedestrian": "Zone piétonne", "way.steps": "Escalier", "way.service": "Voie d'accès",
    "way.cycleway": "Piste cyclable et piétonne", "way.track": "Chemin", "way.living_street": "Rue résidentielle", "way.crossing": "passage piéton", "way.other": "rue sans nom",
    "sp.main": "Chemin le plus frais vers {goal} : {len}, environ {min} minutes. {pct} pour cent du trajet est à l'ombre. ",
    "sp.via": "Le chemin passe par {streets}. ", "sp.join": ", puis ", "sp.rest": "Il y a {n} lieux de repos en chemin.",
    "sp.m": "{n} mètres", "sp.km": "{n} kilomètres",
    "dir.start": "Partez sur {s} et marchez {d}.",
    "dir.straight": "Continuez tout droit sur {s} pendant {d}.",
    "dir.left": "Tournez à gauche sur {s} et marchez {d}.",
    "dir.right": "Tournez à droite sur {s} et marchez {d}.",
    "dir.slightLeft": "Serrez à gauche sur {s} et marchez {d}.",
    "dir.slightRight": "Serrez à droite sur {s} et marchez {d}.",
    "dir.uturn": "Faites demi-tour sur {s} et marchez {d}.",
    "dir.arrive": "Vous êtes arrivé : {x}.",
    "sp.stop": "⏹ Arrêter la lecture",
    "app.ft1": "Schattenwege est un prototype conceptuel de la plateforme ENVGEOWISE et repose sur une étude du Schillerkiez, Berlin-Neukölln.",
    "app.ft2": "Conception et réalisation : Ruth Tchami · 2026",
    "app.ft3": "← Retour à la page du projet ENVGEOWISE",
    "inst.close": "Fermer l'indication",
    "inst.ios": "iPhone/iPad : dans Safari, touchez <strong>Partager</strong> en bas, puis choisissez <strong>« Sur l'écran d'accueil »</strong>.",
    "inst.androidFx": "Android (Firefox) : ouvrez le menu <strong>⋮</strong> et choisissez <strong>« Installer »</strong> ou <strong>« Ajouter à l'écran d'accueil »</strong>.",
    "inst.android": "Android : ouvrez le menu du navigateur <strong>⋮</strong> et choisissez <strong>« Installer l'application »</strong> ou <strong>« Ajouter à l'écran d'accueil »</strong>.",
    "inst.safari": "Mac (Safari) : dans le menu <strong>Fichier</strong>, cliquez sur <strong>« Ajouter au Dock »</strong>.",
    "inst.firefox": "Firefox sur ordinateur ne peut pas installer d'applications web. Ouvrez cette page dans <strong>Chrome</strong> ou <strong>Edge</strong> et cliquez sur l'icône d'installation dans la barre d'adresse.",
    "inst.desktop": "Ordinateur (Chrome/Edge) : cliquez sur l'<strong>icône d'installation</strong> à droite de la barre d'adresse, ou choisissez « Installer Schattenwege » dans le menu <strong>⋮</strong>."
  };

  D.tr = {
    "lang.label": "Dil",
    "lang.more": "Diğer diller (Google Çeviri)",
    "home.title": "İklime uyumlu mahalleler planlamak ve yaşanır kılmak",
    "home.tagline": "ENVGEOWISE; coğrafi veri analizini, kendi saha çalışmalarını, yeşillendirme ve açık alan planlamasını ve somut uygulamaları bir araya getirir. Amaç, kentsel mahalleler için iklim uyum önlemlerini yalnızca planlamak değil, insanların günlük yaşamında da kullanılabilir hale getirmektir.",
    "home.bg.h": "Arka plan",
    "home.bg.p": "Sıcak hava dalgaları yoğun yapılaşmış ve büyük ölçüde betonlaşmış mahalleleri özellikle sert etkiler; bu mahallelerde de en çok yaşlıları, engelli bireyleri ve hamile kadınları. ENVGEOWISE, Berlin-Neukölln'deki Schillerkiez üzerine yapılan bir çalışmaya dayanır: 303 bina, 702 sokak ve 143 arazi kullanımı analiz edildi, 73 sıcak nokta belirlendi ve sokak ağaçlarından iklim parklarına, yeşil çatı ve cephelere kadar somut önlemler haritalandı.",
    "home.vn.h": "Önce ve sonra",
    "home.vn.p": "Schillerpromenade şöyle değişmeli: iki yanda sokak ağaçları, yeşil çatılar ve cepheler, küçük bir kent ormanı ve iklime uyumlu karışık bitkilendirme. Bugünkü ve planlanan durumu karşılaştırmak için kaydırıcıyı hareket ettirin.",
    "home.vn.altBefore": "Schillerpromenade bugün: betonlaşmış sokaklar, çıplak ağaçlar, gri çatılar",
    "home.vn.altAfter": "Planlanan durum: sokak ağaçları, yeşil çatı ve cepheler, kilisenin çevresinde kent ormanı",
    "home.vn.planned": "Planlanan (yapay zekâ görselleştirmesi)",
    "home.vn.today": "Bugün",
    "home.vn.aria": "Karşılaştırma: sola doğru daha çok bugünkü durum, sağa doğru daha çok planlanan durum",
    "home.vn.valuetext": "Yüzde {n} planlanan durum",
    "home.vn.hint": "Ok tuşlarıyla da kullanılabilir.",
    "home.stat.hot": "sıcak nokta",
    "home.stat.trees": "planlanan sokak ağacı",
    "home.stat.roofs": "yeşil çatı ve cephe",
    "home.stat.forest": "kent ormanı alanı ve iklim parkı",
    "home.vn.note": "Planlanan durum, planlanan önlemlerin yapay zekâ destekli bir görselleştirmesidir; hayata geçirilmiş bir durum değildir.",
    "home.mod.h": "Modüller",
    "home.mod.desc": "Sıcak hava dalgalarında Schillerkiez'de en kısa değil, en serin yürüyüş yolunu hesaplayan bir uygulama ve web uygulaması: Gölgeli sokak bölümleri tercih edilir, sıcak noktalardan kaçınılır ve yol üzerindeki dinlenme yerleri gösterilir. Herkes için erişilebilir; özellikle yaşlılar, engelli bireyler ve hamile kadınlar için.",
    "tag.a11y": "Erişilebilirlik", "tag.heat": "Sıcaktan korunma", "tag.data": "Mahalle ölçeğinde veri", "tag.install": "Uygulama olarak yüklenebilir",
    "home.btn.open": "Schattenwege'yi aç →",
    "home.btn.install": "⤓ Uygulama olarak yükle",
    "home.about.h": "Proje hakkında",
    "home.about.p1": "ENVGEOWISE, iklim uyumunu mahallede görünür ve kullanılabilir kılmak için coğrafi verileri, kendi saha verilerini ve açık alan planlamasını birleştirir. Temelinde Schillerkiez üzerine bir çalışma vardır: Resmî ALKIS verileri, OpenStreetMap, Python ve QGIS ile binalar, sokaklar ve arazi kullanımları analiz edildi, sıcak noktalar belirlendi ve somut yeşillendirme ve açık alan önlemleri planlanıp coğrafi olarak konumlandırıldı. Yapay zekâ destekli bir 3B görselleştirme, mahallenin uygulamadan sonra nasıl görünebileceğini gösterir.",
    "home.about.p2": "Schattenwege bu verileri günlük yaşamda kullanılabilir kılar. Uygulama en kısa değil, en serin yolu gösterir: Ağaç gölgesindeki sokak bölümleri tercih edilir, sıcak noktalardan kaçınılır ve yol boyunca gölgeli dinlenme yerleri görünür. Yöntem, Berlin'in diğer mahallelerine de aktarılabilecek şekilde tasarlanmıştır.",
    "home.footer": "ENVGEOWISE · Konsept ve uygulama: Ruth Tchami · 2026",

    "app.a11y": "Aa Erişilebilir mod", "app.contrast": "◐ Yüksek kontrast", "app.install": "⤓ Uygulamayı yükle",
    "app.eyebrow": "Prototip",
    "app.h2": "Schillerkiez'de en serin yol",
    "app.intro": "Schattenwege en kısa yolu değil, en serin yolu arar. Her sokak bölümü değerlendirilir: Ağaç gölgesindeki bölümler „daha ucuz“, güneşli bölümler ve sıcak noktalar „daha pahalı“ olur. Ardından bir rota planlayıcı (Dijkstra) en ucuz yolu bulur. Karşılaştırma için harita en kısa yolu da gösterir.",
    "app.map.h": "Schillerkiez haritası", "app.map.region": "En kısa ve en serin yolu gösteren harita",
    "app.map.aria": "Etkileşimli harita. Başlangıç veya varış noktasını belirlemek için haritaya dokunun.",
    "app.heat": "Sıcak hava modu", "app.heat.aria": "Sıcak hava modu: tüm sokakların değerlendirmesini göster",
    "lg.cool": "En serin yol", "lg.short": "En kısa yol", "lg.rest": "Dinlenme yeri", "lg.hot": "Sıcak nokta",
    "lg.shady": "gölgeli", "lg.partly": "kısmen", "lg.sunny": "güneşli",
    "pl.label": "1 · 2 Başlangıç ve varış", "pl.start": "Başlangıç", "pl.goal": "Varış",
    "pl.tap": "Haritaya dokunmak şunu belirler:", "pl.swap": "⇅ Başlangıç ve varışı değiştir",
    "pl.drag": "Başlangıç ve varış işaretlerini harita üzerinde sürükleyebilirsiniz.",
    "pl.steps": "Merdivenlerden kaçın",
    "opt.gps": "📍 Konumum (GPS)", "opt.example": "Örnek başlangıç: Schillerpromenade (kuzey)", "opt.map": "Haritada bir nokta",
    "opt.group.own": "Konum", "opt.loading": "Yükleniyor …",
    "type.pharmacy": "Eczane", "type.doctors": "Doktor muayenehanesi", "type.supermarket": "Süpermarket", "type.convenience": "Bakkal",
    "type.bakery": "Fırın", "type.chemist": "Drogeri", "type.park": "Park", "type.place": "Yer",
    "res.label": "3 · 4 Değerlendirme ve karşılaştırma", "col.short": "En kısa", "col.cool": "En serin",
    "row.len": "Uzunluk", "row.time": "Yürüme süresi (sakin tempo)", "row.shade": "Gölgedeki oran",
    "row.hot": "Geçilen sıcak noktalar", "row.sunny": "Tam güneşteki bölümler", "unit.min": "{n} dk",
    "sum.same": "Burada en serin yol aynı zamanda en kısa yoldur.",
    "sum.sameShade": "Aynı uzunlukta ama daha gölgeli: gölgede {a} → {b}.",
    "sum.detour": "Daha fazla gölge için ek yol: {d} (+{m} dk). Gölgede: {a} → {b}.",
    "rest.some": "En serin yol boyunca {n} gölgeli dinlenme yeri (banklar, çeşmeler, parklar).",
    "rest.none": "Yolun hemen üzerinde kayıtlı dinlenme yeri yok.",
    "app.speak": "🔊 Rotayı sesli oku",
    "steps.label": "5 · Yol tarifi (en serin yol)",
    "basis.label": "Dayanak", "basis.h": "Değerlendirme nereden geliyor",
    "basis.p": "Sokaklar, ağaçlar, banklar ve çeşmeler OpenStreetMap'ten gelir. Yaklaşık 9 m'den daha yakında bir ağaç varsa bölüm gölgeli sayılır. Kendi çalışmamızdaki sıcak noktalar ayrıca „pahalı“ olarak değerlendirilir.",
    "data.info": "{e} yol bölümü, {t} ağaç", "data.hot": ", kendi çalışmamızdan {n} sıcak nokta.", "data.nohot": ". Kendi sıcak nokta verilerimiz henüz eklenmedi.",
    "st.loading": "Sokaklar, ağaçlar ve dinlenme yerleri OpenStreetMap'ten yükleniyor …",
    "st.far": "Başlangıç veya varış noktası yol ağına çok uzak.",
    "st.noroute": "Başlangıç ile varış arasında yürüyüş yolu bulunamadı.",
    "st.outside": "Lütfen Schillerkiez içinde bir nokta seçin.",
    "st.gpsNo": "Cihazınız konum belirlemeyi desteklemiyor.",
    "st.gpsWait": "Konum belirleniyor …",
    "st.gpsOutside": "Konumunuz Schillerkiez dışında; bu nedenle prototip örnek başlangıcı kullanıyor.",
    "st.gpsFail": "Konum alınamadı. Lütfen konum iznini verin veya başka bir başlangıç seçin.",
    "st.loadFail": "Harita verileri yüklenemedi ({e}). Lütfen internet bağlantınızı kontrol edip sayfayı yeniden yükleyin.",
    "tt.start": "Başlangıç: {x}", "tt.goal": "Varış: {x}", "tt.rest": "Dinlenme yeri: {x}",
    "rest.bench": "Bank", "rest.water": "İçme suyu çeşmesi", "rest.park": "Park",
    "label.gps": "Konumum", "label.gpsAcc": "Konumum (± {n} m)",
    "way.footway": "Yaya yolu", "way.path": "Patika", "way.pedestrian": "Yaya bölgesi", "way.steps": "Merdiven", "way.service": "Servis yolu",
    "way.cycleway": "Bisiklet ve yaya yolu", "way.track": "Toprak yol", "way.living_street": "Oyun sokağı", "way.crossing": "yaya geçidi", "way.other": "isimsiz sokak",
    "sp.main": "{goal} için en serin yol: {len}, yaklaşık {min} dakika. Yolun yüzde {pct} kadarı gölgede. ",
    "sp.via": "Yol {streets} üzerinden geçiyor. ", "sp.join": ", sonra ", "sp.rest": "Yol üzerinde {n} dinlenme yeri var.",
    "sp.m": "{n} metre", "sp.km": "{n} kilometre",
    "dir.start": "{s} üzerinden başlayın ve {d} yürüyün.",
    "dir.straight": "{s} üzerinde {d} düz devam edin.",
    "dir.left": "Sola dönün: {s}, ardından {d} yürüyün.",
    "dir.right": "Sağa dönün: {s}, ardından {d} yürüyün.",
    "dir.slightLeft": "Hafif sola: {s}, {d} yürüyün.",
    "dir.slightRight": "Hafif sağa: {s}, {d} yürüyün.",
    "dir.uturn": "Geri dönün: {s}, {d} yürüyün.",
    "dir.arrive": "Varış noktasına ulaştınız: {x}.",
    "sp.stop": "⏹ Okumayı durdur",
    "app.ft1": "Schattenwege, ENVGEOWISE platformu kapsamında bir konsept prototiptir ve Berlin-Neukölln'deki Schillerkiez üzerine yapılan bir çalışmaya dayanır.",
    "app.ft2": "Konsept ve uygulama: Ruth Tchami · 2026",
    "app.ft3": "← ENVGEOWISE proje sayfasına dön",
    "inst.close": "İpucunu kapat",
    "inst.ios": "iPhone/iPad: Safari'de alttaki <strong>Paylaş</strong> düğmesine dokunun, ardından <strong>„Ana Ekrana Ekle“</strong> seçeneğini seçin.",
    "inst.androidFx": "Android (Firefox): <strong>⋮</strong> menüsünü açın ve <strong>„Yükle“</strong> ya da <strong>„Ana ekrana ekle“</strong> seçeneğini seçin.",
    "inst.android": "Android: Tarayıcı menüsünü <strong>⋮</strong> açın ve <strong>„Uygulamayı yükle“</strong> ya da <strong>„Ana ekrana ekle“</strong> seçeneğini seçin.",
    "inst.safari": "Mac (Safari): <strong>Dosya</strong> menüsünde <strong>„Dock'a Ekle“</strong> seçeneğine tıklayın.",
    "inst.firefox": "Bilgisayardaki Firefox web uygulamalarını yükleyemez. Bu sayfayı <strong>Chrome</strong> veya <strong>Edge</strong>'de açın ve adres çubuğundaki yükleme simgesine tıklayın.",
    "inst.desktop": "Bilgisayar (Chrome/Edge): Adres çubuğunun sağındaki <strong>yükleme simgesine</strong> tıklayın veya <strong>⋮</strong> menüsünde „Schattenwege'yi yükle“ seçeneğini seçin."
  };

  D.ar = {
    "lang.label": "اللغة",
    "lang.more": "لغات أخرى (ترجمة Google)",
    "home.title": "تخطيط أحياء متكيّفة مع المناخ وجعلها ملموسة",
    "home.tagline": "يجمع ENVGEOWISE بين تحليل البيانات الجغرافية والمسوحات الميدانية الخاصة وتخطيط التشجير والمساحات المفتوحة وتطبيقات عملية، حتى لا تبقى إجراءات التكيّف مع المناخ في الأحياء الحضرية مجرد خطط، بل تصبح مفيدة في الحياة اليومية للناس.",
    "home.bg.h": "الخلفية",
    "home.bg.p": "تضرب موجات الحرّ الأحياءَ الكثيفة البناء والمغطاة بالإسفلت بشدة خاصة، وداخل هذه الأحياء تصيب كبار السن والأشخاص ذوي الإعاقة والحوامل أكثر من غيرهم. يستند ENVGEOWISE إلى دراسة عن حي شيلركيتس (Schillerkiez) في برلين-نويكولن: جرى تحليل 303 مبانٍ و702 شارع و143 استخدامًا للأراضي، وتحديد 73 بؤرة حرارية، ورسم خرائط لإجراءات ملموسة، من أشجار الشوارع والحدائق المناخية إلى الأسطح والواجهات الخضراء.",
    "home.vn.h": "قبل وبعد",
    "home.vn.p": "هكذا يُفترض أن يتغيّر شارع شيلربروميناده (Schillerpromenade): أشجار على جانبي الشارع، وأسطح وواجهات خضراء، وغابة حضرية صغيرة، وزراعة مختلطة متكيّفة مع المناخ. حرّك المؤشر للمقارنة بين الوضع الحالي والوضع المخطط له.",
    "home.vn.altBefore": "شيلربروميناده اليوم: شوارع مغطاة بالإسفلت، أشجار عارية، أسطح رمادية",
    "home.vn.altAfter": "الوضع المخطط له: أشجار شوارع، أسطح وواجهات خضراء، غابة حضرية حول الكنيسة",
    "home.vn.planned": "مخطط له (تصوّر بالذكاء الاصطناعي)",
    "home.vn.today": "اليوم",
    "home.vn.aria": "مقارنة: إلى اليسار يظهر الوضع الحالي أكثر، وإلى اليمين يظهر الوضع المخطط له أكثر",
    "home.vn.valuetext": "{n} بالمئة من الوضع المخطط له",
    "home.vn.hint": "يمكن الاستخدام أيضًا بمفاتيح الأسهم.",
    "home.stat.hot": "بؤرة حرارية",
    "home.stat.trees": "شجرة شارع مخطط لها",
    "home.stat.roofs": "أسطح وواجهات خضراء",
    "home.stat.forest": "مساحات غابات حضرية وحدائق مناخية",
    "home.vn.note": "الوضع المخطط له تصوّر بمساعدة الذكاء الاصطناعي للإجراءات المخططة، وليس وضعًا منفّذًا.",
    "home.mod.h": "الوحدات",
    "home.mod.desc": "تطبيق للهاتف والويب يحسب أثناء موجات الحرّ أبرد طريق للمشي عبر حي شيلركيتس بدلًا من أقصر طريق: تُفضَّل مقاطع الشوارع المظللة، وتُتجنَّب البؤر الحرارية، وتُعرض أماكن الاستراحة على الطريق. مصمَّم ليكون في متناول الجميع، ولا سيما كبار السن والأشخاص ذوي الإعاقة والحوامل.",
    "tag.a11y": "إمكانية الوصول", "tag.heat": "الحماية من الحرّ", "tag.data": "بيانات على مستوى الحي", "tag.install": "قابل للتثبيت كتطبيق",
    "home.btn.open": "← افتح Schattenwege",
    "home.btn.install": "⤓ ثبّت كتطبيق",
    "home.about.h": "عن المشروع",
    "home.about.p1": "يجمع ENVGEOWISE بين البيانات الجغرافية والمسوحات الخاصة وتخطيط المساحات المفتوحة لجعل التكيّف مع المناخ في الحي مرئيًا وقابلًا للاستخدام. يقوم المشروع على دراسة لحي شيلركيتس: باستخدام بيانات ALKIS الرسمية وOpenStreetMap وPython وQGIS جرى تحليل المباني والشوارع واستخدامات الأراضي، وتحديد البؤر الحرارية، وتخطيط إجراءات ملموسة للتشجير والمساحات المفتوحة وتحديد مواقعها جغرافيًا. ويُظهر تصوّر ثلاثي الأبعاد بمساعدة الذكاء الاصطناعي كيف قد يبدو الحي بعد التنفيذ.",
    "home.about.p2": "يجعل Schattenwege هذه البيانات مفيدة في الحياة اليومية. يعرض التطبيق أبرد طريق بدلًا من أقصره: تُفضَّل مقاطع الشوارع تحت ظلال الأشجار، وتُتجنَّب البؤر الحرارية، وتظهر أماكن استراحة مظللة على الطريق. صُمّمت الطريقة بحيث يمكن نقلها إلى أحياء أخرى في برلين.",
    "home.footer": "ENVGEOWISE · الفكرة والتنفيذ: Ruth Tchami · 2026",

    "app.a11y": "Aa وضع سهولة الوصول", "app.contrast": "◐ تباين عالٍ", "app.install": "⤓ ثبّت التطبيق",
    "app.eyebrow": "نموذج أولي",
    "app.h2": "أبرد طريق عبر حي شيلركيتس",
    "app.intro": "لا يبحث Schattenwege عن أقصر طريق، بل عن أبرده. يُقيَّم كل مقطع من الشارع: المقاطع تحت ظلال الأشجار تصبح «أرخص»، والمقاطع المشمسة والبؤر الحرارية «أغلى». ثم يبحث مخطط مسارات (خوارزمية دايكسترا) عن الطريق الأرخص. وللمقارنة تعرض الخريطة أيضًا أقصر طريق.",
    "app.map.h": "خريطة حي شيلركيتس", "app.map.region": "خريطة بأقصر طريق وأبرد طريق",
    "app.map.aria": "خريطة تفاعلية. المس الخريطة لتحديد نقطة البداية أو الوجهة.",
    "app.heat": "وضع موجة الحرّ", "app.heat.aria": "وضع موجة الحرّ: عرض تقييم جميع الشوارع",
    "lg.cool": "أبرد طريق", "lg.short": "أقصر طريق", "lg.rest": "مكان استراحة", "lg.hot": "بؤرة حرارية",
    "lg.shady": "مظلل", "lg.partly": "جزئيًا", "lg.sunny": "مشمس",
    "pl.label": "1 · 2 البداية والوجهة", "pl.start": "البداية", "pl.goal": "الوجهة",
    "pl.tap": "لمس الخريطة يحدّد:", "pl.swap": "⇅ تبديل البداية والوجهة",
    "pl.drag": "يمكنك سحب علامتي البداية والوجهة على الخريطة.",
    "pl.steps": "تجنّب الدرج",
    "opt.gps": "📍 موقعي (GPS)", "opt.example": "بداية نموذجية: شيلربروميناده (الشمال)", "opt.map": "نقطة على الخريطة",
    "opt.group.own": "الموقع", "opt.loading": "جارٍ التحميل …",
    "type.pharmacy": "صيدلية", "type.doctors": "عيادة طبيب", "type.supermarket": "سوبرماركت", "type.convenience": "بقالة",
    "type.bakery": "مخبز", "type.chemist": "متجر أدوات صحية", "type.park": "حديقة", "type.place": "مكان",
    "res.label": "3 · 4 التقييم والمقارنة", "col.short": "الأقصر", "col.cool": "الأبرد",
    "row.len": "الطول", "row.time": "مدة المشي (بخطى هادئة)", "row.shade": "النسبة في الظل",
    "row.hot": "البؤر الحرارية التي يمرّ بها", "row.sunny": "مقاطع تحت الشمس المباشرة", "unit.min": "{n} دقيقة",
    "sum.same": "هنا أبرد طريق هو أيضًا أقصر طريق.",
    "sum.sameShade": "بنفس الطول لكن أكثر ظلًا: في الظل {a} ← {b}.",
    "sum.detour": "مسافة إضافية من أجل ظلّ أكثر: {d} (+{m} دقيقة). في الظل: {a} ← {b}.",
    "rest.some": "{n} أماكن استراحة مظللة على طول أبرد طريق (مقاعد، نوافير مياه للشرب، حدائق).",
    "rest.none": "لا توجد أماكن استراحة مسجّلة مباشرة على الطريق.",
    "app.speak": "🔊 اقرأ المسار بصوت عالٍ",
    "steps.label": "5 · وصف الطريق (أبرد طريق)",
    "basis.label": "الأساس", "basis.h": "من أين يأتي التقييم",
    "basis.p": "الشوارع والأشجار والمقاعد ونوافير الشرب مأخوذة من OpenStreetMap. يُعدّ المقطع مظللًا إذا كانت هناك شجرة على بعد أقل من 9 أمتار تقريبًا. وتُقيَّم البؤر الحرارية من دراستنا الخاصة إضافةً على أنها «غالية».",
    "data.info": "{e} مقطع طريق، {t} شجرة", "data.hot": "، {n} بؤرة حرارية من دراستنا الخاصة.", "data.nohot": ". لم تُضَف بعد بيانات البؤر الحرارية الخاصة بنا.",
    "st.loading": "جارٍ تحميل الشوارع والأشجار وأماكن الاستراحة من OpenStreetMap …",
    "st.far": "نقطة البداية أو الوجهة بعيدة جدًا عن شبكة الطرق.",
    "st.noroute": "لم يُعثر على طريق للمشي بين البداية والوجهة.",
    "st.outside": "يرجى اختيار نقطة داخل حي شيلركيتس.",
    "st.gpsNo": "جهازك لا يدعم تحديد الموقع.",
    "st.gpsWait": "جارٍ تحديد الموقع …",
    "st.gpsOutside": "موقعك خارج حي شيلركيتس، لذلك يستخدم النموذج الأولي البداية النموذجية.",
    "st.gpsFail": "الموقع غير متاح. يرجى السماح بالوصول إلى الموقع أو اختيار بداية أخرى.",
    "st.loadFail": "تعذّر تحميل بيانات الخريطة ({e}). يرجى التحقق من الاتصال بالإنترنت وإعادة تحميل الصفحة.",
    "tt.start": "البداية: {x}", "tt.goal": "الوجهة: {x}", "tt.rest": "مكان استراحة: {x}",
    "rest.bench": "مقعد", "rest.water": "نافورة مياه للشرب", "rest.park": "حديقة",
    "label.gps": "موقعي", "label.gpsAcc": "موقعي (± {n} م)",
    "way.footway": "ممر مشاة", "way.path": "ممر", "way.pedestrian": "منطقة مشاة", "way.steps": "درج", "way.service": "طريق خدمة",
    "way.cycleway": "ممر دراجات ومشاة", "way.track": "طريق ترابي", "way.living_street": "شارع سكني هادئ", "way.crossing": "معبر مشاة", "way.other": "شارع بلا اسم",
    "sp.main": "أبرد طريق إلى {goal}: {len}، حوالي {min} دقيقة. {pct} بالمئة من الطريق في الظل. ",
    "sp.via": "يمرّ الطريق عبر {streets}. ", "sp.join": "، ثم ", "sp.rest": "يوجد على الطريق {n} أماكن استراحة.",
    "sp.m": "{n} متر", "sp.km": "{n} كيلومتر",
    "dir.start": "ابدأ في {s} وامشِ {d}.",
    "dir.straight": "تابع مستقيمًا في {s} لمسافة {d}.",
    "dir.left": "انعطف يسارًا إلى {s} وامشِ {d}.",
    "dir.right": "انعطف يمينًا إلى {s} وامشِ {d}.",
    "dir.slightLeft": "انعطف قليلًا إلى اليسار نحو {s} وامشِ {d}.",
    "dir.slightRight": "انعطف قليلًا إلى اليمين نحو {s} وامشِ {d}.",
    "dir.uturn": "استدر للخلف في {s} وامشِ {d}.",
    "dir.arrive": "وصلت إلى وجهتك: {x}.",
    "sp.stop": "⏹ إيقاف القراءة",
    "app.ft1": "Schattenwege نموذج أولي مفاهيمي ضمن منصة ENVGEOWISE، ويستند إلى دراسة عن حي شيلركيتس في برلين-نويكولن.",
    "app.ft2": "الفكرة والتنفيذ: Ruth Tchami · 2026",
    "app.ft3": "→ العودة إلى صفحة مشروع ENVGEOWISE",
    "inst.close": "إغلاق التلميح",
    "inst.ios": "iPhone/iPad: في Safari المس <strong>مشاركة</strong> في الأسفل، ثم اختر <strong>«إضافة إلى الشاشة الرئيسية»</strong>.",
    "inst.androidFx": "Android (Firefox): افتح القائمة <strong>⋮</strong> واختر <strong>«تثبيت»</strong> أو <strong>«إضافة إلى الشاشة الرئيسية»</strong>.",
    "inst.android": "Android: افتح قائمة المتصفح <strong>⋮</strong> واختر <strong>«تثبيت التطبيق»</strong> أو <strong>«إضافة إلى الشاشة الرئيسية»</strong>.",
    "inst.safari": "Mac (Safari): من قائمة <strong>ملف</strong> انقر على <strong>«إضافة إلى Dock»</strong>.",
    "inst.firefox": "لا يستطيع Firefox على الحاسوب تثبيت تطبيقات الويب. افتح هذه الصفحة في <strong>Chrome</strong> أو <strong>Edge</strong> وانقر على رمز التثبيت في شريط العنوان.",
    "inst.desktop": "الحاسوب (Chrome/Edge): انقر على <strong>رمز التثبيت</strong> يمين شريط العنوان، أو اختر «تثبيت Schattenwege» من القائمة <strong>⋮</strong>."
  };

  // ---------- Kern ----------
  var listeners = [];
  var lang = detect();

  function supported(c) { return BUILTIN.some(function (l) { return l.code === c; }); }
  function detect() {
    try {
      var q = new URLSearchParams(location.search).get("lang");
      if (q && supported(q)) { try { localStorage.setItem("sw_lang", q); } catch (e) {} return q; }
    } catch (e) {}
    try { var s = localStorage.getItem("sw_lang"); if (s && supported(s)) return s; } catch (e) {}
    var nav = (navigator.languages || [navigator.language || "de"]);
    for (var i = 0; i < nav.length; i++) { var c = String(nav[i]).slice(0, 2).toLowerCase(); if (supported(c)) return c; }
    return "de";
  }

  function t(key, params) {
    var s = (D[lang] && D[lang][key]) || D.de[key] || key;
    if (params) s = s.replace(/\{(\w+)\}/g, function (_, k) { return params[k] !== undefined ? params[k] : "{" + k + "}"; });
    return s;
  }

  function info() { return BUILTIN.filter(function (l) { return l.code === lang; })[0]; }

  function apply(rootEl) {
    rootEl = rootEl || document;
    var inf = info();
    document.documentElement.lang = lang;
    document.documentElement.dir = inf.rtl ? "rtl" : "ltr";
    rootEl.querySelectorAll("[data-i18n]").forEach(function (el) { el.textContent = t(el.getAttribute("data-i18n")); });
    rootEl.querySelectorAll("[data-i18n-html]").forEach(function (el) { el.innerHTML = t(el.getAttribute("data-i18n-html")); });
    rootEl.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
        var p = pair.split(":"); if (p.length === 2) el.setAttribute(p[0].trim(), t(p[1].trim()));
      });
    });
    document.querySelectorAll("select.lang-select").forEach(function (sel) { sel.value = lang; });
  }

  function onGoogle() { return /\.translate\.goog$/.test(location.hostname); }
  var ORIGIN_HOST = "envgeowise.github.io";

  function googleUrl(code) {
    var host = ORIGIN_HOST.replace(/-/g, "--").replace(/\./g, "-") + ".translate.goog";
    return "https://" + host + location.pathname + "?lang=de&_x_tr_sl=de&_x_tr_tl=" + encodeURIComponent(code) +
      "&_x_tr_hl=" + encodeURIComponent(code) + "&_x_tr_pto=wapp" + location.hash;
  }

  function set(code) {
    if (!supported(code)) {
      location.href = googleUrl(code);
      return;
    }
    if (onGoogle()) { location.href = "https://" + ORIGIN_HOST + location.pathname + "?lang=" + code + location.hash; return; }
    lang = code;
    try { localStorage.setItem("sw_lang", code); } catch (e) {}
    apply();
    listeners.forEach(function (fn) { fn(lang); });
  }

  function buildSelect(sel) {
    sel.innerHTML = "";
    var g1 = document.createElement("optgroup"); g1.label = "✓";
    BUILTIN.forEach(function (l) { var o = document.createElement("option"); o.value = l.code; o.textContent = l.name; g1.appendChild(o); });
    sel.appendChild(g1);
    var g2 = document.createElement("optgroup"); g2.label = t("lang.more"); g2.setAttribute("data-i18n-attr", "label:lang.more");
    MORE.forEach(function (m) { var o = document.createElement("option"); o.value = m[0]; o.textContent = m[1]; g2.appendChild(o); });
    sel.appendChild(g2);
    sel.value = lang;
    sel.addEventListener("change", function () { set(sel.value); });
  }

  function init() {
    document.querySelectorAll("select.lang-select").forEach(buildSelect);
    apply();
  }

  function numberFormat(n, digits) {
    try { return n.toLocaleString(lang === "ar" ? "ar" : lang, { maximumFractionDigits: digits || 0, minimumFractionDigits: digits || 0 }); }
    catch (e) { return String(n); }
  }

  root.SWI18N = {
    t: t, apply: apply, set: set, init: init, fmt: numberFormat,
    get lang() { return lang; },
    get speech() { return info().speech; },
    get rtl() { return !!info().rtl; },
    onChange: function (fn) { listeners.push(fn); },
    _dict: D
  };
})(this);
