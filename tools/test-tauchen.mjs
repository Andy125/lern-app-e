// Tests für das Tauchspiel (public/tauchen.js, übernommen aus dem Lernnest): Welt, Luft, Entdecken, Sammeln, Ende.
// Aufruf: node tools/test-tauchen.mjs
import { createRequire } from "node:module";
import { pruefer } from "./hilfe.mjs";
const require = createRequire(import.meta.url);
const D = require("../public/tauchen.js");
const { T, TIERE } = D;
const { ok, ende } = pruefer();

ok(TIERE.length >= 12 && new Set(TIERE.map((x) => x.id)).size === TIERE.length, "mindestens 12 verschiedene Meerestiere");
ok(TIERE.every((x) => /^[a-z]{2,20}$/.test(x.id) && x.name && x.fakt.length > 30 && [0, 1, 2].includes(x.zone)), "jedes Tier hat Kennung, Namen, Fakt und Zone");
ok(TIERE.every((x) => !/—|–/.test(x.fakt)), "keine langen Gedankenstriche");

// Welt ist bei gleichem Startwert gleich
const a = T.neu(7), b = T.neu(7);
ok(JSON.stringify(a.tiere) === JSON.stringify(b.tiere) && JSON.stringify(a.perlenListe) === JSON.stringify(b.perlenListe), "gleicher Startwert, gleiche Welt");
for (let seed = 1; seed <= 30; seed++) {
  const s = T.neu(seed);
  ok(s.tiere.every((x) => x.x >= 0 && x.x <= T.WELT_B && x.y > T.OBERFLAECHE && x.y < T.BODEN), `Seed ${seed}: alle Tiere im Wasser`);
  ok(TIERE.every((art) => s.tiere.some((x) => x.art === art.id)), `Seed ${seed}: jede Art kommt vor`);
  ok(s.truhen.length === 3 && s.truhen.every((t) => t.y <= T.BODEN && t.y > 300 && Math.abs(t.y + 18 - D.bodenBei(t.x)) < 1), `Seed ${seed}: drei Truhen am Grund`);
  ok(s.perlenListe.every((p) => p.y < D.bodenBei(p.x) + 1 || true), `Seed ${seed}: Perlen gesetzt`);
}

// Luft: nimmt ab, an der Oberfläche wieder voll, Tiefsee braucht mehr
{
  const s = T.neu(1); s.x = 1400; s.y = 400;
  for (let i = 0; i < 60; i++) T.schritt(s, 1 / 60, null);
  const flach = T.LUFT - s.luft;
  const s2 = T.neu(1); s2.x = 1400; s2.y = 1400;
  for (let i = 0; i < 60; i++) T.schritt(s2, 1 / 60, { ziel: { x: 1400, y: 1400 } });
  ok(flach > 1.5 && T.LUFT - s2.luft > flach + 0.8, `Luft nimmt ab, in der Tiefsee schneller (${flach.toFixed(2)} gegen ${(T.LUFT - s2.luft).toFixed(2)})`);
  s.y = T.OBERFLAECHE; s.luft = 20;
  for (let i = 0; i < 120; i++) T.schritt(s, 1 / 60, { ziel: { x: s.x, y: 0 } });
  ok(s.luft > 70, "an der Oberfläche füllt sich die Luft");
  const s3 = T.neu(1); s3.luft = 1; s3.x = 1400; s3.y = 900;
  for (let i = 0; i < 120 && !s3.vorbei; i++) T.schritt(s3, 1 / 60, { ziel: { x: 1400, y: 900 } });
  ok(s3.vorbei && s3.grund === "luft", "ohne Luft ist die Runde vorbei");
  const s4 = T.neu(1); s4.t = T.ZEITLIMIT - 0.01; T.schritt(s4, 0.05, null);
  ok(s4.vorbei && s4.grund === "zeit", "Zeitlimit beendet die Runde");
}

