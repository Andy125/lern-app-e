// Version 5 wie ein Kind: Rennticket verdienen, Turbo Kart fahren, Puppenfreundin einladen, Teeparty mit Besuch.
// Dazu wie ein Erwachsener: Fächer in der Eltern-Übersicht ab- und wieder anschalten, Rennen pro Tag einstellen.
// Bilder für die Kontrolle: /tmp/v5-*.png
import { server, browser, pruefer, STAND, elternOeffnen } from "./hilfe.mjs";
const P = pruefer();
const srv = await server(); const b = await browser();
const ctx = await b.newContext({ viewport: { width: 820, height: 1180 } });
const p = await ctx.newPage();
const fehler = [];
p.on("pageerror", (e) => fehler.push(e.message));
p.on("console", (m) => { if (m.type() === "error") fehler.push(m.text()); });
const stand = Object.assign({}, STAND, { freunde: { lotta: { ab: "2026-11-20", herzen: 1 }, ben: { ab: "2026-11-21", herzen: 2 } }, besitz: ["teetisch"], muenzen: 40 });
await p.addInitScript((st) => { window.__PS_TEST = { pauseMs: 100, keinSW: true, elternMs: 150, seed: 7, heute: "2026-11-28" }; if (!sessionStorage.getItem("x")) { localStorage.setItem("puppenstube-v1", JSON.stringify(st)); sessionStorage.setItem("x", "1"); } }, stand);
await p.goto(srv.url);
const S = () => p.evaluate(() => window.__PS.stand());
const ansicht = () => p.evaluate(() => window.__PS.ui().ansicht);
const foto = (n) => p.screenshot({ path: `/tmp/v5-${n}.png`, fullPage: true });

// Startseite: Rennbahn-Karte ohne Ticket
P.ok((await p.textContent(".kart-karte")).includes("Renntickets gibt es"), "Startseite erklärt, wie es Tickets gibt");
await p.click(".kart-karte [data-act=kart]");
P.ok(await p.locator("[data-act=spiel-start]").isDisabled(), "ohne Ticket kein Rennen");
await p.click("[data-act=heim]");

// Eine Etappe fehlerfrei: Ticket und Bonus
await p.click("[data-act=mission]"); await p.click("[data-act=etappe-los]");
for (let i = 0; i < 60; i++) {
  const a = await ansicht();
  if (a === "erklaerung") { while (await p.$("[data-act=erk-weiter]")) await p.click("[data-act=erk-weiter]"); await p.click("[data-act=erk-fertig]"); continue; }
  if (a !== "runde") break;
  if (await p.evaluate(() => window.__PS.ui().runde.fertig)) { await p.click("[data-act=weiter]"); continue; }
  // Antwort direkt eintragen, wie ein Kind, das alles weiß
  await p.evaluate(() => {
    const R = window.__PS.ui().runde, t = R.task;
    if (t.art === "wahl") { document.querySelector(`[data-act=waehle][data-arg="${t.optionen.indexOf(t.loesung)}"]`).click(); return; }
    t.felder.forEach((f, k) => { if (R.fstat[k] !== "offen") return; document.querySelector(`.feld[data-arg="${k}"]`).click(); for (const d of String(f.loesung)) document.querySelector(`[data-act=taste][data-arg="${d}"]`).click(); document.querySelector("[data-act=taste][data-arg=ok]").click(); });
  });
}
P.ok((await ansicht()) === "etappe-ende", "Etappe geschafft");
let s = await S();
P.ok(s.tickets === 1, "fehlerfreie Etappe bringt ein Rennticket: " + s.tickets);
P.ok((await p.textContent(".lohn")).includes("Rennticket") && (await p.textContent(".lohn")).includes("+2 💎"), "Etappen-Ende zeigt Bonus und Ticket");
P.ok((await p.textContent(".tickets")).includes("1"), "Ticket oben in der Kopfzeile");
await foto("1-etappe");
await p.click("[data-act=geschenk]"); await p.click("main [data-act=heim]");

