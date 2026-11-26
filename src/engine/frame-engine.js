/**
 * Studio Frame, Polaroid, 35mm Film Sprockets & Vintage Date Stamp Engine
 * Renders borders, authentic film perforations, and digital LED camera date stamps.
 */

export class FrameEngine {
  constructor() {
    this.canvas = document.createElement("canvas");
    this.ctx = this.canvas.getContext("2d", { willReadFrequently: true });
  }

  /**
   * Applies selected frame, aspect ratio crop, and vintage date stamp onto an input image/canvas
   * @param {HTMLCanvasElement|HTMLImageElement} source
   * @param {Object} options
   *   - frame: "none" | "polaroid" | "darkroom" | "film35mm" | "minimal"
   *   - cropRatio: "original" | "1:1" | "4:5" | "9:16" | "16:9" | "3:2" | "2:3"
   *   - showDateStamp: boolean
   *   - dateText: string (e.g. "'98 11 26")
   *   - captionText: string (for polaroid)
   */
  renderWithFrame(source, options = {}) {
    const {
      frame = "none",
      cropRatio = "original",
      showDateStamp = false,
      dateText = "'98 11 26",
      captionText = "",
    } = options;

    const srcW = source.naturalWidth || source.width;
    const srcH = source.naturalHeight || source.height;

    // 1. Calculate Crop Box
    let cropX = 0, cropY = 0, cropW = srcW, cropH = srcH;

    if (cropRatio !== "original") {
      let targetRatio = 1.0;
      if (cropRatio === "1:1") targetRatio = 1.0;
      else if (cropRatio === "4:5") targetRatio = 4 / 5;
      else if (cropRatio === "9:16") targetRatio = 9 / 16;
      else if (cropRatio === "16:9") targetRatio = 16 / 9;
      else if (cropRatio === "3:2") targetRatio = 3 / 2;
      else if (cropRatio === "2:3") targetRatio = 2 / 3;

      const currentRatio = srcW / srcH;
      if (currentRatio > targetRatio) {
        // Image is wider than target: crop left & right
        cropW = Math.round(srcH * targetRatio);
        cropX = Math.round((srcW - cropW) / 2);
      } else {
        // Image is taller than target: crop top & bottom
        cropH = Math.round(srcW / targetRatio);
        cropY = Math.round((srcH - cropH) / 2);
      }
    }

    // 2. Calculate Final Output Dimensions with Frame Margins
    let padTop = 0, padBottom = 0, padLeft = 0, padRight = 0;
    let bgColor = "#000000";

    if (frame === "polaroid") {
      const margin = Math.round(Math.min(cropW, cropH) * 0.06);
      padLeft = margin;
      padRight = margin;
      padTop = margin;
      padBottom = Math.round(margin * 3.5); // Thick bottom area for Polaroid
      bgColor = "#fdfbf7";
    } else if (frame === "darkroom") {
      const margin = Math.round(Math.min(cropW, cropH) * 0.05);
      padLeft = margin;
      padRight = margin;
      padTop = margin;
      padBottom = margin;
      bgColor = "#0d0e12";
    } else if (frame === "film35mm") {
      const sprocketBand = Math.round(Math.min(cropW, cropH) * 0.12);
      padTop = sprocketBand;
      padBottom = sprocketBand;
      padLeft = Math.round(sprocketBand * 0.5);
      padRight = Math.round(sprocketBand * 0.5);
      bgColor = "#111111";
    } else if (frame === "minimal") {
      const margin = Math.round(Math.min(cropW, cropH) * 0.035);
      padLeft = margin;
      padRight = margin;
      padTop = margin;
      padBottom = margin;
      bgColor = "#ffffff";
    }

    const outW = cropW + padLeft + padRight;
    const outH = cropH + padTop + padBottom;

    this.canvas.width = outW;
    this.canvas.height = outH;
    const ctx = this.ctx;

    // 3. Draw Background Frame
    if (frame !== "none") {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, outW, outH);
    }

    // 4. Draw Cropped Image
    ctx.drawImage(
      source,
      cropX, cropY, cropW, cropH,
      padLeft, padTop, cropW, cropH
    );

    // 5. Draw 35mm Film Sprocket Details
    if (frame === "film35mm") {
      this.draw35mmSprockets(ctx, outW, outH, padTop, padLeft, cropW);
    }

    // 6. Draw Polaroid Caption
    if (frame === "polaroid" && captionText) {
      ctx.save();
      ctx.fillStyle = "#2d2d2d";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const fontSize = Math.max(14, Math.round(padBottom * 0.28));
      ctx.font = `italic 500 ${fontSize}px "Caveat", "Dancing Script", "Georgia", cursive, serif`;
      const textY = padTop + cropH + padBottom * 0.5;
      ctx.fillText(captionText, outW / 2, textY);
      ctx.restore();
    }

    // 7. Draw Vintage Digital Orange LED Date Stamp
    if (showDateStamp) {
      this.drawVintageDateStamp(ctx, padLeft + cropW, padTop + cropH, dateText);
    }

    return this.canvas;
  }

  draw35mmSprockets(ctx, outW, outH, bandHeight, padLeft, imgWidth) {
    ctx.save();

    const holeWidth = Math.round(bandHeight * 0.40);
    const holeHeight = Math.round(bandHeight * 0.55);
    const holeRadius = Math.round(holeWidth * 0.22);
    const step = Math.round(holeWidth * 1.6);

    const drawHoles = (topY) => {
      ctx.fillStyle = "#ffffff";
      for (let x = padLeft + step * 0.3; x < padLeft + imgWidth; x += step) {
        this.fillRoundedRect(ctx, x, topY, holeWidth, holeHeight, holeRadius);
      }
    };

    // Top sprocket band
    const topY = Math.round((bandHeight - holeHeight) / 2);
    drawHoles(topY);

    // Bottom sprocket band
    const botY = outH - bandHeight + Math.round((bandHeight - holeHeight) / 2);
    drawHoles(botY);

    // Kodak Edge Text & Frame Numbers
    ctx.fillStyle = "#f59e0b"; // Warm Kodak amber
    const fontSize = Math.max(10, Math.round(bandHeight * 0.22));
    ctx.font = `700 ${fontSize}px "Courier New", monospace`;
    ctx.textBaseline = "middle";

    ctx.fillText("KODAK 400", padLeft + 10, topY + holeHeight + fontSize * 0.8);
    ctx.fillText("▶ 24A", padLeft + imgWidth * 0.45, topY + holeHeight + fontSize * 0.8);
    ctx.fillText("SAFETY FILM", padLeft + imgWidth * 0.72, topY + holeHeight + fontSize * 0.8);

    ctx.restore();
  }

  drawVintageDateStamp(ctx, rightEdge, bottomEdge, text) {
    ctx.save();

    const scale = Math.max(12, Math.round(ctx.canvas.width * 0.026));
    ctx.font = `bold ${scale}px "Digital-7", "Consolas", "Courier New", monospace`;
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";

    const posX = rightEdge - Math.round(scale * 0.9);
    const posY = bottomEdge - Math.round(scale * 0.9);

    // Vintage glowing orange / red LED look
    ctx.shadowColor = "rgba(255, 60, 0, 0.85)";
    ctx.shadowBlur = scale * 0.55;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    // Glowing core
    ctx.fillStyle = "#ffaa00";
    ctx.fillText(text, posX, posY);

    // Second hit for saturated inner core
    ctx.fillStyle = "#ffee77";
    ctx.shadowBlur = 0;
    ctx.fillText(text, posX, posY);

    ctx.restore();
  }

  fillRoundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
  }
}
