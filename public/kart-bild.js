// Turbo Kart zeichnen: Boden als gekippte Ebene (Pixel für Pixel), darauf Figuren als vorgemalte Bilder.
// Alle Welten, Tiere und Dinge sind hier selbst gezeichnet. Diese Datei ist in lern-app-em und lern-app-e gleich.
(function (root) {
  "use strict";
  const PI2 = Math.PI * 2, W = 480, PAN = 1770, TEX = 2048;
  const zufall = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const leinwand = (b, h) => { const c = root.document.createElement("canvas"); c.width = b; c.height = h; return c; };
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  const kreis = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); };
  const oval = (c, x, y, a, b, f, w) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, w || 0, 0, PI2); c.fill(); };
  const eck = (c, p, f) => { c.fillStyle = f; c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fill(); };
  const kiste = (c, x, y, w, h, r, f) => { c.fillStyle = f; rr(c, x, y, w, h, r); c.fill(); };
  const strich = (c, p, f, b) => { c.strokeStyle = f; c.lineWidth = b; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.stroke(); };

  // ================= Die zwölf Welten =================
  // nah/nah2: Boden neben der Straße, fern: ab diesem Abstand (Wasser, Lava, tiefer Schnee), rand: Randsteine, deko: [Bild, Gewicht]
  const WELTEN = {
    wiese: { himmel: ["#4fa8f0", "#cdeeff"], nah: "#69c25f", nah2: "#5fb756", fern: "#4aa651", ab: 170, tupfen: ["#ffd84d", "#ffffff", "#ff8fb1", "#7a6cf0"], strasse: "#767b8e", saum: "#e7dcb0", rand: ["#ef5a68", "#ffffff"], linie: "rgba(255,255,255,.75)", horizont: "huegel", farben: ["#9ed8a4", "#6fbf7c"], deko: [["baum", 4], ["busch", 3], ["blume", 5], ["zelt", 0.5], ["heu", 0.7]] },
    strand: { himmel: ["#3fb0ee", "#fff1cf"], nah: "#f4dda2", nah2: "#efd594", fern: "#35bcd6", ab: 150, schaum: "#ffffff", tupfen: ["#ffffff", "#e8b973", "#ff9d7a"], strasse: "#a88f6c", saum: "#fff3cf", rand: ["#ff8a5c", "#fff6dc"], linie: "rgba(255,255,255,.55)", horizont: "meer", farben: ["#2a9fc4", "#5fd0df"], deko: [["palme", 4], ["schirm", 1.6], ["muschel", 3], ["fels", 1], ["burg", 1]] },
    wald: { himmel: ["#ff9f6b", "#ffe2b0"], nah: "#c98a45", nah2: "#bf7f3c", fern: "#8f5a2c", ab: 160, tupfen: ["#e2562f", "#f5b02e", "#8a3f22", "#ffd27a"], strasse: "#7d6a62", saum: "#e6bd7c", rand: ["#e2562f", "#ffe7bb"], linie: "rgba(255,240,210,.6)", horizont: "wald", farben: ["#d98a4a", "#a9562c"], deko: [["herbstbaum", 6], ["pilz", 2], ["kuerbisdeko", 1.6], ["busch2", 1.5]], partikel: "blaetter" },
    schnee: { himmel: ["#6db4ee", "#eef8ff"], nah: "#f2f8ff", nah2: "#e4effb", fern: "#cfe2f5", ab: 170, tupfen: ["#ffffff", "#c8dcf0"], strasse: "#8d9db8", saum: "#ffffff", rand: ["#3f7fd6", "#ffffff"], linie: "rgba(255,255,255,.7)", horizont: "berge", farben: ["#a8c6e6", "#7fa5cf"], deko: [["tanne", 6], ["schneemann", 1], ["iglu", 0.6], ["eisblock", 1.4]], partikel: "schnee" },
    wueste: { himmel: ["#ffb35c", "#ffeecb"], nah: "#e9b872", nah2: "#e2ae66", fern: "#cf8f4c", ab: 180, tupfen: ["#c98948", "#f7d59c"], strasse: "#9b7a5c", saum: "#f8dfae", rand: ["#c4532d", "#ffe9bf"], linie: "rgba(255,245,220,.55)", horizont: "tafelberge", farben: ["#e09a5b", "#c26d3c"], deko: [["kaktus", 5], ["fels2", 3], ["knochenbogen", 0.6], ["agave", 2]], partikel: "sand" },
    bonbon: { himmel: ["#ff9fd2", "#fff0fa"], nah: "#ffc7e4", nah2: "#ffb9dc", fern: "#8b5a3c", ab: 160, schaum: "#fff7ef", tupfen: ["#7be0d0", "#ffe066", "#b694ff", "#ffffff"], strasse: "#c98fd6", saum: "#fff7fb", rand: ["#ff5fa2", "#ffffff"], linie: "rgba(255,255,255,.85)", horizont: "torten", farben: ["#ffd3ea", "#f59ac8"], deko: [["lolli", 5], ["muffin", 2], ["zuckerstange", 2.4], ["gummi", 2]] },
    stadt: { himmel: ["#120f33", "#5a3f8f"], nah: "#3d3a63", nah2: "#383559", fern: "#2a2849", ab: 150, tupfen: ["#6f68b0", "#4e4a80"], strasse: "#4a4b68", saum: "#7a76a8", rand: ["#ffcf4d", "#3b3a5c"], linie: "rgba(255,230,140,.85)", horizont: "stadt", farben: ["#2b2458", "#1b1740"], sterne: true, deko: [["haus", 5], ["laterne", 4], ["baum2", 2], ["schild", 1]] },
    dschungel: { himmel: ["#58c6b8", "#e6ffd8"], nah: "#3fa354", nah2: "#38984c", fern: "#1f6e58", ab: 140, tupfen: ["#ff6f91", "#ffd84d", "#2b7f3f", "#7ad07a"], strasse: "#8a7356", saum: "#c7b27a", rand: ["#7a5230", "#d7bd86"], linie: "rgba(255,255,255,.35)", horizont: "wald", farben: ["#5fb87a", "#2f8a5a"], deko: [["dschungelbaum", 6], ["farn", 5], ["bluete", 2.4], ["saeule", 0.7]], partikel: "funkel" },
    koralle: { himmel: ["#0f5f9e", "#59d3e6"], nah: "#d9cf9b", nah2: "#cfc48e", fern: "#1b7fa6", ab: 150, tupfen: ["#ff8fa3", "#ffffff", "#7be0d0"], strasse: "#5f8ea3", saum: "#f3e9bd", rand: ["#ff7e6b", "#e8fbff"], linie: "rgba(255,255,255,.5)", horizont: "riff", farben: ["#2f9cc0", "#1f7aa6"], deko: [["korallenast", 5], ["alge", 5], ["schwamm", 2], ["riesenmuschel", 1]], partikel: "blasen" },
    vulkan: { himmel: ["#4a1f3a", "#ff8a4c"], nah: "#5d4a52", nah2: "#54424a", fern: "#ff6a2b", ab: 165, schaum: "#ffd04d", tupfen: ["#7a5f66", "#3e3038", "#ff8a4c"], strasse: "#3f3a46", saum: "#7a636b", rand: ["#ff8a2b", "#2b2530"], linie: "rgba(255,190,110,.65)", horizont: "vulkane", farben: ["#5a2b3c", "#3b1d2c"], deko: [["lavafels", 6], ["kahlbaum", 2.4], ["kristallrot", 1.6]], partikel: "glut" },
    mond: { himmel: ["#07081f", "#2a2c5c"], nah: "#a9abc6", nah2: "#a0a2be", fern: "#7f82a6", ab: 190, tupfen: ["#8a8cad", "#c3c5dc"], krater: true, strasse: "#5d608a", saum: "#c9cbe2", rand: ["#5fddbe", "#3a3c66"], linie: "rgba(150,255,230,.75)", horizont: "krater", farben: ["#6d70a0", "#4c4f7c"], sterne: true, erde: true, deko: [["mondfels", 5], ["kuppel", 1], ["antenne", 1], ["kristallblau", 2]] },
    polar: { himmel: ["#071433", "#1f5c78"], nah: "#c9dff0", nah2: "#bcd5ea", fern: "#1d4a70", ab: 165, schaum: "#e9f6ff", tupfen: ["#ffffff", "#a4c4e0"], strasse: "#5a7096", saum: "#eaf6ff", rand: ["#3ad6a8", "#e9f6ff"], linie: "rgba(190,255,235,.75)", horizont: "berge", farben: ["#3a6490", "#274a70"], sterne: true, polarlicht: true, deko: [["tanne", 5], ["eiskristall", 3], ["laterne", 1.6], ["iglu", 0.7]], partikel: "schnee" },
  };

  // ================= Bilder am Streckenrand und Hindernisse =================
  // Jedes Bild: Breite und Höhe in Spieleinheiten, Fußpunkt unten in der Mitte (0,0), y nach oben negativ
  const krone = (c, x, y, r, a, b, d) => { kreis(c, x, y, r, a); kreis(c, x - r * 0.3, y - r * 0.28, r * 0.68, b); kreis(c, x - r * 0.42, y - r * 0.42, r * 0.34, d); };
  const tanne = (c, a, b, schnee) => { kiste(c, -2, -8, 4, 8, 1, "#6b4a30"); for (let i = 0; i < 3; i++) { const y = -7 - i * 10, b2 = 13 - i * 3.4; eck(c, [[-b2, y], [b2, y], [0, y - 17]], i % 2 ? b : a); if (schnee) eck(c, [[-b2 * 0.55, y - 8], [b2 * 0.55, y - 8], [0, y - 17]], "#ffffff"); } };
  const kristall = (c, a, b, d) => { eck(c, [[-7, 0], [-10, -12], [-4, -24], [0, 0]], b); eck(c, [[-3, 0], [-5, -20], [1, -34], [6, -19], [4, 0]], a); eck(c, [[1, -34], [6, -19], [4, 0], [1, 0]], b); eck(c, [[4, 0], [6, -14], [11, -20], [12, -8], [9, 0]], a); strich(c, [[-2, -20], [0, -29]], d, 1); };
  const felsen = (c, a, b, d) => { eck(c, [[-13, 0], [-11, -9], [-4, -15], [5, -13], [12, -5], [13, 0]], a); eck(c, [[-11, -9], [-4, -15], [0, -10], [-5, -5]], d); eck(c, [[5, -13], [12, -5], [13, 0], [4, 0], [2, -7]], b); };
  const gesicht = (c, x, y, k, farbe) => { kreis(c, x - 2.2 * k, y, 0.8 * k, farbe || "#2b2033"); kreis(c, x + 2.2 * k, y, 0.8 * k, farbe || "#2b2033"); c.strokeStyle = farbe || "#2b2033"; c.lineWidth = 0.5 * k; c.lineCap = "round"; c.beginPath(); c.arc(x, y + 0.8 * k, 1.4 * k, 0.3, Math.PI - 0.3); c.stroke(); };
  const BILDER = {
    baum: [34, 40, (c) => { kiste(c, -2.4, -15, 4.8, 15, 1.5, "#8a5a33"); krone(c, -6, -20, 8.5, "#3a9a4e", "#4fb35f", "#7bd07f"); krone(c, 6, -20, 8.5, "#34904a", "#48ab5a", "#74ca7a"); krone(c, 0, -28, 10, "#3fa355", "#58bd68", "#8add8c"); for (const [x, y] of [[-5, -18], [6, -24], [0, -32], [8, -17]]) kreis(c, x, y, 1.2, "#ff6b6b"); }],
    baum2: [30, 38, (c) => { kiste(c, -2, -14, 4, 14, 1.5, "#4a3a55"); krone(c, 0, -24, 12, "#2f5a6b", "#3b7080", "#5a97a0"); }],
    busch: [26, 15, (c) => { krone(c, -6, -5, 6, "#37944b", "#4bab5b", "#74ca7a"); krone(c, 6, -5, 6, "#37944b", "#4bab5b", "#74ca7a"); krone(c, 0, -8, 6.5, "#3fa355", "#58bd68", "#8add8c"); for (const [x, y] of [[-6, -6], [1, -10], [7, -5]]) kreis(c, x, y, 1.1, "#ff8fb1"); }],
    busch2: [26, 15, (c) => { krone(c, -6, -5, 6, "#b34a24", "#cf6230", "#eb8a45"); krone(c, 6, -5, 6, "#c77a24", "#dd9632", "#f3b653"); krone(c, 0, -8, 6.5, "#c0532a", "#dc6f38", "#f49a55"); }],
    blume: [14, 15, (c) => { for (const [x, h, f] of [[-4, 7, "#ff7ba5"], [0, 11, "#ffd84d"], [4, 8, "#8f7bff"]]) { strich(c, [[x, 0], [x, -h]], "#3f8f45", 0.9); for (let i = 0; i < 5; i++) { const w = (i / 5) * PI2; kreis(c, x + Math.cos(w) * 1.7, -h + Math.sin(w) * 1.7, 1.4, f); } kreis(c, x, -h, 1.1, "#fff6cf"); } }],
    zelt: [40, 32, (c) => { eck(c, [[-17, 0], [-17, -14], [17, -14], [17, 0]], "#fff7e8"); for (let i = 0; i < 4; i++) kiste(c, -17 + i * 9.4, -14, 4.7, 14, 0, "#ff7b8a"); eck(c, [[-20, -13], [20, -13], [0, -27]], "#ff7b8a"); eck(c, [[-7, -13], [7, -13], [0, -27]], "#fff7e8"); strich(c, [[0, -27], [0, -32]], "#7a5a48", 0.8); eck(c, [[0, -32], [7, -30], [0, -28]], "#ffd84d"); eck(c, [[-4, 0], [4, 0], [0, -11]], "#7d3550"); }],
    heu: [22, 14, (c) => { kiste(c, -10, -12, 20, 12, 3, "#e2b64a"); for (let i = 0; i < 4; i++) strich(c, [[-8, -10 + i * 3], [8, -10 + i * 3]], "#c5983a", 0.7); kiste(c, -5, -12, 1.6, 12, 0, "#a5763a"); kiste(c, 4, -12, 1.6, 12, 0, "#a5763a"); }],
    palme: [38, 46, (c) => { c.strokeStyle = "#a9764a"; c.lineWidth = 3.4; c.lineCap = "round"; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-3, -18, 3, -34); c.stroke(); for (const [x, y, f] of [[-15, -30, "#2f9e58"], [18, -29, "#2f9e58"], [-11, -42, "#46b96c"], [15, -42, "#46b96c"], [3, -45, "#5fcf80"], [-14, -36, "#3aac60"], [18, -36, "#3aac60"]]) { c.fillStyle = f; c.beginPath(); c.moveTo(3, -35); c.quadraticCurveTo((x + 3) / 2, y - 7, x, y); c.quadraticCurveTo((x + 3) / 2, y + 2, 3, -33); c.fill(); } kreis(c, 1, -32, 1.8, "#7a4a28"); kreis(c, 5, -32, 1.8, "#8a5a33"); }],
    schirm: [28, 26, (c) => { strich(c, [[0, 0], [0, -20]], "#fff", 1.2); c.fillStyle = "#ff7b5c"; c.beginPath(); c.arc(0, -13, 13, Math.PI, 0); c.fill(); for (const a of [-1, 1]) { c.fillStyle = "#fff6dc"; c.beginPath(); c.moveTo(0, -26); c.quadraticCurveTo(a * 9, -24, a * 8.6, -13); c.lineTo(a * 3.4, -13); c.quadraticCurveTo(a * 3.4, -23, 0, -26); c.fill(); } kiste(c, 3, -3, 9, 3, 1, "#5fc6de"); }],
    muschel: [12, 8, (c) => { c.fillStyle = "#ffb8a0"; c.beginPath(); c.arc(0, 0, 5.5, Math.PI, 0); c.fill(); for (let i = 1; i < 5; i++) { const w = Math.PI + (i / 5) * Math.PI; strich(c, [[0, 0], [Math.cos(w) * 5, Math.sin(w) * 5]], "#e98a70", 0.5); } }],
    burg: [24, 20, (c) => { kiste(c, -10, -9, 20, 9, 1, "#e0b56c"); kiste(c, -10, -14, 6, 14, 1, "#eac37d"); kiste(c, 4, -14, 6, 14, 1, "#d6a85c"); for (const x of [-10, -7.5, 4, 6.5]) kiste(c, x, -16, 2, 3, 0.4, "#eac37d"); strich(c, [[-7, -16], [-7, -20]], "#8a5a33", 0.6); eck(c, [[-7, -20], [-2, -18.6], [-7, -17.4]], "#4bb6d8"); kiste(c, -2, -5, 4, 5, 2, "#8a6238"); }],
    fels: [28, 16, (c) => felsen(c, "#a79c8e", "#887d70", "#c4baab")], fels2: [28, 16, (c) => felsen(c, "#c8774a", "#a45a36", "#e39a68")], lavafels: [28, 16, (c) => { felsen(c, "#4a3b44", "#33272f", "#665560"); strich(c, [[-8, 0], [-5, -6], [-7, -10]], "#ff7a2b", 1.1); strich(c, [[5, 0], [3, -5], [6, -9]], "#ffb02b", 0.9); }], mondfels: [28, 16, (c) => felsen(c, "#8385a8", "#65678c", "#a9abc9")],
    herbstbaum: [34, 42, (c) => { kiste(c, -2.4, -16, 4.8, 16, 1.5, "#6b4430"); krone(c, -6, -21, 8.5, "#c8462a", "#de5f33", "#f58a4a"); krone(c, 7, -21, 8.5, "#d98a24", "#eea636", "#ffc85c"); krone(c, 0, -30, 10, "#d8602c", "#ec7c3b", "#ffa65c"); }],
    pilz: [16, 14, (c) => { kiste(c, -2.4, -8, 4.8, 8, 2, "#fff3dc"); c.fillStyle = "#b5533a"; c.beginPath(); c.ellipse(0, -7, 7.5, 6, 0, Math.PI, 0); c.fill(); for (const [x, y] of [[-3.4, -9.4], [1, -11], [4, -8.8]]) oval(c, x, y, 1.1, 0.8, "#f6d9a8"); }],
    kuerbisdeko: [18, 13, (c) => { oval(c, -4, -5, 4.6, 5, "#e07a1f"); oval(c, 4, -5, 4.6, 5, "#e07a1f"); oval(c, 0, -5.2, 4.6, 5.4, "#f3932f"); kiste(c, -0.9, -12.4, 1.8, 3, 0.7, "#5f7a35"); }],
    tanne: [30, 46, (c) => tanne(c, "#2f7a5c", "#378a68", true)],
    schneemann: [18, 28, (c) => { kreis(c, 0, -6, 7, "#fff"); kreis(c, 0, -15, 5, "#f7fbff"); kreis(c, 0, -21.5, 3.8, "#fff"); gesicht(c, 0, -22, 0.8); eck(c, [[0, -21], [4.6, -20.2], [0, -19.8]], "#ff8a3c"); kiste(c, -4.6, -18.6, 9.2, 1.8, 0.8, "#e2495b"); kiste(c, -3, -28, 6, 3.6, 0.5, "#4a4a70"); kiste(c, -4.6, -25, 9.2, 1, 0.4, "#4a4a70"); strich(c, [[5, -15], [10, -19]], "#7a5a48", 0.8); strich(c, [[-5, -15], [-10, -18]], "#7a5a48", 0.8); }],
    iglu: [36, 19, (c) => { c.fillStyle = "#e6f2fc"; c.beginPath(); c.arc(0, 0, 16, Math.PI, 0); c.fill(); c.strokeStyle = "#b5cfe6"; c.lineWidth = 0.7; for (const r of [6, 11]) { c.beginPath(); c.moveTo(-Math.sqrt(256 - r * r), -r); c.lineTo(Math.sqrt(256 - r * r), -r); c.stroke(); } for (const [x, y] of [[-9, -6], [0, -6], [9, -6], [-5, -11], [5, -11]]) strich(c, [[x, y], [x, y + 5]], "#b5cfe6", 0.7); c.fillStyle = "#5a7ba3"; c.beginPath(); c.arc(0, 0, 5.6, Math.PI, 0); c.fill(); }],
    eisblock: [20, 16, (c) => { eck(c, [[-9, 0], [-8, -11], [2, -14], [9, -9], [9, 0]], "#a5dcf5"); eck(c, [[-8, -11], [2, -14], [4, -8], [-5, -6]], "#dff5ff"); eck(c, [[4, -8], [9, -9], [9, 0], [5, 0]], "#7cc0e4"); }],
    kaktus: [24, 34, (c) => { c.lineCap = "round"; strich(c, [[0, -2], [0, -28]], "#3f9a5a", 7); strich(c, [[-3, -12], [-9, -12], [-9, -20]], "#3f9a5a", 4.4); strich(c, [[3, -8], [9, -8], [9, -17]], "#3f9a5a", 4.4); strich(c, [[-1.4, -4], [-1.4, -28]], "#5fb878", 1); strich(c, [[1.4, -4], [1.4, -28]], "#2f7f48", 0.8); for (let i = 0; i < 5; i++) kreis(c, Math.cos((i / 5) * PI2) * 1.8, -32 + Math.sin((i / 5) * PI2) * 1.4, 1.3, "#ff7bac"); }],
    agave: [20, 13, (c) => { for (let i = -3; i <= 3; i++) eck(c, [[-1.6, 0], [1.6, 0], [i * 3, -12 + Math.abs(i) * 2.4]], i % 2 ? "#5fa878" : "#7cc394"); }],
    knochenbogen: [44, 26, (c) => { for (let i = 0; i < 4; i++) { c.strokeStyle = i % 2 ? "#f4e8cf" : "#fff6e2"; c.lineWidth = 2.4; c.beginPath(); c.arc(-12 + i * 8, 0, 15 - i * 2, Math.PI, Math.PI * 1.52); c.stroke(); } }],
    lolli: [24, 42, (c) => { strich(c, [[0, 0], [0, -26]], "#ffffff", 2); kreis(c, 0, -30, 10.5, "#ff6fa8"); c.strokeStyle = "#ffffff"; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i < 60; i++) { const w = i * 0.26, r = i * 0.17; c.lineTo(Math.cos(w) * r, -30 + Math.sin(w) * r); } c.stroke(); eck(c, [[-6, -17], [0, -19], [-6, -22]], "#7be0d0"); eck(c, [[6, -17], [0, -19], [6, -22]], "#7be0d0"); }],
    muffin: [26, 26, (c) => { eck(c, [[-8, 0], [8, 0], [10.5, -11], [-10.5, -11]], "#9fdcf2"); for (let i = -3; i <= 3; i++) strich(c, [[i * 2.2, -0.5], [i * 2.9, -10.5]], "#7cc4e0", 0.6); krone(c, 0, -14, 10.5, "#ff9ccb", "#ffb5d9", "#ffd3ea"); kreis(c, 0, -25, 2.2, "#e2384e"); for (const [x, y, f] of [[-5, -15, "#ffe066"], [3, -18, "#7be0d0"], [6, -13, "#b694ff"], [-1, -12, "#fff"]]) kiste(c, x, y, 2.2, 1, 0.5, f); }],
    zuckerstange: [18, 36, (c) => { c.lineCap = "round"; const pfad = () => { c.beginPath(); c.moveTo(-3, -1); c.lineTo(-3, -26); c.arc(2, -26, 5, Math.PI, 0); c.lineTo(7, -23); }; c.strokeStyle = "#ffffff"; c.lineWidth = 4.4; pfad(); c.stroke(); c.save(); c.strokeStyle = "#ef4d6b"; c.lineWidth = 4.4; c.lineCap = "butt"; if (c.setLineDash) c.setLineDash([3, 4]); pfad(); c.stroke(); c.restore(); }],
    gummi: [20, 14, (c) => { for (const [x, f] of [[-6, "#ff7b5c"], [6, "#7ad66d"], [0, "#ffd84d"]]) { c.fillStyle = f; c.beginPath(); c.arc(x, 0, 6, Math.PI, 0); c.fill(); oval(c, x - 1.6, -3.4, 1.6, 0.9, "rgba(255,255,255,.7)", -0.5); } }],
    haus: [38, 74, (c) => { kiste(c, -16, -70, 32, 70, 1.5, "#2c2a55"); kiste(c, -16, -70, 10, 70, 1.5, "#37346a"); kiste(c, -10, -74, 14, 5, 1, "#37346a"); const r = zufall(7); for (let y = 0; y < 9; y++) for (let x = 0; x < 4; x++) kiste(c, -13 + x * 7, -66 + y * 7, 4.4, 4.6, 0.6, r() < 0.62 ? ["#ffd76a", "#ff9fd0", "#7de3ff", "#ffe9a8"][Math.floor(r() * 4)] : "#1d1b3d"); }],
    laterne: [16, 40, (c) => { strich(c, [[-3, 0], [-3, -32], [3, -36]], "#5c5a80", 1.6); const g = c.createRadialGradient(4, -34, 0, 4, -34, 8); g.addColorStop(0, "rgba(255,236,160,.95)"); g.addColorStop(1, "rgba(255,220,120,0)"); c.fillStyle = g; c.fillRect(-4, -40, 16, 16); kreis(c, 4, -34, 2.2, "#fff6cf"); }],
    schild: [26, 26, (c) => { strich(c, [[-7, 0], [-7, -14]], "#5c5a80", 1.4); strich(c, [[7, 0], [7, -14]], "#5c5a80", 1.4); kiste(c, -12, -26, 24, 13, 2, "#ff5fa2"); kiste(c, -10.6, -24.6, 21.2, 10.2, 1.5, "#2b1f52"); eck(c, [[-6, -22], [1, -19.5], [-6, -17]], "#7de3ff"); eck(c, [[0, -22], [7, -19.5], [0, -17]], "#ffd76a"); }],
    dschungelbaum: [44, 56, (c) => { c.fillStyle = "#6b4a30"; c.beginPath(); c.moveTo(-6, 0); c.quadraticCurveTo(-2, -12, -2.4, -34); c.lineTo(2.4, -34); c.quadraticCurveTo(2, -12, 7, 0); c.fill(); krone(c, -11, -38, 10, "#1f7d48", "#2b9558", "#4fbb72"); krone(c, 11, -38, 10, "#1b7343", "#278b51", "#48b36b"); krone(c, 0, -46, 10, "#268a50", "#34a562", "#5fcb82"); for (const [x, l] of [[-12, 15], [-5, 20], [9, 17]]) { c.strokeStyle = "#3d9a58"; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x, -34); c.quadraticCurveTo(x + 3, -34 + l / 2, x, -34 + l); c.stroke(); } }],
    farn: [24, 15, (c) => { for (let i = -3; i <= 3; i++) { c.strokeStyle = i % 2 ? "#2f9e58" : "#54bd74"; c.lineWidth = 2; c.lineCap = "round"; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(i * 1.6, -13, i * 3.6, -9 + Math.abs(i) * 1.6); c.stroke(); } }],
    bluete: [18, 20, (c) => { strich(c, [[0, 0], [0, -11]], "#2f8a4e", 1.4); oval(c, -4, -3, 4, 1.4, "#3aa35c", 0.4); for (let i = 0; i < 6; i++) { const w = (i / 6) * PI2; oval(c, Math.cos(w) * 4, -13 + Math.sin(w) * 4, 3.4, 2, "#ff5f91", w); } kreis(c, 0, -13, 2.3, "#ffd84d"); }],
    saeule: [22, 36, (c) => { kiste(c, -9, -4, 18, 4, 1, "#9c9a80"); kiste(c, -6, -30, 12, 27, 1, "#b5b397"); for (const x of [-3.4, 0, 3.4]) strich(c, [[x, -28], [x, -5]], "#96947b", 0.9); eck(c, [[-9, -30], [-8, -34], [1, -33], [3, -36], [9, -33], [9, -30]], "#b5b397"); oval(c, -4, -30, 5, 2, "#4fae68"); }],
    korallenast: [28, 30, (c) => { for (const [f, d] of [["#e85d75", 0.8], ["#ff8296", 0]]) for (const p of [[[0, 0], [0, -14], [-6, -24]], [[0, -10], [7, -17], [6, -27]], [[-3, -17], [-11, -17], [-12, -24]], [[4, -14], [12, -14], [12, -20]], [[0, -13], [1, -28]]]) strich(c, p.map((q) => [q[0] + d, q[1] + d]), f, 3.2); }],
    alge: [16, 34, (c) => { for (const [x, h, f] of [[-4, 24, "#2f9e7a"], [1, 32, "#3fbf8a"], [5, 20, "#279070"]]) { c.strokeStyle = f; c.lineWidth = 2.6; c.lineCap = "round"; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 5, -h * 0.35, x - 5, -h * 0.65, x + 2, -h); c.stroke(); } }],
    schwamm: [24, 22, (c) => { for (const [x, h, b, f] of [[-6, 14, 7, "#b58cf0"], [5, 19, 8, "#c9a3ff"], [0, 10, 7, "#a678e6"]]) { kiste(c, x - b / 2, -h, b, h, 2.6, f); oval(c, x, -h + 0.6, b / 2 - 0.8, 1.3, "#5c3a94"); } }],
    riesenmuschel: [32, 20, (c) => { c.fillStyle = "#8d7fd0"; c.beginPath(); c.ellipse(0, -2, 14, 12, 0, Math.PI, 0); c.fill(); for (let i = 1; i < 6; i++) { const w = Math.PI + (i / 6) * Math.PI; strich(c, [[0, -2], [Math.cos(w) * 13, -2 + Math.sin(w) * 11]], "#6f61b5", 0.8); } oval(c, 0, -2.4, 13, 2.8, "#ffd9e6"); kreis(c, 0, -4, 2.8, "#fff"); }],
    kahlbaum: [28, 36, (c) => { strich(c, [[0, 0], [-1, -14], [2, -30]], "#2b2028", 3); strich(c, [[-1, -13], [-10, -23]], "#2b2028", 1.8); strich(c, [[0, -18], [10, -28]], "#2b2028", 1.8); strich(c, [[-6, -18], [-7, -28]], "#2b2028", 1.2); }],
    kristallrot: [26, 36, (c) => kristall(c, "#ff8a5c", "#d2492f", "#ffe0b0")], kristallblau: [26, 36, (c) => kristall(c, "#8fe8ff", "#4fa8e0", "#ffffff")], eiskristall: [26, 36, (c) => kristall(c, "#a8f5e4", "#4fc4c0", "#ffffff")],
    kuppel: [44, 26, (c) => { c.fillStyle = "rgba(140,220,255,.55)"; c.beginPath(); c.arc(0, -4, 19, Math.PI, 0); c.fill(); krone(c, -5, -9, 5, "#3fa355", "#58bd68", "#8add8c"); kiste(c, 2, -12, 8, 8, 1, "#fff3dc"); eck(c, [[1, -12], [11, -12], [6, -17]], "#ff7b8a"); c.strokeStyle = "#e6e8fa"; c.lineWidth = 1; c.beginPath(); c.arc(0, -4, 19, Math.PI, 0); c.stroke(); kiste(c, -20, -5, 40, 5, 1.4, "#d6d8ee"); oval(c, -8, -16, 4, 1.6, "rgba(255,255,255,.7)", -0.6); }],
    antenne: [24, 34, (c) => { strich(c, [[-6, 0], [0, -16], [6, 0]], "#c3c5dc", 1.4); c.fillStyle = "#e6e8fa"; c.beginPath(); c.ellipse(1, -21, 10, 6, -0.6, 0, Math.PI); c.fill(); strich(c, [[1, -21], [5, -29]], "#8a8cad", 1); kreis(c, 5, -30, 1.6, "#ff5f6d"); }],
    // --- Hindernisse und Dinge auf der Strecke ---
    igel: [24, 17, (c) => { c.fillStyle = "#6b4a3a"; c.beginPath(); c.ellipse(-1, -6, 9.5, 8, 0, 0, PI2); c.fill(); for (let i = 0; i < 9; i++) { const w = Math.PI * 1.02 + (i / 8) * Math.PI * 0.86; eck(c, [[-1 + Math.cos(w - 0.16) * 8, -6 + Math.sin(w - 0.16) * 7], [-1 + Math.cos(w + 0.16) * 8, -6 + Math.sin(w + 0.16) * 7], [-1 + Math.cos(w) * 11.5, -6 + Math.sin(w) * 10]], "#4e3428"); } oval(c, 6, -4, 5, 4, "#f0cfa0"); kreis(c, 11, -4.4, 1.2, "#2b2033"); kreis(c, 7, -5.6, 0.9, "#2b2033"); for (const x of [-5, 0, 5]) oval(c, x, -0.6, 1.8, 1, "#e0b88a"); }],
    krebs: [28, 17, (c) => { for (const a of [-1, 1]) { for (let i = 0; i < 3; i++) strich(c, [[a * 5, -4], [a * (9 + i), -2 - i * 1.4], [a * (10 + i * 1.2), 0]], "#d9432f", 1.1); strich(c, [[a * 6, -7], [a * 10, -11]], "#e8553c", 1.8); c.fillStyle = "#f0654a"; c.beginPath(); c.arc(a * 10.6, -13, 3.2, a < 0 ? -0.6 : -2.1, a < 0 ? 4.4 : 2.9); c.lineTo(a * 10.6, -13); c.fill(); } oval(c, 0, -6, 8, 5.2, "#f0654a"); oval(c, 0, -7.4, 5.6, 2.6, "#ff8468"); for (const a of [-1, 1]) { strich(c, [[a * 2.4, -10], [a * 2.6, -13]], "#d9432f", 0.8); kreis(c, a * 2.6, -13.6, 1.5, "#fff"); kreis(c, a * 2.6, -13.6, 0.8, "#2b2033"); } }],
    kuerbis: [22, 22, (c) => { c.translate(0, -10); oval(c, -4.6, 0, 5.4, 8.6, "#dc6f17"); oval(c, 4.6, 0, 5.4, 8.6, "#dc6f17"); oval(c, 0, 0, 5.6, 9.4, "#f3932f"); kiste(c, -1.2, -11.4, 2.4, 3.6, 0.8, "#5f7a35"); eck(c, [[-5, -2], [-1.6, -2], [-3.3, -5]], "#5a2a0c"); eck(c, [[5, -2], [1.6, -2], [3.3, -5]], "#5a2a0c"); c.fillStyle = "#5a2a0c"; c.beginPath(); c.arc(0, 1.4, 4.4, 0.1, Math.PI - 0.1); c.fill(); }],
    schneeball: [22, 22, (c) => { c.translate(0, -10); kreis(c, 0, 0, 10, "#dcebfa"); kreis(c, -1.6, -1.8, 8, "#f7fcff"); c.strokeStyle = "#b9d0e8"; c.lineWidth = 1; for (const [x, y, r] of [[3, 3, 2.6], [-4, 2, 2], [1, -5, 2.2]]) { c.beginPath(); c.arc(x, y, r, 0.4, 3); c.stroke(); } }],
    steppe: [22, 22, (c) => { c.translate(0, -10); c.strokeStyle = "#a9793c"; c.lineWidth = 0.9; const r = zufall(3); for (let i = 0; i < 22; i++) { c.beginPath(); c.arc((r() - 0.5) * 6, (r() - 0.5) * 6, 5 + r() * 4.4, r() * 6, r() * 6 + 3.4); c.strokeStyle = i % 2 ? "#a9793c" : "#8a5f2c"; c.stroke(); } }],
    gelee: [22, 20, (c) => { kiste(c, -9, -17, 18, 17, 5, "#7ad66d"); kiste(c, -7.6, -15.6, 15.2, 12, 4, "#97e78b"); oval(c, -4, -13, 2.4, 1.2, "rgba(255,255,255,.85)", -0.5); gesicht(c, 0, -8, 1.3); }],
    wagen: [32, 26, (c) => { kreis(c, -8, -3, 3.4, "#1d1b30"); kreis(c, 8, -3, 3.4, "#1d1b30"); kiste(c, -13, -21, 19, 17, 2, "#5fc6de"); kiste(c, 4, -15, 10, 11, 2, "#4aa9c4"); kiste(c, 7, -13, 5.4, 4.6, 1, "#dff6ff"); kiste(c, -10, -17, 12, 5, 1, "#ffffff"); kreis(c, 13.4, -6, 1.3, "#fff2a8"); kreis(c, -8, -3, 1.4, "#c3c5dc"); kreis(c, 8, -3, 1.4, "#c3c5dc"); }],
    frosch: [24, 19, (c) => { oval(c, -7, -3, 4, 3.4, "#3f9a3c"); oval(c, 7, -3, 4, 3.4, "#3f9a3c"); oval(c, 0, -6.4, 7.6, 6.2, "#5fbf4d"); oval(c, 0, -4.2, 5, 3.6, "#d4f0a8"); for (const a of [-1, 1]) { kreis(c, a * 3.6, -12.6, 2.6, "#5fbf4d"); kreis(c, a * 3.6, -12.8, 1.7, "#fff"); kreis(c, a * 3.6, -12.6, 0.9, "#2b2033"); oval(c, a * 6.6, -0.8, 2.8, 1, "#4aa83f"); } c.strokeStyle = "#2f7a2c"; c.lineWidth = 0.7; c.beginPath(); c.arc(0, -9, 3.4, 0.35, Math.PI - 0.35); c.stroke(); }],
    qualle: [22, 26, (c) => { for (let i = -2; i <= 2; i++) { c.strokeStyle = "rgba(255,190,235,.85)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(i * 3, -12); c.bezierCurveTo(i * 3 + 2.4, -8, i * 3 - 2.4, -4, i * 3 + 0.6, 0); c.stroke(); } c.fillStyle = "#f28fd2"; c.beginPath(); c.arc(0, -13, 9, Math.PI, 0); c.quadraticCurveTo(0, -9.6, -9, -13); c.fill(); oval(c, -3, -18, 2.6, 1.5, "rgba(255,255,255,.6)", -0.5); gesicht(c, 0, -15, 1); }],
    brocken: [22, 22, (c) => { c.translate(0, -10); eck(c, [[-9, 2], [-7, -7], [0, -10], [8, -6], [9.6, 2], [5, 9], [-4, 9.4]], "#4a3b44"); eck(c, [[-7, -7], [0, -10], [2, -3], [-4, 0]], "#665560"); strich(c, [[-6, 4], [-1, 1], [1, 6]], "#ff7a2b", 1.4); strich(c, [[3, -5], [6, 0], [4, 4]], "#ffb02b", 1.3); }],
    rover: [32, 24, (c) => { for (const x of [-9, 0, 9]) { kreis(c, x, -3.4, 3.6, "#33345a"); kreis(c, x, -3.4, 1.4, "#c3c5dc"); } kiste(c, -13, -12, 26, 7, 2, "#e6e8fa"); kiste(c, -13, -14.6, 15, 2.6, 0.6, "#3f6fd0"); strich(c, [[8, -12], [8, -20]], "#c3c5dc", 1.2); kiste(c, 4, -23, 9, 4.6, 1.4, "#d6d8ee"); kreis(c, 10, -20.8, 1.4, "#5fddbe"); }],
    pinguin: [18, 24, (c) => { oval(c, 0, -10, 7, 10, "#2f3a5c"); oval(c, 0, -8.6, 4.8, 7.6, "#ffffff"); oval(c, 0, -17, 4.8, 4.6, "#2f3a5c"); oval(c, 0, -16, 3.4, 2.8, "#ffffff"); kreis(c, -1.5, -17, 0.8, "#2b2033"); kreis(c, 1.5, -17, 0.8, "#2b2033"); eck(c, [[-1.4, -15.4], [1.4, -15.4], [0, -13.2]], "#ff9d3c"); oval(c, -7, -9.4, 1.8, 5, "#2f3a5c", 0.3); oval(c, 7, -9.4, 1.8, 5, "#2f3a5c", -0.3); oval(c, -2.8, -0.7, 2.8, 1.1, "#ff9d3c"); oval(c, 2.8, -0.7, 2.8, 1.1, "#ff9d3c"); }],
    paket: [18, 19, (c) => { kiste(c, -7, -13, 14, 13, 1.6, "#7b6cff"); kiste(c, -8, -14.6, 16, 4, 1.2, "#9486ff"); kiste(c, -1.4, -14.6, 2.8, 14.6, 0, "#ffd84d"); for (const a of [-1, 1]) oval(c, a * 3, -16.4, 3, 1.7, "#ffd84d", a * 0.5); kreis(c, 0, -15.4, 1.3, "#f0b429"); oval(c, -4.4, -9, 1.2, 2.2, "rgba(255,255,255,.35)"); }],
    knochen: [14, 9, (c) => { c.translate(0, -4.5); for (const [f, r] of [["#c9b88f", 0.6], ["#fffaf0", 0]]) { kiste(c, -4 - r, -1.3 - r, 8 + 2 * r, 2.6 + 2 * r, 1, f); for (const x of [-1, 1]) for (const y of [-1, 1]) kreis(c, x * 4.2, y * 1.5, 1.9 + r, f); } kiste(c, -4, -1.3, 8, 2.6, 1, "#fffaf0"); }],
    knochengold: [16, 11, (c) => { c.translate(0, -5.5); for (const [f, r] of [["#c98a12", 0.8], ["#ffd23c", 0]]) { kiste(c, -5 - r, -1.6 - r, 10 + 2 * r, 3.2 + 2 * r, 1, f); for (const x of [-1, 1]) for (const y of [-1, 1]) kreis(c, x * 5, y * 1.9, 2.3 + r, f); } kiste(c, -5, -1.6, 10, 3.2, 1, "#ffd23c"); oval(c, -3, -1, 2.4, 0.7, "#fff3b0"); }],
    stern: [13, 13, (c) => { c.translate(0, -6.5); const p = (r1, r2) => { const a = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? r2 : r1, w = -Math.PI / 2 + (i * Math.PI) / 5; a.push([Math.cos(w) * r, Math.sin(w) * r]); } return a; }; eck(c, p(6, 3), "#d99a1c"); eck(c, p(5.1, 2.4), "#ffe27a"); }],
    sterngold: [17, 17, (c) => { c.translate(0, -8.5); const p = (r1, r2) => { const a = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? r2 : r1, w = -Math.PI / 2 + (i * Math.PI) / 5; a.push([Math.cos(w) * r, Math.sin(w) * r]); } return a; }; eck(c, p(8, 4), "#ff7bac"); eck(c, p(6.8, 3.3), "#ffd23c"); eck(c, p(3.4, 1.7), "#fff6cf"); }],
  };
  const RES = 6, fertigeBilder = {};
  function bildVon(name) {
    if (fertigeBilder[name]) return fertigeBilder[name];
    const [b, h, f] = BILDER[name], rand = 1.5, cv = leinwand(Math.ceil((b + 2 * rand) * RES), Math.ceil((h + 2 * rand) * RES)), c = cv.getContext("2d");
    c.scale(RES, RES); c.translate(b / 2 + rand, h + rand); c.save(); f(c); c.restore();
    return (fertigeBilder[name] = { cv, b: b + 2 * rand, h: h + 2 * rand, rand });
  }

  // ================= Horizont ringsum =================
  const horizonte = {};
  function horizont(id) {
    if (horizonte[id]) return horizonte[id];
    const T = WELTEN[id], H = 200, q = 1.5, cv = leinwand(Math.round(PAN * q), H * q), c = cv.getContext("2d"), r = zufall(id.length * 77 + id.charCodeAt(0));
    c.scale(q, q);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, T.himmel[0]); g.addColorStop(1, T.himmel[1]); c.fillStyle = g; c.fillRect(0, 0, PAN + 1, H);
    // alles zweimal malen, was über die Naht ragt
    const um = (x, f) => { f(x); if (x > PAN - 260) f(x - PAN); if (x < 260) f(x + PAN); };
    if (T.sterne) for (let i = 0; i < 420; i++) { c.fillStyle = "rgba(255,255,255," + (0.25 + r() * 0.7).toFixed(2) + ")"; const d = r() < 0.12 ? 2 : 1; c.fillRect(r() * PAN, r() * H * 0.86, d, d); }
    if (T.polarlicht) for (let b = 0; b < 3; b++) for (let x = 0; x < PAN; x += 3) { const u = (x / PAN) * PI2, y = 44 + b * 22 + Math.sin(u * (3 + b) + b) * 16 + Math.sin(u * 9 + b * 2) * 5, h = 46 + Math.sin(u * 13 + b) * 16, gg = c.createLinearGradient(0, y - h, 0, y); gg.addColorStop(0, "rgba(120,110,255,0)"); gg.addColorStop(0.6, ["rgba(80,240,190,.16)", "rgba(120,190,255,.13)", "rgba(190,120,255,.12)"][b]); gg.addColorStop(1, ["rgba(140,255,210,.42)", "rgba(140,220,255,.3)", "rgba(220,150,255,.26)"][b]); c.fillStyle = gg; c.fillRect(x, y - h, 3, h); }
    if (T.erde) um(420, (x) => { kreis(c, x, 62, 34, "#3f8fe0"); oval(c, x - 10, 52, 14, 9, "#5fc67a", 0.4); oval(c, x + 13, 70, 12, 9, "#5fc67a", -0.4); oval(c, x, 40, 12, 4, "#ffffff"); oval(c, x - 6, 78, 16, 3.4, "rgba(255,255,255,.8)"); c.fillStyle = "rgba(6,8,31,.42)"; c.beginPath(); c.arc(x, 62, 34, -1.1, 2.1); c.arc(x - 14, 54, 36, 1.75, -0.75, true); c.fill(); });
    else if (T.sterne) um(520, (x) => { kreis(c, x, 50, 20, "#fff3cf"); kreis(c, x + 8, 45, 17, T.himmel[0]); });
    else if (id !== "koralle") um(620, (x) => { const s = c.createRadialGradient(x, 60, 8, x, 60, 80); s.addColorStop(0, "rgba(255,255,235,.9)"); s.addColorStop(1, "rgba(255,255,235,0)"); c.fillStyle = s; c.fillRect(x - 80, 0, 160, 140); kreis(c, x, 60, 19, id === "vulkan" ? "#ffcf8a" : "#fffbe0"); });
    if (!T.sterne && id !== "koralle") for (let i = 0; i < 11; i++) um(i * 161 + r() * 60, ((y, k) => (x) => { const f = id === "vulkan" ? "rgba(70,30,50,.55)" : id === "bonbon" ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.88)"; kreis(c, x, y, 11 * k, f); kreis(c, x + 14 * k, y - 6 * k, 15 * k, f); kreis(c, x + 31 * k, y - 1 * k, 12 * k, f); kiste(c, x - 6 * k, y, 46 * k, 11 * k, 5 * k, f); })(38 + r() * 66, 0.7 + r() * 0.7));
    if (id === "koralle") for (let i = 0; i < 26; i++) { const x = r() * PAN, b = 20 + r() * 40, gg = c.createLinearGradient(0, 0, 0, 170); gg.addColorStop(0, "rgba(255,255,255,.2)"); gg.addColorStop(1, "rgba(255,255,255,0)"); eck(c, [[x, 0], [x + b, 0], [x + b + 60, 170], [x + 30, 170]], "rgba(0,0,0,0)"); c.fillStyle = gg; c.fill(); }
    // Silhouetten: zwei Ebenen mit einer Welle, die am Rand aufgeht
    const welle = (x, a) => a.reduce((s, [n, k, p]) => s + k * Math.sin((x / PAN) * PI2 * n + p), 0);
    const kette = (farbe, hoch, a) => { c.fillStyle = farbe; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= PAN; x += 6) c.lineTo(x, H - hoch - welle(x, a)); c.lineTo(PAN, H); c.fill(); };
    const [f1, f2] = T.farben, art = T.horizont;
    if (art === "huegel") { kette(f1, 34, [[5, 12, 0], [11, 6, 1]]); kette(f2, 18, [[7, 8, 2], [17, 3, 0]]); for (let i = 0; i < 30; i++) um(r() * PAN, (x) => kreis(c, x, H - 14, 5 + (i % 4) * 2, "#4fa866")); }
    if (art === "meer") { c.fillStyle = f1; c.fillRect(0, H - 26, PAN + 1, 26); for (let i = 0; i < 90; i++) kiste(c, r() * PAN, H - 24 + r() * 20, 14 + r() * 22, 1.3, 0.6, f2); for (const x of [240, 900, 1400]) um(x, (x) => { eck(c, [[x - 13, H - 27], [x + 13, H - 27], [x + 8, H - 20], [x - 9, H - 20]], "#e2573f"); eck(c, [[x, H - 29], [x, H - 56], [x + 15, H - 31]], "#ffffff"); eck(c, [[x - 2, H - 29], [x - 2, H - 50], [x - 11, H - 31]], "#fff0c8"); }); for (const x of [620, 1180]) um(x, (x) => { oval(c, x, H - 22, 58, 16, "#e3c983"); oval(c, x - 10, H - 30, 40, 13, "#5fb873"); }); }
    if (art === "wald") { for (let e = 0; e < 2; e++) for (let i = 0; i < 95; i++) um((i / 95) * PAN + r() * 10, ((h, b) => (x) => { c.fillStyle = e ? f2 : f1; c.beginPath(); c.ellipse(x, H - h * 0.55, b, h * 0.55, 0, 0, PI2); c.fill(); })((e ? 38 : 62) + r() * 24, 13 + r() * 9)); }
    if (art === "berge") for (let e = 0; e < 2; e++) for (let i = 0; i < 13; i++) um((i + e * 0.5) * 136 + r() * 40, ((h, b) => (x) => { eck(c, [[x - b, H], [x, H - h], [x + b, H]], e ? f2 : f1); eck(c, [[x, H - h], [x + b, H], [x + b * 0.2, H]], "rgba(10,20,50,.14)"); eck(c, [[x - b * 0.3, H - h * 0.7], [x, H - h], [x + b * 0.3, H - h * 0.7], [x + b * 0.12, H - h * 0.76], [x, H - h * 0.66], [x - b * 0.14, H - h * 0.77]], "#ffffff"); })((e ? 58 : 98) + r() * 34, (e ? 66 : 88) + r() * 24));
    if (art === "tafelberge") { for (let i = 0; i < 9; i++) um(i * 197 + r() * 60, ((h, b) => (x) => { eck(c, [[x - b, H], [x - b * 0.74, H - h], [x + b * 0.7, H - h], [x + b, H]], f1); for (let k = 1; k < 4; k++) { const y = H - h + k * h * 0.2; kiste(c, x - b * (0.76 + k * 0.05), y, b * (1.48 + k * 0.1), 3, 0, "rgba(150,70,40,.28)"); } })(48 + r() * 44, 44 + r() * 40)); kette(f2, 15, [[6, 7, 0], [13, 3, 1]]); }
    if (art === "torten") { for (let i = 0; i < 12; i++) um(i * 148 + r() * 30, ((b, k) => (x) => { let y = H; for (let e = 0; e < k; e++) { const w = b * (1 - e * 0.26), h = 25; kiste(c, x - w, y - h, 2 * w, h + 2, 5, e % 2 ? "#fff0f8" : f1); for (let j = 0; j < 7; j++) kreis(c, x - w + (j + 0.5) * (w / 3.5), y - h + 2, w / 7, e % 2 ? f2 : "#ffffff"); y -= h; } kreis(c, x, y - 5, 6, "#ef4d6b"); })(40 + r() * 20, 2 + Math.floor(r() * 2))); kette(f2, 10, [[9, 4, 0]]); }
    if (art === "stadt") for (let e = 0; e < 2; e++) for (let x = 0; x < PAN; ) { const b = 24 + r() * 34, h = (e ? 44 : 82) + r() * (e ? 34 : 66); kiste(c, x, H - h, b - 1, h, 1, e ? f2 : f1); for (let y = H - h + 6; y < H - 6; y += 9) for (let k = x + 4; k < x + b - 7; k += 8) if (r() < (e ? 0.4 : 0.26)) { c.fillStyle = ["#ffd76a", "#ff9fd0", "#7de3ff"][Math.floor(r() * 3)]; c.globalAlpha = e ? 0.9 : 0.55; c.fillRect(k, y, 3.4, 4.4); c.globalAlpha = 1; } x += b; }
    if (art === "riff") { kette(f1, 36, [[6, 14, 0], [15, 7, 1]]); kette(f2, 19, [[9, 8, 2], [21, 4, 0]]); for (let i = 0; i < 26; i++) um(r() * PAN, ((y, k, f) => (x) => { oval(c, x, y, 7 * k, 3.6 * k, f); eck(c, [[x - 6 * k, y], [x - 11 * k, y - 3.4 * k], [x - 11 * k, y + 3.4 * k]], f); kreis(c, x + 4 * k, y - 0.8 * k, 0.8 * k, "#12304a"); })(54 + r() * 90, 0.7 + r() * 0.9, ["#ffb347", "#ff7e9d", "#ffe27a", "#9be8ff"][i % 4])); }
    if (art === "vulkane") { for (let i = 0; i < 6; i++) um(i * 295 + r() * 80, ((h, b) => (x) => { eck(c, [[x - b, H], [x - b * 0.16, H - h], [x + b * 0.16, H - h], [x + b, H]], f1); const gg = c.createRadialGradient(x, H - h, 2, x, H - h, 46); gg.addColorStop(0, "rgba(255,190,80,.95)"); gg.addColorStop(1, "rgba(255,90,40,0)"); c.fillStyle = gg; c.fillRect(x - 46, H - h - 46, 92, 92); strich(c, [[x - 3, H - h], [x - 9, H - h * 0.66], [x - 4, H - h * 0.4]], "#ff8a2b", 4); strich(c, [[x + 6, H - h], [x + 12, H - h * 0.72]], "#ffb02b", 3); })(86 + r() * 46, 88 + r() * 34)); kette(f2, 16, [[8, 9, 0], [19, 4, 1]]); }
    if (art === "krater") { kette(f1, 30, [[4, 13, 0], [9, 8, 2], [23, 3, 0]]); kette(f2, 15, [[7, 7, 1], [18, 3, 0]]); }
    horizonte[id] = { cv, H, q }; return horizonte[id];
  }

  // ================= Boden malen: einmal je Strecke =================
  let letzterBoden = null;
  function bodenVon(S) {
    if (letzterBoden && letzterBoden.key === S.key) return letzterBoden;
    const T = WELTEN[S.id], WELT = S.welt, m = TEX / WELT, N = S.N, P = S.pts, r = zufall(N * 31 + 7);
    const cv = leinwand(TEX, TEX), g = cv.getContext("2d");
    // Abstand zur Strecke auf grobem Raster: daraus werden Wiese, Ufer und Meer
    const G = 192, feld = leinwand(G, G), fg = feld.getContext("2d"), bild = fg.createImageData(G, G), abst = new Float32Array(G * G);
    const nah = hex(T.nah), fern = hex(T.fern), sch = hex(T.schaum || T.nah), dunkel = hex(T.nah2);
    const punkte = P.filter((_, i) => i % 4 === 0);
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
      const wx = ((x + 0.5) / G) * WELT, wy = ((y + 0.5) / G) * WELT; let d = Infinity;
      for (const p of punkte) { const e = (p.x - wx) * (p.x - wx) + (p.y - wy) * (p.y - wy); if (e < d) d = e; }
      d = Math.sqrt(d); abst[y * G + x] = d;
      const u = d + Math.sin(wx * 0.021) * 16 + Math.sin(wy * 0.026 + 1) * 14, k = (y * G + x) * 4;
      let f = u > T.ab ? fern : nah;
      if (T.schaum && u > T.ab - 9 && u <= T.ab + 5) f = sch; else if (u <= T.ab && Math.sin(wx * 0.012 + Math.sin(wy * 0.01) * 2) > 0.2) f = dunkel;
      const tief = u > T.ab ? Math.max(0.82, 1 - (u - T.ab) / 700) : 1;
      bild.data[k] = f[0] * tief; bild.data[k + 1] = f[1] * tief; bild.data[k + 2] = f[2] * tief; bild.data[k + 3] = 255;
    }
    fg.putImageData(bild, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(feld, 0, 0, TEX, TEX);
    g.scale(m, m);
    const abstand = (x, y) => abst[Math.min(G - 1, Math.max(0, Math.floor((y / WELT) * G))) * G + Math.min(G - 1, Math.max(0, Math.floor((x / WELT) * G)))];
    if (T.krater) for (let i = 0; i < 90; i++) { const x = r() * WELT, y = r() * WELT, k = 8 + r() * 30; if (abstand(x, y) < S.daten.halb + k + 8) continue; kreis(g, x, y, k, "#8587ab"); kreis(g, x + k * 0.12, y + k * 0.12, k * 0.82, "#9698ba"); }
    for (let i = 0; i < 2600; i++) { const x = r() * WELT, y = r() * WELT, d = abstand(x, y); if (d > T.ab - 22) continue; g.fillStyle = T.tupfen[i % T.tupfen.length]; const k = 1.4 + r() * 2.2; g.globalAlpha = 0.85; g.fillRect(x, y, k, k); } g.globalAlpha = 1;
    if (T.schaum) for (let i = 0; i < 500; i++) { const x = r() * WELT, y = r() * WELT; if (abstand(x, y) < T.ab + 34) continue; oval(g, x, y, 5 + r() * 9, 1.4, S.id === "vulkan" ? "rgba(255,220,110,.55)" : "rgba(255,255,255,.35)"); }
    // Straße als Band mit wechselnder Breite
    const rand = (i, q) => { const p = P[(i + N) % N]; return [p.x - Math.sin(p.w) * q, p.y + Math.cos(p.w) * q]; };
    const band = (plus, farbe) => { g.fillStyle = farbe; g.beginPath(); for (let i = 0; i <= N; i++) { const q = rand(i % N, S.halb[i % N] + plus); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } for (let i = N; i >= 0; i--) { const q = rand(i % N, -S.halb[i % N] - plus); g.lineTo(q[0], q[1]); } g.closePath(); g.fill(); };
    const viereck = (a, b, q0, q1, farbe) => { g.fillStyle = farbe; g.beginPath(); for (let i = a; i <= b; i++) { const q = rand(i, q0); i === a ? g.moveTo(q[0], q[1]) : g.lineTo(q[0], q[1]); } for (let i = b; i >= a; i--) { const q = rand(i, q1); g.lineTo(q[0], q[1]); } g.closePath(); g.fill(); };
    band(13, T.saum);
    for (let i = 0; i < N; i += 4) for (const s of [-1, 1]) viereck(i, Math.min(N, i + 4), s * (S.halb[i] - 1), s * (S.halb[i] + 7), T.rand[(i / 4) % 2]);
    band(0, T.strasse);
    // leichte Körnung und Fahrspuren
    g.globalAlpha = 0.16; for (let i = 0; i < 1500; i++) { const a = Math.floor(r() * N), q = rand(a, (r() * 2 - 1) * (S.halb[a] - 3)); g.fillStyle = i % 2 ? "#ffffff" : "#000000"; g.fillRect(q[0], q[1], 2.2, 1.6); }
    g.globalAlpha = 0.06; for (const s of [-0.5, 0.5]) for (let i = 0; i < N; i += 2) viereck(i, i + 2, s * S.halb[i] - 7, s * S.halb[i] + 7, "#000000"); g.globalAlpha = 1;
    for (let i = 0; i < N; i += 7) viereck(i, i + 3, -1.2, 1.2, T.linie);
    // Zonen
    for (const z of S.zonen) {
      const b = z.a + z.l, q0 = z.q0 * 0.97, q1 = z.q1 * 0.97;
      if (z.typ === "eis") { viereck(z.a, b, q0, q1, "rgba(190,236,255,.86)"); for (let i = z.a; i < b; i += 5) { const a = rand(i, (r() * 2 - 1) * z.q1 * 0.8), e = rand(i + 4, (r() * 2 - 1) * z.q1 * 0.8); strich(g, [a, e], "rgba(255,255,255,.85)", 1.6); } }
      if (z.typ === "matsch" || z.typ === "sand") { const f = z.typ === "matsch" ? ["#6b452a", "#7f5636", "#94683f"] : ["#dba75f", "#e8bd7a", "#f3d197"]; for (let e = 0; e < 3; e++) for (let i = z.a; i <= b; i += 3) { const q = rand(i, (q0 + q1) / 2 + Math.sin(i * 1.3 + e) * (q1 - q0) * 0.2); oval(g, q[0], q[1], (q1 - q0) * (0.42 - e * 0.12), 13 - e * 3.4, f[e], P[i % N].w); } }
      if (z.typ === "band" || z.typ === "gegenband") { const vor = z.typ === "band"; viereck(z.a, b, q0, q1, vor ? "rgba(95,221,190,.5)" : "rgba(255,120,120,.42)"); const mq = (q0 + q1) / 2, br = (q1 - q0) * 0.32; for (let i = z.a + 2; i < b - 3; i += 6) { const s = vor ? 3 : 0, e = vor ? 0 : 3; g.fillStyle = "rgba(255,255,255,.85)"; const A = rand(i + e, mq - br), B = rand(i + s, mq), C = rand(i + e, mq + br), D = rand(i + e - 1.0 * (vor ? 1 : -1) | 0, mq + br), E2 = rand(i + s - (vor ? 1 : -1), mq), F = rand(i + e - (vor ? 1 : -1), mq - br); g.beginPath(); [A, B, C, D, E2, F].forEach((q, j) => (j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill(); } }
      if (z.typ === "wind") for (let i = z.a; i < b; i += 7) { const s = Math.sign(z.kraft); g.globalAlpha = 0.4; strich(g, [rand(i, -s * 30), rand(i + 1, s * 26)], "#fff3d6", 2.6); strich(g, [rand(i + 2, s * 18), rand(i + 1, s * 28), rand(i, s * 18)], "#fff3d6", 2.6); g.globalAlpha = 1; }
    }
    // Gräben hinter den Rampen
    const loch = { strand: ["#2aa9c8", "#8fe3ee"], bonbon: ["#6b3f28", "#8b5a3c"], vulkan: ["#ff5a1f", "#ffc23c"], koralle: ["#0f4f7a", "#2a7fae"], mond: ["#3f4168", "#565987"], stadt: ["#1a1838", "#34315f"], schnee: ["#5aa9d8", "#a5dcf5"], polar: ["#143a5c", "#2f6f96"], wueste: ["#a8683a", "#c98a52"] }[S.id] || ["#3f8fc0", "#7cc6f0"];
    for (const x of S.rampen) {
      viereck(x.i + 5, x.i + 5 + x.loch, x.q - x.b, x.q + x.b, loch[1]); viereck(x.i + 6, x.i + 4 + x.loch, x.q - x.b * 0.93, x.q + x.b * 0.93, loch[0]);
      for (let k = 0; k < 14; k++) { const q = rand(x.i + 7 + Math.floor(r() * (x.loch - 4)), x.q + (r() * 2 - 1) * x.b * 0.75); oval(g, q[0], q[1], 4 + r() * 5, 1.3, loch[1]); }
      viereck(x.i - 3, x.i + 3, x.q - x.b, x.q + x.b, "#ffb020");
    }
    // Turbo-Felder
    for (const t of S.turbo) { viereck(t.i, t.i + 7, t.q - t.b, t.q + t.b, "#ff8a2b"); viereck(t.i, t.i + 7, t.q - t.b + 2.5, t.q + t.b - 2.5, "#ffc23c"); for (let k = 0; k < 3; k++) { const i = t.i + 1 + k * 2; g.fillStyle = "#ffffff"; g.beginPath(); [rand(i, t.q - t.b * 0.6), rand(i + 2, t.q), rand(i, t.q + t.b * 0.6), rand(i + 1, t.q)].forEach((q, j) => (j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill(); } }
    // Start und Ziel
    for (let a = 0; a < 3; a++) for (let b = 0; b < 12; b++) { const h = S.halb[0]; viereck(a, a + 1, -h + (b * h) / 6, -h + ((b + 1) * h) / 6, (a + b) % 2 ? "#ffffff" : "#25233a"); }
    const daten = g.getImageData(0, 0, TEX, TEX);
    const tex = new Uint32Array(daten.data.buffer);
    // Deko: am Rand dicht, weiter weg lockerer, nie auf der Strecke
    const deko = [], summe = T.deko.reduce((n, d) => n + d[1], 0), dicht = [];
    for (let v = 0; v < 2600 && deko.length < 210; v++) {
      const a = Math.floor(r() * N), s = r() < 0.5 ? -1 : 1, q = s * (S.halb[a] + 24 + r() * r() * 110), [x, y] = rand(a, q), d = abstand(x, y);
      let z = r() * summe, art = T.deko[0][0]; for (const e of T.deko) { z -= e[1]; if (z <= 0) { art = e[0]; break; } }
      const br = BILDER[art][0] / 2, wasser = d + Math.sin(x * 0.021) * 16 + Math.sin(y * 0.026 + 1) * 14 > T.ab - 12;
      if (d < S.daten.halb + 15 + br * 0.7 || (T.schaum && wasser) || x < 8 || y < 8 || x > WELT - 8 || y > WELT - 8) continue;
      if (dicht.some((e) => Math.abs(e.x - x) < 24 + br * 0.6 && Math.abs(e.y - y) < 24 + br * 0.6)) continue;
      const e = { x, y, art, g: 0.85 + r() * 0.45, um: r() < 0.5 }; deko.push(e); dicht.push(e);
    }
    const aussen = hex(T.fern).map((f) => f * 0.82), farbe = (255 << 24) | ((aussen[2] | 0) << 16) | ((aussen[1] | 0) << 8) | (aussen[0] | 0);
    letzterBoden = { key: S.key, tex, deko, aussen: farbe >>> 0, m };
    return letzterBoden;
  }

  // ================= Kart mit Fahrerin oder Fahrer, von hinten =================
  function kopfFarben(f, opt) {
    if (f.tier === "hund") return { fell: (opt.tier || {}).fell || "#c98a4b", dunkel: (opt.tier || {}).dunkel || "#8a5a2b" };
    if (f.tier === "puppe") return { fell: f.haar || "#8a5a2b" };
    return { katze: { fell: "#9a9aae", dunkel: "#7d7d93" }, fuchs: { fell: "#e8743a", dunkel: "#3a2a20" }, hase: { fell: "#f4efe6", dunkel: "#e8b9b9" }, dachs: { fell: "#5b5866", dunkel: "#2f2c38" } }[f.tier] || { fell: "#c98a4b", dunkel: "#8a5a2b" };
  }
  function kartFigur(c, x, y, k, f, drehung, opt, t) {
    let d = drehung; while (d > Math.PI) d -= PI2; while (d < -Math.PI) d += PI2;
    const sch = Math.max(-1, Math.min(1, d)) * 3.4;
    c.save(); c.translate(x, y); c.scale(k, k);
    if (f.schleudern > 0) c.rotate(Math.sin(t * 28) * 0.35); else c.rotate(f.lenk * 0.05);
    // Räder mit Profil
    for (const a of [-1, 1]) { kiste(c, a * 7.4 - 2.4 + sch * 0.2, -5.6, 4.8, 5.8, 1.6, "#211f2e"); for (let i = 0; i < 3; i++) { const u = ((t * f.v * 0.06 + i / 3) % 1) * 5; c.fillStyle = "#3b384c"; c.fillRect(a * 7.4 - 2 + sch * 0.2, -5.4 + u, 4, 0.7); } }
    // Karosserie
    kiste(c, -6.6 + sch * 0.3, -7.6, 13.2, 5.6, 2, f.farbe); kiste(c, -6.6 + sch * 0.3, -4.2, 13.2, 2.2, 1, "rgba(0,0,0,.18)"); kiste(c, -5.4 + sch * 0.3, -7.2, 10.8, 1.2, 0.6, "rgba(255,255,255,.45)");
    kiste(c, -3.2 + sch * 0.3, -3.9, 6.4, 1.7, 0.6, "#26232f"); for (const a of [-1, 1]) { kreis(c, a * 5.2 + sch * 0.3, -4.9, 0.9, "#ff5f6d"); kreis(c, a * 2 + sch * 0.3, -2.4, 0.9, "#8a8aa0"); }
    // Sitz, Körper und Kopf
    const hx = sch * 0.7, hy = -13.4, A = kopfFarben(f, opt);
    kiste(c, -3.6 + sch * 0.4, -11, 7.2, 4.4, 1.6, f.spieler ? "#ffffff" : "#efeaf8"); kiste(c, -4.6 + sch * 0.35, -9.4, 9.2, 2.6, 1.2, f.farbe);
    c.fillStyle = A.fell;
    if (f.tier === "hase") for (const a of [-1, 1]) { oval(c, hx + a * 2, hy - 6.4, 1.5, 4.6, A.fell, a * 0.15); oval(c, hx + a * 2, hy - 6.2, 0.7, 3.2, A.dunkel, a * 0.15); }
    if (f.tier === "katze" || f.tier === "fuchs") for (const a of [-1, 1]) { eck(c, [[hx + a * 4.3, hy - 1], [hx + a * 3.7, hy - 6.8], [hx + a * 0.8, hy - 3.2]], A.fell); eck(c, [[hx + a * 3.8, hy - 3.4], [hx + a * 3.6, hy - 6.4], [hx + a * 2.2, hy - 4.3]], A.dunkel); }
    if (f.tier === "dachs") for (const a of [-1, 1]) kreis(c, hx + a * 3.4, hy - 3.4, 1.6, A.dunkel);
    kreis(c, hx, hy, 4.3, A.fell); oval(c, hx - 1.4, hy - 1.8, 1.8, 1.2, "rgba(255,255,255,.22)", -0.5);
    if (f.tier === "katze") for (let i = -1; i <= 1; i++) strich(c, [[hx + i * 1.4, hy - 3.6], [hx + i * 1.2, hy - 1.6]], A.dunkel, 0.6);
    if (f.tier === "dachs") { oval(c, hx, hy - 0.8, 1.1, 3.4, "#f4f1fa"); eck(c, [[hx - 5, hy + 1.4], [hx + 5, hy + 1.4], [hx + 3, hy + 4.2], [hx - 3, hy + 4.2]], "#ef4d6b"); kiste(c, 4 + sch, -10, 6, 4.6, 1, "#c98a4b"); kiste(c, 4.6 + sch, -11, 4.8, 1.8, 0.6, "#ffffff"); }
    if (f.tier === "hund") { for (const a of [-1, 1]) oval(c, hx + a * 4.1, hy + 0.6, 1.6, 3.4, A.dunkel, a * 0.25); if ((opt.tier || {}).halsband) kiste(c, hx - 3, hy + 3.2, 6, 1.2, 0.5, "#3a7bd5"); }
    if (f.tier === "puppe") {
      const h = A.fell;
      if (f.frisur === "zoepfe") for (const a of [-1, 1]) oval(c, hx + a * 5, hy + 2.8, 1.6, 3.6, h, a * 0.3);
      if (f.frisur === "pferdeschwanz") oval(c, hx, hy + 3.6, 1.8, 3.8, h);
      if (f.frisur === "lang") kiste(c, hx - 4.4, hy - 1, 8.8, 7, 2.5, h);
      if (f.frisur === "dutt") kreis(c, hx, hy - 4.8, 2.4, h);
      if (f.frisur === "locken") for (let i = 0; i < 6; i++) { const w = (i / 6) * PI2; kreis(c, hx + Math.cos(w) * 4, hy + Math.sin(w) * 4, 1.8, h); }
      strich(c, [[hx - 1.6, hy - 3], [hx - 1.8, hy + 2]], "rgba(255,255,255,.2)", 0.7);
      if (f.schleife) { eck(c, [[hx, hy - 3.6], [hx - 3, hy - 5.6], [hx - 3, hy - 1.6]], "#e84a7a"); eck(c, [[hx, hy - 3.6], [hx + 3, hy - 5.6], [hx + 3, hy - 1.6]], "#e84a7a"); kreis(c, hx, hy - 3.6, 0.9, "#ff86a8"); }
    }
    // Turbo-Flammen
    if (f.turbo > 0) for (const a of [-1, 1]) { const l = 3.4 + Math.sin(t * 60 + a) * 1.4, bl = f.blitz > 0; oval(c, a * 2 + sch * 0.3, -1.6 + l * 0.35, 1.5, l, bl ? "rgba(125,249,255,.9)" : "rgba(255,150,40,.9)"); oval(c, a * 2 + sch * 0.3, -1.9 + l * 0.2, 0.8, l * 0.55, "#fffbe0"); }
    if (f.schild > 0) { const an = f.schild < 1.5 && Math.sin(t * 20) > 0 ? 0.3 : 1; c.globalAlpha = an; const g = c.createRadialGradient(-4, -13, 1, 0, -8, 13); g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(0.6, "rgba(150,220,255,.12)"); g.addColorStop(1, "rgba(200,160,255,.5)"); c.fillStyle = g; c.beginPath(); c.arc(0, -8, 12.6, 0, PI2); c.fill(); c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 0.5; c.stroke(); c.globalAlpha = 1; }
    if (f.magnet > 0) { c.strokeStyle = "rgba(255,95,109," + (0.3 + 0.3 * Math.sin(t * 9)).toFixed(2) + ")"; c.lineWidth = 0.8; c.beginPath(); c.ellipse(0, -2, 14 + (t * 12) % 6, 4 + (t * 4) % 2, 0, 0, PI2); c.stroke(); }
    c.restore();
  }

  // ================= Ansicht =================
  function neu(canvas, s, opt) {
    const c = canvas.getContext("2d"), S = s.S, T = WELTEN[S.id], B = bodenVon(S), hz = horizont(S.id), dpr = Math.min(2, root.devicePixelRatio || 1);
    const stueck = opt.sammel === "stern" ? ["stern", "sterngold"] : ["knochen", "knochengold"];
    // Straßenbilder vorab malen, damit es beim Fahren nicht ruckelt
    T.deko.forEach((d) => bildVon(d[0])); S.hind.forEach((h) => BILDER[h.art] && bildVon(h.art)); ["paket"].concat(stueck).forEach(bildVon);
    let H = 270, HZ = 92, fein = 1.8, boden, bg, bild, buf, bw, bh, masse = [], camW = null, camF = 210, letztT = 0;
    const ABST = 40;
    function puffer() { bw = Math.round(W * fein); bh = Math.round((H - HZ) * fein); boden = boden || leinwand(1, 1); boden.width = bw; boden.height = bh; bg = boden.getContext("2d"); bild = bg.createImageData(bw, bh); buf = new Uint32Array(bild.data.buffer); }
    function groesse() {
      const platz = canvas.parentNode, breit = platz.clientWidth || 640, fenster = root.innerHeight || 800, flach = fenster < 520;
      const oben = Math.max(0, canvas.getBoundingClientRect().top + (root.pageYOffset || 0)), frei = Math.max(200, fenster - Math.min(oben, 180) - (flach ? 12 : 150));
      const v = Math.max(flach ? 0.44 : 0.5, Math.min(flach ? 0.5625 : 1.02, frei / breit)), b = Math.min(breit, frei / v);
      H = Math.round(W * v); HZ = Math.round(H * (0.35 - 0.05 * (v - 0.56)));
      canvas.width = Math.round(b * dpr); canvas.height = Math.round(b * v * dpr); canvas.style.width = Math.floor(b) + "px"; canvas.style.height = Math.floor(b * v) + "px"; canvas.style.margin = "0 auto";
      const k = (b / W) * dpr; c.setTransform(k, 0, 0, k, 0, 0); puffer();
    }
    function zeichne() {
      const start = root.performance && root.performance.now ? root.performance.now() : 0;
      const sp = s.spieler, t = s.t, dt = Math.max(0, Math.min(0.1, t - letztT)); letztT = t;
      if (camW == null) camW = sp.w;
      let dw = sp.vw - camW; while (dw > Math.PI) dw -= PI2; while (dw < -Math.PI) dw += PI2; camW += dw * Math.min(1, dt * 11);
      camF += ((sp.turbo > 0 ? 176 : 210) - camF) * Math.min(1, dt * 5); // bei Turbo wird das Bild weiter: fühlt sich schneller an
      const F = camF, fx = Math.cos(camW), fy = Math.sin(camW), rx = -fy, ry = fx, wack = s.wackel > 0 ? Math.sin(t * 70) * s.wackel * 7 : 0;
      const kY = H * 0.86, camBoden = ((kY - HZ) * ABST) / 210, camH = camBoden + sp.h * 0.55, cx = sp.x - fx * ABST, cy = sp.y - fy * ABST;
      c.save(); if (wack) c.translate(wack, wack * 0.5);
      // Himmel
      const ver = ((camW / PI2) * PAN) % PAN, x0 = -(((ver - W / 2) % PAN) + PAN) % PAN, hh = HZ + 1;
      for (let x = x0; x < W + 4; x += PAN) c.drawImage(hz.cv, 0, Math.max(0, (hz.H - hh) * hz.q), PAN * hz.q, Math.min(hz.H, hh) * hz.q, x, hh - Math.min(hz.H, hh), PAN + 0.6, Math.min(hz.H, hh));
      // Boden
      const tex = B.tex, m = B.m, aussen = B.aussen, f1 = F * fein, w2 = bw / 2;
      for (let y = 0; y < bh; y++) {
        const z = (camH * f1) / (y + 0.5), sx = ((rx * z) / f1) * m, sy = ((ry * z) / f1) * m;
        let wx = (cx + fx * z) * m - sx * w2, wy = (cy + fy * z) * m - sy * w2; const o = y * bw;
        for (let x = 0; x < bw; x++) { const ix = wx | 0, iy = wy | 0; buf[o + x] = ix >= 0 && iy >= 0 && ix < TEX && iy < TEX ? tex[(iy << 11) + ix] : aussen; wx += sx; wy += sy; }
      }
      bg.putImageData(bild, 0, 0); c.drawImage(boden, 0, HZ, W, H - HZ);
      const h2 = hex(T.himmel[1]).join(","), dunst = c.createLinearGradient(0, HZ, 0, HZ + 34); dunst.addColorStop(0, `rgba(${h2},.92)`); dunst.addColorStop(1, `rgba(${h2},0)`); c.fillStyle = dunst; c.fillRect(-8, HZ, W + 16, 34);
      // Projektion: Punkt am Boden (oder in der Höhe h) auf den Bildschirm
      const proj = (x, y, h) => { const ax = x - cx, ay = y - cy, z = ax * fx + ay * fy; if (z < 12) return null; const k = F / z; return { x: W / 2 + (ax * rx + ay * ry) * k, y: HZ + (camH - (h || 0)) * k, k, z }; };
      const amRand = (i, q, h) => { const p = S.pts[((i % S.N) + S.N) % S.N]; return proj(p.x - Math.sin(p.w) * q, p.y + Math.cos(p.w) * q, h); };
      const flaeche = (a, b, q0, q1, farbe) => { const l = [], r = []; for (let i = a; i <= b; i++) { const p = amRand(i, q0), q = amRand(i, q1); if (p && q) { l.push([p.x, p.y]); r.push([q.x, q.y]); } } if (l.length > 1) eck(c, l.concat(r.reverse()), farbe); };
      // Welle und Lavapfützen liegen auf dem Boden
      for (const h of S.hind) if (h.typ === "puls") {
        const o = s.S && root.LN_KART.KART.hindernisOrte(s, h)[0];
        if (h.art === "welle") { const u = o.aktiv ? Math.sin(Math.min(1, o.anteil) * Math.PI) : 0, H2 = S.halb[h.a] + 12; if (o.warnt) flaeche(h.a, h.a + h.laenge, H2 * 0.7, H2, "rgba(120,220,240,.7)"); if (u > 0) { flaeche(h.a, h.a + h.laenge, H2 - 2 * H2 * Math.min(1, u * 1.5), H2, "rgba(60,190,220,.72)"); flaeche(h.a, h.a + h.laenge, H2 - 2 * H2 * Math.min(1, u * 1.5), H2 - 2 * H2 * Math.min(1, u * 1.5) + 7, "rgba(255,255,255,.9)"); } }
        else { const p = proj(o.x, o.y); if (p && p.z < 620) { const heiss = h.art === "lava", R = o.r * p.k, puls = o.warnt ? 1 + Math.sin(t * 30) * 0.1 : 1; oval(c, p.x, p.y, R * 1.15, R * 0.36, heiss ? "#2b2028" : "#7a6f5a"); oval(c, p.x, p.y, R * puls, R * 0.29 * puls, heiss ? (o.aktiv ? "#ffd23c" : o.warnt ? "#ff9a2b" : "#d8481f") : o.aktiv ? "#e8fbff" : o.warnt ? "#9fe6f5" : "#2a7fae"); } }
      }
      for (const q of s.pfuetzen) { const p = proj(q.x, q.y); if (p) { oval(c, p.x, p.y, 10 * p.k, 3.2 * p.k, "#6b452a"); oval(c, p.x - 2 * p.k, p.y - 0.4 * p.k, 5 * p.k, 1.4 * p.k, "#8f6540"); } }

      // Alles Stehende nach Entfernung sortiert
      const liste = [], dazu = (p, f) => { if (p && p.z < 900 && p.x > -260 && p.x < W + 260) liste.push({ z: p.z, p, f }); };
      const male = (name, p, g, um, h, dreh, quetsch) => {
        const b = bildVon(name), k = p.k * g, br = b.b * k, ho = b.h * k * (quetsch || 1), y = p.y - (h || 0) * p.k + b.rand * k;
        if (p.z > 640) c.globalAlpha = Math.max(0, (900 - p.z) / 260);
        if (dreh) { const r = (b.h - 2 * b.rand) * 0.46 * k; c.save(); c.translate(p.x, y - r); c.rotate(dreh); c.drawImage(b.cv, -br / 2, -ho + r, br, ho); c.restore(); }
        else if (um) { c.save(); c.translate(p.x, 0); c.scale(-1, 1); c.drawImage(b.cv, -br / 2, y - ho, br, ho); c.restore(); }
        else c.drawImage(b.cv, p.x - br / 2, y - ho, br, ho);
        c.globalAlpha = 1;
      };
      const schatten = (p, r, h) => oval(c, p.x, p.y, Math.max(1, (r - (h || 0) * 0.12) * p.k), Math.max(0.5, r * 0.26 * p.k), "rgba(20,14,40,.26)");
      for (const d of B.deko) { const p = proj(d.x, d.y); dazu(p, () => male(d.art, p, d.g, d.um)); }
      for (const k of s.kisten) if (k.weg <= t || t < 0) { const p = proj(k.x, k.y); dazu(p, () => { schatten(p, 7); male("paket", p, 1.05, false, 2.5 + Math.sin(t * 4 + k.x) * 1.4, Math.sin(t * 2.4 + k.y) * 0.12 || 0.001); }); }
      for (const k of s.knochen) if (k.weg <= t || t < 0) { const p = proj(k.x, k.y); dazu(p, () => { if (p.z > 520) return; schatten(p, k.gold ? 6 : 4.4); male(k.gold ? stueck[1] : stueck[0], p, k.gold ? 1.15 : 1, false, k.h + 2.4 + Math.sin(t * 5 + k.x * 0.1) * 0.9, 0); }); }
      for (const h of S.hind) if (h.art !== "welle") for (const o of root.LN_KART.KART.hindernisOrte(s, h)) {
        const p = proj(o.x, o.y); if (h.typ === "puls") { if (o.aktiv) dazu(p, () => { const hoch = Math.sin(Math.min(1, o.anteil) * Math.PI) * (h.art === "lava" ? 34 : 42) * p.k, b = o.r * 0.5 * p.k, F1 = h.art === "lava" ? ["#ff6a1f", "#ffc23c", "#fff3b0"] : ["rgba(130,220,240,.75)", "rgba(200,245,255,.85)", "#ffffff"]; [1, 0.66, 0.34].forEach((u, i) => { c.fillStyle = F1[i]; c.beginPath(); c.moveTo(p.x - b * u, p.y); c.quadraticCurveTo(p.x - b * u * 0.5, p.y - hoch * 0.7, p.x + Math.sin(t * 20 + i) * b * 0.2, p.y - hoch * (0.7 + 0.3 * u)); c.quadraticCurveTo(p.x + b * u * 0.5, p.y - hoch * 0.7, p.x + b * u, p.y); c.fill(); }); for (let i = 0; i < 6; i++) { const w = i * 1.05 + t * 3; kreis(c, p.x + Math.cos(w) * b * 1.3, p.y - hoch * (0.4 + 0.6 * Math.abs(Math.sin(w * 1.7))), 1.5 * p.k, F1[1]); } }); continue; }
        dazu(p, () => { const rund = h.art === "kuerbis" || h.art === "schneeball" || h.art === "steppe" || h.art === "brocken"; schatten(p, 10, o.h); male(h.art, p, 1.12, false, o.h + (rund ? 0 : Math.abs(Math.sin(t * 9)) * 0.8), rund ? o.dreh || 0.001 : 0, h.art === "gelee" ? 1 + Math.sin(t * 8) * 0.08 : 1); });
      }
      // Rampen als Keil, Start-Bogen und Schranken
      for (const x of S.rampen) { const a = amRand(x.i - 3, x.q - x.b), b = amRand(x.i - 3, x.q + x.b), d = amRand(x.i + 3, x.q + x.b, 9), e = amRand(x.i + 3, x.q - x.b, 9), d0 = amRand(x.i + 3, x.q + x.b), e0 = amRand(x.i + 3, x.q - x.b); if (a && b && d && e && a.z < 700) dazu(d, () => { eck(c, [[a.x, a.y], [e.x, e.y], [e0.x, e0.y]], "#c9591c"); eck(c, [[b.x, b.y], [d.x, d.y], [d0.x, d0.y]], "#c9591c"); eck(c, [[a.x, a.y], [b.x, b.y], [d.x, d.y], [e.x, e.y]], "#ff9a2b"); for (let j = 0; j < 2; j++) { const u = 0.2 + j * 0.4, v = u + 0.26, L = (A, B2, w) => [A.x + (B2.x - A.x) * w, A.y + (B2.y - A.y) * w], l1 = L(a, e, u), r1 = L(b, d, u), l2 = L(a, e, v), r2 = L(b, d, v), mx = (l2[0] + r2[0]) / 2, my = (l2[1] + r2[1]) / 2; eck(c, [[l1[0] + (r1[0] - l1[0]) * 0.2, l1[1]], [mx, my], [l1[0] + (r1[0] - l1[0]) * 0.8, r1[1]], [l1[0] + (r1[0] - l1[0]) * 0.66, r1[1]], [mx, my + (l1[1] - l2[1]) * 0.45], [l1[0] + (r1[0] - l1[0]) * 0.34, l1[1]]], "#fff6dc"); } }); }
      const bogen = (i, malen) => { const h = S.halb[((i % S.N) + S.N) % S.N] + 9, a = amRand(i, -h), b = amRand(i, h), a2 = amRand(i, -h, 44), b2 = amRand(i, h, 44); if (a && b && a.z < 850) dazu({ z: Math.max(a.z, b.z) + 6, x: Math.max(-200, Math.min(W + 200, (a.x + b.x) / 2)) }, () => malen(a, b, a2, b2)); };
      bogen(0, (a, b, a2, b2) => { strich(c, [[a.x, a.y], [a2.x, a2.y]], "#ffffff", 3 * a.k); strich(c, [[b.x, b.y], [b2.x, b2.y]], "#ffffff", 3 * b.k); const n = 16; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const u = i / n, v = (i + 1) / n, y = (w, q) => a2.y + (b2.y - a2.y) * w + q * 6 * (a2.k + (b2.k - a2.k) * w), x = (w) => a2.x + (b2.x - a2.x) * w; eck(c, [[x(u), y(u, j)], [x(v), y(v, j)], [x(v), y(v, j + 1)], [x(u), y(u, j + 1)]], (i + j) % 2 ? "#ffffff" : "#25233a"); } });
      // Zahlentor: geschlossen, solange die Frage noch kommt, dann klappt der Balken hoch
      const tor = root.LN_KART.KART.torOffen(s), torBild = (fs, auf) => bogen(((fs % S.N) + S.N) % S.N, (a, b, a2, b2) => {
        for (const [p, q] of [[a, a2], [b, b2]]) { strich(c, [[p.x, p.y], [p.x, p.y - 27 * p.k]], "#4a3fb0", 5 * p.k); kreis(c, p.x, p.y - 29 * p.k, 4 * p.k, auf ? "#5fddbe" : Math.sin(t * 8) > 0 ? "#ffd23c" : "#ff8a2b"); }
        const n = 12, y0 = 13, w = auf * 1.35, lx = b.x - a.x, L = Math.hypot(lx, b.y - a.y);
        c.save(); c.translate(a.x, a.y - y0 * a.k); c.rotate(Math.atan2(b.y - y0 * b.k - (a.y - y0 * a.k), lx) - w * Math.sign(lx || 1)); const d = 5.4 * a.k; for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? "#ffffff" : "#7b6cff"; c.fillRect((i / n) * L, -d / 2, L / n + 0.6, d); } c.restore();
        if (auf < 0.2) { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - 34 * ((a.k + b.k) / 2), k = (a.k + b.k) / 2; kiste(c, mx - 12 * k, my - 10 * k, 24 * k, 20 * k, 4 * k, "#7b6cff"); c.fillStyle = "#ffffff"; c.font = `800 ${Math.max(4, 14 * k)}px Sora, system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("123", mx, my + k * 0.6, 21 * k); }
      });
      if (s.schranke) torBild(s.schranke.fs, s.schranke.auf); else if (tor != null && t > -3) torBild(tor, 0);
      for (const f of s.fahrer) if (f !== sp) { const p = proj(f.x, f.y); if (p && p.z > 26) dazu(p, () => { schatten(p, 10, f.h); if (p.z < 640) kartFigur(c, p.x, p.y - f.h * p.k, p.k, f, f.w - camW, opt, t); if (f.langsam > 0) for (let i = 0; i < 3; i++) kreis(c, p.x + Math.cos(t * 5 + i * 2.1) * 8 * p.k, p.y - (20 + Math.sin(t * 5 + i * 2.1) * 2) * p.k, 1.3 * p.k, "#ffd23c"); if (f.dachs) eck(c, [[p.x - 4 * p.k, p.y - (30 + Math.sin(t * 6) * 2) * p.k], [p.x + 4 * p.k, p.y - (30 + Math.sin(t * 6) * 2) * p.k], [p.x, p.y - (24 + Math.sin(t * 6) * 2) * p.k]], "#ffd23c"); }); }
      const eig = proj(sp.x, sp.y) || { x: W / 2, y: kY, k: F / ABST, z: ABST };
      liste.push({ z: eig.z, p: eig, f: () => { schatten(eig, 10, sp.h); const y = eig.y - sp.h * eig.k + (sp.gras > 0 ? Math.sin(t * 50) * 1.4 : 0); kartFigur(c, eig.x, y, eig.k, sp, sp.w - camW + sp.lenk * 0.22 + (sp.drift > 0.4 ? sp.driftR * 0.3 : 0), opt, t); } });
      for (const p of s.fx) { const q = proj(p.x, p.y, p.h); if (q && q.z > 14) liste.push({ z: q.z - 1, p: q, f: () => { c.globalAlpha = Math.min(1, p.leb * 2.4); kreis(c, q.x, q.y, p.r * q.k, p.farbe); c.globalAlpha = 1; } }); }
      liste.sort((a, b) => b.z - a.z); for (const e of liste) e.f();

      // Nacht: ringsum dunkler, vor dem Kart hell wie von Scheinwerfern
      if (S.daten.nacht) { const g = c.createRadialGradient(W / 2, H * 0.66, H * 0.12, W / 2, H * 0.6, W * 0.62); g.addColorStop(0, "rgba(10,8,40,0)"); g.addColorStop(1, `rgba(10,8,40,${S.daten.nacht})`); c.fillStyle = g; c.fillRect(-8, HZ, W + 16, H - HZ); }
      partikel(t);
      if (sp.turbo > 0.05) { c.strokeStyle = sp.blitz > 0 ? "rgba(160,250,255,.75)" : "rgba(255,255,255,.6)"; c.lineWidth = 1.6; for (let i = 0; i < 18; i++) { const w = (i / 18) * PI2 + ((t * 7) | 0) * 0.37, a = W * (0.42 + ((i * 37 + ((t * 24) | 0) * 13) % 10) / 60), b = a + 34; c.beginPath(); c.moveTo(W / 2 + Math.cos(w) * a, H * 0.56 + Math.sin(w) * a * 0.72); c.lineTo(W / 2 + Math.cos(w) * b, H * 0.56 + Math.sin(w) * b * 0.72); c.stroke(); } }
      c.restore();
      hud(t);
      // Zu langsam? Dann den Boden gröber rechnen, statt zu ruckeln
      if (start) { masse.push(root.performance.now() - start); if (masse.length >= 40) { masse.sort((a, b) => a - b); if (masse[20] > 13 && fein > 0.8) { fein = Math.max(0.75, fein - 0.3); puffer(); } masse = []; } }
    }
    function partikel(t) {
      const a = T.partikel; if (!a) return; const st = (s.spieler.fs * 0.6) % 1000;
      for (let i = 0; i < (a === "sand" ? 26 : 34); i++) {
        const g = 0.5 + ((i * 37) % 10) / 10, rad = (x, n) => ((x % n) + n) % n;
        if (a === "schnee") kreis(c, rad(i * 97 + Math.sin(t + i) * 14 - camW * 280 * g, W), rad(i * 53 + t * 62 * g, H), 1 + g, "rgba(255,255,255,.85)");
        else if (a === "blaetter" && i < 16) { const x = rad(i * 97 + Math.sin(t * 1.4 + i) * 30 - camW * 280 * g, W), y = rad(i * 71 + t * 46 * g, H); oval(c, x, y, 4 * g, 2 * g, ["#e2562f", "#f5b02e", "#c8462a"][i % 3], t * 2 + i); }
        else if (a === "sand") { const x = rad(i * 91 + t * 380 * g * (S.spiegel ? -1 : 1), W + 80) - 40; c.fillStyle = "rgba(255,238,205,.4)"; c.fillRect(x, HZ * 0.5 + ((i * 47) % Math.round(H * 0.75)), 30 * g, 1.4); }
        else if (a === "blasen" && i < 20) { const y = H - rad(i * 61 + t * 60 * g + st * 0.1, H + 20); c.strokeStyle = "rgba(230,252,255,.7)"; c.lineWidth = 1; c.beginPath(); c.arc(rad(i * 103 + Math.sin(t * 2 + i) * 8 - camW * 200 * g, W), y, 2 + g * 3, 0, PI2); c.stroke(); }
        else if (a === "glut" && i < 24) kreis(c, rad(i * 83 + Math.sin(t * 1.7 + i) * 22 - camW * 240 * g, W), H - rad(i * 59 + t * 74 * g, H), 0.9 + g, i % 3 ? "rgba(255,150,50,.85)" : "rgba(255,220,110,.9)");
        else if (a === "funkel" && i < 14) { c.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(t * 2.4 + i)); kreis(c, rad(i * 113 + Math.sin(t * 0.7 + i) * 40 - camW * 240 * g, W), 40 + rad(i * 67 + Math.cos(t * 0.9 + i) * 26, H - 70), 1.5, "#fff6a8"); c.globalAlpha = 1; }
      }
    }
    // ---------- Anzeige ----------
    const SCHRIFT = "Sora, system-ui, sans-serif";
    function schrift(text, x, y, gr, farbe, dick, al) { c.font = `800 ${gr}px ${SCHRIFT}`; c.textAlign = al || "left"; if (dick) { c.lineWidth = dick; c.lineJoin = "round"; c.strokeStyle = "rgba(24,18,52,.82)"; c.strokeText(text, x, y); } c.fillStyle = farbe; c.fillText(text, x, y); }
    function itemBild(x, y, item) {
      if (item === "turbo") { eck(c, [[x - 10, y - 10], [x + 1, y], [x - 10, y + 10], [x - 5, y]], "#ff8a2b"); eck(c, [[x - 1, y - 10], [x + 10, y], [x - 1, y + 10], [x + 4, y]], "#ffc23c"); }
      else if (item === "pfuetze") { oval(c, x, y + 2, 12, 6, "#6b452a"); oval(c, x - 3, y + 1, 6, 2.6, "#94683f"); }
      else if (item === "schild") { kreis(c, x, y, 11, "rgba(150,220,255,.55)"); c.strokeStyle = "#ffffff"; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, 11, 0, PI2); c.stroke(); oval(c, x - 4, y - 5, 3.4, 1.8, "#ffffff", -0.6); }
      else if (item === "magnet") { c.strokeStyle = "#ff5f6d"; c.lineWidth = 5.4; c.lineCap = "butt"; c.beginPath(); c.moveTo(x - 7, y + 8); c.lineTo(x - 7, y - 1); c.arc(x, y - 1, 7, Math.PI, 0); c.lineTo(x + 7, y + 8); c.stroke(); c.fillStyle = "#ffffff"; c.fillRect(x - 9.7, y + 5, 5.4, 4); c.fillRect(x + 4.3, y + 5, 5.4, 4); }
      else if (item === "konfetti") { eck(c, [[x - 10, y + 10], [x - 4, y - 5], [x + 5, y + 4]], "#7b6cff"); for (const [a, b, f] of [[2, -9, "#ffd23c"], [8, -4, "#ff5fa2"], [9, -11, "#5fddbe"], [3, -3, "#ffffff"], [11, 2, "#ffb020"]]) kiste(c, x + a - 1.6, y + b - 1.6, 3.2, 3.2, 0.8, f); }
    }
    function hud(t) {
      const sp = s.spieler, fertig = s.fertig != null; c.textBaseline = "middle";
      const schild = (x, y, w, h) => kiste(c, x, y, w, h, 11, "rgba(24,18,52,.68)");
      const runde = `Runde ${Math.min(s.runden, Math.max(1, sp.runde))}/${s.runden}`, uhr = Math.max(0, fertig ? s.zielZeit : t).toFixed(1).replace(".", ",") + " s";
      schild(8, 8, 128, 52);
      if (s.art === "rennen") { schrift(s.platz + ".", 17, 34, 32, s.platz === 1 ? "#ffd23c" : "#ffffff"); schrift(runde, 60, 25, 12.5, "#ffffff"); schrift(uhr, 60, 44, 12.5, "#cfc8ff"); }
      else if (s.art === "sammeln") { schrift(String(s.wert), 17, 34, 28, "#ffd23c"); const z = s.L.ziele.find((x) => x > s.wert); schrift(runde, 68, 25, 11.5, "#ffffff"); schrift(z ? "Ziel " + z : "★★★", 68, 44, 12.5, z ? "#cfc8ff" : "#ffd23c"); }
      else if (s.art === "fangen") { for (let i = 0; i < 3; i++) kreis(c, 26 + i * 24, 26, 8.4, i < s.gefangen ? "#ffd23c" : "rgba(255,255,255,.22)"); schrift(runde, 17, 47, 12, "#ffffff"); }
      else { const z = root.LN_KART.KART.sternZeiten(s), n = z.filter((x) => t <= x).length; schrift(uhr, 17, 25, 18, "#ffffff"); schrift("★".repeat(n) + (n ? " noch " + Math.ceil(z[n === 3 ? 0 : n === 2 ? 1 : 2] - Math.max(0, t)) + " s" : runde), 17, 46, 12.5, "#ffd23c"); }
      // Item
      schild(W / 2 - 29, 8, 58, 52); c.strokeStyle = sp.item ? "#ffd23c" : "rgba(255,255,255,.35)"; c.lineWidth = sp.item ? 2.6 : 1.6; rr(c, W / 2 - 21, 15, 42, 38, 9); c.stroke(); if (sp.item) itemBild(W / 2, 34 + Math.sin(t * 6) * 1.2, sp.item);
      // Übersicht
      const ms = 82, mx = W - 90, my = 9; schild(mx - 5, my - 1, ms + 10, ms + 6);
      const linie = (f, b) => { c.strokeStyle = f; c.lineWidth = b; c.lineJoin = "round"; c.beginPath(); S.karte.forEach((q, i) => (i ? c.lineTo(mx + q[0] * ms, my + 2 + q[1] * ms) : c.moveTo(mx + q[0] * ms, my + 2 + q[1] * ms))); c.closePath(); c.stroke(); }; linie("rgba(255,255,255,.85)", 3.4);
      for (const f of s.fahrer) if (f !== sp) kreis(c, mx + (f.x / S.welt) * ms, my + 2 + (f.y / S.welt) * ms, 3.4, f.farbe); kreis(c, mx + (sp.x / S.welt) * ms, my + 2 + (sp.y / S.welt) * ms, 5, "#7b6cff"); kreis(c, mx + (sp.x / S.welt) * ms, my + 2 + (sp.y / S.welt) * ms, 3.2, "#ffffff");
      // Funken-Turbo lädt
      if (sp.drift > 0.15 && !fertig) { const u = Math.min(1, sp.drift / 0.85); kiste(c, W / 2 - 40, H - 16, 80, 7, 3.5, "rgba(24,18,52,.6)"); kiste(c, W / 2 - 39, H - 15, Math.max(5, 78 * u), 5, 2.5, u >= 1 ? "#ff8a2b" : sp.drift > 0.4 ? "#7df9ff" : "#ffffff"); }
      // Countdown und Meldungen
      const yM = Math.max(98, HZ * 0.98);
      if (t < 0) { const u = 1 + (-t % 1) * 0.5; schrift(String(Math.ceil(-t)), W / 2, yM + 26, 54 * u, "#ffffff", 9, "center"); }
      else if (t < 0.8) schrift("Los!", W / 2, yM + 26, 56, "#5fddbe", 9, "center");
      else if (fertig) schrift(s.grund === "ziel" ? (s.art === "rennen" ? (s.platz === 1 ? "Sieg!" : "Platz " + s.platz + "!") : "Im Ziel!") : s.grund === "gefangen" ? "Gefangen!" : "Zeit um", W / 2, yM + 26, 48, "#ffd23c", 9, "center");
      else if (s.meldung && t < s.meldungBis) schrift(s.meldung, W / 2, yM, 24, "#ffffff", 6, "center");
      else if (sp.runde > 1 && sp.runde <= s.runden && sp.fs % S.N < 34) schrift(sp.runde === s.runden ? "Letzte Runde!" : "Runde " + sp.runde, W / 2, yM, 26, "#ffd23c", 6, "center");
      c.textAlign = "left"; c.textBaseline = "alphabetic";
    }
    return { groesse, zeichne, hoehe: () => H };
  }
  root.LN_KART_BILD = { neu, WELTEN, BILDER };
  if (typeof module !== "undefined" && module.exports) module.exports = root.LN_KART_BILD;
})(typeof window !== "undefined" ? window : globalThis);
