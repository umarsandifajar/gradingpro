import React from "react";
import {
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
  staticFile,
  Img,
} from "remotion";

export const Scene4BokehFrames4x5: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Entrance
  const introSpring = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 120 },
  });

  // Outro transition
  const outroOpacity = interpolate(frame, [180, 200], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const outroScale = interpolate(frame, [180, 200], [1, 0.95], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const dateGlow = 0.85 + 0.15 * Math.sin(frame * 0.3);
  const lenses = ["50mm f/1.2", "85mm f/1.4", "Helios 58mm", "Anamorphic"];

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
      {/* Category Pill */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          padding: "8px 22px",
          borderRadius: 9999,
          background: "rgba(56, 189, 248, 0.12)",
          border: "1px solid rgba(56, 189, 248, 0.35)",
          backdropFilter: "blur(16px)",
          opacity: Math.max(0, introSpring),
        }}
      >
        <span style={{ fontSize: 18 }}>🎯</span>
        <span
          style={{
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "#38bdf8",
          }}
        >
          OPTICAL BOKEH &amp; 35MM FRAMES
        </span>
      </div>

      {/* Title */}
      <div style={{ textAlign: "center", marginTop: 8 }}>
        <h2
          style={{
            fontSize: 66,
            fontWeight: 800,
            letterSpacing: "-0.02em",
            lineHeight: 1.1,
            margin: 0,
            background: "linear-gradient(135deg, #ffffff 40%, #38bdf8 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            opacity: Math.max(0, introSpring),
          }}
        >
          Bokeh Optik &amp; Bingkai Analog
        </h2>
        <p
          style={{
            marginTop: 8,
            fontSize: 26,
            fontWeight: 600,
            color: "#cbd5e1",
            opacity: Math.max(0, introSpring),
          }}
        >
          Simulasi lensa bukaan f/1.2 &amp; cap tanggal nostalgia
        </p>
      </div>

      {/* 35mm Roll Film Frame Mockup */}
      <div
        style={{
          width: 820,
          height: 680,
          background: "#111111",
          borderRadius: 24,
          border: "2px solid rgba(255, 255, 255, 0.15)",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.9)",
          overflow: "hidden",
          position: "relative",
          display: "flex",
          flexDirection: "column",
          padding: "54px 24px",
          opacity: Math.max(0, introSpring),
        }}
      >
        {/* Top 35mm Film Sprocket Bar */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 54,
            background: "#141416",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-around",
            padding: "0 16px",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          {[...Array(9)].map((_, i) => (
            <div
              key={i}
              style={{
                width: 28,
                height: 32,
                borderRadius: 5,
                background: "#08080a",
                border: "1px solid rgba(255,255,255,0.12)",
              }}
            />
          ))}
          <span
            style={{
              position: "absolute",
              right: 32,
              fontSize: 13,
              fontFamily: "monospace",
              color: "#f59e0b",
              fontWeight: 700,
              letterSpacing: "0.15em",
            }}
          >
            KODAK 400 • 24A
          </span>
        </div>

        {/* Inner Photo with Optical Bokeh */}
        <div
          style={{
            flex: 1,
            position: "relative",
            overflow: "hidden",
            borderRadius: 10,
          }}
        >
          <Img
            src={staticFile("images/portrait.jpg")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />

          {/* Glowing Orange 7-Segment Date Stamp */}
          <div
            style={{
              position: "absolute",
              bottom: 24,
              right: 28,
              fontFamily:
                '"Segment7", "SF Mono", "Consolas", "Courier New", monospace',
              fontSize: 32,
              fontWeight: 800,
              color: "#ff6d00",
              letterSpacing: "0.12em",
              textShadow: `0 0 14px rgba(255, 109, 0, ${dateGlow}), 0 0 26px rgba(255, 60, 0, 0.6)`,
            }}
          >
            '98 11 26
          </div>

          {/* Lens Badge Overlay */}
          <div
            style={{
              position: "absolute",
              top: 18,
              left: 18,
              padding: "8px 16px",
              borderRadius: 9999,
              background: "rgba(9, 10, 15, 0.82)",
              backdropFilter: "blur(12px)",
              border: "1px solid rgba(56, 189, 248, 0.4)",
              color: "#38bdf8",
              fontSize: 16,
              fontWeight: 700,
            }}
          >
            📷 Lensa 50mm f/1.2 Bokeh
          </div>
        </div>

        {/* Bottom 35mm Film Sprocket Bar */}
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: 54,
            background: "#141416",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-around",
            padding: "0 16px",
            borderTop: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          {[...Array(9)].map((_, i) => (
            <div
              key={i}
              style={{
                width: 28,
                height: 32,
                borderRadius: 5,
                background: "#08080a",
                border: "1px solid rgba(255,255,255,0.12)",
              }}
            />
          ))}
          <span
            style={{
              position: "absolute",
              left: 32,
              fontSize: 13,
              fontFamily: "monospace",
              color: "#f59e0b",
              fontWeight: 700,
              letterSpacing: "0.15em",
            }}
          >
            SAFETY FILM • 25
          </span>
        </div>
      </div>

      {/* Lens Chips */}
      <div
        style={{
          display: "flex",
          gap: 12,
          opacity: Math.max(0, introSpring),
        }}
      >
        {lenses.map((lens, i) => (
          <div
            key={i}
            style={{
              padding: "8px 18px",
              borderRadius: 9999,
              background:
                i === 0 ? "rgba(56, 189, 248, 0.18)" : "rgba(22, 27, 40, 0.8)",
              border:
                i === 0 ? "1px solid #38bdf8" : "1px solid rgba(255,255,255,0.12)",
              color: i === 0 ? "#ffffff" : "#94a3b8",
              fontSize: 16,
              fontWeight: 700,
            }}
          >
            {lens}
          </div>
        ))}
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
          opacity: Math.max(0, introSpring),
        }}
      >
        <span>🎙️</span>
        <span>"Efek bokeh lensa kamera, bingkai 35 milimeter, dan cap tanggal nostalgia."</span>
      </div>
    </div>
  );
};