// Rennen fahren: Countdown, Gegnerinnen sind Puppen aus dem Freundebuch, Sieg
await p.click(".kart-karte [data-act=kart]");
P.ok((await p.textContent(".sprechblase")).includes("Lotta") && (await p.textContent(".sprechblase")).includes("Ben"), "Puppen aus dem Freundebuch fahren mit");
await foto("2-rennbahn");
P.ok((await p.locator(".ks-kachel").count()) === 44 && (await p.locator(".ks-kachel:not([disabled])").count()) === 1, "44 Level, das erste ist offen");
await p.click("[data-act=kart-tor][data-arg='an:1']"); await p.click("[data-act=kart-tor][data-arg='bis:10']");
P.ok((await S()).kart.tor.an === 1 && (await S()).kart.tor.bis === 10, "Zahlentor eingeschaltet");
await p.click("[data-act=spiel-start]");
await p.waitForTimeout(400);
P.ok((await ansicht()) === "spiel" && (await S()).tickets === 0, "Rennen startet und kostet ein Ticket");
P.ok((await p.evaluate(() => window.__PS.spiel().zustand().t)) < 0, "erst der Countdown");
const z0 = await p.evaluate(() => { const z = window.__PS.spiel().zustand(); return { namen: z.fahrer.map((f) => f.name), puppe: z.spieler.tier, haar: z.spieler.haar }; });
P.ok(z0.namen.slice(0, 3).join() === "Lotta,Ben,Mila" && z0.puppe === "puppe" && z0.haar, "Fahrerinnen: " + JSON.stringify(z0));
await p.evaluate(() => { window.__PS.spiel().zustand().t = 0; });
await p.waitForTimeout(800);
P.ok((await p.evaluate(() => window.__PS.spiel().zustand().spieler.v)) > 60, "das Kart fährt von selbst los");
const w0 = await p.evaluate(() => window.__PS.spiel().zustand().spieler.w);
await p.dispatchEvent("[data-spiel=rechts]", "mousedown"); await p.waitForTimeout(300); await p.dispatchEvent("[data-spiel=rechts]", "mouseup");
P.ok((await p.evaluate(() => window.__PS.spiel().zustand().spieler.w)) > w0 + 0.2, "der Knopf lenkt nach rechts");
await foto("3-rennen");
await p.evaluate(() => { const z = window.__PS.spiel().zustand(); z.spieler.fs = z.torListe[z.torNr] - 16; });
await p.waitForSelector(".kart-frage"); await foto("3b-zahlentor");
await p.evaluate(() => { const c = window.__PS.spiel(); c.waehle(c.zustand().frage.richtig); });
await p.waitForSelector(".kart-frage", { state: "detached" });
P.ok(await p.evaluate(() => { const z = window.__PS.spiel().zustand(), q = z.torStat[0]; return q.ok && q.schnell === q.sek < 2 && z.spieler.blitz > 0 === q.schnell; }), "Zahlentor: schnell und richtig gibt Blitz-Turbo");
await p.evaluate(() => { const z = window.__PS.spiel().zustand(); z.torNr = 99; for (const f of z.fahrer) if (!f.spieler) f.fs = 0; z.spieler.fs = 3 * z.S.N - 2; });
await p.waitForSelector(".spiel-ende");
s = await S();
P.ok((await p.textContent(".spiel-ende")).includes("Sieg") && s.kart.siege === 1 && s.kart.best > 1000 && s.kart.frei === 1 && s.kart.level.a1.s === 3, "Sieg und Rekord gezählt");
P.ok(!(await p.$(".spiel-ende [data-act=spiel-start]")), "ohne Ticket kein «Noch mal»");
await foto("4-sieg");
await p.click(".spiel-ende [data-act=heim]");
P.ok((await ansicht()) === "start", "zurück zur Startseite");

// Tageslimit
await p.evaluate(() => { const st = window.__PS.stand(); st.tickets = 5; st.einst.spieleProTag = 1; window.__PS.speichern(); });
await p.click(".kart-karte [data-act=kart]");
P.ok(await p.locator("[data-act=spiel-start]").isDisabled() && (await p.textContent("main")).includes("Für heute ist die Rennbahn zu"), "nach dem Tageslimit ist die Rennbahn zu");
await p.click("[data-act=heim]");

// Besuch: Lotta einladen, Teeparty gibt einmal am Tag ein Herz
await p.click(".kacheln [data-act=stube]");
await p.click("[data-act=stube-reiter][data-arg=besuch]");
P.ok((await p.locator("[data-act=einladen]").count()) === 2, "nur Freunde aus dem Freundebuch können kommen");
await p.click("[data-act=einladen][data-arg=lotta]");
s = await S();
P.ok(s.gast && s.gast.id === "lotta", "Lotta ist zu Besuch");
P.ok((await p.locator(".zimmer-box .gast-im-zimmer").count()) === 1, "Lotta steht in der Puppenstube");
await p.click("[data-act=stube-reiter][data-arg=leckeres]");
await p.click("[data-act=kaufen][data-arg=keks]");
P.ok((await p.textContent(".sprechblase")).includes("Herz") && (await S()).freunde.lotta.herzen === 2, "Teeparty mit Besuch: ein Herz");
await foto("5-besuch");
await p.click("[data-act=kaufen][data-arg=tee]");
P.ok((await S()).freunde.lotta.herzen === 2, "das Herz gibt es nur einmal am Tag");
await p.click("[data-act=heim]");
P.ok((await p.locator(".zimmer-box .gast-im-zimmer").count()) === 1, "Besuch auch auf der Startseite");
await p.click(".kacheln [data-act=stube]"); await p.click("[data-act=stube-reiter][data-arg=besuch]");
await p.click("[data-act=einladen][data-arg=lotta]");
P.ok((await S()).gast === null && (await p.locator(".gast-im-zimmer").count()) === 0, "verabschieden");
await p.click("[data-act=heim]");

