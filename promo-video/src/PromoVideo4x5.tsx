import React from "react";
import {
  Sequence,
  Audio,
  staticFile,
  useCurrentFrame,
  interpolate,
} from "remotion";
import { Scene1Hook4x5 } from "./scenes4x5/Scene1Hook4x5";
import { Scene2Presets4x5 } from "./scenes4x5/Scene2Presets4x5";
import { Scene3Beauty4x5 } from "./scenes4x5/Scene3Beauty4x5";
import { Scene4BokehFrames4x5 } from "./scenes4x5/Scene4BokehFrames4x5";
import { Scene5CTA4x5 } from "./scenes4x5/Scene5CTA4x5";

export const PromoVideo4x5: React.FC = () => {
  const frame = useCurrentFrame();

  // Subtle floating background ambient lighting
  const glowY = interpolate(frame, [0, 900], [15, 75]);

  return (
    <div
      style={{
        width: 1080,
        height: 1350,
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
          width: 800,
          height: 800,
          transform: "translate(-50%, -50%)",
          background:
            "radial-gradient(circle, rgba(244,114,182,0.18) 0%, rgba(56,189,248,0.12) 40%, rgba(9,10,15,0) 70%)",
          filter: "blur(90px)",
          pointerEvents: "none",
          zIndex: 1,
        }}
      />

      {/* Background Music (Warm Lo-fi Ambient, Ducked so Female VO is Crisp & Clear) */}
      <Audio src={staticFile("audio/bgm.mp3")} volume={0.24} />

      {/* Female Voiceover Tracks (Synchronized slide per slide) */}
      {/* Scene 1 VO */}
      <Sequence from={15} durationInFrames={160}>
        <Audio src={staticFile("audio/vo_scene1.mp3")} volume={1.0} />
      </Sequence>

      {/* Scene 2 VO */}
      <Sequence from={185} durationInFrames={185}>
        <Audio src={staticFile("audio/vo_scene2.mp3")} volume={1.0} />
      </Sequence>

      {/* Scene 3 VO */}
      <Sequence from={370} durationInFrames={175}>
        <Audio src={staticFile("audio/vo_scene3.mp3")} volume={1.0} />
      </Sequence>

      {/* Scene 4 VO */}
      <Sequence from={550} durationInFrames={205}>
        <Audio src={staticFile("audio/vo_scene4.mp3")} volume={1.0} />
      </Sequence>

      {/* Scene 5 VO (CTA) */}
      <Sequence from={755} durationInFrames={140}>
        <Audio src={staticFile("audio/vo_scene5.mp3")} volume={1.0} />
      </Sequence>

      {/* Synchronized Sound Effects */}
      <Sequence from={25} durationInFrames={30}>
        <Audio src={staticFile("audio/shutter.wav")} volume={0.4} />
      </Sequence>
      <Sequence from={165} durationInFrames={30}>
        <Audio src={staticFile("audio/swoosh.wav")} volume={0.35} />
      </Sequence>
      <Sequence from={180} durationInFrames={40}>
        <Audio src={staticFile("audio/chime.wav")} volume={0.4} />
      </Sequence>
      <Sequence from={350} durationInFrames={30}>
        <Audio src={staticFile("audio/swoosh.wav")} volume={0.35} />
      </Sequence>
      <Sequence from={365} durationInFrames={40}>
        <Audio src={staticFile("audio/chime.wav")} volume={0.4} />
      </Sequence>
      <Sequence from={530} durationInFrames={30}>
        <Audio src={staticFile("audio/swoosh.wav")} volume={0.35} />
      </Sequence>
      <Sequence from={545} durationInFrames={40}>
        <Audio src={staticFile("audio/chime.wav")} volume={0.4} />
      </Sequence>
      <Sequence from={735} durationInFrames={30}>
        <Audio src={staticFile("audio/swoosh.wav")} volume={0.4} />
      </Sequence>
      <Sequence from={750} durationInFrames={40}>
        <Audio src={staticFile("audio/chime.wav")} volume={0.5} />
      </Sequence>

      {/* ==========================================================
          VISUAL SCENES (Ratio 4:5, 30s = 900 frames at 30 fps)
          ========================================================== */}
      {/* Scene 1: Hook (0 - 5.8s / 175 frames) */}
      <Sequence from={0} durationInFrames={175}>
        <Scene1Hook4x5 />
      </Sequence>

      {/* Scene 2: 54 Film 3D LUT Presets (5.8s - 12.0s / 185 frames) */}
      <Sequence from={175} durationInFrames={185}>
        <Scene2Presets4x5 />
      </Sequence>

      {/* Scene 3: Meitu Beauty Retouch & Radiance (12.0s - 18.0s / 180 frames) */}
      <Sequence from={360} durationInFrames={180}>
        <Scene3Beauty4x5 />
      </Sequence>

      {/* Scene 4: Optical Bokeh & 35mm Vintage Frames (18.0s - 24.7s / 200 frames) */}
      <Sequence from={540} durationInFrames={200}>
        <Scene4BokehFrames4x5 />
      </Sequence>

      {/* Scene 5: Climax & CTA "Mau linknya ? Klik bio" (24.7s - 30.0s / 160 frames) */}
      <Sequence from={740} durationInFrames={160}>
        <Scene5CTA4x5 />
      </Sequence>
    </div>
  );
};
