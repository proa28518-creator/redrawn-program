// Fleet frame-range renderer: renders PNG frames [RANGE a-b] of COMP at SCALE
// into OUT (default frames-out). One matrix job per chunk on GitHub Actions.
// Env: COMP, BRIDGE_ENTRY (optional), RANGE "a-b", SCALE (default 1), OUT.
// Hardened copy (audit: build-notes/fleet-scripts-audit.md) -- changes vs the live script:
//  * CRITICAL: the live script imports ./chrome-headless-shell.mjs, which does
//    not exist anywhere in the project (ERR_MODULE_NOT_FOUND reproduced
//    locally) -- frames/draft mode could never start. The browser is now
//    resolved exactly like bridge-stills.mjs: CHROME_PATH, else a local
//    Chrome, else null (Remotion's own browser; the workflow runs
//    `npx remotion browser ensure` before this script).
//  * RANGE / SCALE validated up front -- the old parse turned a bad RANGE
//    into NaN bounds, rendered zero frames and still printed DONE, exit 0.
//  * Per-frame skip-if-done (FORCE=1 re-renders), atomic write via .part.png,
//    every output size-checked, browser errors surfaced, failures collected
//    instead of aborting the chunk, a report-<a>-<b>.json written into OUT
//    (uploads with the artifact), summary counts printed, exit 1 if any
//    frame failed or is missing.
import path from "node:path";
import fs from "node:fs";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const main = async () => {
  const compId = process.env.COMP || "StethoscopeShort";
  const entryRel = process.env.BRIDGE_ENTRY || "src/index.ts";
  const rangeRaw = process.env.RANGE || "0-29";
  if (!/^\d+-\d+$/.test(rangeRaw)) { console.error(`fleet_frames: invalid RANGE "${rangeRaw}" (want "a-b" with 0 <= a <= b)`); process.exit(1); }
  const [a, b] = rangeRaw.split("-").map(Number);
  if (b < a) { console.error(`fleet_frames: invalid RANGE "${rangeRaw}" (end before start)`); process.exit(1); }
  const scale = Number(process.env.SCALE || "1");
  if (!Number.isFinite(scale) || scale <= 0) { console.error(`fleet_frames: invalid SCALE "${process.env.SCALE}"`); process.exit(1); }
  const outDir = path.resolve(process.env.OUT || "frames-out");
  fs.mkdirSync(outDir, { recursive: true });
  const tmpDir = process.env.REMOTION_TMP || "/tmp/remotion-fleet";
  fs.mkdirSync(tmpDir, { recursive: true });
  process.env.TMPDIR = process.env.TEMP = process.env.TMP = tmpDir;

  const CHROME_CANDIDATES = [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ];
  const browserExecutable = process.env.CHROME_PATH || CHROME_CANDIDATES.find((p) => fs.existsSync(p)) || null;
  const chromiumOptions = { gl: process.env.REMOTION_GL || "swangle" };
  const onBrowserLog = (l) => { if (l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 300)); };
  const serveUrl = await bundle({ entryPoint: path.resolve(entryRel) });
  const inputProps = { mode: "full", variant: "main" };
  const comp = await selectComposition({ serveUrl, id: compId, inputProps, browserExecutable, chromiumOptions });
  const force = process.env.FORCE === "1";
  const done = [], skipped = [], failed = [];
  const t0 = Date.now();
  for (let f = a; f <= b; f++) {
    const output = path.join(outDir, `f${String(f).padStart(5, "0")}.png`);
    if (!force && fs.existsSync(output) && fs.statSync(output).size > 0) { skipped.push(f); continue; }
    try {
      const tmp = `${output}.part.png`;
      await renderStill({ composition: comp, serveUrl, frame: f, output: tmp, imageFormat: "png", inputProps, browserExecutable, chromiumOptions, scale, overwrite: true, onBrowserLog });
      fs.renameSync(tmp, output);
      if (fs.statSync(output).size <= 0) throw new Error("rendered file is empty");
      done.push(f);
    } catch (e) {
      failed.push({ frame: f, error: String((e && e.message) || e) });
      console.error(`frame ${f} FAILED:`, (e && e.message) || e);
    }
    if ((f - a) % 20 === 0) console.log(`frame ${f} (${(((Date.now() - t0) / 1000)).toFixed(0)}s)`);
  }
  const expected = b - a + 1;
  const report = { comp: compId, range: [a, b], scale, expected, done, skipped, failed, seconds: Number(((Date.now() - t0) / 1000).toFixed(1)) };
  fs.writeFileSync(path.join(outDir, `report-${a}-${b}.json`), JSON.stringify(report, null, 2));
  console.log(`DONE ${compId} frames ${a}-${b} scale ${scale}: rendered=${done.length} skipped=${skipped.length} failed=${failed.length} of ${expected} in ${report.seconds}s -> ${outDir}`);
  if (failed.length > 0 || done.length + skipped.length !== expected) process.exit(1);
};
main().catch((e) => { console.error(e); process.exit(1); });
