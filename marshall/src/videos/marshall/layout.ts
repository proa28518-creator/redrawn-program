// layout.ts — the Marshall story's sets and marks (Perth, Australia, 1979–2005).
// Nine sets, far apart so nothing bleeds into another shot:
//   court   — Royal Perth Hospital exterior (shot 2)
//   lab     — Warren's pathology lab: microscope bench, slides (shots 3, 4, 15)
//   desk    — the doctors' common room / Marshall's desk (shots 5, 17)
//   stomach — inside-the-stomach diorama (shots 6, 14)
//   bench   — the culture bench: petri dishes and the beaker (shots 1, 7, 10)
//   scope   — the endoscopy room (shots 8, 9, 12, 13)
//   room    — Marshall's home, the sick days (shot 11)
//   ward    — the clinic: an ulcer patient treated the new way (shot 16)
//   hall    — the Nobel hall, Stockholm 2005 (shot 18)
// Marks are absolute world coordinates. The camera always works from +z
// looking toward -z. world.ts (kept from the rail engine) parks the hero
// beaker in "bench", a rolled chart in "ward", and the journal in "desk".
export type V3 = [number, number, number];
export type SetName = "court" | "lab" | "desk" | "stomach" | "bench" | "scope" | "room" | "ward" | "hall";

/** ground level of every set (build.ts's house/town helpers default to it) */
export const D0 = 0;

export const SET_O: Record<SetName, V3> = {
  court: [0, 0, 0],
  lab: [1000, 0, 0],
  desk: [2000, 0, 0],
  stomach: [3000, 0, 0],
  bench: [4000, 0, 0],
  scope: [5000, 0, 0],
  room: [6000, 0, 0],
  ward: [7000, 0, 0],
  hall: [8000, 0, 0],
};
export const at = (set: SetName, x: number, y: number, z: number): V3 => {
  const o = SET_O[set];
  return [o[0] + x, o[1] + y, o[2] + z];
};

// ---- court: hospital front ----
export const DOOR_POS: V3 = at("court", 0, 0, -3.4); // the hospital entrance

// ---- lab: microscope bench along the back wall (z = -1.6) ----
export const MICROSCOPE_TOP: V3 = at("lab", -0.5, 1.0, -1.6);
export const WARREN_SEAT: V3 = at("lab", -0.5, 0.52, -1.3); // sit-card base at the bench stool
export const MARSHALL_LAB: V3 = at("lab", 0.6, 0, -1.05); // standing beside Warren
export const SLIDE_POINT: V3 = at("lab", -0.18, 1.03, -1.5); // the biopsy slide on the bench
export const LAB_INSERT: V3 = at("lab", 1.55, 1.5, -1.7); // the "what he sees" insert card hangs here

// ---- desk: common room (shot 5) and Marshall's desk (shot 17) ----
export const DOC_A: V3 = at("desk", -1.6, 0, -1.1);
export const DOC_B: V3 = at("desk", 1.6, 0, -1.1);
export const PATIENT_DESK: V3 = at("desk", 0, 0.52, -1.45); // the ulcer patient, seated between them
export const CHILLI_POINT: V3 = at("desk", 1.6, 0.78, -0.95); // the chilli dish on the side table
export const DESK_TOP: V3 = at("desk", 0, 1.0, -1.3); // Marshall's desk surface (shot 17)
export const DESK_STACK: V3 = at("desk", 0.48, 1.07, -1.3); // top of the printed-copies stack
export const MARSHALL_DESK_SEAT: V3 = at("desk", 0, 0.52, -0.8); // seated at his desk

// ---- stomach interior ----
export const STOMACH_CENTER: V3 = at("stomach", 0, 1.15, -2.0); // where the fx cards play
export const ACID_POOL: V3 = at("stomach", 0, 0.35, -1.2);

// ---- bench: the culture bench (hero set) ----
export const BENCH_TOP: V3 = at("bench", 0, 0.98, -1.15); // bench surface centre
export const MARSHALL_BENCH: V3 = at("bench", 0.1, 0, -0.3); // Marshall standing at the bench
export const BEAKER_REST: V3 = at("bench", -0.35, 0.98, -1.15); // beaker bottom, at rest on the bench
export const DISH_A: V3 = at("bench", -0.8, 1.0, -1.03); // petri dish A rest (world.ts pocket keys)
export const BEAKER_MOUTH: V3 = at("bench", -0.29, 1.3, -1.12); // dishes converge above the beaker here
export const BEAKER_HAND: V3 = [MARSHALL_BENCH[0] + 0.24, 1.04, MARSHALL_BENCH[2] + 0.28]; // hand point, drink spans
export const BEAKER_LIP: V3 = [MARSHALL_BENCH[0] + 0.08, 1.41, MARSHALL_BENCH[2] + 0.16]; // mouth point, drink spans

// ---- scope: endoscopy room ----
export const SCOPE_BED: V3 = at("scope", 0, 0.62, -1.9); // Marshall on the bed (sit-card base)
export const SCOPE_DOCTOR: V3 = at("scope", -1.15, 0, -1.25); // the endoscopist
export const MONITOR_POINT: V3 = at("scope", 1.45, 1.45, -2.4); // monitor / insert card position

// ---- room: home, the sick days ----
export const MARSHALL_HOME: V3 = at("room", -0.45, 0, -0.75);
export const BASIN_POINT: V3 = at("room", -0.45, 0.72, -0.4);
export const WIFE_POS: V3 = at("room", 0.95, 0, -0.65);
export const BREATH_POINT: V3 = at("room", -0.05, 1.42, -0.5); // the foul-breath wisp drifts here

// ---- ward: the clinic ----
export const WARD_BED: V3 = at("ward", 0, 0.62, -2.0); // the ulcer patient, seated on the bed
export const CLINIC_DOCTOR: V3 = at("ward", -1.25, 0, -1.2);
export const WARD_INSERT: V3 = at("ward", 1.35, 1.35, -1.9); // bacteria cards beside the patient

// ---- hall: Nobel, 2005 ----
export const HALL_A: V3 = at("hall", -0.55, 0, -1.4); // Marshall, older
export const HALL_B: V3 = at("hall", 0.55, 0, -1.4); // Warren, older
export const MEDAL_POINT: V3 = at("hall", 0, 1.5, -1.35); // sparkle / glow centre between them
