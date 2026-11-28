import React from "react";
import {
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
  staticFile,
  Img,
} from "remotion";

export const Scene1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Animations
  const titleSpring = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 120 },
  });

  const subSpring = spring({
    frame: frame - 18,
    fps,
    config: { damping: 16, stiffness: 110 },
  });

  const cardSpring = spring({
    frame: frame - 28,
    fps,
    config: { damping: 18, stiffness: 100 },
  });

  // Outro transition
  const outroOpacity = interpolate(frame, [140, 160], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const outroScale = interpolate(frame, [140, 160], [1, 0.94], {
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
        padding: "110px 60px 80px",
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
          padding: "10px 24px",
          borderRadius: 9999,
          background: "rgba(255, 255, 255, 0.08)",
          border: "1px solid rgba(255, 255, 255, 0.18)",
          backdropFilter: "blur(16px)",
          opacity: Math.max(0, titleSpring),
          transform: `translateY(${(1 - titleSpring) * -30}px)`,
        }}
      >
        <span style={{ fontSize: 18 }}>📸</span>
        <span
          style={{
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            color: "#f472b6",
          }}
        >
          WEB STUDIO GRADING & RETOUCH
        </span>
      </div>

      {/* Main Kinetic Typography Header */}
      <div style={{ textAlign: "center", marginTop: 20 }}>
        <h1
          style={{
            fontSize: 98,
            fontWeight: 800,
            letterSpacing: "-0.03em",
            lineHeight: 1.05,
            margin: 0,
            background: "linear-gradient(135deg, #ffffff 40%, #f472b6 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            opacity: Math.max(0, titleSpring),
            transform: `scale(${interpolate(titleSpring, [0, 1], [0.85, 1])})`,
          }}
        >
          GRADING PRO
        </h1>

        <div
          style={{
            marginTop: 18,
            fontSize: 42,
            fontWeight: 700,
            letterSpacing: "-0.01em",
            color: "#ffffff",
            opacity: Math.max(0, subSpring),
            transform: `translateY(${(1 - subSpring) * 20}px)`,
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
            marginTop: 10,
            fontSize: 24,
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
          width: 620,
          height: 1040,
          borderRadius: 36,
          background: "rgba(18, 22, 34, 0.9)",
          border: "2px solid rgba(255, 255, 255, 0.16)",
          boxShadow:
            "0 30px 80px rgba(0, 0, 0, 0.8), 0 0 50px rgba(244, 114, 182, 0.25)",
          overflow: "hidden",
          position: "relative",
          display: "flex",
          flexDirection: "column",
          opacity: Math.max(0, cardSpring),
          transform: `translateY(${(1 - cardSpring) * 80}px) scale(${interpolate(cardSpring, [0, 1], [0.92, 1])})`,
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
            bottom: 40,
            left: 30,
            right: 30,
            display: "flex",
            justifyContent: "center",
            gap: 14,
          }}
        >
          <span
            style={{
              padding: "10px 20px",
              borderRadius: 9999,
              background: "rgba(9, 10, 15, 0.85)",
              border: "1px solid rgba(244, 114, 182, 0.4)",
              color: "#f472b6",
              fontSize: 18,
              fontWeight: 700,
              boxShadow: "0 6px 20px rgba(0,0,0,0.5)",
            }}
          >
            ✨ Meitu Skin Glow
          </span>
          <span
            style={{
              padding: "10px 20px",
              borderRadius: 9999,
              background: "rgba(9, 10, 15, 0.85)",
              border: "1px solid rgba(56, 189, 248, 0.4)",
              color: "#38bdf8",
              fontSize: 18,
              fontWeight: 700,
              boxShadow: "0 6px 20px rgba(0,0,0,0.5)",
            }}
          >
            🎞️ 54 Film LUTs
          </span>
        </div>
      </div>

      {/* Bottom Subtle Swipe Hint */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          color: "#64748b",
          fontSize: 22,
          fontWeight: 600,
          opacity: Math.max(0, subSpring),
        }}
      >
        <span>Langsung di Browser</span>
        <span>•</span>
        <span>Tanpa Install App</span>
        <span>•</span>
        <span>100% Gratis</span>
      </div>
    </div>
  );
};
