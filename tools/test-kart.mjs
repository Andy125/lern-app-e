// Turbo Kart: Strecken, Physik, Missionen, Zahlentor und Spielstand. Ein Autopilot fährt jedes der 44 Level:
// Schafft er es, ist es auch für ein Kind machbar. In lern-app-em und lern-app-e gleich.
// Aufruf: node tools/test-kart.mjs
import fs from "node:fs";
import vm from "node:vm";
const ctx = { console, Math, Date, JSON, Object, Array, String, Number, Float32Array, isFinite, Infinity };
ctx.window = ctx; vm.createContext(ctx);
for (const f of ["kart-strecken.js", "kart.js"]) vm.runInContext(fs.readFileSync(new URL("../public/" + f, import.meta.url), "utf8"), ctx, { filename: f });
const K = ctx.LN_KART, { KART, LEVEL, STRECKEN } = K, DT = 1 / 60;
let n = 0, fehler = 0;
const ok = (bed, text) => { n++; if (!bed) { fehler++; console.log("FEHLER:", text); } };
const winkel = (d) => { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

// ---------- Strecken ----------
ok(LEVEL.length === 44 && Object.keys(STRECKEN).length === 20, "44 Level auf zwanzig Strecken");
ok(Object.keys(STRECKEN).every((id) => LEVEL.filter((l) => l.strecke === id).length >= 2), "jede Strecke kommt mindestens zweimal vor, immer anders");
ok(new Set(LEVEL.map((l) => l.id)).size === 44 && new Set(LEVEL.map((l) => l.name)).size === 44, "Kennungen und Namen sind eindeutig");
for (const id of Object.keys(STRECKEN)) for (const sp of [false, true]) {
  const S = KART.baue(id, sp), P = S.pts, N = S.N, D = STRECKEN[id], wo = id + (sp ? " gespiegelt" : "");
  const st = P.map((p, i) => Math.hypot(P[(i + 1) % N].x - p.x, P[(i + 1) % N].y - p.y));
  ok(Math.max(...st) - Math.min(...st) < 0.6, `${wo}: gleich lange Stücke`);
  ok(P.every((p) => Math.min(p.x, p.y, S.welt - p.x, S.welt - p.y) > D.halb + 15), `${wo}: liegt ganz in der Welt`);
  let eng = Infinity; for (let i = 0; i < N; i += 2) for (let j = i + 60; j < N; j += 2) if (N - (j - i) > 60) eng = Math.min(eng, Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y));
  if (!D.kreuzung) ok(eng > 2 * D.halb + 24, `${wo}: berührt sich nirgends selbst (${eng.toFixed(0)})`); else ok(eng < 20, `${wo}: kreuzt sich`);
  let radius = Infinity; for (let i = 0; i < N; i++) radius = Math.min(radius, 48 / Math.max(1e-6, Math.abs(winkel(P[(i + 8) % N].w - P[i].w))));
  ok(radius > 55, `${wo}: keine zu enge Kurve (Radius ${radius.toFixed(0)})`);
  for (const r of S.rampen) { ok(Math.abs(winkel(P[(r.i + r.loch) % N].w - P[r.i].w)) < 0.75, `${wo}: nach der Rampe geht es fast gerade weiter (${(r.i / N).toFixed(2)}: ${winkel(P[(r.i + r.loch) % N].w - P[r.i].w).toFixed(2)})`); for (const t of S.tor) { const e = (t - r.i + N) % N; ok(e > r.loch + 20 && N - e > 20, `${wo}: kein Zahlentor an einer Rampe`); } }
  ok(S.tor.length === 2 && S.tor.every((t) => Math.abs(winkel(P[(t + 12) % N].w - P[(t - 12 + N) % N].w)) < 0.6), `${wo}: Zahlentore stehen auf geraden Stücken`);
  ok(S.reihen.length >= 4, `${wo}: genug Sammelreihen`);
}

