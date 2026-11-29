// stethofx.ts — the stethoscope story's cast outfits (Paris, 1816) and its
// hand-drawn fx cards. Follows brakefx.ts patterns. No legible text anywhere:
// lettering on paper/ledgers is abstract strokes only (user rule: no text in
// picture; the narration carries the words).
import { Pen, Outfit } from "./toon";

export const INK = "#241d26";
const SKINS = ["#eec39b", "#e2b08a", "#d9a06f", "#c98d5a"];

// ---------------- outfits ----------------
/** René Laennec, 1816: dark frock coat, fair skin, dark hair worn plain */
export const LAENNEC: Outfit = {
  jacket: "#2c2622", pants: "#232028", boots: "#17130f", hat: "hair", hair: "#241611", hairTop: 0.36,
  buttons: "#c9a24e", skin: SKINS[0],
};
/** Laennec in 1826, dying: grey hair, paler skin, the same coat gone loose */
export const LAENNEC_OLD: Outfit = { ...LAENNEC, hair: "#a49a8c", skin: "#f2d3a7", build: "adult" };
/** the young patient: a cream nightdress, long brown hair, pale */
export const PATIENT: Outfit = {
  jacket: "#e6dcc2", pants: "#e6dcc2", boots: "#17130f", hat: "hair", hair: "#4a2c16", hairTop: 0.34, hairdo: "long",
  dress: "#e9dfc6", skin: "#f4d7b0",
};
/** the nephew: a young man in a dark blue-grey coat */
export const NEPHEW: Outfit = {
  jacket: "#39404e", pants: "#26242c", boots: "#17130f", hat: "hair", hair: "#1c110a", hairTop: 0.36,
  buttons: "#c9a24e", skin: SKINS[1],
};
/** ward doctors, variants by index: dark coats, one tophat, one pair of glasses */
export const doctor = (v: number): Outfit => ({
  jacket: ["#2e2a30", "#38302a", "#2a3038", "#33262a"][v % 4], pants: "#24222a", boots: "#14100c",
  hat: v === 1 ? "tophat" : "hair", hair: ["#2a1a10", "#574434", "#8a8070", "#1e130c"][v % 4], hairTop: 0.36,
  cap: "#221e26", moustache: v % 2 ? "#3a2a20" : undefined, glasses: v === 3, build: v % 3 === 2 ? "stout" : "adult",
  buttons: "#c9a24e", skin: SKINS[(v * 3 + 1) % 4],
});
/** courtyard children, variants by index (build "kid"; scale ~0.72 at staging) */
export const child = (v: number): Outfit => ({
  jacket: ["#7a4a2c", "#48606e", "#6e4a56"][v % 3], pants: "#3a3230", boots: "#1e1a18", hat: "hair",
  hair: ["#2e1c10", "#59391e", "#1c110a"][v % 3], hairTop: 0.38, build: "kid", skin: SKINS[(v + 1) % 4],
});
/** ward patients in bed: pale nightshirts / nightdresses, variants by index */
export const wardPatient = (v: number): Outfit => ({
  jacket: ["#ddd2b8", "#cfc8bd", "#d8c9c0"][v % 3], pants: "#cfc4ae", boots: "#17130f", hat: "hair",
  hair: ["#3a2614", "#6e5136", "#8a8070", "#241611"][v % 4], hairTop: 0.36,
  dress: v % 2 ? "#ded3ba" : undefined, skin: ["#f0cfa8", "#e8c39a", "#f4d7b0", "#e2b08a"][v % 4],
});

// ---------------- fx cards ----------------
/** a child's hand holding a pin, scratching (300x300): the forearm enters from
 *  the left, the pin tip rides the wood at (205, 205); k = scratch phase 0..1
 *  (the caller quantises it; the tip jitters along the grain and back) */
