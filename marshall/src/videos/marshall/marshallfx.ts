// marshallfx.ts — the Marshall story's cast outfits (Perth, 1980s) and its
// hand-drawn fx cards. Follows stethofx.ts patterns. No legible text anywhere:
// lettering on papers/journals is abstract strokes only (user rule: no text in
// picture; the narration carries the words).
import { Pen, Outfit } from "./toon";

export const INK = "#241d26";
const SKINS = ["#eec39b", "#e2b08a", "#d9a06f", "#c98d5a"];

// ---------------- outfits ----------------
/** Barry Marshall, 1984: young registrar, white coat over shirt and tie colours */
export const MARSHALL: Outfit = {
  jacket: "#e9e5da", pants: "#33363f", boots: "#17130f", hat: "hair", hair: "#4a3220", hairTop: 0.36,
  buttons: "#8a8f98", skin: SKINS[0],
};
/** Marshall in 2005: the same man, grey at the temples, darker suit for Stockholm */
export const MARSHALL_OLD: Outfit = {
  ...MARSHALL, jacket: "#2e3138", pants: "#232028", hair: "#8d8578", skin: "#f0cda6",
};
/** J. Robin Warren: pathologist, older, grey hair, round glasses, pale lab coat */
export const WARREN: Outfit = {
  jacket: "#ddd6c6", pants: "#3a3630", boots: "#17130f", hat: "hair", hair: "#8a8578", hairTop: 0.34,
  glasses: true, moustache: "#7a7468", buttons: "#8a8f98", skin: SKINS[1],
};
/** Warren in 2005: white-haired, dark suit */
export const WARREN_OLD: Outfit = {
  ...WARREN, jacket: "#33302c", pants: "#26242c", hair: "#cfc9bc", skin: "#f0cda6",
};
/** senior doctors, variants by index: the confident establishment of 1984 */
export const doctor = (v: number): Outfit => ({
  jacket: ["#e3ded2", "#cfd4d8", "#e9e5da", "#d8d2c4"][v % 4], pants: "#2c2a30", boots: "#14100c",
  hat: "hair", hair: ["#2a1a10", "#574434", "#8a8070", "#1e130c"][v % 4], hairTop: 0.36,
  moustache: v % 2 ? "#3a2a20" : undefined, glasses: v === 3, build: v % 3 === 2 ? "stout" : "adult",
  buttons: "#8a8f98", skin: SKINS[(v * 3 + 1) % 4],
});
/** the ulcer patient: pale, in a clinic gown */
export const PATIENT_WARD: Outfit = {
  jacket: "#cfe0e8", pants: "#b9cdd8", boots: "#17130f", hat: "hair", hair: "#3a2614", hairTop: 0.36,
  dress: "#d7e6ee", skin: "#f0cfa8",
};
/** Marshall's wife: a home dress, long dark hair */
export const WIFE: Outfit = {
  jacket: "#a34a5e", pants: "#7c3547", boots: "#17130f", hat: "hair", hair: "#2e1a10", hairTop: 0.34,
  hairdo: "long", dress: "#b05268", skin: SKINS[1],
};

// ---------------- fx cards ----------------
/** What Warren sees: a field of spiral bacteria on pink mucosa (300x300).
 *  k = density/wiggle phase 0..1 (the caller quantises it). */
