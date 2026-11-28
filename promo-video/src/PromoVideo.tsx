import React from "react";
import {
  Sequence,
  Audio,
  staticFile,
  useCurrentFrame,
  interpolate,
} from "remotion";
import { Scene1Hook } from "./scenes/Scene1Hook";
import { Scene2Presets } from "./scenes/Scene2Presets";
import { Scene3Beauty } from "./scenes/Scene3Beauty";
import { Scene4BokehFrames } from "./scenes/Scene4BokehFrames";
import { Scene5CTA } from "./scenes/Scene5CTA";

export const PromoVideo: React.FC = () => {
  const frame = useCurrentFrame();

  // Subtle floating background ambient lighting
  const glowY = interpolate(frame, [0, 900], [10, 80]);

  return (
    <div
      style={{
        width: 1080,
        height: 1920,
        backgroundColor: "#08090d",
        color: "#ffffff",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", "SF Pro Display", sans-serif',
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Editorial Ambient Background Glow */}
      <div
        style={{
          position: "absolute",
          top: `${glowY}%`,
          left: "50%",
          width: 900,
          height: 900,
          transform: "translate(-50%, -50%)",
          background:
            "radial-gradient(circle, rgba(244,114,182,0.18) 0%, rgba(56,189,248,0.12) 40%, rgba(9,10,15,0) 70%)",
          filter: "blur(90px)",
          pointerEvents: "none",
          zIndex: 1,
        }}
      />

      {/* Global Background Music (Gentle Joyful Lo-fi Chill) */}
      <Audio src={staticFile("audio/bgm.mp3")} volume={0.88} />

      {/* Synchronized Sound Effects */}
      {/* Scene 1 Shutter intro */}
      <Sequence from={28} durationInFrames={30}>
        <Audio src={staticFile("audio/shutter.wav")} volume={0.65} />
      </Sequence>
      {/* Scene 1 -> 2 Transition */}
      <Sequence from={145} durationInFrames={30}>
        <Audio src={staticFile("audio/swoosh.wav")} volume={0.45} />
      </Sequence>
      <Sequence from={175} durationInFrames={40}>
        <Audio src={staticFile("audio/chime.wav")} volume={0.5} />
      </Sequence>

      {/* Scene 2 -> 3 Transition */}
      <Sequence from={325} durationInFrames={30}>
        <Audio src={staticFile("audio/swoosh.wav")} volume={0.45} />
      </Sequence>
      <Sequence from={360} durationInFrames={30}>
        <Audio src={staticFile("audio/shutter.wav")} volume={0.55} />
      </Sequence>
      <Sequence from={390} durationInFrames={40}>
        <Audio src={staticFile("audio/chime.wav")} volume={0.5} />
      </Sequence>

      {/* Scene 3 -> 4 Transition */}
      <Sequence from={505} durationInFrames={30}>
        <Audio src={staticFile("audio/swoosh.wav")} volume={0.45} />
      </Sequence>
      <Sequence from={540} durationInFrames={30}>
        <Audio src={staticFile("audio/shutter.wav")} volume={0.55} />
      </Sequence>
      <Sequence from={570} durationInFrames={40}>
        <Audio src={staticFile("audio/chime.wav")} volume={0.5} />
      </Sequence>

      {/* Scene 4 -> 5 Climax CTA */}
      <Sequence from={685} durationInFrames={30}>
        <Audio src={staticFile("audio/swoosh.wav")} volume={0.5} />
      </Sequence>
      <Sequence from={715} durationInFrames={40}>
        <Audio src={staticFile("audio/chime.wav")} volume={0.65} />
      </Sequence>
      <Sequence from={750} durationInFrames={30}>
        <Audio src={staticFile("audio/shutter.wav")} volume={0.6} />
      </Sequence>

      {/* ==========================================================
          VISUAL SCENES (30 seconds = 900 frames at 30 fps)
          ========================================================== */}
      {/* Scene 1: Hook & Title Reveal (0 - 5.3s / 160 frames) */}
      <Sequence from={0} durationInFrames={160}>
        <Scene1Hook />
      </Sequence>

      {/* Scene 2: 54 Film 3D LUT Presets (5.3s - 11.3s / 180 frames) */}
      <Sequence from={160} durationInFrames={180}>
        <Scene2Presets />
      </Sequence>

      {/* Scene 3: Meitu Beauty Retouch & Radiance (11.3s - 17.3s / 180 frames) */}
      <Sequence from={340} durationInFrames={180}>
        <Scene3Beauty />
      </Sequence>

      {/* Scene 4: Optical Bokeh & 35mm Vintage Frames (17.3s - 23.3s / 180 frames) */}
      <Sequence from={520} durationInFrames={180}>
        <Scene4BokehFrames />
      </Sequence>

      {/* Scene 5: Climax & CTA "Mau linknya ? Klik bio" (23.3s - 30s / 200 frames) */}
      <Sequence from={700} durationInFrames={200}>
        <Scene5CTA />
      </Sequence>
    </div>
  );
};
