// «Tiefsee-Abenteuer»: Tauchen und Meerestiere entdecken. Eigenständige Datei ohne Abhängigkeiten, damit sie in
// mehreren Apps laufen kann (Lernnest und Puppenstube). Oben die reine Spiellogik (läuft auch in Node, siehe
// tools/test-tauchen.mjs), unten Zeichnen auf Canvas und Steuerung fürs iPad.
//
// Einbauen: <canvas class="spielfeld"> in einem Kasten, dann
//   const ctrl = LN_TAUCHEN.starte(kasten, { seed, figur: "hund" | "taucherin", farben: {...}, entdeckt: [ids],
//     onPunkte(zustand), onEntdeckt(tier, neu), onEnde(ergebnis) });
// Ergebnis: { punkte, perlen, schaetze, neu: [ids], grund: "luft" | "zeit" }. ctrl.stopp(), ctrl.pause(an), ctrl.ende().
(function (root) {
  // ---------- Zufall mit Startwert ----------
  function zufall(seed) {
    let a = seed >>> 0 || 1;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ---------- Meerestiere zum Entdecken (geprüfte Fakten) ----------
  // zone: 0 Riff (hell), 1 offenes Meer, 2 Tiefsee (dunkel)
  const TIERE = [
    { id: "clownfisch", name: "Clownfisch", zone: 0, farbe: "#FF8A3D", fakt: "Er wohnt in einer Seeanemone. Ihre Nesseln stechen ihn nicht, weil ihn eine Schleimschicht schützt." },
    { id: "seepferdchen", name: "Seepferdchen", zone: 0, farbe: "#FFC94D", fakt: "Bei Seepferdchen bekommt der Papa die Babys: Er trägt die Eier in einer Bauchtasche." },
    { id: "seestern", name: "Seestern", zone: 0, farbe: "#FF5E7E", fakt: "Ein Seestern kann einen verlorenen Arm wieder nachwachsen lassen." },
    { id: "schildkroete", name: "Meeresschildkröte", zone: 0, farbe: "#5FBF7A", fakt: "Meeresschildkröten legen ihre Eier am Strand ab und kehren dafür oft an den Strand zurück, an dem sie selbst geschlüpft sind." },
    { id: "kugelfisch", name: "Kugelfisch", zone: 0, farbe: "#F2D16B", fakt: "Bei Gefahr pumpt er sich mit Wasser auf und wird zu einer stacheligen Kugel." },
    { id: "delfin", name: "Delfin", zone: 1, farbe: "#7FA7C9", fakt: "Delfine sind Säugetiere und atmen Luft. Zum Atmen müssen sie an die Oberfläche." },
    { id: "oktopus", name: "Oktopus", zone: 1, farbe: "#E0637A", fakt: "Ein Oktopus hat drei Herzen und blaues Blut." },
    { id: "manta", name: "Mantarochen", zone: 1, farbe: "#4D6A8C", fakt: "Ein Riesenmanta kann von einer Flossenspitze zur anderen bis zu 7 Meter breit werden." },
    { id: "walhai", name: "Walhai", zone: 1, farbe: "#5B7FA6", fakt: "Der Walhai ist der größte Fisch der Welt. Er frisst winziges Plankton und ist für Menschen harmlos." },
    { id: "qualle", name: "Qualle", zone: 1, farbe: "#C9A7FF", fakt: "Quallen haben kein Gehirn und kein Herz. Sie bestehen fast nur aus Wasser." },
    { id: "laternenfisch", name: "Laternenfisch", zone: 2, farbe: "#6EE7FF", fakt: "Laternenfische haben kleine Leuchtpunkte am Körper und leuchten in der dunklen Tiefe." },
    { id: "anglerfisch", name: "Anglerfisch", zone: 2, farbe: "#8C6BB8", fakt: "Der Anglerfisch hat eine leuchtende Angel am Kopf. Damit lockt er im Dunkeln Beute an." },
    { id: "blauwal", name: "Blauwal", zone: 1, farbe: "#3E6EA8", fakt: "Der Blauwal ist das größte Tier, das je auf der Erde gelebt hat, größer als jeder Dinosaurier." },
  ];

  // ---------- Spiellogik ----------
  const T = {
    BREITE: 640, HOEHE: 400, // sichtbares Bild
    WELT_B: 2600, WELT_H: 1700, // ganze Unterwasserwelt
    OBERFLAECHE: 60, BODEN: 1640,
    ZEITLIMIT: 180, LUFT: 100, LUFT_PRO_S: 2.2, LUFT_TIEF: 1.4, // Tiefsee braucht mehr Luft
    TEMPO: 210, ENTDECKEN: 70, SAMMELN: 28,
    TIERE,
    zone: (y) => (y < 560 ? 0 : y < 1100 ? 1 : 2),
    neu(seed, entdeckt) {
      const r = zufall(seed);
      const s = { t: 0, x: 260, y: 250, vx: 0, vy: 0, blick: 1, luft: T.LUFT, punkte: 0, perlen: 0, schaetze: 0, vorbei: false, grund: "",
        entdeckt: new Set(entdeckt || []), neuEntdeckt: [], meldung: null, zapp: 0, blasen: [], wellen: 0, r };
      // Tiere: jede Art mehrmals in ihrer Zone, schwimmen hin und her
      s.tiere = [];
      for (const a of TIERE) {
        const anzahl = a.id === "blauwal" || a.id === "walhai" ? 1 : a.id === "qualle" ? 6 : 2;
        for (let i = 0; i < anzahl; i++) {
          const x0 = 200 + r() * (T.WELT_B - 400);
          const y0 = a.zone === 0 ? 150 + r() * Math.min(300, bodenBei(x0) - 230) : a.zone === 1 ? 640 + r() * 400 : 1180 + r() * 380;
          s.tiere.push({ art: a.id, x: x0, y: a.id === "seestern" ? T.BODEN - 30 - r() * 40 : a.id === "delfin" ? 120 + r() * 120 : y0, y0, phase: r() * 6.28, tempo: a.id === "seestern" ? 0 : 20 + r() * 40, dir: r() < 0.5 ? -1 : 1, groesse: a.id === "blauwal" ? 3.4 : a.id === "walhai" ? 2.4 : a.id === "manta" ? 1.6 : 1, gesehen: false });
        }
      }
      // Seesterne liegen am Riff-Boden: Der Riffboden steigt links an
      for (const x of s.tiere) if (x.art === "seestern") { x.y = riffBoden(x.x) - 14; x.y0 = x.y; }
      // Perlen in Muscheln, Schatztruhen auf dem Grund, Luftblasen-Quellen
      s.perlenListe = [];
      for (let i = 0; i < 34; i++) { const x = 120 + r() * (T.WELT_B - 240), y = 200 + r() * (T.BODEN - 300); s.perlenListe.push({ x, y, weg: false, farbe: ["#ffffff", "#ffd6f0", "#d6f5ff", "#fff2b3"][Math.floor(r() * 4)] }); }
      s.truhen = [0.18, 0.55, 0.86].map((f) => { const x = f * T.WELT_B + (r() - 0.5) * 120; return { x, y: bodenBei(x) - 18, offen: false }; });
      // bunte Fischschwärme zur Deko
      s.schwaerme = [0, 1, 2, 3, 4].map((i) => ({ x: r() * T.WELT_B, y: i < 3 ? 150 + r() * 260 : 650 + r() * 300, dir: r() < 0.5 ? -1 : 1, farbe: ["#FFD166", "#5FDDBE", "#FF8FB1", "#9AD9FF", "#B7A8FF"][i], n: 9 + Math.floor(r() * 6) }));
      s.quellen = [0.12, 0.33, 0.5, 0.7, 0.9].map((f) => { const x = f * T.WELT_B; return { x, y: bodenBei(x) - 6, takt: r() * 2 }; });
      return s;
    },
    // ein Schritt; ein: { ziel: {x,y} in Weltkoordinaten oder null, richtung: {x,y} von Tasten }
    schritt(s, dt, ein) {
      if (s.vorbei) return;
      s.t += dt; s.wellen += dt;
      // Steuern: zum Finger hin schwimmen, oder mit Pfeiltasten
      let ax = 0, ay = 0;
      if (ein && ein.ziel) { const dx = ein.ziel.x - s.x, dy = ein.ziel.y - s.y, d = Math.hypot(dx, dy); if (d > 8) { ax = dx / d; ay = dy / d; } }
      else if (ein && ein.richtung) { ax = ein.richtung.x; ay = ein.richtung.y; const d = Math.hypot(ax, ay); if (d > 1) { ax /= d; ay /= d; } }
      const langsam = s.zapp > 0 ? 0.45 : 1;
      s.vx += (ax * T.TEMPO * langsam - s.vx) * Math.min(1, dt * 3.2);
      s.vy += (ay * T.TEMPO * langsam - s.vy) * Math.min(1, dt * 3.2);
      // ein bisschen Auftrieb, wenn man nichts tut
      if (!ax && !ay) s.vy -= 10 * dt;
      s.x = Math.max(30, Math.min(T.WELT_B - 30, s.x + s.vx * dt));
      s.y = Math.max(T.OBERFLAECHE, Math.min(T.BODEN - 26, s.y + s.vy * dt));
      if (Math.abs(s.vx) > 15) s.blick = s.vx > 0 ? 1 : -1;
      if (s.zapp > 0) s.zapp -= dt;
      // Luft: an der Oberfläche und in Blasen-Säulen wieder auffüllen
      const tief = T.zone(s.y) === 2;
      if (s.y <= T.OBERFLAECHE + 12) s.luft = Math.min(T.LUFT, s.luft + 30 * dt);
      else s.luft -= (T.LUFT_PRO_S + (tief ? T.LUFT_TIEF : 0)) * dt;
      for (const q of s.quellen) if (Math.abs(s.x - q.x) < 34 && s.y > q.y - 520 && s.y < q.y) s.luft = Math.min(T.LUFT, s.luft + 26 * dt);
      // Tiere bewegen
      for (const a of s.tiere) {
        if (!a.tempo) continue;
        a.phase += dt;
        a.x += a.dir * a.tempo * dt;
        if (a.x < 80 || a.x > T.WELT_B - 80) a.dir *= -1;
        a.y = a.y0 + Math.sin(a.phase * (a.art === "qualle" ? 0.9 : 1.6)) * (a.art === "qualle" ? 40 : a.art === "delfin" ? 30 : 14);
      }
      for (const sw of s.schwaerme || []) { sw.x += sw.dir * 45 * dt; if (sw.x < -100) sw.x = T.WELT_B + 80; if (sw.x > T.WELT_B + 100) sw.x = -80; }
      // Entdecken: nahe an ein Tier heranschwimmen
      for (const a of s.tiere) {
        const art = TIERE.find((x) => x.id === a.art);
        const nah = Math.hypot(a.x - s.x, a.y - s.y) < T.ENTDECKEN * (0.7 + a.groesse * 0.3);
        if (!nah) continue;
        if (a.art === "qualle" && s.zapp <= 0) { s.zapp = 1.2; s.luft = Math.max(0, s.luft - 8); s.meldung = { text: "Autsch, eine Qualle! Weg da!", bis: s.t + 1.6 }; }
        if (!a.gesehen) {
          a.gesehen = true;
          const neu = !s.entdeckt.has(a.art);
          if (neu) { s.entdeckt.add(a.art); s.neuEntdeckt.push(a.art); s.punkte += 100; s.meldung = { text: "Neu entdeckt: " + art.name + "!", fakt: art.fakt, bis: s.t + 5, neu: true, art: a.art }; }
          else s.punkte += 15;
          if (s.onEntdeckt) s.onEntdeckt(art, neu);
        }
      }
      // Perlen und Truhen
      for (const p of s.perlenListe) if (!p.weg && Math.hypot(p.x - s.x, p.y - s.y) < T.SAMMELN) { p.weg = true; s.perlen++; s.punkte += 10; }
      for (const tr of s.truhen) if (!tr.offen && Math.hypot(tr.x - s.x, tr.y - s.y) < 46) { tr.offen = true; s.schaetze++; s.punkte += 250; s.meldung = { text: "Schatztruhe! +250", bis: s.t + 2.2 }; }
      // Ende: Luft leer oder Zeit um
      if (s.luft <= 0) { s.luft = 0; s.vorbei = true; s.grund = "luft"; }
      else if (s.t >= T.ZEITLIMIT) { s.vorbei = true; s.grund = "zeit"; }
    },
  };
  // Höhe des Bodens: links ein flaches Riff, nach rechts wird es tiefer, mit Hügeln
  function bodenBei(x) {
    const f = x / T.WELT_B;
    const grund = f < 0.24 ? 440 : f < 0.4 ? 440 + ((f - 0.24) / 0.16) * (T.BODEN - 440) : T.BODEN;
    return Math.min(T.BODEN, grund + Math.sin(x / 90) * 12 + Math.sin(x / 37) * 5);
  }
  const riffBoden = bodenBei;
  T.bodenBei = bodenBei;

  // ---------- Zeichnen ----------
  const RIFF = ["#FF6F91", "#FFC75F", "#C34A9C", "#FF9671", "#9BDE7E", "#F9F871", "#4BBC8E"];
  function farbeWasser(y) {
    // hell türkis oben, tiefblau, fast schwarz unten
    const st = [[0, [118, 224, 236]], [500, [46, 158, 214]], [1000, [24, 78, 150]], [1400, [12, 30, 72]], [1700, [5, 10, 30]]];
    let i = 0; while (i < st.length - 2 && y > st[i + 1][0]) i++;
    const [y0, a] = st[i], [y1, b] = st[i + 1], f = Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
    return `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)},${Math.round(a[1] + (b[1] - a[1]) * f)},${Math.round(a[2] + (b[2] - a[2]) * f)})`;
  }
  function fisch(c, x, y, g, dir, farbe, t, art) {
    c.save(); c.translate(x, y); c.scale(dir * g, g);
    const w = Math.sin(t * 8) * 0.25;
    if (art === "clownfisch") {
      c.fillStyle = farbe; ell(c, 0, 0, 16, 9); c.beginPath(); c.moveTo(-13, 0); c.lineTo(-24, -8 + w * 8); c.lineTo(-24, 8 + w * 8); c.fill();
      c.fillStyle = "#fff"; c.fillRect(-4, -8, 4, 16); c.fillRect(6, -6, 3, 12); c.fillStyle = "#222"; kreis(c, 10, -2, 1.8);
    } else if (art === "kugelfisch") {
      c.fillStyle = farbe; kreis(c, 0, 0, 13); c.strokeStyle = "#b8942f"; c.lineWidth = 1.2;
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; c.beginPath(); c.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); c.lineTo(Math.cos(a) * 17, Math.sin(a) * 17); c.stroke(); }
      c.fillStyle = "#222"; kreis(c, 6, -3, 2);
    } else if (art === "laternenfisch") {
      c.fillStyle = "#2a3550"; ell(c, 0, 0, 14, 6); c.beginPath(); c.moveTo(-12, 0); c.lineTo(-20, -5); c.lineTo(-20, 5); c.fill();
      c.fillStyle = farbe; for (let i = -2; i <= 2; i++) { glow(c, i * 4, 3, 5, farbe); kreis(c, i * 4, 3, 1.4); }
      c.fillStyle = "#cfe"; kreis(c, 9, -1, 2);
    } else if (art === "anglerfisch") {
      c.fillStyle = farbe; ell(c, 0, 2, 20, 15); c.fillStyle = "#fff"; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(8 + i * 3, 6); c.lineTo(9.5 + i * 3, 11); c.lineTo(11 + i * 3, 6); c.fill(); }
      c.strokeStyle = "#6b4f8f"; c.lineWidth = 2; c.beginPath(); c.moveTo(6, -10); c.quadraticCurveTo(18, -30, 26, -16); c.stroke();
      glow(c, 26, -16, 18, "#fff7a8"); c.fillStyle = "#fff7a8"; kreis(c, 26, -16, 3.5); c.fillStyle = "#fff"; kreis(c, 8, -4, 3); c.fillStyle = "#222"; kreis(c, 9, -4, 1.5);
    } else {
      c.fillStyle = farbe; ell(c, 0, 0, 15, 7); c.beginPath(); c.moveTo(-12, 0); c.lineTo(-22, -7 + w * 6); c.lineTo(-22, 7 + w * 6); c.fill();
      c.fillStyle = "#222"; kreis(c, 9, -2, 1.6);
    }
    c.restore();
  }
  function tierZeichnen(c, a, t) {
    const art = TIERE.find((x) => x.id === a.art), g = a.groesse, d = a.dir;
    c.save(); c.translate(a.x, a.y);
    switch (a.art) {
      case "seestern": {
        c.rotate(Math.sin(a.phase) * 0.1); c.fillStyle = art.farbe; c.beginPath();
        for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 15, w = (i / 10) * 6.28 - 1.57; c.lineTo(Math.cos(w) * r, Math.sin(w) * r); }
        c.closePath(); c.fill(); c.fillStyle = "rgba(255,255,255,.6)"; for (let i = 0; i < 5; i++) { const w = (i / 5) * 6.28 - 1.57; kreis(c, Math.cos(w) * 8, Math.sin(w) * 8, 1.3); }
        break;
      }
      case "seepferdchen": {
        c.scale(d, 1); c.fillStyle = art.farbe; c.strokeStyle = art.farbe; c.lineWidth = 5; c.lineCap = "round";
        c.beginPath(); c.moveTo(0, -14); c.quadraticCurveTo(8, -2, 0, 8); c.quadraticCurveTo(-6, 16, 2, 18); c.stroke();
        ell(c, 4, -16, 7, 5); c.fillRect(8, -18, 9, 3); c.fillStyle = "#222"; kreis(c, 5, -17, 1.4); break;
      }
      case "schildkroete": {
        c.scale(d, 1); const fl = Math.sin(t * 3) * 0.4;
        c.fillStyle = "#8fd19e"; c.save(); c.rotate(fl); ell(c, 10, 12, 10, 4); c.restore(); c.save(); c.rotate(-fl); ell(c, 10, -12, 10, 4); c.restore();
        kreis(c, 26, 0, 7); c.fillStyle = art.farbe; ell(c, 0, 0, 22, 15); c.strokeStyle = "#3d8a55"; c.lineWidth = 1.5;
        for (const [x, y] of [[-8, -4], [4, -6], [-2, 6], [10, 3]]) { c.beginPath(); c.arc(x, y, 5, 0, 6.28); c.stroke(); }
        c.fillStyle = "#222"; kreis(c, 29, -2, 1.5); break;
      }
      case "delfin": {
        c.scale(d * 1.3, 1.3); c.fillStyle = art.farbe; c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(-4, -14, 22, -2); c.quadraticCurveTo(30, 0, 22, 3); c.quadraticCurveTo(0, 10, -26, 2); c.fill();
        c.beginPath(); c.moveTo(-2, -8); c.lineTo(-8, -17); c.lineTo(6, -9); c.fill(); c.beginPath(); c.moveTo(-24, 1); c.lineTo(-33, -7); c.lineTo(-31, 8); c.fill();
        c.fillStyle = "#dbe8f2"; c.beginPath(); c.moveTo(-14, 3); c.quadraticCurveTo(4, 8, 20, 2); c.quadraticCurveTo(4, 5, -14, 3); c.fill(); c.fillStyle = "#222"; kreis(c, 15, -3, 1.4); break;
      }
      case "oktopus": {
        c.fillStyle = art.farbe;
        for (let i = 0; i < 8; i++) { c.save(); c.translate(-12 + i * 3.5, 8); c.rotate(Math.sin(t * 3 + i) * 0.4); c.fillRect(-1.6, 0, 3.2, 16 + (i % 2) * 4); c.restore(); }
        ell(c, 0, -2, 14, 13); c.fillStyle = "#fff"; kreis(c, -5, -2, 3.5); kreis(c, 5, -2, 3.5); c.fillStyle = "#222"; kreis(c, -4.5, -1.5, 1.6); kreis(c, 5.5, -1.5, 1.6); break;
      }
      case "manta": {
        c.scale(d * g, g); const fl = Math.sin(t * 2.5) * 6; c.fillStyle = art.farbe;
        c.beginPath(); c.moveTo(16, 0); c.quadraticCurveTo(0, -30 - fl, -10, -34 - fl); c.quadraticCurveTo(-6, -10, -20, 0); c.quadraticCurveTo(-6, 10, -10, 34 + fl); c.quadraticCurveTo(0, 30 + fl, 16, 0); c.fill();
        c.strokeStyle = art.farbe; c.lineWidth = 2; c.beginPath(); c.moveTo(-18, 0); c.lineTo(-44, 3); c.stroke(); c.fillStyle = "#fff"; kreis(c, 12, -5, 1.5); kreis(c, 12, 5, 1.5); break;
      }
      case "walhai": case "blauwal": {
        c.scale(d * g, g); const wal = a.art === "blauwal";
        c.fillStyle = art.farbe; c.beginPath(); c.moveTo(-34, 0); c.quadraticCurveTo(-8, -16, 30, -8); c.quadraticCurveTo(38, 0, 30, 7); c.quadraticCurveTo(-8, 13, -34, 2); c.fill();
        c.beginPath(); c.moveTo(-32, 1); c.lineTo(-44, -10 + Math.sin(t * 2) * 3); c.lineTo(-42, 12 + Math.sin(t * 2) * 3); c.fill();
        if (wal) { c.fillStyle = "#c8d8ea"; c.beginPath(); c.moveTo(-10, 6); c.quadraticCurveTo(10, 11, 30, 5); c.lineTo(28, 7); c.quadraticCurveTo(8, 12, -10, 8); c.fill(); }
        else { c.fillStyle = "rgba(255,255,255,.75)"; for (let i = 0; i < 14; i++) kreis(c, -24 + (i % 7) * 8, -6 + Math.floor(i / 7) * 6, 1.3); c.beginPath(); c.fillStyle = art.farbe; c.moveTo(0, -10); c.lineTo(-6, -20); c.lineTo(8, -10); c.fill(); }
        c.fillStyle = "#222"; kreis(c, 24, -2, 1.2); break;
      }
      case "qualle": {
        glow(c, 0, 0, 26, "rgba(201,167,255,.5)");
        c.fillStyle = "rgba(201,167,255,.85)"; c.beginPath(); c.arc(0, 0, 14, Math.PI, 0); c.quadraticCurveTo(14, 6, 0, 4); c.quadraticCurveTo(-14, 6, -14, 0); c.fill();
        c.strokeStyle = "rgba(220,200,255,.8)"; c.lineWidth = 1.5;
        for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 5, 4); c.quadraticCurveTo(i * 5 + Math.sin(t * 3 + i) * 5, 16, i * 5, 28); c.stroke(); }
        break;
      }
      default: fisch(c, 0, 0, 1.1, d, art.farbe, t + a.phase, a.art);
    }
    c.restore();
  }
  // Figur: Hund mit Taucherbrille und Schnorchel, oder Taucherin
  function figurZeichnen(c, s, opt) {
    const f = opt.farben || {};
    c.save(); c.translate(s.x, s.y); c.scale(s.blick, 1);
    const kick = Math.sin(s.t * 9) * 0.5, wipp = Math.sin(s.t * 2) * 1.5;
    c.translate(0, wipp);
    if (opt.figur === "taucherin") {
      const haut = f.haut || "#f6c9a8", haar = f.haar || "#7a4a2a", anzug = f.anzug || "#ff5e9e";
      c.fillStyle = anzug; c.save(); c.translate(-18, 3); c.rotate(kick); c.fillRect(-14, -3, 16, 6); c.fillStyle = "#ffd166"; c.beginPath(); c.moveTo(-14, -6); c.lineTo(-26, -9); c.lineTo(-26, 9); c.lineTo(-14, 6); c.fill(); c.restore();
      c.fillStyle = anzug; c.save(); c.translate(-18, 6); c.rotate(-kick); c.fillRect(-14, -3, 16, 6); c.fillStyle = "#ffd166"; c.beginPath(); c.moveTo(-14, -6); c.lineTo(-26, -9); c.lineTo(-26, 9); c.lineTo(-14, 6); c.fill(); c.restore();
      c.fillStyle = "#9aa7b8"; ell(c, -4, -8, 13, 5); // Flasche
      c.fillStyle = anzug; ell(c, 0, 2, 20, 8); c.fillStyle = haut; c.fillRect(10, 4, 12, 4);
      c.fillStyle = haar; ell(c, 20, -4, 11, 10); c.beginPath(); c.moveTo(12, -6); c.quadraticCurveTo(-2, -12 + Math.sin(s.t * 3) * 3, -8, -4); c.lineTo(10, -2); c.fill();
      c.fillStyle = haut; kreis(c, 22, -2, 8.5);
    } else {
      const fell = f.fell || "#D4823F", dunkel = f.dunkel || "#9a5420", hell = f.hell || "#efb47a";
      c.fillStyle = dunkel; c.save(); c.translate(-14, 6); c.rotate(kick); c.fillRect(-12, -3, 14, 6); c.restore(); c.save(); c.translate(-10, 7); c.rotate(-kick); c.fillRect(-12, -3, 14, 6); c.restore();
      c.save(); c.translate(-20, -2); c.rotate(Math.sin(s.t * 6) * 0.4 - 0.4); c.fillStyle = fell; c.fillRect(-12, -2.5, 13, 5); c.restore();
      c.fillStyle = fell; ell(c, -2, 2, 19, 10); c.fillStyle = hell; ell(c, 0, 7, 13, 4);
      c.fillStyle = fell; c.save(); c.translate(10, 7); c.rotate(-kick); c.fillRect(-2, -3, 13, 6); c.restore();
      c.fillStyle = fell; ell(c, 21, -6, 11, 9.5); ell(c, 30, -2, 7, 5); c.fillStyle = "#2b1a12"; kreis(c, 36, -3.5, 2.4);
      c.fillStyle = dunkel; c.save(); c.translate(16, -12); c.rotate(0.5 + Math.sin(s.t * 3) * 0.15); ell(c, 0, 6, 4.5, 8); c.restore();
      if (f.halsband) { c.fillStyle = "#e4473f"; c.fillRect(9, -2, 4, 11); }
    }
    // Taucherbrille und Schnorchel
    const bx = opt.figur === "taucherin" ? 24 : 24, by = opt.figur === "taucherin" ? -4 : -9;
    c.fillStyle = "rgba(180,235,255,.65)"; c.strokeStyle = "#ff5e5e"; c.lineWidth = 2.2; c.beginPath(); c.ellipse(bx, by, 6.5, 5, 0, 0, 6.28); c.fill(); c.stroke();
    c.fillStyle = "#fff"; kreis(c, bx + 2, by - 1.5, 1.4); c.fillStyle = "#222"; kreis(c, bx + 1, by + 0.5, 1.6);
    c.strokeStyle = "#ffd166"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.moveTo(bx - 6, by + 3); c.lineTo(bx - 9, by - 14); c.stroke();
    c.restore();
    if (s.zapp > 0) { c.fillStyle = "rgba(255,240,120," + (0.4 + 0.4 * Math.sin(s.t * 30)) + ")"; kreis(c, s.x, s.y, 30); }
  }
  const kreis = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); };
  const ell = (c, x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.2832); c.fill(); };
  function glow(c, x, y, r, farbe) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, farbe); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); }

  function zeichne(c, s, opt, kam) {
    const W = T.BREITE, H = T.HOEHE, t = s.t;
    // Wasser: Farbverlauf je nach Tiefe
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, farbeWasser(kam.y)); g.addColorStop(1, farbeWasser(kam.y + H)); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save(); c.translate(-kam.x, -kam.y);
    // Himmel und Wellen über der Oberfläche
    if (kam.y < T.OBERFLAECHE + 10) {
      const hg = c.createLinearGradient(0, kam.y, 0, T.OBERFLAECHE); hg.addColorStop(0, "#8fd3ff"); hg.addColorStop(1, "#d8f3ff"); c.fillStyle = hg; c.fillRect(kam.x, kam.y, W, T.OBERFLAECHE - kam.y);
      c.fillStyle = "#fff"; for (let i = 0; i < 4; i++) { const wx = ((i * 700 + t * 12) % (T.WELT_B + 200)) - 100; ell(c, wx, 22, 34, 9); ell(c, wx + 22, 17, 22, 9); }
      c.fillStyle = "#4fc8e6"; c.beginPath(); c.moveTo(kam.x, T.OBERFLAECHE);
      for (let x = Math.floor(kam.x / 20) * 20; x <= kam.x + W + 20; x += 20) c.lineTo(x, T.OBERFLAECHE + Math.sin(x / 40 + t * 2) * 4);
      c.lineTo(kam.x + W, T.OBERFLAECHE + 30); c.lineTo(kam.x, T.OBERFLAECHE + 30); c.fill();
    }
    // Lichtstrahlen von oben
    if (kam.y < 700) {
      c.save(); c.globalAlpha = 0.13 * (1 - kam.y / 700);
      for (let i = 0; i < 7; i++) { const x = Math.floor(kam.x / 180) * 180 + i * 180 + Math.sin(t * 0.5 + i) * 30; c.fillStyle = "#fffbe0"; c.beginPath(); c.moveTo(x, T.OBERFLAECHE); c.lineTo(x + 50, T.OBERFLAECHE); c.lineTo(x + 170, 760); c.lineTo(x + 60, 760); c.fill(); }
      c.restore();
    }
    // Felsen im Hintergrund (Parallaxe)
    c.fillStyle = "rgba(10,40,80,.18)";
    for (let i = -1; i < 6; i++) { const x = Math.floor(kam.x * 0.6 / 260) * 260 + i * 260 + kam.x * 0.4; c.beginPath(); c.moveTo(x, T.BODEN); c.quadraticCurveTo(x + 60, T.BODEN - 360 - (i % 3) * 90, x + 140, T.BODEN); c.fill(); }
    // Boden mit Sand
    c.fillStyle = "#e9d6a0"; c.beginPath(); c.moveTo(kam.x - 10, T.WELT_H);
    for (let x = Math.floor(kam.x / 12) * 12 - 12; x <= kam.x + W + 24; x += 12) c.lineTo(x, bodenBei(x));
    c.lineTo(kam.x + W + 24, T.WELT_H); c.fill();
    // Korallen, Seegras und Anemonen am Riff
    for (let x = Math.floor(kam.x / 34) * 34; x < kam.x + W + 46; x += 34) {
      const b = bodenBei(x), h = (Math.sin(x * 12.9898) * 43758.5453) % 1, z = Math.abs(h);
      if (b > kam.y + H + 80 || b < kam.y - 40) continue;
      if (b < 900) {
        const farbe = RIFF[Math.floor(z * RIFF.length)];
        if (z > 0.85) { c.fillStyle = "#7d6f86"; ell(c, x, b - 4, 22, 12); c.fillStyle = farbe; for (let k = 0; k < 7; k++) { c.save(); c.translate(x - 12 + k * 4, b - 12); c.rotate(Math.sin(t * 2 + k) * 0.3); c.fillRect(-1.5, -14, 3, 14); kreis(c, 0, -14, 2.5); c.restore(); } }
        else if (z < 0.33) { c.strokeStyle = farbe; c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.moveTo(x, b); c.lineTo(x, b - 34 - z * 30); c.moveTo(x, b - 20); c.lineTo(x - 12, b - 38); c.moveTo(x, b - 26); c.lineTo(x + 13, b - 44); c.stroke(); }
        else if (z < 0.6) { c.fillStyle = farbe; ell(c, x, b - 10, 20, 14); c.fillStyle = "rgba(255,255,255,.3)"; ell(c, x - 5, b - 14, 6, 4); }
        else { c.strokeStyle = "#3fae6a"; c.lineWidth = 4; for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(x + k * 6, b); c.quadraticCurveTo(x + k * 6 + Math.sin(t * 1.6 + x + k) * 12, b - 40, x + k * 6 + Math.sin(t * 1.6 + x + k) * 8, b - 70 - k * 8); c.stroke(); } }
      } else if (z < 0.25) { c.strokeStyle = "rgba(90,140,120,.7)"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, b); c.quadraticCurveTo(x + Math.sin(t + x) * 10, b - 30, x + 4, b - 55); c.stroke(); }
    }
    // Luftblasen-Quellen
    for (const q of s.quellen) {
      c.fillStyle = "rgba(255,255,255,.55)";
      for (let i = 0; i < 9; i++) { const yy = q.y - (((t * 90 + i * 60 + q.takt * 100) % 520)); kreis(c, q.x + Math.sin(t * 3 + i) * 7, yy, 3 + (i % 3)); }
      c.fillStyle = "#8a7d6b"; ell(c, q.x, q.y + 4, 14, 6);
    }
    // Truhen
    for (const tr of s.truhen) {
      c.save(); c.translate(tr.x, tr.y);
      c.fillStyle = "#8b5a2b"; c.fillRect(-20, -6, 40, 22); c.fillStyle = "#c9a227"; c.fillRect(-20, -6, 40, 3); c.fillRect(-3, -2, 6, 8);
      if (tr.offen) { c.fillStyle = "#6b4520"; c.fillRect(-20, -22, 40, 10); glow(c, 0, -6, 34, "rgba(255,230,120,.9)"); }
      else { c.fillStyle = "#a0692f"; c.beginPath(); c.moveTo(-20, -6); c.quadraticCurveTo(0, -22, 20, -6); c.fill(); glow(c, 0, -4, 20 + Math.sin(t * 3) * 4, "rgba(255,220,120,.35)"); }
      c.restore();
    }
    // Perlen
    for (const p of s.perlenListe) if (!p.weg && p.x > kam.x - 20 && p.x < kam.x + W + 20 && p.y > kam.y - 20 && p.y < kam.y + H + 20) {
      glow(c, p.x, p.y, 12, "rgba(255,255,255,.45)"); c.fillStyle = p.farbe; kreis(c, p.x, p.y, 5); c.fillStyle = "#fff"; kreis(c, p.x - 1.5, p.y - 1.5, 1.6);
    }
    // Fischschwärme
    for (const sw of s.schwaerme || []) for (let i = 0; i < sw.n; i++) {
      const fx = sw.x + ((i * 37) % 90) - 45 + Math.sin(t * 2 + i) * 6, fy = sw.y + ((i * 53) % 60) - 30 + Math.cos(t * 2.4 + i) * 5;
      if (fx < kam.x - 20 || fx > kam.x + W + 20 || fy < kam.y - 20 || fy > kam.y + H + 20) continue;
      c.fillStyle = sw.farbe; c.beginPath(); c.moveTo(fx + sw.dir * 7, fy); c.lineTo(fx - sw.dir * 4, fy - 3.5); c.lineTo(fx - sw.dir * 4, fy + 3.5); c.fill();
      c.beginPath(); c.moveTo(fx - sw.dir * 3, fy); c.lineTo(fx - sw.dir * 8, fy - 3); c.lineTo(fx - sw.dir * 8, fy + 3); c.fill();
    }
    // Tiere
    for (const a of s.tiere) if (a.x > kam.x - 160 && a.x < kam.x + W + 160 && a.y > kam.y - 100 && a.y < kam.y + H + 100) {
      tierZeichnen(c, a, t);
      if (!s.entdeckt.has(a.art) && a.art !== "qualle") { c.fillStyle = "#ffd166"; c.font = "800 15px Sora, system-ui, sans-serif"; c.textAlign = "center"; c.fillText("?", a.x, a.y - 24 * a.groesse - 6 + Math.sin(t * 4) * 2); }
    }
    // Blasen der Figur
    for (const b of s.blasen) { c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 1.2; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 6.28); c.stroke(); }
    figurZeichnen(c, s, opt);
    c.restore();
    // Tiefsee: dunkel, nur die Lampe leuchtet
    const tiefe = Math.max(0, Math.min(1, (s.y - 950) / 450));
    if (tiefe > 0) {
      const sx = s.x - kam.x, sy = s.y - kam.y, lg = c.createRadialGradient(sx + s.blick * 40, sy, 30, sx + s.blick * 40, sy, 230);
      lg.addColorStop(0, "rgba(0,0,10,0)"); lg.addColorStop(1, `rgba(0,0,12,${0.82 * tiefe})`); c.fillStyle = lg; c.fillRect(0, 0, W, H);
      // leuchtende Tiere über der Dunkelheit noch einmal heller
      for (const a of s.tiere) if ((a.art === "laternenfisch" || a.art === "anglerfisch" || a.art === "qualle") && a.x > kam.x - 60 && a.x < kam.x + W + 60 && a.y > kam.y - 60 && a.y < kam.y + H + 60) glow(c, a.x - kam.x + (a.art === "anglerfisch" ? a.dir * 26 : 0), a.y - kam.y - (a.art === "anglerfisch" ? 16 : 0), 22, "rgba(180,255,250,.35)");
    }
    // Anzeige: Luft und Zeit
    c.fillStyle = "rgba(10,25,60,.55)"; rund(c, 12, 12, 170, 26, 13); c.fill();
    const lf = s.luft / T.LUFT; c.fillStyle = lf > 0.35 ? "#6EF0C8" : lf > 0.15 ? "#FFD166" : "#FF6B8A"; rund(c, 58, 18, 118 * lf, 14, 7); c.fill();
    c.fillStyle = "#fff"; c.font = "700 13px Sora, system-ui, sans-serif"; c.textAlign = "left"; c.fillText("Luft", 20, 30);
    const rest = Math.max(0, T.ZEITLIMIT - s.t); c.textAlign = "right"; c.fillStyle = "rgba(10,25,60,.55)"; rund(c, W - 92, 12, 80, 26, 13); c.fill();
    c.fillStyle = "#fff"; c.fillText(Math.floor(rest / 60) + ":" + String(Math.floor(rest % 60)).padStart(2, "0"), W - 22, 30);
    c.textAlign = "center";
    if (lf < 0.25 && Math.sin(t * 8) > 0) { c.fillStyle = "#FFD166"; c.font = "800 16px Sora, system-ui, sans-serif"; c.fillText("Luft holen: nach oben oder in die Blasen!", W / 2, 60); }
    // Meldung (Entdeckung mit Fakt)
    if (s.meldung && s.t < s.meldung.bis) {
      const m = s.meldung, hoch = m.fakt ? 74 : 34, y = H - hoch - 12;
      c.fillStyle = m.neu ? "rgba(255,255,255,.94)" : "rgba(10,25,60,.75)"; rund(c, 20, y, W - 40, hoch, 14); c.fill();
      c.fillStyle = m.neu ? "#1f5f8b" : "#fff"; c.font = "800 16px Sora, system-ui, sans-serif"; c.fillText(m.text, W / 2, y + 22);
      if (m.fakt) { c.fillStyle = "#2a2540"; c.font = "500 13px system-ui, sans-serif"; zeilen(c, m.fakt, W / 2, y + 42, W - 80, 16); }
    }
  }
  function rund(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function zeilen(c, text, x, y, breite, abstand) {
    const w = text.split(" "); let z = "", n = 0;
    for (const x0 of w) { const p = z ? z + " " + x0 : x0; if (c.measureText(p).width > breite && z) { c.fillText(z, x, y + n * abstand); z = x0; n++; } else z = p; }
    if (z) c.fillText(z, x, y + n * abstand);
  }

  // ---------- Start und Steuerung ----------
  function starte(box, opt) {
    opt = opt || {};
    const dpr = Math.min(2, root.devicePixelRatio || 1);
    const s = T.neu(opt.seed || Date.now(), opt.entdeckt);
    s.onEntdeckt = opt.onEntdeckt;
    let laeuft = true, pausiert = false, letzte = 0, rafId = 0, blasenTakt = 0;
    const kam = { x: 0, y: 0 };
    const ein = { ziel: null, richtung: { x: 0, y: 0 } }, tasten = {};
    let finger = null; // Bildschirm-Position des Fingers (0..BREITE, 0..HOEHE)
    const canvas = box.querySelector("canvas.spielfeld"), c = canvas.getContext("2d");
    let massstab = 1;
    function groesse() {
      const hoch = Math.max(260, (root.innerHeight || 800) - 230);
      const breite = Math.floor(Math.min(box.clientWidth || 640, 900, (hoch * T.BREITE) / T.HOEHE));
      canvas.width = Math.round(breite * dpr); canvas.height = Math.round(breite * (T.HOEHE / T.BREITE) * dpr);
      canvas.style.width = breite + "px"; canvas.style.height = breite * (T.HOEHE / T.BREITE) + "px";
      massstab = breite / T.BREITE; const k = massstab * dpr; c.setTransform(k, 0, 0, k, 0, 0);
    }
    function kamera() {
      kam.x = Math.max(0, Math.min(T.WELT_B - T.BREITE, s.x - T.BREITE / 2));
      kam.y = Math.max(0, Math.min(T.WELT_H - T.HOEHE, s.y - T.HOEHE / 2));
    }
    function zeichnen() { kamera(); zeichne(c, s, opt, kam); if (opt.onPunkte) opt.onPunkte(s); }
    function ende() {
      if (!laeuft) return; laeuft = false; cancelAnimationFrame(rafId); aufraeumen();
      if (opt.onEnde) opt.onEnde({ punkte: s.punkte, perlen: s.perlen, schaetze: s.schaetze, neu: s.neuEntdeckt.slice(), grund: s.grund || "abbruch", entdeckt: [...s.entdeckt] });
    }
    function schritt(ms) {
      if (!laeuft || pausiert) return;
      kamera();
      ein.ziel = finger ? { x: kam.x + finger.x, y: kam.y + finger.y } : null;
      ein.richtung = { x: (tasten.ArrowRight ? 1 : 0) - (tasten.ArrowLeft ? 1 : 0), y: (tasten.ArrowDown ? 1 : 0) - (tasten.ArrowUp ? 1 : 0) };
      const n = Math.max(1, Math.round(ms / 16.67));
      for (let i = 0; i < n && !s.vorbei; i++) T.schritt(s, ms / n / 1000, ein);
      // Blasen der Figur
      blasenTakt += ms; if (blasenTakt > 380 && s.y > T.OBERFLAECHE + 20) { blasenTakt = 0; s.blasen.push({ x: s.x + s.blick * 16, y: s.y - 20, r: 2 + Math.random() * 3 }); }
      for (const b of s.blasen) { b.y -= 40 * ms / 1000; b.x += Math.sin(b.y / 10) * 0.3; }
      s.blasen = s.blasen.filter((b) => b.y > T.OBERFLAECHE && b.y > s.y - 200);
      zeichnen();
      if (s.vorbei) ende();
    }
    function loop(ts) {
      if (!laeuft) return;
      const ms = letzte ? Math.min(50, ts - letzte) : 16; letzte = ts;
      schritt(ms);
      if (laeuft) rafId = requestAnimationFrame(loop);
    }
    const weg = [];
    const an = (el, ev, fn, o) => { if (!el) return; el.addEventListener(ev, fn, o); weg.push(() => el.removeEventListener(ev, fn, o)); };
    // Finger auf dem Spielfeld: Die Figur schwimmt dorthin
    const pos = (cx, cy) => { const r = canvas.getBoundingClientRect(); finger = { x: ((cx - r.left) / r.width) * T.BREITE, y: ((cy - r.top) / r.height) * T.HOEHE }; };
    const tAn = (e) => { if (e.cancelable) e.preventDefault(); const p = e.touches[0]; if (p) pos(p.clientX, p.clientY); };
    const tAus = (e) => { if (e.cancelable) e.preventDefault(); if (!e.touches.length) finger = null; };
    an(canvas, "touchstart", tAn, { passive: false }); an(canvas, "touchmove", tAn, { passive: false }); an(canvas, "touchend", tAus, { passive: false }); an(canvas, "touchcancel", tAus);
    let maus = false;
    an(canvas, "mousedown", (e) => { maus = true; pos(e.clientX, e.clientY); });
    an(canvas, "mousemove", (e) => { if (maus) pos(e.clientX, e.clientY); });
    an(root.document, "mouseup", () => { maus = false; finger = null; });
    an(root.document, "keydown", (e) => { if (e.key.indexOf("Arrow") === 0) { e.preventDefault(); tasten[e.key] = true; } });
    an(root.document, "keyup", (e) => { tasten[e.key] = false; });
    an(root.document, "visibilitychange", () => { if (root.document.visibilityState === "hidden") { pausiert = true; finger = null; } });
    an(root, "resize", () => { groesse(); zeichnen(); });
    function aufraeumen() { weg.forEach((f) => f()); weg.length = 0; }
    groesse(); zeichnen();
    if (!opt.manuell) rafId = requestAnimationFrame(loop);
    return {
      stopp() { laeuft = false; cancelAnimationFrame(rafId); aufraeumen(); },
      pause(x) { pausiert = !!x; letzte = 0; },
      get pausiert() { return pausiert; },
      schritt, zustand: () => s, ende, eingabe: ein,
      fingerAuf(x, y) { finger = x == null ? null : { x, y }; },
    };
  }

  // Kleines Bild eines Tiers fürs Album (nur im Browser)
  function bild(id, breite, hoehe) {
    breite = breite || 120; hoehe = hoehe || 80;
    if (!root.document) return "";
    const cv = root.document.createElement("canvas"), k = 2; cv.width = breite * k; cv.height = hoehe * k;
    const c = cv.getContext("2d"); if (!c) return "";
    c.scale(k, k);
    const art = TIERE.find((x) => x.id === id) || TIERE[0];
    const g = c.createLinearGradient(0, 0, 0, hoehe); g.addColorStop(0, farbeWasser(art.zone * 600 + 200)); g.addColorStop(1, farbeWasser(art.zone * 600 + 500)); c.fillStyle = g; c.fillRect(0, 0, breite, hoehe);
    const gross = { blauwal: 0.9, walhai: 1.1, manta: 0.9 }[id] || 1.5;
    tierZeichnen(c, { art: id, x: breite / 2, y: hoehe / 2 + (id === "qualle" ? -8 : 0), dir: 1, phase: 1, groesse: gross, tempo: 1 }, 1);
    return cv.toDataURL("image/png");
  }

  root.LN_TAUCHEN = { T, TIERE, starte, zufall, bodenBei, bild };
  if (typeof module !== "undefined" && module.exports) module.exports = root.LN_TAUCHEN;
})(typeof window !== "undefined" ? window : globalThis);
