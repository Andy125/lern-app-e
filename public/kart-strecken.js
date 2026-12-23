// Turbo Kart: zwölf Strecken mit eigener Welt und 24 Level in vier Pokalen. Nur Daten, die Logik steht in kart.js.
// Diese Datei ist in lern-app-em und lern-app-e gleich. Änderungen in lern-app-em zuerst, dann hinüberkopieren.
//
// punkte: Mittellinie auf einem Raster von 0 bis 100 (y nach unten), welt: Kantenlänge in Spieleinheiten.
// «bei», «von» und «bis» sind Anteile der Runde (0 bis 1). seite: -1 links, 0 Mitte, 1 rechts.
(function (root) {
  "use strict";
  const STRECKEN = {
    wiese: {
      name: "Blumenwiese", icon: "🌼", welt: 1300, halb: 50, farben: ["#7fd4ff", "#6cc66a"],
      punkte: [[16.6, 84], [11.7, 62.5], [16.6, 42], [29.3, 26.4], [44.9, 21], [57.6, 25.9], [61, 37.1], [58.6, 45.9], [63.5, 55.7], [71.3, 60], [77.6, 54.7], [78.1, 41], [72.3, 28.3], [75.2, 15.6], [83, 10.7], [89.8, 14.6], [92.3, 29.3], [91.8, 45.9], [90.8, 62.5], [85.9, 78.1], [74.2, 87.9], [54.7, 89.8], [32.2, 89.8]],
      turbo: [{ bei: 0.27, seite: 0 }, { bei: 0.72, seite: 0 }], kisten: [0.14, 0.52, 0.86], tor: [0.93, 0.45], rampen: [], zonen: [],
      hindernisse: [{ typ: "quer", art: "igel", bei: 0.6, takt: 7 }],
    },
    strand: {
      name: "Muschelbucht", icon: "🐚", welt: 1450, halb: 50, farben: ["#6fd6ee", "#f3d58b"],
      punkte: [[20, 85], [9, 66], [12, 42], [25, 29], [38, 37], [49, 50], [61, 43], [58, 25], [68, 10], [84, 13], [91, 32], [82, 49], [89, 67], [83, 86], [66, 90], [52, 77], [37, 90]],
      turbo: [{ bei: 0.08, seite: 1 }, { bei: 0.64, seite: -1 }], kisten: [0.2, 0.5, 0.78], tor: [0.07, 0.56], rampen: [{ bei: 0.71, seite: 0, breit: 0.8 }],
      zonen: [],
      hindernisse: [{ typ: "quer", art: "krebs", bei: 0.16, takt: 6 }, { typ: "quer", art: "krebs", bei: 0.33, takt: 5, phase: 0.4 }, { typ: "puls", art: "welle", bei: 0.88, laenge: 16, takt: 6, an: 2.4 }],
    },
    wald: {
      name: "Kürbiswald", icon: "🍂", welt: 1550, halb: 46, farben: ["#ffc58a", "#b9743a"],
      punkte: [[50, 91], [30, 92], [13, 84], [10, 67], [22, 57], [36, 63], [48, 55], [42, 42], [23, 38], [12, 24], [25, 10], [46, 13], [60, 25], [75, 12], [90, 21], [89, 40], [74, 47], [66, 60], [79, 69], [90, 82], [73, 92]],
      turbo: [{ bei: 0.47, seite: 0 }, { bei: 0.06, seite: -1 }], kisten: [0.12, 0.38, 0.62, 0.86], tor: [0.96, 0.4], rampen: [{ bei: 0.55, seite: 0, breit: 0.7 }],
      zonen: [{ typ: "matsch", von: 0.21, bis: 0.235, seite: 1 }, { typ: "matsch", von: 0.71, bis: 0.735, seite: -1 }],
      hindernisse: [{ typ: "laengs", art: "kuerbis", von: 0.18, bis: 0.36, tempo: 60, n: 3 }, { typ: "quer", art: "igel", bei: 0.8, takt: 6 }],
    },
    schnee: {
      name: "Schneeberg", icon: "❄️", welt: 1600, halb: 50, farben: ["#a9d8ff", "#eaf6ff"],
      punkte: [[12, 88], [9, 68], [9, 48], [9, 28], [17, 12], [31, 11], [38, 25], [33, 43], [32, 61], [40, 76], [52, 73], [56, 58], [53, 42], [54, 25], [63, 12], [77, 12], [84, 26], [78, 42], [77, 56], [88, 67], [90, 81], [77, 91], [56, 91], [34, 92]],
      turbo: [{ bei: 0.06, seite: 0 }, { bei: 0.9, seite: 0 }], kisten: [0.13, 0.36, 0.58, 0.8], tor: [0.95, 0.31], rampen: [{ bei: 0.1, seite: 0, breit: 0.75 }],
      zonen: [{ typ: "eis", von: 0.2, bis: 0.33 }, { typ: "eis", von: 0.52, bis: 0.66 }],
      hindernisse: [{ typ: "laengs", art: "schneeball", von: 0.36, bis: 0.52, tempo: 80, n: 3 }, { typ: "quer", art: "pinguin", bei: 0.74, takt: 6 }],
    },
    wueste: {
      name: "Wüstenschlucht", icon: "🌵", welt: 1650, halb: 50, farben: ["#ffd9a0", "#e0a35a"],
      punkte: [[13, 80], [9, 50], [16, 22], [34, 10], [54, 14], [62, 30], [52, 43], [40, 54], [45, 68], [60, 67], [71, 52], [74, 32], [83, 16], [93, 30], [93, 60], [83, 83], [60, 90], [35, 91]],
      turbo: [{ bei: 0.12, seite: -1 }, { bei: 0.76, seite: 1 }, { bei: 0.9, seite: 0 }], kisten: [0.17, 0.42, 0.62, 0.84], tor: [0.95, 0.56], rampen: [{ bei: 0.74, seite: 0, breit: 0.7 }],
      zonen: [{ typ: "wind", von: 0.03, bis: 0.16, kraft: 46 }, { typ: "sand", von: 0.36, bis: 0.385, seite: -1 }, { typ: "sand", von: 0.48, bis: 0.505, seite: 1 }],
      hindernisse: [{ typ: "quer", art: "steppe", bei: 0.24, takt: 4 }, { typ: "quer", art: "steppe", bei: 0.29, takt: 4.6, phase: 0.5 }, { typ: "quer", art: "steppe", bei: 0.88, takt: 4 }],
    },
    bonbon: {
      name: "Bonbonfabrik", icon: "🍭", welt: 1600, tempo: 0.93, halb: 48, farben: ["#ffd0ea", "#ff9ccb"],
      punkte: [[50, 90], [31, 92], [18, 80], [25, 65], [15, 52], [8, 36], [18, 21], [35, 24], [44, 11], [60, 8], [70, 22], [86, 22], [92, 38], [80, 51], [80, 63], [89, 76], [80, 91], [65, 85]],
      turbo: [{ bei: 0.34, seite: 0 }, { bei: 0.62, seite: 0 }], kisten: [0.1, 0.3, 0.55, 0.8], tor: [0.03, 0.4], rampen: [{ bei: 0.2, seite: -1, breit: 0.55 }, { bei: 0.47, seite: 0, breit: 0.7 }, { bei: 0.69, seite: 1, breit: 0.55 }],
      zonen: [{ typ: "band", von: 0.86, bis: 0.96, seite: -1 }, { typ: "gegenband", von: 0.86, bis: 0.96, seite: 1 }],
      hindernisse: [{ typ: "quer", art: "gelee", bei: 0.26, takt: 5 }, { typ: "quer", art: "gelee", bei: 0.75, takt: 5, phase: 0.5 }],
    },
    stadt: {
      name: "Lichterstadt", icon: "🌃", welt: 1600, halb: 48, nacht: 0.5, farben: ["#2b2560", "#5b4bb0"], kreuzung: true,
      punkte: [[34, 91], [16, 89], [9, 74], [15, 57], [32, 50], [50, 50], [68, 50], [85, 45], [92, 29], [85, 12], [67, 9], [53, 19], [50, 34], [50, 50], [51, 64], [62, 72], [80, 69], [91, 79], [82, 91], [58, 91]],
      turbo: [{ bei: 0.3, seite: 0 }, { bei: 0.95, seite: 0 }], kisten: [0.1, 0.38, 0.52, 0.8], tor: [0.97, 0.21], rampen: [{ bei: 0.62, seite: 0, breit: 0.7 }],
      zonen: [], hindernisse: [{ typ: "quer", art: "wagen", bei: 0.16, takt: 7 }, { typ: "quer", art: "wagen", bei: 0.45, takt: 6, phase: 0.3 }, { typ: "quer", art: "wagen", bei: 0.87, takt: 6 }],
    },
    dschungel: {
      name: "Froschdschungel", icon: "🐸", welt: 1700, halb: 48, farben: ["#bff0c0", "#2f8f4e"],
      punkte: [[17, 88], [8, 74], [15, 60], [30, 61], [40, 50], [31, 38], [14, 36], [9, 20], [22, 8], [38, 13], [46, 28], [59, 35], [68, 23], [77, 10], [91, 17], [91, 35], [78, 45], [64, 50], [61, 64], [75, 67], [90, 64], [93, 80], [81, 90], [64, 86], [48, 77], [33, 86]],
      turbo: [{ bei: 0.4, seite: 1 }, { bei: 0.95, seite: 0 }], kisten: [0.08, 0.3, 0.53, 0.78], tor: [0.04, 0.46], rampen: [{ bei: 0.36, seite: 0, breit: 0.8 }],
      zonen: [{ typ: "eng", von: 0.14, bis: 0.2, halb: 30 }, { typ: "eng", von: 0.6, bis: 0.66, halb: 30 }, { typ: "matsch", von: 0.86, bis: 0.885, seite: 1 }],
      hindernisse: [{ typ: "quer", art: "frosch", bei: 0.26, takt: 4.4 }, { typ: "quer", art: "frosch", bei: 0.5, takt: 4.4, phase: 0.5 }, { typ: "quer", art: "frosch", bei: 0.82, takt: 4 }],
    },
    koralle: {
      name: "Korallenriff", icon: "🐠", welt: 1650, halb: 50, farben: ["#2fb4d8", "#1c6fa8"],
      punkte: [[50, 92], [25, 91], [9, 75], [12, 54], [28, 44], [44, 49], [55, 39], [46, 26], [27, 27], [15, 14], [33, 6], [60, 7], [82, 12], [92, 29], [86, 46], [71, 52], [66, 65], [79, 72], [90, 83], [73, 93]],
      turbo: [{ bei: 0.52, seite: 0 }], kisten: [0.12, 0.34, 0.6, 0.84], tor: [0.96, 0.53], rampen: [{ bei: 0.56, seite: 0, breit: 0.6 }],
      zonen: [{ typ: "band", von: 0.05, bis: 0.13, seite: -1 }, { typ: "gegenband", von: 0.05, bis: 0.13, seite: 1 }, { typ: "band", von: 0.64, bis: 0.7, seite: 1 }],
      hindernisse: [{ typ: "quer", art: "qualle", bei: 0.24, takt: 7 }, { typ: "quer", art: "qualle", bei: 0.42, takt: 6, phase: 0.5 }, { typ: "puls", art: "geysir", bei: 0.75, seite: -0.5, r: 20, takt: 4, an: 1.3 }, { typ: "puls", art: "geysir", bei: 0.78, seite: 0.5, r: 20, takt: 4, an: 1.3, phase: 0.5 }],
    },
    vulkan: {
      name: "Vulkaninsel", icon: "🌋", welt: 1650, tempo: 0.98, halb: 48, nacht: 0.22, farben: ["#ff9a5a", "#7a2f2f"],
      punkte: [[21, 84], [8, 62], [11, 35], [27, 14], [45, 11], [54, 25], [47, 40], [55, 52], [69, 45], [69, 27], [79, 10], [92, 23], [93, 49], [85, 69], [67, 69], [55, 79], [40, 92]],
      turbo: [{ bei: 0.18, seite: 0 }, { bei: 0.7, seite: -1 }], kisten: [0.12, 0.33, 0.55, 0.78], tor: [0.08, 0.68], rampen: [{ bei: 0.22, seite: 0, breit: 0.7 }, { bei: 0.62, seite: 0, breit: 0.7 }],
      zonen: [],
      hindernisse: [{ typ: "puls", art: "lava", bei: 0.27, seite: -0.55, r: 22, takt: 3.6, an: 1.4 }, { typ: "puls", art: "lava", bei: 0.29, seite: 0.55, r: 22, takt: 3.6, an: 1.4, phase: 0.5 }, { typ: "puls", art: "lava", bei: 0.86, seite: 0, r: 24, takt: 3.6, an: 1.5 }, { typ: "laengs", art: "brocken", von: 0.38, bis: 0.54, tempo: 70, n: 3 }],
    },
    mond: {
      name: "Mondstation", icon: "🌙", welt: 1700, halb: 52, nacht: 0.18, schwerkraft: 0.42, farben: ["#1b1d3d", "#8d90b5"],
      punkte: [[30, 92], [11, 79], [9, 52], [23, 36], [19, 18], [36, 7], [53, 16], [58, 34], [46, 49], [46, 66], [61, 72], [74, 59], [74, 36], [83, 14], [94, 28], [94, 60], [88, 83], [67, 93]],
      turbo: [{ bei: 0.03, seite: 0 }, { bei: 0.72, seite: 0 }], kisten: [0.16, 0.3, 0.52, 0.88], tor: [0.95, 0.33], rampen: [{ bei: 0.07, seite: 0, breit: 0.8 }, { bei: 0.61, seite: 0, breit: 0.8 }, { bei: 0.76, seite: 0, breit: 0.8 }],
      zonen: [], hindernisse: [{ typ: "quer", art: "rover", bei: 0.34, takt: 7 }, { typ: "quer", art: "rover", bei: 0.91, takt: 7, phase: 0.5 }],
    },
    polar: {
      name: "Polarlicht", icon: "✨", welt: 1850, halb: 50, nacht: 0.4, farben: ["#0f2a4a", "#3ad6a8"],
      punkte: [[50, 93], [28, 93], [10, 86], [8, 68], [21, 59], [35, 67], [47, 60], [41, 47], [23, 43], [9, 32], [13, 13], [30, 8], [42, 20], [54, 31], [65, 21], [75, 8], [90, 14], [92, 32], [78, 40], [66, 49], [68, 62], [82, 62], [92, 73], [84, 88], [68, 91]],
      turbo: [{ bei: 0.03, seite: 0 }, { bei: 0.42, seite: -1 }, { bei: 0.93, seite: 1 }], kisten: [0.08, 0.27, 0.47, 0.66, 0.85], tor: [0.97, 0.42], rampen: [{ bei: 0.39, seite: 0, breit: 0.7 }, { bei: 0.05, seite: 0, breit: 0.7 }],
      zonen: [{ typ: "eis", von: 0.16, bis: 0.28 }, { typ: "eis", von: 0.7, bis: 0.8 }, { typ: "band", von: 0.55, bis: 0.6, seite: 1 }],
      hindernisse: [{ typ: "laengs", art: "schneeball", von: 0.3, bis: 0.38, tempo: 60, n: 2 }, { typ: "quer", art: "pinguin", bei: 0.5, takt: 5 }, { typ: "quer", art: "pinguin", bei: 0.88, takt: 5, phase: 0.5 }],
    },
  };

  // Spielarten: rennen (3 Runden gegen drei), sammeln, fangen, zeit
  const POKALE = [
    { name: "Sonnen-Pokal", icon: "🌞" }, { name: "Abenteuer-Pokal", icon: "🧭" }, { name: "Nacht-Pokal", icon: "🌙" }, { name: "Sternen-Pokal", icon: "🌟" },
  ];
  const LEVEL = [
    { id: "a1", strecke: "wiese", art: "rennen", name: "Erste Runde", text: "Drei Runden über die Wiese. Lenk in Kurven kräftig mit: Lässt du danach los, gibt es einen Funken-Turbo!" },
    { id: "a2", strecke: "strand", art: "rennen", name: "Krebse kreuzen", text: "Krebse laufen über die Straße, und das Meer schwappt herein. Spring über die Rampe!" },
    { id: "a3", strecke: "wiese", art: "sammeln", ziele: [50, 85, 125], name: "Große Sammelrunde", text: "Kein Rennen, nur sammeln! Goldene zählen fünffach. Der Magnet hilft dir." },
    { id: "a4", strecke: "wald", art: "rennen", name: "Rollende Kürbisse", text: "Kürbisse rollen dir entgegen, und im Laub versteckt sich Matsch." },
    { id: "a5", strecke: "strand", spiegel: true, art: "fangen", name: "Fang den Frechdachs", text: "Der Dachs hat den Picknickkorb geklaut! Fahr ihn dreimal an." },
    { id: "a6", strecke: "wald", spiegel: true, art: "rennen", finale: true, name: "Finale im Kürbiswald", text: "Alles spiegelverkehrt, und die anderen sind richtig schnell. Hol dir den Sonnen-Pokal!" },
    { id: "b1", strecke: "schnee", art: "rennen", name: "Rutschpartie", text: "Auf dem Eis rutschst du. Lenke früh und sanft." },
    { id: "b2", strecke: "wueste", art: "rennen", name: "Wind von der Seite", text: "Der Sandsturm schiebt dich zur Seite. Halte dagegen!" },
    { id: "b3", strecke: "schnee", art: "zeit", name: "Abfahrt auf Zeit", text: "Nur du und die Uhr. Zwei Runden, so schnell du kannst." },
    { id: "b4", strecke: "bonbon", art: "rennen", name: "Hüpf durch die Fabrik", text: "Drei Rampen und Förderbänder: Links wirst du schneller, rechts langsamer." },
    { id: "b5", strecke: "wueste", spiegel: true, art: "sammeln", ziele: [50, 85, 125], name: "Schätze im Sand", text: "Sammle, was der Wind freigelegt hat. Goldene zählen fünffach." },
    { id: "b6", strecke: "bonbon", spiegel: true, art: "rennen", finale: true, name: "Finale in der Fabrik", text: "Jetzt läuft alles andersherum. Hol dir den Abenteuer-Pokal!" },
    { id: "c1", strecke: "stadt", art: "rennen", name: "Kreuz und quer", text: "Die Strecke kreuzt sich selbst! Und kleine Lieferwagen fahren auch noch herum." },
    { id: "c2", strecke: "dschungel", art: "rennen", name: "Achtung, Frösche", text: "Schmale Brücken und hüpfende Frösche. Wer trifft die Lücke?" },
    { id: "c3", strecke: "stadt", spiegel: true, art: "fangen", name: "Dachs in der Nacht", text: "Der Frechdachs ist wieder da und düst durch die Stadt. Erwische ihn dreimal!" },
    { id: "c4", strecke: "koralle", art: "rennen", name: "Mit der Strömung", text: "Fahr in der Strömung mit, aber nicht dagegen. Blubber-Löcher werfen dich hoch." },
    { id: "c5", strecke: "dschungel", spiegel: true, art: "zeit", name: "Brücken-Sprint", text: "Zwei Runden gegen die Uhr, spiegelverkehrt." },
    { id: "c6", strecke: "koralle", spiegel: true, art: "rennen", finale: true, name: "Finale im Riff", text: "Drei schnelle Gegner und jede Menge Quallen. Hol dir den Nacht-Pokal!" },
    { id: "d1", strecke: "vulkan", art: "rennen", name: "Heißer Asphalt", text: "Die Lava blubbert erst, dann spritzt sie. Schau genau hin!" },
    { id: "d2", strecke: "mond", art: "rennen", name: "Riesensprünge", text: "Auf dem Mond fliegst du ewig weit. In der Luft kannst du ein bisschen lenken." },
    { id: "d3", strecke: "vulkan", spiegel: true, art: "sammeln", ziele: [60, 100, 150], name: "Funken sammeln", text: "Sammeln zwischen Lavaspritzern. Mutige holen die goldenen." },
    { id: "d4", strecke: "polar", art: "rennen", name: "Unter dem Polarlicht", text: "Die längste Strecke von allen: Eis, Sprünge und Schneebälle." },
    { id: "d5", strecke: "mond", spiegel: true, art: "fangen", name: "Dachs auf dem Mond", text: "Wie kommt der denn hierher? Fang ihn dreimal, auch im Flug." },
    { id: "d6", strecke: "polar", spiegel: true, art: "rennen", finale: true, name: "Das große Finale", text: "Alles, was du gelernt hast, in einem Rennen. Hol dir den Sternen-Pokal!" },
  ];
  LEVEL.forEach((l, i) => { l.nr = i; l.pokal = Math.floor(i / 6); });
  const ART = { rennen: { name: "Rennen", icon: "🏁", runden: 3 }, sammeln: { name: "Sammeln", icon: "🧺", runden: 2 }, fangen: { name: "Fangen", icon: "🦡", runden: 3 }, zeit: { name: "Auf Zeit", icon: "⏱️", runden: 2 } };

  root.LN_KART_DATEN = { STRECKEN, POKALE, LEVEL, ART };
  if (typeof module !== "undefined" && module.exports) module.exports = root.LN_KART_DATEN;
})(typeof window !== "undefined" ? window : globalThis);
