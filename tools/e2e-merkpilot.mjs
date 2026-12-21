// Merkpilot wie ein Kind: immer offen, auch ohne Ticket, nach dem Tageslimit und wenn die Spiele aus sind.
// Bild für die Kontrolle: /tmp/merk-*.png
import { server, browser, pruefer, STAND } from "./hilfe.mjs";
const P = pruefer();
const srv = await server(); const b = await browser();
const fehler = [];
async function lauf(name, stand, tag) {
  const ctx = await b.newContext({ viewport: { width: 820, height: 1180 } });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => fehler.push(name + ": " + e.message));
  p.on("console", (m) => { if (m.type() === "error") fehler.push(name + ": " + m.text()); });
  await p.addInitScript(([st, h]) => { window.__PS_TEST = { pauseMs: 100, keinSW: true, elternMs: 150, seed: 7, heute: h }; if (!sessionStorage.getItem("x")) { localStorage.setItem("puppenstube-v1", JSON.stringify(st)); sessionStorage.setItem("x", "1"); } }, [stand, tag]);
  await p.goto(srv.url);
  P.ok(await p.isVisible(".merk-karte"), `${name}: Merkpilot-Karte auf der Startseite`);
  const vorher = await p.evaluate(() => window.__PS.stand());
  await p.click(".merk-karte [data-act=merkpilot]");
  P.ok((await p.evaluate(() => window.__PS.ui().ansicht)) === "merkpilot", `${name}: Merkpilot öffnet sich`);
  const rahmen = p.frameLocator(".merk-rahmen");
  await rahmen.locator("#tabs").waitFor({ timeout: 15000 });
  P.ok((await rahmen.locator("body").textContent()).includes("Merkpilot"), `${name}: Merkpilot ist geladen`);
  // Ein paar Antworten in der ersten Etappe, damit wirklich gespielt wird
  await rahmen.locator("[data-leg]").first().click();
  await rahmen.locator("[data-quiz=go]").click();
  await rahmen.locator(".legQ [data-answer]").first().click();
  P.ok(await rahmen.locator("#legFb").count() === 1, `${name}: im Merkpilot lässt sich antworten`);
  await p.screenshot({ path: `/tmp/merk-${name}.png` });
  const nachher = await p.evaluate(() => window.__PS.stand());
  P.ok(nachher.tickets === vorher.tickets, `${name}: kostet kein Ticket (${vorher.tickets} → ${nachher.tickets})`);
  P.ok(JSON.stringify(nachher.tage || {}) === JSON.stringify(vorher.tage || {}), `${name}: zählt nicht zu den Spielen am Tag`);
  P.ok(await p.evaluate(() => !!localStorage.getItem("gedaechtnis-100-v1")), `${name}: Merkpilot speichert seinen eigenen Spielstand`);
  P.ok(await p.evaluate(() => !!localStorage.getItem("puppenstube-v1")), `${name}: Spielstand der Puppenstube bleibt`);
  await p.click("[data-act=heim]");
  P.ok((await p.evaluate(() => window.__PS.ui().ansicht)) === "start", `${name}: Zurück zur Startseite`);
  await ctx.close();
}
const heute = "2026-12-21";
await lauf("ohne-ticket", Object.assign({}, STAND, { tickets: 0 }), heute);
await lauf("limit-erreicht", Object.assign({}, STAND, { tickets: 3, tage: { [heute]: { spiele: 5 } } }), heute);
await lauf("spiele-aus", Object.assign({}, STAND, { tickets: 2, einst: { spieleProTag: 0 } }), heute);
P.ok(!fehler.length, "keine Fehler im Browser: " + fehler.join(" | "));
await b.close(); srv.zu();
P.ende("Merkpilot");