// ---------- Autopilot fährt alle Level ----------
function pilot(s, geuebt, r, q) {
  const f = s.spieler; if (!geuebt && Math.floor(s.t * 1.5) !== f.merk) { f.merk = Math.floor(s.t * 1.5); f.bahn2 = (r() * 2 - 1) * 0.6; }
  f.bahn = geuebt ? 0 : f.bahn2 || 0;
  if (s.art === "slalom") { const g = s.tore.find((x) => x.ok === null); if (g && g.fs - f.fs < 60) f.bahn = g.q / s.S.halb[g.i]; } // zielt auf das nächste Fahnentor
  const l = KART.lenkNach(f, KART.zielPunkt(s, f, (geuebt ? 9 : 13) + Math.floor(f.v / 45)));
  q.push(Math.abs(l) > (geuebt ? 0.18 : 0.3) ? Math.sign(l) : 0);
  return { richtung: q.length > (geuebt ? 5 : 10) ? q.shift() : 0, item: !!f.item && r() < 0.02 };
}
function fahre(level, seed, geuebt, opt) {
  const s = KART.neu(seed, Object.assign({ level }, opt)), r = K.zufall(seed * 7 + 1), q = []; let gras = 0, i = 0;
  while (!s.vorbei && i++ < 30000) { if (s.frage && s.frage.phase === "frage") KART.antworte(s, r() < 0.7 ? s.frage.richtig : 0, r() * 4, 2); KART.schritt(s, DT, pilot(s, geuebt, r, q)); if (s.spieler.gras > 0) gras += DT; }
  s.grasZeit = gras; return s;
}
for (const L of LEVEL) {
  let kind = 0;
  for (let seed = 1; seed <= 4; seed++) {
    const g = fahre(L.nr, seed, true), k = fahre(L.nr, seed, false);
    ok(g.vorbei && (g.grund === "ziel" || g.grund === "gefangen" || (g.grund === "eis" && seed > 1)), `${L.id} Seed ${seed}: geübt ans Ziel (${g.grund})`);
    ok(g.grasZeit < g.t * 0.14, `${L.id} Seed ${seed}: geübt kaum im Gras (${g.grasZeit.toFixed(1)} s)`);
    ok(k.vorbei && k.t < 170, `${L.id} Seed ${seed}: auch ungeübt fertig (${k.t.toFixed(0)} s)`);
    ok(g.punkte > 0 && g.sterne >= 0 && g.sterne <= 3 && isFinite(g.punkte), `${L.id} Seed ${seed}: Punkte und Sterne`);
    if (L.art === "rennen") ok(g.fahrer.every((f) => f.fs > 2 * g.S.N), `${L.id} Seed ${seed}: alle Gegner kommen gut voran`);
    kind += k.sterne;
    if (seed === 1) ok(g.sterne >= 1, `${L.id}: mit Übung gibt es Sterne (${g.sterne})`);
  }
  if (L.nr < 4) ok(kind >= 3, `${L.id}: am Anfang gibt es auch ungeübt Sterne (${kind} in vier Fahrten)`);
}

