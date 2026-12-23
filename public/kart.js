// Turbo Kart: Spiellogik (läuft auch in Node, siehe tools/test-kart.mjs), Zahlentor, Levelauswahl und Steuerung.
// Gezeichnet wird in kart-bild.js, Strecken und Level stehen in kart-strecken.js.
// Diese Datei ist in lern-app-em und lern-app-e gleich. Änderungen in lern-app-em zuerst, dann hinüberkopieren.
(function (root) {
  "use strict";
  const DATEN = root.LN_KART_DATEN || (typeof require === "function" ? require("./kart-strecken.js") : null);
  const { STRECKEN, POKALE, LEVEL, ART } = DATEN;
  const PI2 = Math.PI * 2;

  function zufall(seed) {
    let s = seed >>> 0 || 1;
    return function () { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const winkel = (d) => { while (d > Math.PI) d -= PI2; while (d < -Math.PI) d += PI2; return d; };
  const grenze = (x, a, b) => Math.max(a, Math.min(b, x));

  // ================= Strecke aus den Daten bauen =================
  const STUECK = 6; // Abstand zweier Punkte der Mittellinie
  const gebaut = {};
  function glatt(P) { // Catmull-Rom durch die Punkte, dicht abgetastet
    const roh = [], m = P.length;
    for (let i = 0; i < m; i++) {
      const a = P[(i - 1 + m) % m], b = P[i], c = P[(i + 1) % m], d = P[(i + 2) % m];
      for (let k = 0; k < 40; k++) {
        const t = k / 40, t2 = t * t, t3 = t2 * t, r = [0, 0];
        for (let j = 0; j < 2; j++) r[j] = 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
        roh.push(r);
      }
    }
    return roh;
  }
  function gleichmaessig(roh, n) {
    const m = roh.length, lang = [0];
    for (let i = 1; i <= m; i++) { const a = roh[i - 1], b = roh[i % m]; lang.push(lang[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const gesamt = lang[m], N = n || Math.round(gesamt / STUECK), aus = [];
    let j = 0;
    for (let i = 0; i < N; i++) {
      const z = (i / N) * gesamt; while (lang[j + 1] < z) j++;
      const a = roh[j], b = roh[(j + 1) % m], f = (z - lang[j]) / (lang[j + 1] - lang[j] || 1);
      aus.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
    }
    return { p: aus, gesamt, N };
  }
  function weich(p, r) { // gleitender Mittelwert: macht zu enge Kurven runder
    const N = p.length;
    return p.map((_, i) => { let x = 0, y = 0; for (let k = -r; k <= r; k++) { const q = p[(i + k + N) % N]; x += q[0]; y += q[1]; } return [x / (2 * r + 1), y / (2 * r + 1)]; });
  }
  function baue(id, spiegel) {
    const key = id + (spiegel ? "-s" : "");
    if (gebaut[key]) return gebaut[key];
    const D = STRECKEN[id], W = D.welt, sg = spiegel ? -1 : 1;
    let g = gleichmaessig(glatt(D.punkte.map((p) => [((spiegel ? 100 - p[0] : p[0]) * W) / 100, (p[1] * W) / 100])));
    g = gleichmaessig(weich(weich(g.p, D.rund || 9), 7));
    const N = g.N, pts = g.p.map((q) => ({ x: q[0], y: q[1], w: 0 }));
    for (let i = 0; i < N; i++) { const a = pts[(i - 2 + N) % N], b = pts[(i + 2) % N]; pts[i].w = Math.atan2(b.y - a.y, b.x - a.x); }
    const krumm = pts.map((p, i) => Math.abs(winkel(pts[(i + 1) % N].w - p.w)));
    const idx = (f) => Math.round((((f % 1) + 1) % 1) * N) % N;
    // Rampen und Tore rücken auf das geradeste Stück in der Nähe
    const gerade = (f, vor, nach, spiel, meide) => {
      let best = idx(f), bw = Infinity; const r = Math.round(spiel * N);
      for (let d = -r; d <= r; d++) {
        const i = (idx(f) + d + N) % N; let sum = Math.abs(d) * 0.0004;
        for (let k = -vor; k <= nach; k++) sum += krumm[(i + k + N) % N];
        for (const m of meide || []) { const e = (i - m[0] + N) % N; if (e < m[1] || N - e < m[2]) sum += 50; }
        if (sum < bw) { bw = sum; best = i; }
      }
      return best;
    };
    const halb = new Float32Array(N).fill(D.halb);
    const S = { id, key, spiegel: !!spiegel, daten: D, welt: W, N, pts, halb, krumm, laenge: g.gesamt, g: 230 * (D.schwerkraft || 1) };
    const weit = D.schwerkraft ? 44 : 18;
    S.rampen = D.rampen.map((r) => ({ i: gerade(r.bei, 8, weit + 14, 0.03), q: r.seite * sg * D.halb * (1 - r.breit), b: D.halb * r.breit, loch: weit }));
    const sprung = S.rampen.map((r) => [r.i, weit + 30, 26]);
    S.tor = D.tor.map((f) => gerade(f, 14, 12, 0.03, sprung));
    S.turbo = D.turbo.map((t) => ({ i: gerade(t.bei, 4, 16, 0.02, sprung.map((m) => [m[0], m[1] - 14, 14])), q: t.seite * sg * D.halb * 0.42, b: t.seite ? 20 : 24 }));
    S.kisten = D.kisten.map((f) => gerade(f, 2, 4, 0.01, sprung.map((m) => [m[0], m[1] - 8, 6])));
    S.zonen = D.zonen.map((z) => { const s = (z.seite || 0) * sg; return Object.assign({}, z, { a: idx(z.von), l: Math.round((z.bis - z.von) * N), q0: s > 0 ? 0 : -D.halb, q1: s < 0 ? 0 : D.halb, kraft: (z.kraft || 0) * sg }); });
    for (const z of S.zonen) if (z.typ === "eng") for (let k = -14; k <= z.l + 14; k++) { const i = (z.a + k + N) % N, u = k < 0 ? 1 + k / 14 : k > z.l ? 1 - (k - z.l) / 14 : 1; halb[i] = D.halb + (z.halb - D.halb) * grenze(u, 0, 1); }
    S.hind = D.hindernisse.map((h) => Object.assign({ n: 1, phase: 0 }, h, h.typ === "laengs" ? { a: idx(h.von), l: Math.round((h.bis - h.von) * N) } : { a: idx(h.bei) }, { seite: (h.seite || 0) * sg }));
    // Sammelstücke: Fünferreihen in weichen Bögen, über jeder Rampe ein Bogen in der Luft
    S.reihen = [];
    const frei = (i) => !sprung.some((m) => { const e = (i - m[0] + N) % N; return e < m[1] || N - e < 12; });
    for (let k = 0; k < 9; k++) { const i = idx(0.035 + k / 9); if (frei(i) && frei(i + 20)) S.reihen.push({ i, q: Math.sin(k * 2.4 + 0.6) * 0.5 * sg, bogen: k % 3 === 2 ? 0.5 : 0, n: 5 }); }
    // Umriss für Übersicht und Levelkarten
    S.karte = pts.filter((_, i) => i % 8 === 0).map((p) => [p.x / W, p.y / W]);
    gebaut[key] = S;
    return S;
  }
  const normale = (p) => [-Math.sin(p.w), Math.cos(p.w)];
  function ort(S, i, q) { const p = S.pts[((Math.round(i) % S.N) + S.N) % S.N], n = normale(p); return { x: p.x + n[0] * q, y: p.y + n[1] * q, w: p.w }; }
  // Nächster Punkt der Mittellinie in einem Fenster um den letzten bekannten: Abkürzen über die Wiese zählt nicht
  function naechster(S, x, y, start, vor, zurueck) {
    let best = start, bd = Infinity;
    for (let k = -zurueck; k <= vor; k++) { const i = (start + k + S.N) % S.N, p = S.pts[i], d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (d < bd) { bd = d; best = i; } }
    const p = S.pts[best], n = normale(p);
    return { i: best, d: Math.sqrt(bd), q: (x - p.x) * n[0] + (y - p.y) * n[1] };
  }
  const dazwischen = (S, i, a, l) => ((i - a + S.N) % S.N) <= l;

  // ================= Rennen =================
  const ITEMS = { turbo: "Turbo!", pfuetze: "Matschpfütze!", schild: "Seifenblase!", magnet: "Magnet!", konfetti: "Konfetti!" };
  const KART = {
    VMAX: 240, ZEITLIMIT: 5 * 60 * 1000,
    GEGNER: [{ name: "Katze", tier: "katze", farbe: "#ff5fa2", tempo: 0.8 }, { name: "Fuchs", tier: "fuchs", farbe: "#f2773a", tempo: 0.775 }, { name: "Hase", tier: "hase", farbe: "#5aa9ff", tempo: 0.75 }],
    DACHS: { name: "Frechdachs", tier: "dachs", farbe: "#2fb58f", tempo: 0.86 },
    baue, ort, naechster,
    // opt: { level: Nummer, gegner: drei Fahrer, siege: so oft hier schon gewonnen, tempo: Faktor für die Gegner, tor: 0, 1 oder 2 Fragen pro Runde, frage: Funktion, die eine Frage liefert }
    neu(seed, opt) {
      opt = opt || {};
      const L = LEVEL[opt.level || 0], S = baue(L.strecke, L.spiegel), rng = zufall(seed), N = S.N;
      const stufe = L.nr < 24 ? L.nr / 23 : 0.62 + (0.38 * (L.nr - 24)) / 19; // die neuen Pokale beginnen wieder etwas leichter
      const extra = (0.96 + 0.2 * stufe + (L.finale ? 0.03 : 0) + 0.02 * Math.min(3, opt.siege || 0)) * (opt.tempo || 1) * (S.daten.tempo || 1);
      const s = { S, L, art: L.art, runden: ART[L.art].runden, rng, t: -3, fahrer: [], punkte: 0, vorbei: false, zeitUm: false, grund: "", platz: 1, zielZeit: 0, knochenZahl: 0, wert: 0, sterne: 0,
        meldung: "", meldungBis: 0, pfuetzen: [], fx: [], toene: [], gefangen: 0, frage: null, holeFrage: opt.frage || null, torListe: [], torNr: 0, torStat: [], schranke: null, wackel: 0, hind: S.hind, tore: [], getroffen: 0, kugeln: L.art === "eis" ? 5 : 0 };
      const setze = (g, reihe, seite, extraFelder) => {
        const i = (N - 7 - reihe * 7 + N * 2) % N, p = ort(S, i, seite * S.daten.halb * 0.36);
        s.fahrer.push(Object.assign({ name: g.name, tier: g.tier || "hund", farbe: g.farbe || "#7b6cff", haar: g.haar, haut: g.haut, frisur: g.frisur, tempo: 1, spieler: false,
          x: p.x, y: p.y, w: p.w, vw: p.w, v: 0, lenk: 0, idx: i, q: 0, fs: i - N, runde: 0, ziel: null, knochen: 0, item: null, h: 0, vh: 0, luft: 0,
          turbo: 0, blitz: 0, schleudern: 0, gras: 0, langsam: 0, schild: 0, magnet: 0, immun: 0, drift: 0, driftR: 0, driftP: 0, nass: 0, bahn: 0, wackel: rng() * 6.28 }, extraFelder));
        return s.fahrer[s.fahrer.length - 1];
      };
      const liste = opt.gegner && opt.gegner.length === 3 ? opt.gegner.map((g, i) => Object.assign({ tempo: KART.GEGNER[i].tempo }, g)) : KART.GEGNER;
      if (L.art === "rennen" || L.art === "sammeln") [[0, -1], [0, 1], [1, 1]].forEach((pl, k) => setze(liste[k], pl[0], pl[1], { tempo: liste[k].tempo * (L.art === "rennen" ? extra : 0.95) }));
      if (L.art === "fangen") { const d = setze(KART.DACHS, 0, 0, { tempo: 0.8 + 0.06 * stufe, dachs: true }); const p = ort(S, 34, 0); Object.assign(d, { x: p.x, y: p.y, w: p.w, vw: p.w, idx: 34, fs: 34 }); s.dachs = d; }
      s.spieler = setze({ name: "Du" }, 1, L.art === "rennen" || L.art === "sammeln" ? -1 : 0, { spieler: true });
      // Überraschungspakete, je drei nebeneinander
      s.kisten = [];
      for (const i of S.kisten) for (const u of [-0.52, 0, 0.52]) s.kisten.push(Object.assign(ort(S, i, u * S.halb[i]), { weg: 0 }));
      s.knochen = [];
      const lege = (i, q, h, gold) => s.knochen.push(Object.assign(ort(S, i, q), { h: h || 0, gold: !!gold, weg: 0 }));
      const mehr = L.art === "sammeln";
      S.reihen.forEach((r, k) => {
        for (let j = 0; j < r.n; j++) lege(r.i + j * 5, (r.q + r.bogen * Math.sin((j / (r.n - 1)) * Math.PI)) * S.halb[(r.i + j * 5) % N] * 0.9);
        if (mehr) { for (let j = 0; j < 4; j++) lege(r.i + 32 + j * 5, -r.q * S.halb[(r.i + 32 + j * 5) % N] * 0.9); if (k % 2 === 0) lege(r.i + 27, (k % 4 ? 0.86 : -0.86) * S.halb[(r.i + 27) % N], 0, true); }
      });
      for (const r of S.rampen) for (let j = 0; j < 4; j++) { const u = (j + 1) / 5; lege(r.i + 2 + u * (r.loch + 6), r.q, 6 + Math.sin(u * Math.PI) * (S.daten.schwerkraft ? 22 : 10), mehr && j === 2); }
      // Zahlentor: höchstens zweimal pro Runde, nie direkt nach dem Start
      if (opt.tor && s.holeFrage) {
        const spaet = S.tor.slice().sort((a, b) => b - a), nehme = opt.tor > 1 ? S.tor.slice() : [spaet[0]];
        for (let r = 0; r < s.runden; r++) for (const i of nehme) if (r > 0 || i > N * 0.12) s.torListe.push(r * N + i);
        s.torListe.sort((a, b) => a - b);
      }
      // Slalom: Fahnentore abwechselnd links und rechts, nie an einer Rampe
      if (L.art === "slalom") {
        const jeRunde = []; for (let i = 40, k = 0; i < N - 30; i += 46) { if (S.rampen.some((r) => { const e = (i - r.i + N) % N; return e < r.loch + 26 || N - e < 22; })) continue; jeRunde.push({ i, q: (k++ % 2 ? 1 : -1) * (0.3 + 0.24 * rng()) * S.halb[i] }); }
        for (let r = 0; r < s.runden; r++) for (const g of jeRunde) s.tore.push({ i: g.i, q: r % 2 ? -g.q : g.q, fs: r * N + g.i, b: 20, ok: null });
      }
      // Eis-Lieferung: zusätzliche Hindernisse aus derselben Welt
      if (L.art === "eis") { const quer = S.hind.filter((h) => h.typ === "quer" || h.typ === "kreis"), dazu = []; for (let k = 0; k < 5; k++) { const h = quer[k % quer.length], i = Math.round((0.12 + k * 0.17) * N) % N; if (S.rampen.every((r) => { const e = (i - r.i + N) % N; return e > r.loch + 16 && N - e > 12; }) && S.hind.every((x) => Math.abs(x.a - i) > 24)) dazu.push(Object.assign({}, h, { typ: "quer", n: 1, a: i, takt: 5 + (k % 3), phase: k * 0.37 })); } s.hind = S.hind.concat(dazu); }
      s.par = (S.laenge * s.runden) / KART.VMAX;
      s.platz = KART.platzVon(s, s.spieler);
      return s;
    },
    wechselGruen(s, z) { return Math.max(0, s.t) % z.takt < z.takt / 2; },
    zielPunkt(s, f, voraus) { const i = (f.idx + voraus) % s.S.N; return ort(s.S, i, f.bahn * s.S.halb[i]); },
    lenkNach(f, z) { return grenze(winkel(Math.atan2(z.y - f.y, z.x - f.x) - f.w) * 2.6, -1, 1); },
    platzVon(s, f) { return 1 + s.fahrer.filter((x) => x !== f && !x.dachs && (x.ziel != null && (f.ziel == null || x.ziel < f.ziel) || (x.ziel == null && f.ziel == null && x.fs > f.fs))).length; },
    melde(s, text, dauer) { s.meldung = text; s.meldungBis = s.t + (dauer || 1.2); },
    ton(s, name) { if (s.toene.length < 8) s.toene.push(name); },
    funken(s, x, y, h, farben, n, kraft) {
      if (s.fx.length > 160) return;
      for (let i = 0; i < n; i++) { const w = Math.random() * PI2, v = (0.4 + Math.random()) * (kraft || 40); s.fx.push({ x, y, h: h || 1, vx: Math.cos(w) * v, vy: Math.sin(w) * v, vh: 20 + Math.random() * (kraft || 40), leb: 0.5 + Math.random() * 0.5, farbe: farben[i % farben.length], r: 1 + Math.random() * 1.2 }); }
    },
    // Wo ist ein Hindernis gerade? Gibt eine Liste von Orten zurück
    hindernisOrte(s, h) {
      const S = s.S, t = Math.max(0, s.t), aus = [];
      if (h.typ === "quer") {
        for (let k = 0; k < h.n; k++) {
        const u = ((t / h.takt + h.phase - k * (h.abstand || 0)) % 1 + 1) % 1, dreieck = u < 0.5 ? 4 * u - 1 : 3 - 4 * u, H = S.halb[h.a] * 0.86;
        const o = ort(S, h.a, dreieck * H); o.dreh = (u < 0.5 ? 1 : -1) * t * 5; o.richtung = u < 0.5 ? 1 : -1; o.h = h.art === "frosch" ? Math.abs(Math.sin(t * 5)) * 7 : h.art === "gelee" ? Math.abs(Math.sin(t * 4)) * 3 : h.art === "qualle" || h.art === "geist" ? 4 + Math.sin(t * 2.4) * 3 : h.art === "fledermaus" ? 7 + Math.sin(t * 6 + k) * 3 : h.art === "ball" ? Math.abs(Math.sin(t * 4)) * 12 : h.art === "gewitter" ? 5 : 0; o.r = h.art === "wagen" || h.art === "rover" || h.art === "lore" ? 17 : h.art === "huhn" ? 11 : 14; o.nr = k; aus.push(o);
        }
      } else if (h.typ === "kreis") {
        const m = ort(S, h.a, h.seite * S.halb[h.a]);
        for (let k = 0; k < h.n; k++) { const w = (t / h.takt + k / h.n) * PI2; aus.push({ x: m.x + Math.cos(w) * h.radius, y: m.y + Math.sin(w) * h.radius, w: m.w, h: 0, r: 12, richtung: 1, dreh: 0, nr: k }); }
      } else if (h.typ === "feder") {
        aus.push(Object.assign(ort(S, h.a, h.seite * S.halb[h.a]), { h: 0, r: 17, richtung: 1, dreh: 0 }));
      } else if (h.typ === "laengs") {
        for (let k = 0; k < h.n; k++) { const weg = ((t * h.tempo) / STUECK + (k * h.l) / h.n) % h.l, o = ort(S, h.a + h.l - weg, Math.sin(t * 0.8 + k * 2.1) * S.halb[h.a] * 0.6); o.dreh = -t * 6; o.richtung = 1; o.h = 0; o.r = 15; aus.push(o); }
      } else {
        const u = ((t / h.takt + h.phase) % 1 + 1) % 1, an = h.an / h.takt, o = ort(S, h.a, h.seite * S.halb[h.a]);
        o.aktiv = u < an; o.warnt = u > 1 - 0.9 / h.takt; o.anteil = u / an; o.r = h.r || 20; o.h = 0; aus.push(o);
      }
      return aus;
    },
    zufallsItem(s, f) {
      if (s.art === "zeit") return "turbo";
      const r = s.rng();
      if (!f.spieler) return r < 0.55 ? "turbo" : r < 0.8 ? "pfuetze" : "schild";
      if (s.art === "sammeln") return r < 0.55 ? "magnet" : r < 0.85 ? "turbo" : "schild";
      if (s.art === "fangen") return r < 0.7 ? "turbo" : r < 0.9 ? "schild" : "konfetti";
      const p = KART.platzVon(s, f);
      if (p === 1) return r < 0.35 ? "pfuetze" : r < 0.65 ? "schild" : r < 0.85 ? "magnet" : "turbo";
      return r < 0.45 ? "turbo" : r < 0.68 ? "konfetti" : r < 0.84 ? "schild" : r < 0.94 ? "magnet" : "pfuetze";
    },
    benutzeItem(s, f) {
      if (!f.item || f.ziel != null) return;
      if (f.item === "turbo") { f.turbo = 1.4; if (f.spieler) KART.ton(s, "turbo"); }
      else if (f.item === "pfuetze") { s.pfuetzen.push({ x: f.x - Math.cos(f.w) * 22, y: f.y - Math.sin(f.w) * 22, t: s.t, von: f }); if (f.spieler) KART.ton(s, "platsch"); }
      else if (f.item === "schild") { f.schild = 8; if (f.spieler) KART.ton(s, "schild"); }
      else if (f.item === "magnet") { f.magnet = 7; if (f.spieler) KART.ton(s, "schild"); }
      else {
        let n = 0;
        for (const g of s.fahrer) if (g !== f && g.fs > f.fs && g.fs - f.fs < 70) { g.langsam = 1.8; n++; KART.funken(s, g.x, g.y, 14, ["#ffd166", "#ff5fa2", "#5fddbe", "#7b6cff"], 16, 45); }
        KART.funken(s, f.x + Math.cos(f.w) * 25, f.y + Math.sin(f.w) * 25, 10, ["#ffd166", "#ff5fa2", "#5fddbe", "#7b6cff"], 26, 70);
        if (f.spieler) { KART.ton(s, "konfetti"); KART.melde(s, n ? "Volltreffer!" : "Konfetti!"); }
      }
      f.item = null;
    },
    // Treffer: die Seifenblase fängt ihn ab, danach ist man kurz geschützt. Kein Stillstand, nur ein Dreher.
    treffer(s, f, text) {
      if (f.immun > 0 || f.ziel != null) return false;
      if (f.schild > 0) { f.schild = 0; f.immun = 1.2; if (f.spieler) { KART.melde(s, "Blase geplatzt!"); KART.ton(s, "plopp"); } return false; }
      if (f.spieler && s.kugeln > 0) { s.kugeln--; text = s.kugeln ? `Platsch! Noch ${s.kugeln}` : "Alles geschmolzen!"; KART.funken(s, f.x, f.y, 22, ["#ff9ccb", "#fff3cf", "#9be8d0"], 12, 40); }
      f.schleudern = 0.75; f.immun = 2.4; f.drift = 0; f.knochen = Math.max(0, f.knochen - 2);
      KART.funken(s, f.x, f.y, 6, ["#ffffff", "#ffd166"], 8, 40);
      if (f.spieler) { KART.melde(s, text); KART.ton(s, "treffer"); s.wackel = 0.35; }
      return true;
    },

    // ---------- Zahlentor ----------
    torOffen(s) { return s.torNr < s.torListe.length ? s.torListe[s.torNr] : null; },
    startFrage(s) {
      const f = s.holeFrage(s.rng, s.torStat); s.torNr++;
      if (!f) return;
      s.frage = Object.assign({ phase: "stopp", rest: 0.45, sek: 0, wahl: -1 }, f); s.schranke = { fs: s.torListe[s.torNr - 1], auf: 0 };
      KART.ton(s, "schranke");
    },
    // wahl: Nummer der Antwort oder -1 für «weiß nicht», sek: gemessene Zeit, grenzeSek: bis hier gibt es Turbo
    antworte(s, wahl, sek, grenzeSek) {
      const f = s.frage; if (!f || f.phase !== "frage") return null;
      const g = grenzeSek || 2, ok = wahl === f.richtig, schnell = ok && sek < g;
      f.phase = "antwort"; f.wahl = wahl; f.sek = sek; f.ok = ok; f.schnell = schnell; f.super = schnell && sek < g * 0.6; f.rest = ok ? 0.75 : 2;
      s.torStat.push({ id: f.id, ok, sek, schnell });
      KART.ton(s, schnell ? "blitz" : ok ? "richtig" : "weiter");
      return f;
    },
    frageSchritt(s, dt) {
      const f = s.frage;
      if (f.phase === "stopp") { f.rest -= dt; if (f.rest <= 0) f.phase = "frage"; return Math.max(0, f.rest / 0.45) * 0.7; }
      if (f.phase === "antwort") {
        f.rest -= dt; if (s.schranke) s.schranke.auf = Math.min(1, s.schranke.auf + dt * 2.5);
        if (f.rest <= 0) {
          s.frage = null; s.spieler.immun = Math.max(s.spieler.immun, 1);
          if (f.schnell) { const sp = s.spieler; sp.blitz = f.super ? 3 : 2.1; sp.turbo = Math.max(sp.turbo, sp.blitz); KART.melde(s, f.super ? "Super-Blitz!" : "Blitz-Turbo!", 1.4); KART.ton(s, "turbo"); KART.funken(s, sp.x, sp.y, 8, ["#7df9ff", "#ffffff", "#ffd166"], 24, 60); }
        }
      }
      return 0;
    },

    // ---------- Ein Schritt; eingabe: { richtung, item } ----------
    schritt(s, dt, eingabe) {
      if (s.vorbei) return;
      if (s.frage) { const k = KART.frageSchritt(s, dt); if (k <= 0) return; dt *= k; } // am Tor steht alles, auch die Uhr
      const vorT = s.t; s.t += dt;
      if (s.schranke) { s.schranke.auf = Math.min(1, s.schranke.auf + dt * 3); if (s.spieler.fs > s.schranke.fs + 30) s.schranke = null; }
      if (s.t < 0) { if (Math.ceil(-s.t) !== Math.ceil(-vorT) || vorT === -3) KART.ton(s, "tick"); return; }
      if (vorT < 0) KART.ton(s, "los");
      const sp = s.spieler;
      if (s.fertig == null && s.t * 1000 >= KART.ZEITLIMIT) { s.zeitUm = true; s.grund = "zeit"; KART.fertig(s); }
      if (s.fertig != null && s.t > s.fertig + 2.4) { s.vorbei = true; return; }
      if (s.wackel > 0) s.wackel -= dt;
      const orte = s.hind.map((h) => [h, KART.hindernisOrte(s, h)]);
      for (const f of s.fahrer) KART.fahre(s, f, dt, f.spieler ? eingabe || {} : null, orte);
      s.pfuetzen = s.pfuetzen.filter((p) => !p.weg && s.t - p.t < 25);
      for (const p of s.fx) { p.leb -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.h += p.vh * dt; p.vh -= 130 * dt; if (p.h < 0) { p.h = 0; p.vx *= 0.5; p.vy *= 0.5; } }
      s.fx = s.fx.filter((p) => p.leb > 0);
      // Zusammenstöße: auseinanderschieben, Dachs fangen
      for (let a = 0; a < s.fahrer.length; a++) for (let b = a + 1; b < s.fahrer.length; b++) {
        const A = s.fahrer[a], B = s.fahrer[b], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy);
        if (s.dachs && s.fertig == null && (A.dachs || B.dachs) && d < 24 && s.dachs.immun <= 0) KART.gefangen(s);
        if (d > 0 && d < 16 && Math.abs(A.h - B.h) < 10) { const k = (16 - d) / 2 / d; A.x -= dx * k; A.y -= dy * k; B.x += dx * k; B.y += dy * k; A.v *= 0.99; B.v *= 0.99; }
      }
      if (s.fertig == null) {
        for (const g of s.tore) if (g.ok === null && sp.fs >= g.fs) { g.ok = sp.fs < g.fs + 12 && Math.abs(sp.q - g.q) < g.b; if (g.ok) { s.getroffen++; sp.turbo = Math.max(sp.turbo, 0.4); KART.ton(s, "gold"); KART.funken(s, sp.x, sp.y, 10, ["#ffd166", "#5fddbe"], 8, 36); } }
        s.platz = KART.platzVon(s, sp); s.punkte = KART.punkteFuer(s);
        if (sp.fs >= s.runden * s.S.N) { sp.ziel = s.t; s.grund = "ziel"; KART.fertig(s); }
        else if (s.art === "zeit" && s.t > s.par * 1.9) { s.zeitUm = true; s.grund = "zeit"; KART.fertig(s); }
        else if (s.art === "eis" && !s.kugeln) { s.grund = "eis"; KART.fertig(s); }
        else { const tor = KART.torOffen(s); if (tor != null && sp.fs >= tor - 17) KART.startFrage(s); }
      }
    },
    gefangen(s) {
      const d = s.dachs; s.gefangen++; d.immun = 3.4; d.turbo = 2.6; d.schleudern = 0;
      for (let k = 0; k < 6; k++) s.knochen.push(Object.assign(ort(s.S, d.idx + 14 + k * 5, Math.sin(k) * 18), { h: 0, gold: k === 5, weg: 0, einmal: true }));
      KART.funken(s, d.x, d.y, 10, ["#ffd166", "#ff5fa2", "#5fddbe"], 20, 55); KART.ton(s, "gefangen"); s.wackel = 0.2;
      KART.melde(s, s.gefangen >= 3 ? "Gefangen!" : `Erwischt! ${s.gefangen} von 3`, 1.6);
      if (s.gefangen >= 3) { s.grund = "gefangen"; KART.fertig(s); }
    },
    fahre(s, f, dt, ein, orte) {
      const S = s.S, N = S.N, sp = s.spieler, imZiel = f.ziel != null || (f.spieler && s.fertig != null);
      for (const k of ["immun", "schild", "magnet", "langsam", "blitz", "nass"]) if (f[k] > 0) f[k] -= dt;
      const auto = !f.spieler || imZiel;
      let lenk = 0;
      if (!auto) { lenk = ein.richtung || 0; if (ein.item) { KART.benutzeItem(s, f); ein.item = false; } }
      else {
        f.wackel += dt * 0.6; f.bahn = Math.sin(f.wackel) * 0.42;
        lenk = KART.lenkNach(f, KART.zielPunkt(s, f, 9 + Math.floor(f.v / 45)));
        if (f.item && !f.spieler && s.rng() < dt * 0.4) KART.benutzeItem(s, f);
        if (f.dachs && s.rng() < dt * 0.16 && s.t > 4 && s.fertig == null) s.pfuetzen.push({ x: f.x - Math.cos(f.w) * 22, y: f.y - Math.sin(f.w) * 22, t: s.t, von: f });
      }
      f.lenk += (lenk - f.lenk) * Math.min(1, dt * 10);
      // Zonen unter den Rädern
      let faktor = 1, griff = 14, schub = 0, unten = "";
      const H = S.halb[f.idx];
      for (const z of S.zonen) if (dazwischen(S, f.idx, z.a, z.l) && f.q >= z.q0 && f.q <= z.q1) {
        if (z.typ === "wind") { schub += z.kraft * (0.55 + 0.45 * Math.sin(s.t * 1.7)); f.wind = Math.sign(z.kraft); }
        if (f.h > 0) continue;
        if (z.typ === "eis") { griff = 2.6; unten = "eis"; }
        else if (z.typ === "matsch") { faktor *= 0.62; unten = "matsch"; } else if (z.typ === "sand") { faktor *= 0.72; unten = "sand"; }
        else if (z.typ === "band") { faktor *= 1.3; unten = "band"; } else if (z.typ === "gegenband") { faktor *= 0.8; unten = "gegenband"; }
        else if (z.typ === "wechsel") faktor *= KART.wechselGruen(s, z) ? 1.3 : 0.8;
      }
      // Funken-Turbo: durch eine Kurve lenken, dann loslassen. Kurzes Nachtippen in dieselbe Richtung zählt mit.
      if (!auto) {
        if (lenk && f.h <= 0 && f.v > 140 && !f.gras && f.schleudern <= 0) { f.driftP = 0; if (f.driftR === lenk) f.drift += dt; else { f.driftR = lenk; f.drift = 0; } if (f.drift > 0.4 && f.drift - dt <= 0.4) KART.ton(s, "funken"); }
        else if (!lenk && f.driftR && f.driftP < 0.22 && f.h <= 0 && !f.gras && f.schleudern <= 0) f.driftP += dt;
        else { if (!lenk && f.drift > 0.4 && f.h <= 0 && f.schleudern <= 0 && !f.gras) { f.turbo = Math.max(f.turbo, f.drift > 0.85 ? 0.85 : 0.45); KART.ton(s, "funkenturbo"); } f.drift = 0; f.driftR = 0; }
        if (f.drift > 0.4 && Math.random() < 0.5) KART.funken(s, f.x - Math.cos(f.w) * 6 + Math.sin(f.w) * 7 * f.driftR, f.y - Math.sin(f.w) * 6 - Math.cos(f.w) * 7 * f.driftR, 1, f.drift > 0.85 ? ["#ffb020", "#ff5f6d"] : ["#7df9ff", "#ffffff"], 1, 22);
      }
      if (f.schleudern > 0) { f.schleudern -= dt; f.v *= Math.pow(0.35, dt); }
      else f.w += f.lenk * 2.8 * Math.min(1, f.v / 110) * (f.h > 0 ? 0.55 : 1) * dt;
      // Lenkhilfe: ohne Lenken dreht sich das eigene Kart sanft in Fahrtrichtung
      if (f.spieler && !lenk && f.schleudern <= 0) f.w += winkel(S.pts[(f.idx + 7) % N].w - f.w) * Math.min(1, dt * 2.2);
      // Randhilfe: Nahe am Straßenrand zieht es sanft zurück zur Mitte, außer man lenkt gerade selbst dorthin
      if (f.spieler && f.h <= 0 && f.schleudern <= 0) { const rand = (Math.abs(f.q) - H * 0.62) / (H * 0.38); if (rand > 0 && lenk !== -Math.sign(f.q)) f.w += winkel(S.pts[(f.idx + 9) % N].w - Math.sign(f.q) * 0.42 * Math.min(1.4, rand) - f.w) * Math.min(1, dt * 3.4 * Math.min(1.3, rand)); }
      f.vw += winkel(f.w - f.vw) * Math.min(1, dt * griff); if (griff >= 14) f.vw = f.w;
      // Tempo
      const gras = Math.abs(f.q) > H + 2 && f.h <= 0;
      f.gras = gras ? f.gras + dt : 0;
      let vz = KART.VMAX * f.tempo * (1 + Math.min(10, f.knochen) * 0.01) * faktor;
      if (!f.spieler && !f.dachs) { const ab = (f.fs - sp.fs) / 160; vz *= grenze(1 - ab * 0.12, 0.8, 1.09); }
      if (f.dachs) { const ab = f.fs - sp.fs; vz *= ab < 0 ? 1.4 : ab < 20 ? 1.1 : ab > 130 ? 0.55 : ab > 80 ? 0.78 : ab > 45 ? 0.94 : 1.02; }
      if (gras) vz *= 0.58;
      if (f.langsam > 0) vz *= 0.6;
      if (f.turbo > 0) { f.turbo -= dt; vz = Math.max(vz, KART.VMAX * (f.blitz > 0 ? 1.62 : 1.42) * (gras ? 0.75 : 1)); }
      if (imZiel) vz *= 0.7;
      // Rampe und Graben
      for (const r of S.rampen) {
        const e = (f.idx - r.i + N) % N;
        if (f.h <= 0 && e < 3 && Math.abs(f.q - r.q) < r.b && f.v > 90 && f.vh === 0) { f.vh = 80 * grenze(f.v / KART.VMAX, 0.75, 1.12); f.h = 0.1; f.luft = 0; if (f.spieler) KART.ton(s, "sprung"); }
        else if (f.h <= 0 && e > 5 && e < 5 + r.loch && Math.abs(f.q - r.q) < r.b) { vz = Math.min(vz, KART.VMAX * 0.5); if (f.nass <= 0) { KART.funken(s, f.x, f.y, 2, ["#ffffff", "#bfe3ff"], 8, 35); if (f.spieler) { KART.melde(s, "Platsch!"); KART.ton(s, "platsch"); } } f.nass = 0.6; }
      }
      if (f.h > 0) { f.luft += dt; f.vh -= S.g * dt; f.h += f.vh * dt; if (f.h <= 0) { f.h = 0; f.vh = 0; if (f.luft > 0.4) { f.turbo = Math.max(f.turbo, 0.4); KART.funken(s, f.x, f.y, 1, ["#ffffff", "#ffd166"], 7, 34); if (f.spieler) { KART.ton(s, "landen"); s.wackel = 0.12; } } } }
      if (f.h <= 0) for (const t of S.turbo) if (dazwischen(S, f.idx, t.i, 7) && Math.abs(f.q - t.q) < t.b) { if (f.turbo < 0.3 && f.spieler) KART.ton(s, "turbo"); f.turbo = Math.max(f.turbo, 0.75); }
      f.v += (vz - f.v) * Math.min(1, dt * (vz > f.v ? 1.5 : 2.2) * (f.turbo > 0 ? 2.2 : 1));
      f.x += Math.cos(f.vw) * f.v * dt; f.y += Math.sin(f.vw) * f.v * dt;
      if (schub && !imZiel) { const n = normale(S.pts[f.idx]); f.x += n[0] * schub * dt * (f.spieler ? 1 : 0.3); f.y += n[1] * schub * dt * (f.spieler ? 1 : 0.3); }
      // Weicher Zaun: weit draußen schiebt es zurück zur Strecke
      const neu = naechster(S, f.x, f.y, f.idx, 40, 25);
      let d = neu.i - f.idx; if (d > N / 2) d -= N; if (d < -N / 2) d += N;
      f.idx = neu.i; f.fs += d; f.q = neu.q; f.runde = Math.max(f.runde, Math.floor(f.fs / N) + 1);
      const zaun = S.halb[f.idx] + 46;
      if (neu.d > zaun) { const p = S.pts[f.idx], k = zaun / neu.d; f.x = p.x + (f.x - p.x) * k; f.y = p.y + (f.y - p.y) * k; f.q *= k; }
      if (f.gras > 3.5 || neu.d > 260) { const p = S.pts[f.idx]; Object.assign(f, { x: p.x, y: p.y, w: p.w, vw: p.w, v: 90, gras: 0, q: 0, immun: 1.5 }); if (f.spieler) KART.melde(s, "Zurück auf die Strecke"); }
      if (!f.spieler && f.ziel == null && f.fs >= s.runden * N) f.ziel = s.t;
      // Pakete, Sammelstücke, Pfützen, Hindernisse
      if (imZiel) return;
      for (const k of s.kisten) if (k.weg <= s.t && f.h < 10 && Math.hypot(k.x - f.x, k.y - f.y) < 15) { k.weg = s.t + 3; if (!f.item && !f.dachs) { f.item = KART.zufallsItem(s, f); if (f.spieler) { KART.melde(s, ITEMS[f.item]); KART.ton(s, "paket"); KART.funken(s, k.x, k.y, 8, ["#ffd166", "#ff5fa2", "#5fddbe"], 8, 36); } } }
      const zieh = f.magnet > 0 ? 62 : 15;
      if (f.spieler || s.art === "rennen") for (const k of s.knochen) if (k.weg <= s.t && Math.abs((k.h || 0) - f.h) < (f.magnet > 0 ? 40 : 13) && Math.hypot(k.x - f.x, k.y - f.y) < zieh) {
        k.weg = k.einmal || s.art === "sammeln" ? s.t + (k.einmal ? 1e6 : 14) : s.t + 8; f.knochen = Math.min(10, f.knochen + 1);
        if (f.spieler) { s.knochenZahl++; s.wert += k.gold ? 5 : 1; KART.ton(s, k.gold ? "gold" : "muenze"); if (k.gold) KART.funken(s, k.x, k.y, 8, ["#ffd166", "#fff3b0"], 8, 34); }
      }
      if (f.h < 5) for (const p of s.pfuetzen) if (!p.weg && (p.von !== f || s.t - p.t > 1) && Math.hypot(p.x - f.x, p.y - f.y) < 14) { if (p.von === f && f.dachs) continue; p.weg = true; KART.treffer(s, f, "Platsch!"); }
      if (f.dachs) return;
      for (const [h, liste] of orte) {
        if (h.art === "welle") { if (liste[0].aktiv && dazwischen(S, f.idx, h.a, h.laenge) && f.h <= 0) { f.v += (KART.VMAX * 0.6 - f.v) * Math.min(1, dt * 3); if (f.nass <= 0 && f.spieler) { KART.melde(s, "Welle!"); KART.ton(s, "platsch"); } f.nass = 0.5; } continue; }
        for (const o of liste) {
          if (h.typ === "puls" && !o.aktiv) continue;
          if (f.h > o.h + 9 || Math.hypot(o.x - f.x, o.y - f.y) > o.r) continue;
          if (h.typ === "feder") { if (f.h <= 0 && f.vh === 0) { f.vh = 92; f.h = 0.1; f.luft = 0; if (f.spieler) { KART.melde(s, "Boing!"); KART.ton(s, "sprung"); } } }
          else if (h.art === "geysir") { if (f.h <= 0) { f.vh = 78; f.h = 0.1; f.luft = 0; if (f.spieler) { KART.melde(s, "Huiii!"); KART.ton(s, "sprung"); } } }
          else if (f.spieler || s.rng() < 0.35) KART.treffer(s, f, h.art === "lava" ? "Heiß!" : "Rumms!"); else f.immun = Math.max(f.immun, 0.8);
        }
      }
    },
    // Sterne: Rennen nach Platz, Missionen nach Zielen
    sterneFuer(s) {
      if (s.art === "rennen") return s.grund === "ziel" ? Math.max(0, 4 - s.platz) : 0;
      if (s.art === "sammeln") return s.L.ziele.filter((z) => s.wert >= z).length;
      if (s.art === "fangen") return Math.min(3, s.gefangen);
      if (s.art === "slalom") return s.grund !== "ziel" ? 0 : [0.35, 0.6, 0.82].filter((k) => s.getroffen >= Math.ceil(s.tore.length * k)).length;
      if (s.art === "eis") return s.grund !== "ziel" ? 0 : s.kugeln >= 4 ? 3 : s.kugeln >= 2 ? 2 : 1;
      return s.grund !== "ziel" ? 0 : [1, 1.15, 1.6].filter((k) => s.zielZeit <= s.par * k).length;
    },
    sternZeiten(s) { return [1, 1.15, 1.6].map((k) => s.par * k); },
    punkteFuer(s) { return s.wert * 10 + Math.max(0, Math.floor(s.spieler.fs / 12)) + s.gefangen * 250 + s.getroffen * 40 + s.kugeln * 80; },
    fertig(s) {
      const sp = s.spieler; s.fertig = s.t; s.zielZeit = s.t; if (s.art === "rennen") s.platz = KART.platzVon(s, sp);
      s.sterne = KART.sterneFuer(s);
      s.punkte = KART.punkteFuer(s) + s.sterne * 250 + (s.art === "rennen" && s.sterne === 3 ? 250 : 0) + (s.grund === "ziel" ? Math.max(0, Math.round((s.par * 1.5 - s.zielZeit) * 8)) : 0);
      KART.ton(s, s.sterne ? "sieg" : "ziel");
      if (s.sterne) KART.funken(s, sp.x + Math.cos(sp.w) * 30, sp.y + Math.sin(sp.w) * 30, 14, ["#ffd166", "#ff5fa2", "#5fddbe", "#7b6cff"], 40, 70);
    },
  };

  // ================= Fragen für das Zahlentor =================
  const mische = (a, rng) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  // bilder: Liste mit hundert Wörtern (Bild zur 1 zuerst). Zahlen, die noch nicht sitzen, kommen öfter dran.
  function fragenQuelle(stand, opt) {
    const T = stand.tor, W = opt.bilder || [];
    const zuletzt = [];
    return (rng) => {
      if (T.thema === "rechnen" || W.length < 4) return rechenFrage(opt.rechnen || "einmaleins", rng);
      const von = T.von || 1, bis = Math.min(T.bis || 20, W.length), topf = [];
      for (let n = von; n <= bis; n++) { if (zuletzt.indexOf(n) >= 0) continue; const z = stand.zahlen[n], g = !z ? 2 : z.r < 2 ? 6 : z.r < 4 ? 2 : 1; for (let k = 0; k < g; k++) topf.push(n); }
      const n = topf[Math.floor(rng() * topf.length)]; zuletzt.push(n); if (zuletzt.length > Math.min(5, bis - von - 1)) zuletzt.shift();
      const andere = []; for (let m = von; m <= bis; m++) if (m !== n) andere.push(m);
      const falsch = mische(andere, rng).slice(0, 3), alle = mische([n].concat(falsch), rng);
      const umgekehrt = rng() < 0.3;
      return { id: n, art: "bild", frage: umgekehrt ? W[n - 1] : String(n), hinweis: umgekehrt ? "Welche Zahl?" : "Welches Bild?", optionen: alle.map((m) => (umgekehrt ? String(m) : W[m - 1])), richtig: alle.indexOf(n), loesung: n + " = " + W[n - 1] };
    };
  }
  function rechenFrage(art, rng) {
    const z = (a, b) => a + Math.floor(rng() * (b - a + 1));
    let frage, e;
    if (art === "minus") { if (rng() < 0.7) { const a = z(11, 20), b = z(2, 9); frage = a + " − " + b; e = a - b; } else { const a = z(3, 10) * 10, b = z(1, a / 10 - 1) * 10; frage = a + " − " + b; e = a - b; } }
    else { const a = z(3, 9), b = z(3, 9); if (rng() < 0.7) { frage = a + " · " + b; e = a * b; } else { frage = a * b + " : " + a; e = b; } }
    const nah = mische((art === "minus" && e % 10 === 0 && e > 9 ? [10, -10, 20, -20] : art === "minus" ? [1, -1, 2, -2, 10] : e > 10 ? [1, -1, 2, -2, 10, -10] : [1, -1, 2, -2]).map((d) => e + d).filter((x) => x > 0), rng).slice(0, 3);
    for (let k = 3; nah.length < 3; k++) if (nah.indexOf(e + k) < 0) nah.push(e + k);
    const alle = mische([e].concat(nah), rng);
    return { id: 0, art: "rechnen", frage, hinweis: "Was kommt heraus?", optionen: alle.map(String), richtig: alle.indexOf(e), loesung: frage + " = " + e };
  }

  // ================= Spielstand =================
  // frei: höchstes offenes Level (0 = das erste). level[id]: s Sterne, z Bestzeit, v Versuche ohne Stern. zahlen[n]: r sitzt (0 bis 5), n gefragt, t beste Zeit
  const TOR = { an: [0, 1, 2], bis: [10, 20, 50, 100], sek: [2, 3, 4], thema: ["bilder", "rechnen"] };
  function standLesen(roh) {
    const o = roh && typeof roh === "object" ? roh : {}, zahl = (x, d, a, b) => (typeof x === "number" && isFinite(x) ? grenze(x, a, b) : d);
    const siege = Math.floor(zahl(o.siege, 0, 0, 1e6));
    const s = { best: Math.floor(zahl(o.best, 0, 0, 1e9)), runden: Math.floor(zahl(o.runden, 0, 0, 1e6)), siege, frei: Math.floor(zahl(o.frei, Math.min(5, siege), 0, LEVEL.length - 1)), level: {}, tor: { an: 0, thema: "bilder", bis: 20, sek: 2 }, zahlen: {} };
    const lv = o.level && typeof o.level === "object" ? o.level : {};
    for (const l of LEVEL) { const x = lv[l.id]; if (x && typeof x === "object") s.level[l.id] = { s: Math.floor(zahl(x.s, 0, 0, 3)), z: zahl(x.z, 0, 0, 600), v: Math.floor(zahl(x.v, 0, 0, 999)) }; }
    const t = o.tor && typeof o.tor === "object" ? o.tor : {};
    for (const k of Object.keys(TOR)) if (TOR[k].indexOf(t[k]) >= 0) s.tor[k] = t[k];
    const za = o.zahlen && typeof o.zahlen === "object" ? o.zahlen : {};
    for (let n = 1; n <= 100; n++) { const x = za[n]; if (x && typeof x === "object") s.zahlen[n] = { r: Math.floor(zahl(x.r, 0, 0, 5)), n: Math.floor(zahl(x.n, 0, 0, 1e6)), t: zahl(x.t, 0, 0, 600) }; }
    return s;
  }
  // Nach dem Spiel: Sterne, Bestzeit und Zahlen eintragen, nächstes Level öffnen. Nach drei Versuchen geht es auf jeden Fall weiter.
  function eintragen(stand, erg) {
    const L = LEVEL[erg.level], x = stand.level[L.id] || (stand.level[L.id] = { s: 0, z: 0, v: 0 }), aus = { neuFrei: null, mehrSterne: false, bestzeit: false, trost: false, pokal: false };
    for (const q of erg.tor || []) if (q.id) { const z = stand.zahlen[q.id] || (stand.zahlen[q.id] = { r: 0, n: 0, t: 0 }); z.n++; z.r = q.ok ? Math.min(5, z.r + (q.schnell ? 2 : 1)) : 0; if (q.ok) z.t = z.t ? Math.min(z.t, Math.round(q.sek * 10) / 10) : Math.round(q.sek * 10) / 10; }
    if (erg.abbruch) return aus;
    if (erg.sterne > x.s) { x.s = erg.sterne; aus.mehrSterne = true; aus.pokal = !!L.finale && erg.sterne > 0; }
    if (erg.grund === "ziel" && (erg.art === "rennen" || erg.art === "zeit") && (!x.z || erg.zeit < x.z)) { aus.bestzeit = x.z > 0; x.z = Math.round(erg.zeit * 10) / 10; }
    if (!erg.sterne) x.v++;
    if (L.nr === stand.frei && stand.frei < LEVEL.length - 1 && (erg.sterne > 0 || x.v >= 3)) { stand.frei++; aus.neuFrei = LEVEL[stand.frei]; aus.trost = !erg.sterne; }
    return aus;
  }
  const sterneGesamt = (stand) => LEVEL.reduce((n, l) => n + ((stand.level[l.id] || {}).s || 0), 0);

  // ================= Levelauswahl und Ergebnis (HTML für beide Apps) =================
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const sterneHtml = (n) => `<span class="ks-sterne" aria-label="${n} von 3 Sternen">${"★".repeat(n)}<i>${"★".repeat(3 - n)}</i></span>`;
  const umrisse = {};
  function umriss(l) {
    const key = l.strecke + (l.spiegel ? "-s" : "");
    if (!umrisse[key]) umrisse[key] = glatt(STRECKEN[l.strecke].punkte.map((p) => [l.spiegel ? 100 - p[0] : p[0], p[1]])).filter((_, i) => i % 8 === 0).map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
    return `<svg viewBox="-4 -4 108 108" aria-hidden="true"><polygon points="${umrisse[key]}" fill="none" stroke="rgba(20,16,50,.35)" stroke-width="13" stroke-linejoin="round"/><polygon points="${umrisse[key]}" fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round"/></svg>`;
  }
  function zielText(l) {
    if (l.art === "rennen") return "★ Platz 3 · ★★ Platz 2 · ★★★ Sieg";
    if (l.art === "sammeln") return l.ziele.map((z, i) => "★".repeat(i + 1) + " ab " + z).join(" · ");
    if (l.art === "slalom") return "★ jedes dritte Tor · ★★ mehr als die Hälfte · ★★★ fast alle";
    if (l.art === "eis") return "★ eine Kugel im Ziel · ★★ ab zwei · ★★★ ab vier";
    if (l.art === "fangen") return "★ einmal erwischt · ★★ zweimal · ★★★ dreimal";
    const par = (baue(l.strecke, l.spiegel).laenge * ART.zeit.runden) / KART.VMAX; return [1.6, 1.15, 1].map((k, i) => "★".repeat(i + 1) + " " + Math.floor(par * k) + " s").join(" · ");
  }
  // o: { stand, gewaehlt, sperre: Text oder "", gesperrt: Los-Knopf aus (Text steht schon woanders), kosten: "1 Token", ding: "Knochen" }
  function auswahl(o) {
    const K = o.stand, g = o.gewaehlt == null ? K.frei : Math.min(o.gewaehlt, K.frei), l = LEVEL[g], D = STRECKEN[l.strecke], x = K.level[l.id] || { s: 0, z: 0 }, T = K.tor;
    const verlauf = (y) => `background:linear-gradient(160deg,${STRECKEN[y.strecke].farben[0]},${STRECKEN[y.strecke].farben[1]})`;
    const kn = (feld, wert, text) => `<button class="ks-chip${T[feld] === wert ? " an" : ""}" data-act="kart-tor" data-arg="${feld}:${wert}" aria-pressed="${T[feld] === wert}">${text}</button>`;
    return `<section class="ks-start" style="${verlauf(l)}">
        <div class="ks-start-bild">${umriss(l)}<span>${D.icon}</span></div>
        <div class="ks-start-text"><small>${POKALE[l.pokal].icon} Level ${g + 1} · ${ART[l.art].icon} ${ART[l.art].name}</small><h2>${esc(l.name)}</h2><p>${esc(D.name)}${l.spiegel ? ", spiegelverkehrt" : ""}</p><p>${esc(l.text.replace("Sammelstücke", o.ding))}</p>
          <p class="ks-ziel">${zielText(l)}</p>${x.s || x.z ? `<p class="ks-best">${sterneHtml(x.s)}${x.z ? ` Bestzeit ${x.z.toFixed(1).replace(".", ",")} s` : ""}</p>` : ""}
          <button class="btn haupt gross ks-los" data-act="spiel-start" data-arg="kart" ${o.sperre || o.gesperrt ? "disabled" : ""}>Los! <small>(${esc(o.kosten)})</small></button></div></section>
      ${o.sperre ? `<p class="hinweis regel">${esc(o.sperre)}</p>` : ""}
      <section class="ks-tor"><div class="ks-tor-kopf"><span aria-hidden="true">🧠</span><div><h2>Zahlentor</h2><p>Eine Schranke hält kurz alle Karts an. Weißt du die Antwort in unter ${T.sek} Sekunden, gibt es Blitz-Turbo. Sonst fährst du einfach weiter.</p></div></div>
        <div class="ks-chips">${kn("an", 0, "Aus")}${kn("an", 1, "1× pro Runde")}${kn("an", 2, "2× pro Runde")}</div>
        ${T.an ? `<div class="ks-chips">${kn("thema", "bilder", "Bilder nach Gregor Staub")}${kn("thema", "rechnen", "Rechnen")}</div>${T.thema === "bilder" ? `<div class="ks-chips"><small>Zahlen</small>${TOR.bis.map((b) => kn("bis", b, "1 bis " + b)).join("")}</div>` : ""}<div class="ks-chips"><small>Turbo unter</small>${TOR.sek.map((b) => kn("sek", b, b + " s")).join("")}</div>` : ""}</section>
      <p class="ks-summe">★ ${sterneGesamt(K)} von ${LEVEL.length * 3} · Siege: <b>${K.siege}</b> · Rekord: <b>${K.best}</b></p>
      ${POKALE.map((p, k) => { const teil = LEVEL.filter((y) => y.pokal === k), fin = K.level[teil[teil.length - 1].id]; return `<section class="ks-pokal"><h2>${p.icon} ${p.name}${fin && fin.s ? " 🏆" : ""}</h2><div class="ks-level">${teil.map((y) => { const zu = y.nr > K.frei, st = K.level[y.id] || { s: 0 }; return `<button class="ks-kachel${zu ? " zu" : ""}${y.nr === g ? " gewaehlt" : ""}${y.finale ? " finale" : ""}" style="${verlauf(y)}" data-act="kart-level" data-arg="${y.nr}" ${zu ? "disabled" : ""}><span class="ks-nr">${y.nr + 1} ${ART[y.art].icon}</span>${zu ? `<span class="ks-schloss" aria-hidden="true">🔒</span>` : umriss(y)}<b>${esc(y.name)}</b>${zu ? `<small>noch zu</small>` : sterneHtml(st.s)}</button>`; }).join("")}</div></section>`; }).join("")}`;
  }
  // Tippen auf einen Tor-Knopf; true, wenn sich etwas geändert hat
  function torSetzen(stand, arg) { const [feld, roh] = String(arg).split(":"), wert = /^\d+$/.test(roh) ? Number(roh) : roh; if (!Array.isArray(TOR[feld]) || TOR[feld].indexOf(wert) < 0) return false; stand.tor[feld] = wert; return true; }
  function ergebnisHtml(erg, r, ding) {
    const L = LEVEL[erg.level], t = erg.tor || [], ok = t.filter((q) => q.ok).length, bl = t.filter((q) => q.schnell).length;
    const kopf = erg.abbruch ? "Fahrt beendet." : erg.art === "rennen" ? (erg.platz === 1 ? "Sieg! Platz 1. 🏆" : `Platz ${erg.platz} von 4. Gut gefahren!`) : erg.art === "sammeln" ? `${erg.wert} Punkte gesammelt!` : erg.art === "fangen" ? (erg.gefangen >= 3 ? "Der Frechdachs ist gefangen!" : `${erg.gefangen} von 3 Mal erwischt.`) : erg.art === "slalom" ? `${erg.getroffen} von ${erg.tore} Toren getroffen!` : erg.art === "eis" ? (erg.kugeln ? `${erg.kugeln} von 5 Eiskugeln geliefert!` : "Das Eis ist geschmolzen. Gleich noch mal!") : erg.grund === "ziel" ? "Im Ziel!" : "Die Zeit ist um.";
    return `<p class="leise">${esc(L.name)}</p><h2 class="ks-erg">${kopf}</h2>${erg.abbruch ? "" : `<div class="ks-gross">${sterneHtml(erg.sterne)}</div>`}
      <p class="leise">${erg.grund === "ziel" ? erg.zeit.toFixed(1).replace(".", ",") + " Sekunden, " : ""}${erg.knochen} ${esc(ding)} gesammelt</p>
      ${r.bestzeit ? `<p><b>Neue Bestzeit!</b></p>` : ""}${r.pokal ? `<p><b>${POKALE[L.pokal].icon} Der ${POKALE[L.pokal].name} gehört dir!</b></p>` : ""}
      ${t.length ? `<p>🧠 Zahlentor: ${ok} von ${t.length} richtig${bl ? `, ${bl}× Blitz-Turbo` : ""}</p>` : ""}
      ${r.neuFrei ? `<p class="freispiel-text"><b>${r.trost ? "Drei Mal probiert, das zählt!" : "Geschafft!"} Neu offen: ${esc(r.neuFrei.name)}</b></p>` : ""}`;
  }

  // ================= Töne =================
  let ac = null;
  function klang(name) {
    try {
      ac = ac || new (root.AudioContext || root.webkitAudioContext)(); if (ac.state === "suspended") ac.resume();
      const n = (f, ab, l, typ, laut, bis) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + ab; o.type = typ || "sine"; o.frequency.setValueAtTime(f, t); if (bis) o.frequency.exponentialRampToValueAtTime(bis, t + l); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut || 0.07, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + l); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + l + 0.02); };
      ({
        tick: () => n(440, 0, 0.14, "triangle", 0.09), los: () => { n(660, 0, 0.12, "triangle", 0.1); n(990, 0.1, 0.3, "triangle", 0.1); },
        muenze: () => n(1180, 0, 0.09, "sine", 0.045, 1500), gold: () => { n(990, 0, 0.1); n(1320, 0.07, 0.1); n(1760, 0.14, 0.2); },
        turbo: () => n(180, 0, 0.45, "sawtooth", 0.05, 720), funken: () => n(1500, 0, 0.06, "square", 0.02), funkenturbo: () => n(320, 0, 0.25, "sawtooth", 0.045, 760),
        sprung: () => n(300, 0, 0.3, "sine", 0.08, 760), landen: () => n(150, 0, 0.14, "triangle", 0.1, 80), platsch: () => n(420, 0, 0.22, "sine", 0.07, 120),
        treffer: () => { n(240, 0, 0.2, "square", 0.05, 90); }, paket: () => { n(620, 0, 0.08, "triangle"); n(830, 0.07, 0.14, "triangle"); }, schild: () => n(520, 0, 0.3, "sine", 0.06, 1040), plopp: () => n(900, 0, 0.1, "sine", 0.08, 300),
        konfetti: () => { n(200, 0, 0.08, "square", 0.05); n(1200, 0.06, 0.2, "sine", 0.05, 500); }, schranke: () => { n(520, 0, 0.12, "triangle", 0.08); n(420, 0.13, 0.16, "triangle", 0.08); },
        richtig: () => n(780, 0, 0.18, "triangle", 0.08), weiter: () => n(360, 0, 0.18, "sine", 0.05), blitz: () => [660, 880, 1100, 1320].forEach((f, i) => n(f, i * 0.05, 0.14, "triangle", 0.08)),
        gefangen: () => [500, 700, 950].forEach((f, i) => n(f, i * 0.07, 0.14, "triangle", 0.09)), ziel: () => { n(520, 0, 0.2, "triangle"); n(650, 0.18, 0.3, "triangle"); }, sieg: () => [523, 659, 784, 1047].forEach((f, i) => n(f, i * 0.12, 0.26, "triangle", 0.09)),
      }[name] || (() => {}))();
    } catch (e) { /* Ton ist nicht wichtig */ }
  }

  // ================= Spielen =================
  // opt: { seed, level, gegner, fahrer, tempo, stand, bilder, rechnen, sammel: "knochen" oder "stern", tier, toene, manuell, onPunkte, onEnde }
  function starte(box, opt) {
    const doc = root.document, stand = opt.stand || standLesen({}), T = stand.tor, L = LEVEL[opt.level || 0];
    const st = stand.level[L.id];
    const s = KART.neu(opt.seed, { level: L.nr, gegner: opt.gegner, tempo: opt.tempo, siege: st && st.s === 3 ? 2 : 0, tor: T.an, frage: T.an ? fragenQuelle(stand, opt) : null });
    if (opt.fahrer) Object.assign(s.spieler, opt.fahrer);
    const canvas = box.querySelector("canvas.spielfeld"), platz = canvas.parentNode, bild = root.LN_KART_BILD.neu(canvas, s, opt);
    let laeuft = true, pausiert = false, abbruch = false, letzte = 0, rafId = 0;
    const eingabe = { richtung: 0, item: false }, gehalten = {};
    const lenke = () => { eingabe.richtung = (gehalten.rechts || gehalten.tippR ? 1 : 0) - (gehalten.links || gehalten.tippL ? 1 : 0); };
    // ---- Frage am Zahlentor ----
    let tafel = null, seit = 0, verspaetet = false;
    const jetzt = () => (root.performance && root.performance.now ? root.performance.now() : Date.now());
    function zeigeFrage() {
      const f = s.frage; verspaetet = false;
      tafel = doc.createElement("div"); tafel.className = "kart-frage"; tafel.setAttribute("role", "dialog"); tafel.setAttribute("aria-label", "Zahlentor");
      tafel.innerHTML = `<small>${esc(f.hinweis)}</small><div class="kf-frage${f.frage.length > 5 ? " lang" : ""}">${esc(f.frage)}</div><div class="kf-zeit"><i></i></div><div class="kf-opt">${f.optionen.map((o, i) => `<button data-kf="${i}">${esc(o)}</button>`).join("")}</div>`;
      platz.appendChild(tafel);
      const balken = tafel.querySelector(".kf-zeit i"); balken.style.animationDuration = T.sek + "s";
      tafel.querySelectorAll("[data-kf]").forEach((b) => { const los = (e) => { e.preventDefault(); waehle(Number(b.getAttribute("data-kf"))); }; b.addEventListener("touchstart", los, { passive: false }); b.addEventListener("mousedown", los); b.addEventListener("click", los); });
      seit = jetzt();
    }
    function waehle(i) {
      if (!laeuft || pausiert || !tafel || !s.frage || s.frage.phase !== "frage") return;
      const f = KART.antworte(s, i, verspaetet ? 99 : (jetzt() - seit) / 1000, T.sek);
      tafel.classList.add("fertig");
      tafel.querySelectorAll("[data-kf]").forEach((b) => { const n = Number(b.getAttribute("data-kf")); b.disabled = true; if (n === f.richtig) b.classList.add("richtig"); else if (n === i) b.classList.add("daneben"); });
      const sek = f.sek < 60 ? f.sek.toFixed(1).replace(".", ",") + " s" : "";
      tafel.querySelector("small").textContent = f.super ? "Super-Blitz! " + sek : f.schnell ? "Blitz-Turbo! " + sek : f.ok ? "Richtig! " + sek : "Merk dir: " + f.loesung;
    }
    function tafelWeg() { if (tafel) { tafel.remove(); tafel = null; } }

    function zeichne() { bild.zeichne(); if (opt.onPunkte) opt.onPunkte(s); }
    function ende() {
      if (!laeuft) return; laeuft = false; cancelAnimationFrame(rafId); aufraeumen(); tafelWeg();
      if (s.fertig == null) abbruch = true;
      if (opt.onEnde) opt.onEnde({ punkte: s.punkte, knochen: s.knochenZahl, wert: s.wert, grund: s.grund, zeitUm: !!s.zeitUm, platz: s.art === "rennen" && !abbruch ? s.platz : 0, zeit: s.zielZeit, sterne: s.sterne, level: L.nr, art: s.art, gefangen: s.gefangen, getroffen: s.getroffen, tore: s.tore.length, kugeln: s.kugeln, tor: s.torStat, abbruch });
    }
    function schritt(ms) {
      if (!laeuft || pausiert) return;
      const n = Math.max(1, Math.round(ms / 16.67));
      for (let i = 0; i < n && !s.vorbei; i++) KART.schritt(s, ms / n / 1000, eingabe);
      if (s.frage && s.frage.phase === "frage" && !tafel) zeigeFrage();
      if (!s.frage && tafel) tafelWeg();
      if (s.frage && tafel && s.frage.phase === "frage" && (jetzt() - seit) / 1000 > 12) waehle(-1); // niemand bleibt am Tor hängen
      const toene = s.toene.splice(0); if (opt.toene !== false && !opt.manuell) toene.slice(0, 4).forEach(klang);
      zeichne();
      if (s.vorbei) ende();
    }
    function loop(ts) { if (!laeuft) return; const ms = letzte ? Math.min(50, ts - letzte) : 16; letzte = ts; schritt(ms); if (laeuft) rafId = requestAnimationFrame(loop); }
    // ---- Steuerung ----
    const weg = [], an = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); weg.push(() => el.removeEventListener(ev, fn, o)); };
    const aktion = (a, los) => { if (!laeuft || pausiert) return; if (a === "item") { if (!los) eingabe.item = true; } else { gehalten[a] = !los; lenke(); } };
    box.querySelectorAll("[data-spiel]").forEach((b) => {
      const a = b.getAttribute("data-spiel");
      an(b, "touchstart", (e) => { e.preventDefault(); aktion(a); }, { passive: false }); an(b, "touchend", (e) => { e.preventDefault(); aktion(a, true); }, { passive: false }); an(b, "touchcancel", () => aktion(a, true));
      an(b, "mousedown", (e) => { e.preventDefault(); aktion(a); }); an(b, "mouseup", () => aktion(a, true)); an(b, "mouseleave", () => aktion(a, true));
    });
    // Finger auf der linken oder rechten Hälfte lenkt, ein Tipp oben in der Mitte benutzt das Item
    const amItem = (x, y) => { const r = canvas.getBoundingClientRect(); return Math.abs(x - r.left - r.width / 2) < r.width * 0.08 && y - r.top < r.width * 0.15; };
    const seiten = (e) => {
      if (e.cancelable) e.preventDefault();
      const r = canvas.getBoundingClientRect(); gehalten.tippL = gehalten.tippR = false;
      for (let i = 0; i < e.touches.length; i++) { const f = e.touches[i]; if (amItem(f.clientX, f.clientY)) { if (e.type === "touchstart") aktion("item"); continue; } if (f.clientX < r.left + r.width / 2) gehalten.tippL = true; else gehalten.tippR = true; }
      lenke();
    };
    for (const ev of ["touchstart", "touchmove", "touchend", "touchcancel"]) an(canvas, ev, seiten, { passive: false });
    let maus = false;
    const mausSeite = (e) => { if (!maus) return; const r = canvas.getBoundingClientRect(); gehalten.tippL = e.clientX < r.left + r.width / 2; gehalten.tippR = !gehalten.tippL; lenke(); };
    an(canvas, "mousedown", (e) => { if (amItem(e.clientX, e.clientY)) { aktion("item"); return; } maus = true; mausSeite(e); }); an(canvas, "mousemove", mausSeite);
    an(doc, "mouseup", () => { maus = false; gehalten.tippL = gehalten.tippR = false; lenke(); });
    const TASTEN = { ArrowLeft: "links", ArrowRight: "rechts", ArrowUp: "item", " ": "item" };
    an(doc, "keydown", (e) => { if (tafel && /^[1-4]$/.test(e.key)) { waehle(Number(e.key) - 1); return; } const m = TASTEN[e.key]; if (!m) return; e.preventDefault(); if (m !== "item" || !e.repeat) aktion(m); });
    an(doc, "keyup", (e) => { const m = TASTEN[e.key]; if (m && m !== "item") aktion(m, true); });
    const loslassen = () => { for (const k of Object.keys(gehalten)) gehalten[k] = false; lenke(); };
    an(doc, "visibilitychange", () => { if (doc.visibilityState === "hidden") { pausiert = true; verspaetet = true; loslassen(); } });
    an(root, "resize", () => { bild.groesse(); zeichne(); });
    function aufraeumen() { weg.forEach((f) => f()); weg.length = 0; }
    bild.groesse(); zeichne();
    if (!opt.manuell) rafId = requestAnimationFrame(loop);
    return {
      stopp() { laeuft = false; cancelAnimationFrame(rafId); aufraeumen(); tafelWeg(); },
      pause(p) { pausiert = !!p; if (p) { verspaetet = true; loslassen(); } letzte = 0; },
      get pausiert() { return pausiert; },
      schritt, aktion, eingabe, waehle, zustand: () => s, ende,
    };
  }

  root.LN_KART = { KART, LEVEL, STRECKEN, POKALE, ART, ITEMS, TOR, starte, auswahl, torSetzen, ergebnisHtml, eintragen, standLesen, sterneGesamt, fragenQuelle, rechenFrage, umriss, zufall };
  if (typeof module !== "undefined" && module.exports) module.exports = root.LN_KART;
})(typeof window !== "undefined" ? window : globalThis);
