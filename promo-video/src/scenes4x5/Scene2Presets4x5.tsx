import React from "react";
import {
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
  staticFile,
  Img,
} from "remotion";

export const Scene2Presets4x5: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Entrance
  const introSpring = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 120 },
  });

  // Split slider movement across the image
  const splitPos = interpolate(
    frame,
    [10, 60, 115, 165],
    [35, 75, 45, 50],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Outro transition
  const outroOpacity = interpolate(frame, [165, 185], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const outroScale = interpolate(frame, [165, 185], [1, 0.95], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const brands = [
    { name: "FUJIFILM", color: "#10b981" },
    { name: "KODAK", color: "#fbbf24" },
    { name: "LEICA", color: "#f43f5e" },
    { name: "HASSELBLAD", color: "#f97316" },
  ];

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
          background: "rgba(251, 191, 36, 0.12)",
          border: "1px solid rgba(251, 191, 36, 0.35)",
          backdropFilter: "blur(16px)",
          opacity: Math.max(0, introSpring),
        }}
      >
        <span style={{ fontSize: 18 }}>🎞️</span>
        <span
          style={{
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "#fbbf24",
          }}
        >
          GENUINE 17³ 3D LUT BINARIES
        </span>
      </div>

      {/* Title */}
      <div style={{ textAlign: "center", marginTop: 8 }}>
        <h2
          style={{
            fontSize: 68,
            fontWeight: 800,
            letterSpacing: "-0.02em",
            lineHeight: 1.1,
            margin: 0,
            background: "linear-gradient(135deg, #ffffff 40%, #fbbf24 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            opacity: Math.max(0, introSpring),
          }}
        >
          54 Preset Film 3D LUT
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
          Warna sinematik kamera legendaris dalam 1 detik
        </p>
      </div>

      {/* Interactive Split View Showcase */}
      <div
        style={{
          width: 820,
          height: 680,
          borderRadius: 30,
          background: "#111420",
          border: "2px solid rgba(255, 255, 255, 0.15)",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.8)",
          overflow: "hidden",
          position: "relative",
          opacity: Math.max(0, introSpring),
        }}
      >
        {/* Full Filtered Image (After) */}
        <Img
          src={staticFile("images/portrait.jpg")}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            filter: "contrast(1.08) saturate(1.15) brightness(1.03)",
          }}
        />

        {/* Left Side: Original Image Clipped */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            bottom: 0,
            width: `${splitPos}%`,
            overflow: "hidden",
            borderRight: "3px solid #ffffff",
            boxShadow: "0 0 20px rgba(0,0,0,0.8)",
          }}
        >
          <Img
            src={staticFile("images/portrait.jpg")}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: 820,
              height: 680,
              objectFit: "cover",
              filter: "grayscale(0.4) brightness(0.9) contrast(0.95)",
            }}
          />
          {/* Label Before */}
          <div
            style={{
              position: "absolute",
              top: 24,
              left: 24,
              padding: "6px 14px",
              borderRadius: 8,
              background: "rgba(0,0,0,0.75)",
              backdropFilter: "blur(10px)",
              color: "#ffffff",
              fontSize: 16,
              fontWeight: 800,
              letterSpacing: "0.08em",
            }}
          >
            SEBELUM
          </div>
        </div>

        {/* Label After */}
        <div
          style={{
            position: "absolute",
            top: 24,
            right: 24,
            padding: "6px 14px",
            borderRadius: 8,
            background: "rgba(251, 191, 36, 0.85)",
            color: "#000000",
            fontSize: 16,
            fontWeight: 800,
            letterSpacing: "0.08em",
          }}
        >
          SESUDAH (PORTRA 400)
        </div>

        {/* Floating Split Handle */}
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: `${splitPos}%`,
            transform: "translate(-50%, -50%)",
            width: 50,
            height: 50,
            borderRadius: "50%",
            background: "#ffffff",
            color: "#000000",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 4px 18px rgba(0,0,0,0.6)",
            fontSize: 20,
            fontWeight: 900,
          }}
        >
          ↔
        </div>
      </div>

      {/* Brand Chips Strip */}
      <div
        style={{
          display: "flex",
          gap: 14,
          opacity: Math.max(0, introSpring),
        }}
      >
        {brands.map((b, i) => (
          <div
            key={i}
            style={{
              padding: "8px 18px",
              borderRadius: 9999,
              background: "rgba(22, 27, 40, 0.8)",
              border: `1px solid ${b.color}55`,
              backdropFilter: "blur(12px)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: b.color,
              }}
            />
            <span
              style={{
                fontSize: 17,
                fontWeight: 700,
                color: "#ffffff",
                letterSpacing: "0.04em",
              }}
            >
              {b.name}
            </span>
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
        <span>"Sekali klik, 54 preset film 3D LUT bikin tone ala kamera analog."</span>
      </div>
    </div>
  );
};