// ---------- Physik ----------
const neu = (level, opt) => { const s = KART.neu(5, Object.assign({ level }, opt)); s.t = 0; return s; };
const setze = (s, i, q) => { const o = KART.ort(s.S, i, q || 0); Object.assign(s.spieler, { x: o.x, y: o.y, w: o.w, vw: o.w, idx: (i + s.S.N) % s.S.N, fs: i, q: q || 0 }); };
{
  const c = KART.neu(2, { level: 0 }), x0 = c.spieler.x; for (let i = 0; i < 120; i++) KART.schritt(c, DT, { richtung: 1 });
  ok(c.spieler.x === x0 && c.t < 0, "während des Countdowns steht alles");
  const a = neu(0), b = neu(0); setze(a, 100, 85); setze(b, 100, 0); a.spieler.v = b.spieler.v = 240; for (let i = 0; i < 25; i++) { KART.schritt(a, DT, {}); KART.schritt(b, DT, {}); }
  ok(a.spieler.v < b.spieler.v * 0.85, "auf der Wiese wird man langsam");
  const w = neu(0), vor = w.spieler.fs, weit = w.S.pts[(w.spieler.idx + 250) % w.S.N]; w.spieler.x = weit.x; w.spieler.y = weit.y; KART.schritt(w, DT, {}); ok(w.spieler.fs - vor < 45, "Abkürzen quer über die Wiese zählt nicht");
  const d = neu(0); setze(d, 180); d.spieler.v = 230; for (let i = 0; i < 66; i++) KART.schritt(d, DT, { richtung: i % 6 < 4 ? 1 : 0 }); ok(d.spieler.drift > 0.4, `durch die Kurve gelenkt, auch mit Tippen: Funken (${d.spieler.drift.toFixed(2)})`); for (let i = 0; i < 16; i++) KART.schritt(d, DT, { richtung: 0 }); ok(d.spieler.turbo > 0.3, "losgelassen: Funken-Turbo");
  const h = neu(0); h.spieler.w += 1; h.spieler.vw = h.spieler.w; for (let i = 0; i < 90; i++) KART.schritt(h, DT, {}); ok(Math.abs(winkel(h.spieler.w - h.S.pts[h.spieler.idx].w)) < 0.5, "Lenkhilfe dreht in Fahrtrichtung");
  const r = neu(1), ra = r.S.rampen[0]; setze(r, ra.i - 4, ra.q); r.spieler.v = 235; let hoch = 0, nass = false; for (let i = 0; i < 70; i++) { KART.schritt(r, DT, {}); hoch = Math.max(hoch, r.spieler.h); if (r.spieler.nass > 0) nass = true; } ok(hoch > 10 && !nass, `Rampe: mit Schwung über den Graben (${hoch.toFixed(0)} hoch)`);
  const mo = neu(LEVEL.findIndex((l) => l.strecke === "mond")), rm = mo.S.rampen[0]; setze(mo, rm.i - 4, rm.q); mo.spieler.v = 235; let luft = 0; for (let i = 0; i < 160; i++) { KART.schritt(mo, DT, {}); if (mo.spieler.h > 0) luft += DT; } ok(luft > 1.2, `auf dem Mond fliegt man lange (${luft.toFixed(1)} s)`);
  const p = neu(0); p.pfuetzen.push({ x: p.spieler.x + Math.cos(p.spieler.w) * 5, y: p.spieler.y + Math.sin(p.spieler.w) * 5, t: 0, von: p.fahrer[0] }); p.spieler.schild = 5; for (let i = 0; i < 8; i++) KART.schritt(p, DT, {}); ok(p.spieler.schleudern <= 0 && p.spieler.schild <= 0, "die Seifenblase fängt einen Treffer ab");
  for (const item of Object.keys(K.ITEMS)) { const s = neu(0); s.spieler.item = item; KART.schritt(s, DT, { item: true }); ok(s.spieler.item === null, `Item ${item} wird benutzt`); }
  const v = neu(4); v.spieler.immun = 0; for (let k = 0; k < 3; k++) { v.dachs.immun = 0; v.spieler.x = v.dachs.x; v.spieler.y = v.dachs.y + 10; KART.schritt(v, DT, {}); } ok(v.gefangen === 3 && v.grund === "gefangen" && v.sterne === 3, "Dachs dreimal erwischt: drei Sterne");
}

