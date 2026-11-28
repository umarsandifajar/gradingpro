import React from "react";
import {
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
  staticFile,
  Img,
} from "remotion";

export const Scene1Hook4x5: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Animations
  const titleSpring = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 120 },
  });

  const subSpring = spring({
    frame: frame - 14,
    fps,
    config: { damping: 16, stiffness: 110 },
  });

  const cardSpring = spring({
    frame: frame - 22,
    fps,
    config: { damping: 18, stiffness: 100 },
  });

  // Outro transition
  const outroOpacity = interpolate(frame, [155, 175], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const outroScale = interpolate(frame, [155, 175], [1, 0.95], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "60px 50px 50px",
        opacity: outroOpacity,
        transform: `scale(${outroScale})`,
        zIndex: 10,
      }}
    >
      {/* Top Editorial Pill */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          padding: "8px 22px",
          borderRadius: 9999,
          background: "rgba(255, 255, 255, 0.08)",
          border: "1px solid rgba(255, 255, 255, 0.18)",
          backdropFilter: "blur(16px)",
          opacity: Math.max(0, titleSpring),
          transform: `translateY(${(1 - titleSpring) * -20}px)`,
        }}
      >
        <span style={{ fontSize: 16 }}>📸</span>
        <span
          style={{
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "#f472b6",
          }}
        >
          WEB STUDIO GRADING &amp; RETOUCH
        </span>
      </div>

      {/* Main Kinetic Typography Header */}
      <div style={{ textAlign: "center", marginTop: 8 }}>
        <h1
          style={{
            fontSize: 82,
            fontWeight: 800,
            letterSpacing: "-0.03em",
            lineHeight: 1.05,
            margin: 0,
            background: "linear-gradient(135deg, #ffffff 40%, #f472b6 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            opacity: Math.max(0, titleSpring),
            transform: `scale(${interpolate(titleSpring, [0, 1], [0.9, 1])})`,
          }}
        >
          GRADING PRO
        </h1>

        <div
          style={{
            marginTop: 12,
            fontSize: 34,
            fontWeight: 700,
            letterSpacing: "-0.01em",
            color: "#ffffff",
            opacity: Math.max(0, subSpring),
          }}
        >
          Editing Foto Kilat{" "}
          <span
            style={{
              background: "linear-gradient(135deg, #fbbf24, #f59e0b)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            Sat Set! ⚡
          </span>
        </div>

        <div
          style={{
            marginTop: 6,
            fontSize: 20,
            fontWeight: 600,
            letterSpacing: "0.06em",
            color: "#94a3b8",
            opacity: Math.max(0, subSpring),
          }}
        >
          by FajarUmarsandi
        </div>
      </div>

      {/* Hero Visual Card: App Mockup Floating */}
      <div
        style={{
          width: 520,
          height: 680,
          borderRadius: 30,
          background: "rgba(18, 22, 34, 0.9)",
          border: "2px solid rgba(255, 255, 255, 0.16)",
          boxShadow:
            "0 24px 60px rgba(0, 0, 0, 0.8), 0 0 45px rgba(244, 114, 182, 0.25)",
          overflow: "hidden",
          position: "relative",
          display: "flex",
          flexDirection: "column",
          opacity: Math.max(0, cardSpring),
          transform: `translateY(${(1 - cardSpring) * 60}px)`,
        }}
      >
        <Img
          src={staticFile("images/app_presets.png")}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />

        {/* Floating Feature Tags */}
        <div
          style={{
            position: "absolute",
            bottom: 24,
            left: 20,
            right: 20,
            display: "flex",
            justifyContent: "center",
            gap: 10,
          }}
        >
          <span
            style={{
              padding: "8px 16px",
              borderRadius: 9999,
              background: "rgba(9, 10, 15, 0.88)",
              border: "1px solid rgba(244, 114, 182, 0.4)",
              color: "#f472b6",
              fontSize: 16,
              fontWeight: 700,
              boxShadow: "0 6px 16px rgba(0,0,0,0.5)",
            }}
          >
            ✨ Meitu Skin Glow
          </span>
          <span
            style={{
              padding: "8px 16px",
              borderRadius: 9999,
              background: "rgba(9, 10, 15, 0.88)",
              border: "1px solid rgba(56, 189, 248, 0.4)",
              color: "#38bdf8",
              fontSize: 16,
              fontWeight: 700,
              boxShadow: "0 6px 16px rgba(0,0,0,0.5)",
            }}
          >
            🎞️ 54 Film LUTs
          </span>
        </div>
      </div>

      {/* Voiceover Editorial Subtitle Pill */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          padding: "10px 24px",
          borderRadius: 9999,
          background: "rgba(0, 0, 0, 0.65)",
          border: "1px solid rgba(255, 255, 255, 0.14)",
          backdropFilter: "blur(12px)",
          color: "#e2e8f0",
          fontSize: 20,
          fontWeight: 600,
          opacity: Math.max(0, subSpring),
        }}
      >
        <span>🎙️</span>
        <span>"Grading Pro! Web studio buat editing foto kilat sat set."</span>
      </div>
    </div>
  );
};
