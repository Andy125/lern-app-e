// Holt die hundert Zahlenbilder der Familie aus dem Merkpilot (public/merkpilot/index.html) für das Zahlentor im Turbo Kart.
// Aufruf nach einer Änderung an der Liste: node tools/baue-zahlenbilder.mjs
import fs from "node:fs";
const html = fs.readFileSync(new URL("../public/merkpilot/index.html", import.meta.url), "utf8");
export const liste = JSON.parse(html.match(/const W=(\[[\s\S]*?\]);/)[1]);
if (liste.length !== 100) throw new Error("Es sollten 100 Bilder sein");
export const datei = "// Bilder zu den Zahlen 1 bis 100, erzeugt mit tools/baue-zahlenbilder.mjs aus dem Merkpilot. Nicht von Hand ändern.\nwindow.PS_ZAHLENBILDER = " + JSON.stringify(liste) + ";\n";
if (process.argv[1] && process.argv[1].endsWith("baue-zahlenbilder.mjs")) fs.writeFileSync(new URL("../public/zahlenbilder.js", import.meta.url), datei);