export const fxPinHand = (p: Pen, k: number) => {
  const jx = Math.sin(k * Math.PI * 2) * 10, jy = Math.abs(Math.sin(k * Math.PI * 2)) * -3;
  // sleeve + forearm
  p.poly([[0, 120], [120, 168], [150, 205], [96, 232], [0, 196]], "#48606e", 6);
  p.poly([[0, 120], [46, 132], [44, 190], [0, 196]], "#3a4e5c", 4);
  // hand
  p.ell(168, 208, 34, 24, "#eec39b", 5);
  p.ell(150, 192, 16, 12, "#eec39b", 4);
  // the pin: a steel sliver from the fingers down to the wood
  p.stroke([[182, 196], [205 + jx, 226 + jy]], 5, "#c9ccd2");
  p.stroke([[182, 196], [205 + jx, 226 + jy]], 2, "#eef1f4");
  // scratch ticks in the grain around the tip
  p.stroke([[196 + jx, 238], [214 + jx, 238]], 3, "#8a6a44");
  p.stroke([[188 + jx, 248], [220 + jx, 248]], 3, "#75582f");
};
/** vibration travelling along the beam (300x120): a row of arcs, phase k */
export const fxVibration = (p: Pen, k: number) => {
  for (let i = 0; i < 5; i++) {
    const x = 30 + i * 58, a = Math.max(0, Math.sin(k * Math.PI * 2 - i * 0.9));
    if (a < 0.15) continue;
    p.ell(x, 60, 10 + 12 * a, 16 + 18 * a, null, 4);
  }
};
/** an open ledger with abstract entry rows (no legible text) (320x240) */
export const fxLedger = (p: Pen) => {
  const g = p.g;
  g.fillStyle = "#5a3d26"; g.fillRect(6, 10, 308, 220);
  g.fillStyle = "#f1e7cd"; g.fillRect(16, 18, 138, 204); g.fillRect(166, 18, 138, 204);
  g.strokeStyle = "#a89a7a"; g.lineWidth = 3; g.strokeRect(16, 18, 138, 204); g.strokeRect(166, 18, 138, 204);
  for (let r = 0; r < 8; r++) {
    const y = 48 + r * 22;
    p.stroke([[28, y], [140 - ((r * 29) % 44), y]], 4, "#8a7c62");
    p.stroke([[178, y], [290 - ((r * 41) % 52), y]], 4, "#8a7c62");
  }
  p.stroke([[160, 20], [160, 220]], 4, "#7a5c38");
};
/** a sheet of paper, flat (k=0) to rolled into a tube (k=1) (300x300).
 *  The caller quantises k; intermediate steps curl the sheet's far edge up. */
export const fxPaper = (p: Pen, k: number) => {
  const g = p.g;
  if (k >= 0.85) {
    // the rolled tube, seen at an angle: a long cylinder with a spiral end
    p.poly([[70, 118], [238, 96], [238, 138], [70, 160]], "#f4ecd6", 5);
    p.ell(238, 117, 15, 21, "#e7dcc0", 5);
    p.ell(238, 117, 8, 12, "#cbbd97", 3);
    p.ell(70, 139, 13, 20, "#e7dcc0", 5);
    p.stroke([[70, 126], [238, 104]], 3, "#c9ba93");
    return;
  }
  const curl = k * 60;
  g.fillStyle = "#f4ecd6";
  g.beginPath();
  g.moveTo(52, 84); g.lineTo(248 - curl, 84 + curl * 0.4);
  g.quadraticCurveTo(268 - curl * 0.4, 150, 248 - curl, 216 - curl * 0.3);
  g.lineTo(52, 216); g.closePath(); g.fill();
  g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
  if (curl > 8) { // the curling edge shades as it lifts
    g.fillStyle = "rgba(160,140,100,0.35)";
    g.beginPath();
    g.moveTo(248 - curl, 84 + curl * 0.4); g.lineTo(248, 96); g.lineTo(248, 204); g.lineTo(248 - curl, 216 - curl * 0.3);
    g.quadraticCurveTo(268 - curl * 0.4, 150, 248 - curl, 84 + curl * 0.4);
    g.fill();
  }
};