export const fxSpirals = (p: Pen, k = 0) => {
  const g = p.g;
  p.ell(150, 150, 146, 146, "#d98a8a", 5);
  p.ell(150, 150, 128, 128, "#e39a97", 0);
  // soft mucosal folds
  for (let i = 0; i < 5; i++) {
    g.strokeStyle = "rgba(178,90,90,0.5)"; g.lineWidth = 7; g.beginPath();
    g.arc(60 + i * 46, 320, 120 + i * 9, Math.PI * 1.15, Math.PI * 1.75); g.stroke();
  }
  // the spirals: little corkscrews in deep violet-red
  const offs: [number, number, number][] = [
    [70, 80, 0.3], [140, 62, 1.4], [215, 88, 2.2], [95, 150, 0.9], [180, 140, 1.9],
    [245, 165, 0.5], [60, 215, 1.7], [135, 225, 2.6], [215, 235, 1.1], [255, 60, 2.9],
    [110, 105, 2.0], [200, 195, 0.1],
  ];
  for (const [x, y, r] of offs) {
    g.save(); g.translate(x, y); g.rotate(r + 0.15 * Math.sin(k * 6 + x));
    g.strokeStyle = "#6e2438"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath();
    for (let s = 0; s <= 20; s++) {
      const u = s / 20, px = -22 + 44 * u, py = 9 * Math.sin(u * Math.PI * 3);
      if (s === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.stroke(); g.restore();
  }
};
/** Healthy stomach lining: smooth pink, soft folds (300x240). */
export const fxStomachPink = (p: Pen) => {
  const g = p.g;
  p.poly([[6, 6], [294, 6], [294, 234], [6, 234]], "#e8a0a0", 4);
  for (let i = 0; i < 6; i++) {
    g.strokeStyle = "rgba(190,105,105,0.55)"; g.lineWidth = 9; g.beginPath();
    g.moveTo(10, 30 + i * 36); g.bezierCurveTo(90, 14 + i * 36, 200, 48 + i * 36, 292, 28 + i * 36); g.stroke();
  }
  const wash = g.createRadialGradient(150, 110, 10, 150, 110, 190);
  wash.addColorStop(0, "rgba(255,220,215,0.35)"); wash.addColorStop(1, "rgba(255,220,215,0)");
  g.fillStyle = wash; g.fillRect(0, 0, 300, 240);
};
/** Inflamed lining: angry red, white specks, spirals crowding in (300x240).
 *  k = how far the inflammation has taken hold, 0..1. */
export const fxStomachRed = (p: Pen, k = 1) => {
  const g = p.g;
  p.poly([[6, 6], [294, 6], [294, 234], [6, 234]], "#c4504e", 4);
  for (let i = 0; i < 6; i++) {
    g.strokeStyle = "rgba(140,40,42,0.6)"; g.lineWidth = 10; g.beginPath();
    g.moveTo(10, 30 + i * 36); g.bezierCurveTo(90, 12 + i * 36, 200, 50 + i * 36, 292, 26 + i * 36); g.stroke();
  }
  // white-cell specks
  for (let i = 0; i < 26; i++) {
    const x = 18 + ((i * 67) % 264), y = 20 + ((i * 41) % 200);
    p.ell(x, y, 3.5, 3.5, "rgba(250,240,225,0.85)", 0);
  }
  // the crater that is coming (an ulcer dent), grows with k
  if (k > 0.03) {
    const r = 34 * k, wash = g.createRadialGradient(205, 150, 2, 205, 150, r + 8);
    wash.addColorStop(0, "rgba(70,16,20,0.9)"); wash.addColorStop(0.7, "rgba(110,26,28,0.55)"); wash.addColorStop(1, "rgba(110,26,28,0)");
    g.fillStyle = wash; g.beginPath(); g.arc(205, 150, r + 8, 0, 7); g.fill();
  }
  // spirals on the surface
  for (const [x, y, r] of [[70, 70, 0.4], [150, 100, 1.8], [235, 70, 2.4], [95, 180, 1.2], [180, 205, 0.8]] as [number, number, number][]) {
    g.save(); g.translate(x, y); g.rotate(r);
    g.strokeStyle = "#57182c"; g.lineWidth = 5; g.lineCap = "round"; g.beginPath();
    for (let s = 0; s <= 16; s++) { const u = s / 16, px = -17 + 34 * u, py = 7 * Math.sin(u * Math.PI * 3); if (s === 0) g.moveTo(px, py); else g.lineTo(px, py); }
    g.stroke(); g.restore();
  }
};
/** The foul breath: a green wisp (200x200), drawn soft by the caller. */
export const fxBreath = (p: Pen, k = 0) => {
  const g = p.g;
  for (let i = 0; i < 3; i++) {
    g.strokeStyle = `rgba(110,170,80,${0.75 - i * 0.18})`; g.lineWidth = 8 - i; g.lineCap = "round"; g.beginPath();
    const y0 = 140 - i * 38;
    for (let s = 0; s <= 24; s++) {
      const u = s / 24, x = 20 + 150 * u, y = y0 + 16 * Math.sin(u * Math.PI * 2.4 + k * 4 + i);
      if (s === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }
};
/** A Nobel medal: gold disc and ribbon (200x260). */
export const fxMedal = (p: Pen) => {
  const g = p.g;
  p.poly([[78, 6], [100, 66], [122, 6], [140, 6], [112, 78], [88, 78], [60, 6]], "#31517d", 3);
  p.ell(100, 148, 62, 62, "#d9a441", 5);
  p.ell(100, 148, 48, 48, "#eec25e", 2);
  const wash = g.createRadialGradient(78, 122, 4, 100, 148, 66);
  wash.addColorStop(0, "rgba(255,246,200,0.75)"); wash.addColorStop(1, "rgba(255,246,200,0)");
  g.fillStyle = wash; g.beginPath(); g.arc(100, 148, 64, 0, 7); g.fill();
};
/** The chilli dish for the dogma gag (200x140): red peppers on a plate. */
export const fxChilli = (p: Pen) => {
  p.ell(100, 78, 92, 52, "#e8e2d2", 4);
  p.ell(100, 74, 78, 42, "#f4efe2", 0);
  for (const [x, y, r] of [[70, 66, 0.5], [112, 82, -0.4], [128, 58, 0.9]] as [number, number, number][]) {
    const g = p.g;
    g.save(); g.translate(x, y); g.rotate(r);
    g.fillStyle = "#b03028"; g.beginPath();
    g.moveTo(-26, 0); g.bezierCurveTo(-8, -11, 20, -8, 28, 3); g.bezierCurveTo(14, 10, -10, 10, -26, 0); g.fill();
    g.strokeStyle = "#3f7038"; g.lineWidth = 4; g.beginPath(); g.moveTo(26, 2); g.quadraticCurveTo(34, -4, 36, -10); g.stroke();
    g.restore();
  }
};
