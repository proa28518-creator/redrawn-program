import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/marshall/Bridge";

// Rail-template composition (Bridge.tsx is the template's composition file; it is
// rewritten for the Marshall story in the build phase). 1080x1920 @ 30 fps;
// the final export renders at scale 1.3333333333333333 -> 1440x2560.
export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="MarshallShort"
      component={BridgeShort}
      durationInFrames={BRIDGE_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  );
};