{
  const nr = (art) => LEVEL.findIndex((l) => l.art === art);
  const e = neu(nr("eis")); ok(e.kugeln === 5 && e.hind.length > e.S.hind.length, "Eis-Lieferung: fünf Kugeln und mehr Gewimmel als sonst");
  e.spieler.immun = 0; KART.treffer(e, e.spieler, "Rumms!"); ok(e.kugeln === 4, "ein Rumms kostet eine Kugel"); e.spieler.immun = 0; e.spieler.schild = 5; KART.treffer(e, e.spieler, "Rumms!"); ok(e.kugeln === 4, "die Seifenblase schützt das Eis");
  for (let i = 0; i < 4; i++) { e.spieler.immun = 0; e.spieler.schild = 0; KART.treffer(e, e.spieler, "Rumms!"); } KART.schritt(e, DT, {}); ok(e.kugeln === 0 && e.grund === "eis" && e.sterne === 0, "ohne Kugeln ist die Lieferung vorbei");
  for (const L of LEVEL.filter((l) => l.art === "slalom")) { const s = neu(L.nr); ok(s.tore.length >= 16 && s.tore.every((g) => Math.abs(g.q) + g.b < s.S.halb[g.i] + 12), `${L.id}: genug Tore, alle auf der Straße (${s.tore.length})`); const g = s.tore[0]; setze(s, g.i - 6, g.q); s.spieler.v = 200; for (let i = 0; i < 20; i++) KART.schritt(s, DT, {}); ok(g.ok === true && s.getroffen === 1 && s.spieler.turbo > 0, `${L.id}: Tor getroffen gibt einen Schubs`); const h = s.tore[1]; setze(s, h.i - 6, -h.q); for (let i = 0; i < 20; i++) KART.schritt(s, DT, {}); ok(h.ok === false && s.getroffen === 1, `${L.id}: daneben zählt nicht, kostet aber nichts`); }
  const w = neu(LEVEL.findIndex((l) => l.strecke === "wolken")), fe = w.S.hind.find((h) => h.typ === "feder"); setze(w, fe.a - 6, fe.seite * w.S.halb[fe.a]); w.spieler.v = 200; let hoch = 0; for (let i = 0; i < 60; i++) { KART.schritt(w, DT, {}); hoch = Math.max(hoch, w.spieler.h); } ok(hoch > 15, `Trampolin wirft hoch (${hoch.toFixed(0)})`);
}

// ---------- Zahlentor ----------
const bilder = Array.from({ length: 100 }, (_, i) => "Bild" + (i + 1));
const quelle = (tor, zahlen) => { const st = K.standLesen({ tor, zahlen }); return K.fragenQuelle(st, { bilder }); };
for (const L of LEVEL) for (const an of [1, 2]) {
  const s = KART.neu(3, { level: L.nr, tor: an, frage: quelle({ an, bis: 20 }) }), jeRunde = Array.from({ length: s.runden }, (_, r) => s.torListe.filter((t) => Math.floor(t / s.S.N) === r).length);
  ok(jeRunde.every((x) => x <= an && x >= 1), `${L.id}: höchstens ${an} Frage(n) pro Runde (${jeRunde})`);
}
ok(KART.neu(3, { level: 0 }).torListe.length === 0, "ausgeschaltet: keine Frage");
{
  const frage = (sek, richtig) => {
    const s = neu(0, { tor: 1, frage: quelle({ an: 1, bis: 20 }) }); setze(s, s.torListe[0] - 20); s.spieler.v = 200; let i = 0; while (!(s.frage && s.frage.phase === "frage") && i++ < 200) KART.schritt(s, DT, {});
    const orte = s.fahrer.map((f) => f.x + "," + f.y).join(), t = s.t; for (let k = 0; k < 60; k++) KART.schritt(s, DT, { richtung: 1 });
    ok(s.fahrer.map((f) => f.x + "," + f.y).join() === orte && s.t === t, "während der Frage stehen alle Karts und die Uhr");
    KART.antworte(s, richtig ? s.frage.richtig : (s.frage.richtig + 1) % 4, sek, 2); for (let k = 0; k < 200 && s.frage; k++) KART.schritt(s, DT, {}); return s;
  };
  ok(frage(1.9, true).spieler.blitz > 1.8, "1,9 Sekunden: Blitz-Turbo"); ok(frage(0.9, true).spieler.blitz > 2.6, "0,9 Sekunden: Turbo hält länger");
  ok(frage(2.1, true).spieler.blitz <= 0, "2,1 Sekunden: richtig, aber kein Turbo"); const f = frage(0.5, false); ok(f.spieler.blitz <= 0 && f.spieler.v > 150, "falsch: kein Turbo, aber auch keine Strafe");
  const q = quelle({ an: 1, bis: 10 }), r = K.zufall(4), gesehen = new Set(); let letzte = 0;
  for (let i = 0; i < 300; i++) { const x = q(r); gesehen.add(x.id); ok(x.id >= 1 && x.id <= 10 && x.id !== letzte && x.optionen.length === 4 && new Set(x.optionen).size === 4 && (x.frage === String(x.id) ? x.optionen[x.richtig] === "Bild" + x.id : x.frage === "Bild" + x.id && x.optionen[x.richtig] === String(x.id)), "Frage passt zu Zahl und Bild"); letzte = x.id; }
  ok(gesehen.size === 10, "alle Zahlen im gewählten Bereich kommen dran");
  for (const art of ["einmaleins", "minus"]) for (let i = 0; i < 500; i++) { const x = K.rechenFrage(art, r), [a, op, b] = x.frage.split(" "), e = op === "·" ? a * b : op === ":" ? a / b : a - b; ok(Number(x.optionen[x.richtig]) === e && new Set(x.optionen).size === 4 && x.optionen.every((o) => Number(o) > 0), `${x.frage} = ${x.optionen[x.richtig]}`); }
  const viel = quelle({ an: 1, bis: 10 }, Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, { r: i === 2 ? 0 : 5, n: 5 }]))); let drei = 0; for (let i = 0; i < 400; i++) if (viel(r).id === 3) drei++; ok(drei > 50, `unsichere Zahlen kommen öfter (${drei} von 400)`);
}

