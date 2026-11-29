// Fleet frame-range renderer: renders PNG frames [RANGE a-b] of COMP at SCALE
// into OUT (default frames-out). One matrix job per chunk on GitHub Actions.
// Env: COMP, BRIDGE_ENTRY (optional), RANGE "a-b", SCALE (default 1), OUT.
// Recovery knobs (run #9 fix, Astra consult pack-22): FRAME_TIMEOUT_MS
// (per-frame renderStill timeoutInMilliseconds, default 90000),
// FRAME_RETRIES (extra attempts per frame, default 1), JOB_DEADLINE_MS
// (soft in-script deadline, default 100 min -- after it no new attempts are
// started, remaining frames are reported failed, exit stays honest).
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
//  * Run #9 recovery (2026-11-29): run #9 lost 8 of 20 draft chunks -- the
//    script passed NO timeoutInMilliseconds, so Remotion's DEFAULT_TIMEOUT
//    (30000 ms; the seek wait is timeout+3000 = the "timeout 33000ms
//    exceeded" in the logs) killed slow frames on 2-vCPU swangle runners,
//    and with no retry a single timed-out frame failed its whole chunk.
//    Now: 90 s per-frame timeout, one retry per frame (fresh browser/page
//    per attempt, stale .part.png deleted first, 2 s + jitter backoff),
//    per-attempt records, report rewritten after EVERY frame so a canceled
//    job still leaves evidence, and the soft job deadline above.
import path from "node:path";
import fs from "node:fs";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const main = async () => {
  const compId = process.env.COMP || "StethoscopeShort";
  const entryRel = process.env.BRIDGE_ENTRY || "src/index.ts";
  const rangeRaw = process.env.RANGE || "0-29";
  if (!/^\d+-\d+$/.test(rangeRaw)) { console.error(`fleet_frames: invalid RANGE "${rangeRaw}" (want "a-b" with 0 <= a <= b)`); process.exit(1); }
  const [a, b] = rangeRaw.split("-").map(Number);
  if (b < a) { console.error(`fleet_frames: invalid RANGE "${rangeRaw}" (end before start)`); process.exit(1); }
  const scale = Number(process.env.SCALE || "1");
  if (!Number.isFinite(scale) || scale <= 0) { console.error(`fleet_frames: invalid SCALE "${process.env.SCALE}"`); process.exit(1); }
  const frameTimeoutMs = Number(process.env.FRAME_TIMEOUT_MS || "90000");
  if (!Number.isInteger(frameTimeoutMs) || frameTimeoutMs < 1000) { console.error(`fleet_frames: invalid FRAME_TIMEOUT_MS "${process.env.FRAME_TIMEOUT_MS}" (want integer >= 1000)`); process.exit(1); }
  const frameRetries = Number(process.env.FRAME_RETRIES || "1");
  if (!Number.isInteger(frameRetries) || frameRetries < 0 || frameRetries > 5) { console.error(`fleet_frames: invalid FRAME_RETRIES "${process.env.FRAME_RETRIES}" (want integer 0-5)`); process.exit(1); }
  const jobDeadlineMs = Number(process.env.JOB_DEADLINE_MS || String(100 * 60 * 1000));
  if (!Number.isFinite(jobDeadlineMs) || jobDeadlineMs <= 0) { console.error(`fleet_frames: invalid JOB_DEADLINE_MS "${process.env.JOB_DEADLINE_MS}"`); process.exit(1); }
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
  const comp = await selectComposition({ serveUrl, id: compId, inputProps, browserExecutable, chromiumOptions, timeoutInMilliseconds: frameTimeoutMs });
  const force = process.env.FORCE === "1";
  const done = [], skipped = [], failed = [], attempts = [];
  const expected = b - a + 1;
  const t0 = Date.now();
  const reportPath = path.join(outDir, `report-${a}-${b}.json`);
  const writeReport = () => {
    const report = { comp: compId, range: [a, b], scale, frameTimeoutMs, frameRetries, expected, done, skipped, failed, attempts, seconds: Number(((Date.now() - t0) / 1000).toFixed(1)) };
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    return report;
  };
  writeReport();
  let deadlineHit = false;
  for (let f = a; f <= b; f++) {
    const output = path.join(outDir, `f${String(f).padStart(5, "0")}.png`);
    if (!force && fs.existsSync(output) && fs.statSync(output).size > 0) { skipped.push(f); writeReport(); continue; }
    if (Date.now() - t0 > jobDeadlineMs) {
      deadlineHit = true;
      failed.push({ frame: f, attempts: 0, error: "not attempted (job deadline reached)" });
      writeReport();
      continue;
    }
    const tmp = `${output}.part.png`;
    let lastError = null, okFrame = false;
    for (let attempt = 1; attempt <= frameRetries + 1 && !okFrame; attempt++) {
      if (attempt > 1) {
        if (Date.now() - t0 > jobDeadlineMs) { deadlineHit = true; break; }
        await sleep(2000 + Math.floor(Math.random() * 1000));
      }
      const at0 = Date.now();
      try {
        if (fs.existsSync(tmp)) fs.rmSync(tmp);
        await renderStill({ composition: comp, serveUrl, frame: f, output: tmp, imageFormat: "png", inputProps, browserExecutable, chromiumOptions, scale, overwrite: true, onBrowserLog, timeoutInMilliseconds: frameTimeoutMs });
        fs.renameSync(tmp, output);
        if (fs.statSync(output).size <= 0) throw new Error("rendered file is empty");
        okFrame = true;
        attempts.push({ frame: f, attempt, ok: true, ms: Date.now() - at0 });
      } catch (e) {
        lastError = String((e && e.message) || e);
        attempts.push({ frame: f, attempt, ok: false, ms: Date.now() - at0, error: lastError });
        console.error(`frame ${f} attempt ${attempt} FAILED:`, (e && e.message) || e);
        if (fs.existsSync(tmp)) fs.rmSync(tmp);
      }
    }
    if (okFrame) done.push(f);
    else failed.push({ frame: f, attempts: attempts.filter((x) => x.frame === f).length, error: lastError || "unknown error" });
    writeReport();
    if ((f - a) % 20 === 0) console.log(`frame ${f} (${(((Date.now() - t0) / 1000)).toFixed(0)}s)`);
  }
  const report = writeReport();
  console.log(`DONE ${compId} frames ${a}-${b} scale ${scale}: rendered=${done.length} skipped=${skipped.length} failed=${failed.length} of ${expected} in ${report.seconds}s (frameTimeoutMs=${frameTimeoutMs}, retries=${frameRetries}${deadlineHit ? ", DEADLINE HIT" : ""}) -> ${outDir}`);
  if (failed.length > 0 || done.length + skipped.length !== expected) process.exit(1);
};
main().catch((e) => { console.error(e); process.exit(1); });
