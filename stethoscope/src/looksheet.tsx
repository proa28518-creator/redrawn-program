// looksheet.tsx — standalone entry for the hero prop look sheet (bible/
// environment.md: build the hero prop alone first, 6 angles on a neutral
// floor). Render with:
//   COMP=TubeLook node scripts/bridge-stills.mjs out/stethoscope/tube_ 0,1,2,3,4,5 1
// (BRIDGE_ENTRY=src/looksheet.tsx). Frames: 0 front, 1 three-quarter right,
// 2 three-quarter left, 3 side, 4 top, 5 close-up of the chest bell.
import React, { useMemo } from "react";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildTubeMesh, buildTubeHalf } from "./videos/stethoscope/sets";
import { lam } from "./videos/stethoscope/build";

const ANGLES: { pos: [number, number, number]; look: [number, number, number] }[] = [
  { pos: [0, 0.22, 0.85], look: [0, 0.15, 0] },
  { pos: [0.6, 0.32, 0.6], look: [0, 0.14, 0] },
  { pos: [-0.6, 0.32, 0.6], look: [0, 0.14, 0] },
  { pos: [0.85, 0.18, 0], look: [0, 0.15, 0] },
  { pos: [0.28, 0.95, 0.28], look: [0, 0.1, 0] },
  { pos: [0.16, 0.1, 0.3], look: [0, 0.045, 0] },
];

const Scene: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const root = useMemo(() => {
    const g = new THREE.Group();
    const floorDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.04, 40), lam("lookFloor", () => ({ color: "#8f8a80" })));
    floorDisc.position.y = -0.02; floorDisc.receiveShadow = true;
    g.add(floorDisc);
    const wood = lam("stHeroWood", () => ({ color: "#a5763e" }));
    const tube = buildTubeMesh(wood);
    g.add(tube);
    // the two halves, lying in front, and a 30 cm scale bar
    const hA = buildTubeHalf(wood, false); hA.position.set(-0.34, 0.024, 0.3); hA.rotation.z = Math.PI / 2; hA.rotation.y = 0.25;
    const hB = buildTubeHalf(wood, true); hB.position.set(-0.34 + 0.155, 0.024, 0.3); hB.rotation.z = Math.PI / 2; hB.rotation.y = 0.25;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.012, 0.03), lam("lookBar", () => ({ color: "#2e2a30" })));
    bar.position.set(0.3, 0.006, 0.3);
    g.add(hA, hB, bar);
    const hemi = new THREE.HemisphereLight("#e8ecf4", "#5c5348", 1.15);
    const sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    sun.position.set(1.6, 2.4, 1.2); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -1; sun.shadow.camera.right = 1; sun.shadow.camera.top = 1; sun.shadow.camera.bottom = -1;
    sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 8;
    g.add(hemi, sun, sun.target);
    return g;
  }, []);
  const a = ANGLES[Math.min(f, ANGLES.length - 1)];
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...a.pos); cam.up.set(0, 1, 0); cam.lookAt(...a.look);
  cam.fov = 38; cam.near = 0.05; cam.far = 60; cam.updateProjectionMatrix();
  scene.background = new THREE.Color("#b9bec8");
  return <primitive object={root} dispose={null} />;
};

export const TubeLook: React.FC = () => (
  <AbsoluteFill style={{ background: "#b9bec8" }}>
    <ThreeCanvas width={900} height={900} shadows="soft" gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: 38, near: 0.05, far: 60 }}>
      <Scene />
    </ThreeCanvas>
  </AbsoluteFill>
);

const Root: React.FC = () => (
  <Composition id="TubeLook" component={TubeLook} durationInFrames={6} fps={30} width={900} height={900} />
);
registerRoot(Root);
