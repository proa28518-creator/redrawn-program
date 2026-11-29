// Fleet frame-range renderer: renders PNG frames [RANGE a-b] of COMP at SCALE
// into OUT (default frames-out). One matrix job per chunk on GitHub Actions.
// Env: COMP, BRIDGE_ENTRY (optional), RANGE "a-b", SCALE (default 1), OUT.
import path from "node:path";
import fs from "node:fs";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { getExecutablePath } from "./chrome-headless-shell.mjs";

const compId = process.env.COMP || "StethoscopeShort";
const entryRel = process.env.BRIDGE_ENTRY || "src/index.ts";
const [a, b] = (process.env.RANGE || "0-29").split("-").map(Number);
const scale = Number(process.env.SCALE || "1");
const outDir = path.resolve(process.env.OUT || "frames-out");
fs.mkdirSync(outDir, { recursive: true });
const tmpDir = process.env.REMOTION_TMP || "/tmp/remotion-fleet";
fs.mkdirSync(tmpDir, { recursive: true });
process.env.TMPDIR = tmpDir;

const browserExecutable = await getExecutablePath();
const chromiumOptions = { gl: process.env.REMOTION_GL || "swangle" };
const serveUrl = await bundle({ entryPoint: path.resolve(entryRel) });
const inputProps = { mode: "full", variant: "main" };
const comp = await selectComposition({ serveUrl, id: compId, inputProps, browserExecutable, chromiumOptions });
const t0 = Date.now();
for (let f = a; f <= b; f++) {
  const output = path.join(outDir, `f${String(f).padStart(5, "0")}.png`);
  await renderStill({ composition: comp, serveUrl, frame: f, output, inputProps, browserExecutable, chromiumOptions, scale, overwrite: true });
  if ((f - a) % 20 === 0) console.log(`frame ${f} (${(((Date.now() - t0) / 1000)).toFixed(0)}s)`);
}
console.log(`DONE ${compId} frames ${a}-${b} scale ${scale} in ${((Date.now() - t0) / 1000).toFixed(1)}s -> ${outDir}`);
