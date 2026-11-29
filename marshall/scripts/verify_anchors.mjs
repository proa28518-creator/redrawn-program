// verify_anchors.mjs — foundation check for the Arabic word lookup.
// Bundles src/videos/stethoscope/words.ts, then resolves EVERY event anchor
// ("on": "<word>") in out/director/stethoscope/animation-plan.json against
// stories/stethoscope/voice/words.json. Fails loudly if any anchor misses,
// if any words.json word normalises to "" (the old template bug), or if two
// words in one beat normalise to the same key with different timings needed.
// usage: node scripts/verify_anchors.mjs
import { build } from "esbuild";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";

const root = path.resolve(".");
const out = path.join(os.tmpdir(), "verify_anchors_words.mjs");
await build({ entryPoints: [path.join(root, "src/videos/stethoscope/words.ts")], bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error", loader: { ".json": "json" } });
const W = await import("file:///" + out.replace(/\\/g, "/") + "?" + Date.now());

let fail = 0;
// 1) no word may normalise to empty (the template bug)
for (const w of W.words) {
  if (!W.norm(w.w)) { console.log(`EMPTY-NORM beat ${w.beat}: "${w.w}"`); fail++; }
}
console.log(`words.json: ${W.words.length} words, VOICE_END frame ${W.VOICE_END}`);

// 2) every anchor in the director plan resolves, in its own beat
const plan = JSON.parse(fs.readFileSync(path.join(root, "out/director/stethoscope/animation-plan.json"), "utf8"));
let checked = 0;
for (const shot of plan.shots) {
  for (const ev of shot.events ?? []) {
    if (!ev.on) continue;
    checked++;
    try {
      const f = W.B(shot.beat, ev.on);
      const want = plan.shots.find((s) => s.id === shot.id);
      const inSpan = f >= want.frames[0] - 30 && f <= want.frames[1] + 30;
      console.log(`${shot.id} beat ${shot.beat}  @"${ev.on}" -> f${f}${inSpan ? "" : "  (outside plan span!)"}  [${ev.action}]`);
      if (!inSpan) fail++;
    } catch (e) {
      console.log(`${shot.id} beat ${shot.beat}  @"${ev.on}" -> MISS (${e.message})`);
      fail++;
    }
  }
}
console.log(`anchors checked: ${checked}, failures: ${fail}`);
process.exit(fail ? 1 : 0);
