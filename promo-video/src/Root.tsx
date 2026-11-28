import React from "react";
import { Composition } from "remotion";
import { PromoVideo } from "./PromoVideo";
import { PromoVideo4x5 } from "./PromoVideo4x5";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* 9:16 Instagram Reels / Stories format */}
      <Composition
        id="GradingProPromo"
        component={PromoVideo}
        durationInFrames={900}
        fps={30}
        width={1080}
        height={1920}
      />

      {/* 4:5 Instagram Feed format with Female Voiceover */}
      <Composition
        id="GradingProPromo4x5"
        component={PromoVideo4x5}
        durationInFrames={900}
        fps={30}
        width={1080}
        height={1350}
      />
    </>
  );
};