// Tiefsee-Abenteuer: kostet ein Ticket, die eigene Puppe taucht, entdeckte Tiere kommen ins Album
await p.evaluate(() => { const s = window.__PS.stand(); s.tickets = 2; for (const d of Object.keys(s.tage)) s.tage[d].spiele = 0; window.__PS.speichern(); });
await p.reload(); await p.waitForTimeout(300);
P.ok((await p.locator(".tauch-karte").count()) === 1, "Startseite zeigt das Tiefsee-Abenteuer");
await p.click(".tauch-karte [data-act=tauchen]");
await foto("8-tauchen-seite");
const tk0 = (await S()).tickets;
await p.click("[data-act=spiel-start][data-arg=tauchen]");
await p.waitForTimeout(400);
P.ok((await ansicht()) === "spiel" && (await S()).tickets === tk0 - 1 && (await S()).tauchen.runden === 1, "Tauchgang kostet ein Ticket");
const fb = await p.locator("canvas.spielfeld").boundingBox();
const vorher = await p.evaluate(() => window.__PS.spiel().zustand().x);
await p.mouse.move(fb.x + fb.width * 0.9, fb.y + fb.height * 0.5); await p.mouse.down(); await p.waitForTimeout(600); await p.mouse.up();
P.ok((await p.evaluate(() => window.__PS.spiel().zustand().x)) > vorher + 40, "Finger halten: die Puppe schwimmt dorthin");
await p.evaluate(() => { const z = window.__PS.spiel().zustand(); const t = z.tiere.find((x) => x.art === "schildkroete"); t.tempo = 0; z.x = t.x; z.y = t.y; });
await p.waitForTimeout(300);
await foto("9-tauchen");
P.ok((await S()).tauchen.entdeckt.includes("schildkroete"), "Meeresschildkröte entdeckt und gespeichert");
await p.evaluate(() => { window.__PS.spiel().zustand().luft = 0.01; });
await p.waitForSelector(".spiel-ende");
P.ok((await p.textContent(".spiel-ende")).includes("Meeresschildkröte"), "Ergebnis nennt das neue Tier");
await p.click(".spiel-ende [data-act=album]");
P.ok((await p.locator(".album-karte").count()) === 13 && (await p.textContent("main")).includes("Strand"), "Meeres-Album mit Fakt");
await foto("10-album");
await p.click("[data-act=heim]");

// Eltern: Deutsch und Französisch ausschalten
await elternOeffnen(p);
await p.click("[data-act=eltern-reiter][data-arg=einst]");
await p.uncheck("[data-change=fach][value=de]");
await p.uncheck("[data-change=fach][value=fr]");
s = await S();
P.ok(!s.einst.faecher.de && !s.einst.faecher.fr && s.einst.faecher.mathe, "Fächer abgeschaltet");
P.ok(await p.isDisabled("[data-change=fach][value=mathe]") && await p.isChecked("[data-change=fach][value=mathe]"), "das letzte Fach bleibt an");
await p.selectOption("#e-spiele", "3");
P.ok((await S()).einst.spieleProTag === 3, "Rennen pro Tag eingestellt");
await foto("6-eltern");
await p.click("[data-act=heim]");
P.ok(!(await p.$(".franz-karte")) && !(await p.$(".deutsch-karte")) && !!(await p.$("[data-act=mission]")), "Startseite nur mit Minus rechnen");
await foto("7-start-nur-mathe");
await p.reload();
P.ok(!(await p.$(".deutsch-karte")), "bleibt nach dem Neuladen aus");
await elternOeffnen(p); await p.click("[data-act=eltern-reiter][data-arg=einst]");
await p.check("[data-change=fach][value=de]"); await p.click("[data-act=heim]");
P.ok(!!(await p.$(".deutsch-karte")) && (await S()).de, "Deutsch wieder an, Fortschritt noch da");

P.ok(fehler.length === 0, "keine Fehler im Browser: " + fehler.join(" | "));
await b.close(); srv.zu();
P.ende("Turbo Kart, Besuch, Fächer");
