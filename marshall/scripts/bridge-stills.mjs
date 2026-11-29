// usage: node scripts/bridge-stills.mjs <outPrefix> <frame,frame,...> [scale]  (bundles once, GPU via ANGLE, jpeg)
// Fleet mode: no CLI args; everything arrives as env (COMP / BRIDGE_ENTRY / FRAMES / STILLS_DIR [/ SCALE]).
// BRIDGE_ENTRY=src/sandboxes/<name>/index.tsx renders a sandbox copy instead of the main project entry.
// Hardened copy (audit: build-notes/fleet-scripts-audit.md) -- changes vs the live script:
// validated frame list + scale (fail fast, no NaN frames), COMP default is the
// project comp (was the template leftover "TigaJenderal"), output dir created,
// per-frame skip-if-done (FORCE=1 re-renders), atomic write via a .part file,
// every output size-checked, failures collected, summary printed, exit 1 if
// any frame failed or is missing. A green run must mean every still exists.
import fs from "node:fs";
// each bundle copies public/ (~1.3 GB) into the temp dir; C: is full, so keep bundles on D:
// Remotion bundles fill the temp folder (~1.3 GB each): set REMOTION_TMP to a folder on a big drive
if (process.env.REMOTION_TMP) { fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true }); process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP; }
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";

const main = async () => {
  // CLI args win; the fleet workflow passes everything as env instead
  // (COMP / BRIDGE_ENTRY / FRAMES / STILLS_DIR [/ SCALE]) with no args.
  const [aPrefix, aFrames, aScale] = process.argv.slice(2);
  const prefix = aPrefix || `${process.env.STILLS_DIR || "stills-out"}/still-`;
  const framesRaw = aFrames || process.env.FRAMES;
  const scaleRaw = aScale || process.env.SCALE || "0.5";
  if (!framesRaw) { console.error("bridge-stills: no frames given (CLI arg 2 or FRAMES env)"); process.exit(1); }
  const compact = framesRaw.replace(/\s+/g, "");
  if (!/^\d+(,\d+)*$/.test(compact)) { console.error(`bridge-stills: invalid frame list "${framesRaw}" (want comma-separated integers >= 0)`); process.exit(1); }
  const frames = compact.split(",").map(Number);
  const scale = Number(scaleRaw);
  if (!Number.isFinite(scale) || scale <= 0) { console.error(`bridge-stills: invalid scale "${scaleRaw}"`); process.exit(1); }
  // Chrome to render with: CHROME_PATH if set, else the usual Windows/macOS install, else null (Remotion uses its own browser)
  const CHROME_CANDIDATES = [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ];
  const browserExecutable = process.env.CHROME_PATH || CHROME_CANDIDATES.find((p) => fs.existsSync(p)) || null;
  const chromiumOptions = { gl: process.env.REMOTION_GL || "angle" };
  fs.mkdirSync(path.dirname(`${prefix}0`), { recursive: true });
  const serveUrl = await bundle({ entryPoint: path.resolve(process.env.BRIDGE_ENTRY || "src/index.ts"), publicDir: path.resolve("public") });
  const composition = await selectComposition({ serveUrl, id: process.env.COMP || "StethoscopeShort", browserExecutable, chromiumOptions });
  const onBrowserLog = (l) => { if (l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 300)); };
  const force = process.env.FORCE === "1";
  const done = [], skipped = [], failed = [];
  const t0 = Date.now();
  for (const f of frames) {
    const output = `${prefix}${f}.jpg`;
    if (!force && fs.existsSync(output) && fs.statSync(output).size > 0) { skipped.push(f); console.log("still", f, "skip (exists)"); continue; }
    const t1 = Date.now();
    try {
      const tmp = `${output}.part`;
      await renderStill({ composition, serveUrl, frame: f, output: tmp, imageFormat: "jpeg", jpegQuality: 88, scale,
        browserExecutable, chromiumOptions, timeoutInMilliseconds: 180000, onBrowserLog });
      fs.renameSync(tmp, output);
      const size = fs.statSync(output).size;
      if (size <= 0) throw new Error("rendered file is empty");
      done.push(f);
      console.log("still", f, ((Date.now() - t1) / 1000).toFixed(1) + "s", size + "B");
    } catch (e) {
      failed.push({ frame: f, error: String((e && e.message) || e) });
      console.error("still", f, "FAILED:", (e && e.message) || e);
    }
  }
  console.log(`DONE stills rendered=${done.length} skipped=${skipped.length} failed=${failed.length} of ${frames.length} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  if (failed.length > 0 || done.length + skipped.length !== frames.length) process.exit(1);
};
main().catch((e) => { console.error(e); process.exit(1); });