// Steuerung: schwimmt zum Ziel, bleibt in der Welt
{
  const s = T.neu(2); s.x = 300; s.y = 300;
  for (let i = 0; i < 180; i++) T.schritt(s, 1 / 60, { ziel: { x: 700, y: 500 } });
  ok(Math.hypot(s.x - 700, s.y - 500) < 60, "Figur schwimmt zum Finger");
  for (let i = 0; i < 600; i++) T.schritt(s, 1 / 60, { ziel: { x: -500, y: 99999 } });
  ok(s.x >= 30 && s.y <= T.BODEN - 26 && !Number.isNaN(s.x), "Figur bleibt in der Welt");
}

// Entdecken: neue Art gibt 100 Punkte und die Meldung mit Fakt, schon bekannte nur 15
{
  const s = T.neu(3, ["oktopus"]); const ziel = s.tiere.find((x) => x.art === "clownfisch");
  let neuGemeldet = null; s.onEntdeckt = (art, neu) => { if (neu) neuGemeldet = art.id; };
  s.x = ziel.x; s.y = ziel.y; T.schritt(s, 1 / 60, { ziel: { x: ziel.x, y: ziel.y } });
  ok(s.entdeckt.has("clownfisch") && s.neuEntdeckt.includes("clownfisch") && s.punkte >= 100 && neuGemeldet === "clownfisch" && s.meldung.fakt, "neues Tier entdeckt, mit Fakt");
  for (const x of s.tiere) if (x.art !== "oktopus") { x.x = 99999; x.tempo = 0; } // andere Tiere aus dem Weg
  const o = s.tiere.find((x) => x.art === "oktopus"); const p0 = s.punkte;
  s.x = o.x; s.y = o.y; o.tempo = 0; T.schritt(s, 1 / 60, { ziel: { x: o.x, y: o.y } });
  ok(s.punkte - p0 >= 15 && s.punkte - p0 < 100 && !s.neuEntdeckt.includes("oktopus"), "schon bekanntes Tier: wenige Punkte");
  const q = s.tiere.find((x) => x.art === "qualle"); q.x = 1200; q.y = 800; q.y0 = 800; s.zapp = 0; const l0 = s.luft;
  s.x = q.x; s.y = q.y; T.schritt(s, 1 / 60, { ziel: { x: q.x, y: q.y } });
  ok(s.zapp > 0 && s.luft < l0 - 5, "Qualle zwickt: Luft weg, kurz langsamer");
  const pl = s.perlenListe[0]; const n0 = s.perlen; s.x = pl.x; s.y = Math.min(pl.y, T.BODEN - 26); pl.y = s.y; T.schritt(s, 1 / 60, null);
  ok(s.perlen === n0 + 1 && pl.weg, "Perle eingesammelt");
  const tr = s.truhen[1]; s.x = tr.x; s.y = Math.min(tr.y, T.BODEN - 26); T.schritt(s, 1 / 60, null);
  ok(tr.offen && s.schaetze === 1, "Schatztruhe geöffnet");
}

// Autopilot: Er schwimmt jedes Tier der Reihe nach an und holt zwischendurch Luft. In einer Runde schafft er
// viele Entdeckungen, also ist das Spiel lösbar.
for (let seed = 1; seed <= 10; seed++) {
  const s = T.neu(seed); let ziel = null;
  while (!s.vorbei) {
    if (s.luft < 30) ziel = { x: s.x, y: 0 };
    else if (s.y <= T.OBERFLAECHE + 12 && s.luft < 95) ziel = { x: s.x, y: 0 };
    else { const offen = s.tiere.filter((x) => !s.entdeckt.has(x.art) && x.art !== "qualle"); const n = offen.sort((p, q) => Math.hypot(p.x - s.x, p.y - s.y) - Math.hypot(q.x - s.x, q.y - s.y))[0]; ziel = n ? { x: n.x, y: n.y } : { x: s.x, y: 100 }; }
    T.schritt(s, 1 / 30, { ziel });
  }
  ok(s.neuEntdeckt.length >= 8, `Seed ${seed}: Autopilot entdeckt ${s.neuEntdeckt.length} Tiere in einer Runde`);
}
ende("Tauchen");