// ---------- Spielstand ----------
{
  const alt = K.standLesen({ best: 2400, runden: 12, siege: 3 }); ok(alt.best === 2400 && alt.runden === 12 && alt.siege === 3 && alt.frei === 3 && alt.tor.an === 0, "alter Stand: Rekord und Siege bleiben, je Sieg ist ein Level offen");
  ok(K.standLesen({ siege: 40 }).frei === 5, "sehr viele alte Siege öffnen den ganzen ersten Pokal");
  const k = K.standLesen({ best: "x", frei: 999, level: { a1: { s: 9, z: -4 }, quatsch: { s: 1 } }, tor: { an: 7, bis: 33, sek: 2 }, zahlen: { 5: { r: 99 }, 500: { r: 1 }, x: 1 } });
  ok(k.best === 0 && k.frei === 43 && k.level.a1.s === 3 && k.level.a1.z === 0 && !k.level.quatsch && k.tor.an === 0 && k.tor.bis === 20 && k.zahlen[5].r === 5 && !k.zahlen[500], "kaputte Werte werden repariert");
  ok(JSON.stringify(K.standLesen(JSON.parse(JSON.stringify(k)))) === JSON.stringify(k), "speichern und laden ändert nichts");
  const s = K.standLesen({}), erg = (level, sterne, mehr) => Object.assign({ level, sterne, grund: "ziel", art: "rennen", zeit: 60, tor: [] }, mehr);
  let r = K.eintragen(s, erg(0, 2, { tor: [{ id: 4, ok: true, sek: 1.2, schnell: true }, { id: 5, ok: false, sek: 3 }] })); ok(r.neuFrei.id === "a2" && s.frei === 1 && s.level.a1.s === 2 && s.zahlen[4].r === 2 && s.zahlen[5].r === 0, "Sterne öffnen das nächste Level, Zahlen werden gemerkt");
  r = K.eintragen(s, erg(0, 1)); ok(!r.neuFrei && s.frei === 1 && s.level.a1.s === 2, "schlechteres Ergebnis nimmt nichts weg");
  for (let i = 0; i < 3; i++) r = K.eintragen(s, erg(1, 0)); ok(r.trost && s.frei === 2, "nach drei Versuchen geht es trotzdem weiter");
  r = K.eintragen(s, erg(2, 0, { abbruch: true })); ok((s.level.a3 || {}).v === 0 && s.frei === 2, "Abbrechen zählt nicht als Versuch");
  ok(K.torSetzen(s, "bis:50") && s.tor.bis === 50 && !K.torSetzen(s, "bis:7") && !K.torSetzen(s, "constructor:1") && s.tor.bis === 50, "Zahlentor-Knöpfe");
  const html = K.auswahl({ stand: s, gewaehlt: 99, sperre: "", kosten: "1 Token", ding: "Knochen" }); ok((html.match(/class="ks-kachel/g) || []).length === 44 && (html.match(/🔒/g) || []).length === 41, "Levelkarte: 44 Kacheln, gesperrte mit Schloss");
}
console.log(`Turbo Kart: ${n} Prüfungen, ${fehler} Fehler`);
process.exit(fehler ? 1 : 0);
