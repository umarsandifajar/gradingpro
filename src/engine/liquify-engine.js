/**
 * Meitu Liquify & Portrait Reshape Engine for GradingPro
 * Provides interactive forward-warp (push), shrink, enlarge, and reconstruct
 * with customizable brush radius and intensity, plus full Undo/Redo history.
 */

export class LiquifyEngine {
  constructor() {
    this.sourceCanvas = document.createElement("canvas");
    this.sourceCtx = this.sourceCanvas.getContext("2d", { willReadFrequently: true });

    this.outputCanvas = document.createElement("canvas");
    this.outputCtx = this.outputCanvas.getContext("2d", { willReadFrequently: true });

    this.width = 0;
    this.height = 0;

    // Mode: "push" | "shrink" | "enlarge" | "reconstruct" | "blemish"
    this.mode = "push";
    this.brushSize = 45;      // In pixels (adaptive)
    this.brushStrength = 0.5; // 0.0 to 1.0

    // History stack
    this.history = [];
    this.historyIndex = -1;
    this.maxHistory = 10;

    this.isInteracting = false;
    this.lastPoint = null;
  }

  setImage(imageElement) {
    this.width = imageElement.naturalWidth || imageElement.width;
    this.height = imageElement.naturalHeight || imageElement.height;

    this.sourceCanvas.width = this.width;
    this.sourceCanvas.height = this.height;
    this.sourceCtx.drawImage(imageElement, 0, 0);

    this.outputCanvas.width = this.width;
    this.outputCanvas.height = this.height;
    this.outputCtx.drawImage(imageElement, 0, 0);

    // Initial state
    this.history = [];
    this.pushHistory();
  }

  pushHistory() {
    const imgData = this.outputCtx.getImageData(0, 0, this.width, this.height);
    // Truncate redo states
    this.history = this.history.slice(0, this.historyIndex + 1);
    this.history.push(imgData);
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }
    this.historyIndex = this.history.length - 1;
  }

  canUndo() {
    return this.historyIndex > 0;
  }

  canRedo() {
    return this.historyIndex < this.history.length - 1;
  }

  undo() {
    if (!this.canUndo()) return false;
    this.historyIndex--;
    const state = this.history[this.historyIndex];
    this.outputCtx.putImageData(state, 0, 0);
    return true;
  }

  redo() {
    if (!this.canRedo()) return false;
    this.historyIndex++;
    const state = this.history[this.historyIndex];
    this.outputCtx.putImageData(state, 0, 0);
    return true;
  }

  resetAll() {
    if (this.history.length === 0) return;
    const initial = this.history[0];
    this.outputCtx.putImageData(initial, 0, 0);
    this.history = [initial];
    this.historyIndex = 0;
  }

  startStroke(x, y) {
    this.isInteracting = true;
    this.lastPoint = { x, y };

    if (this.mode === "blemish") {
      this.applyBlemishHeal(x, y, this.brushSize);
    }
  }

  moveStroke(x, y) {
    if (!this.isInteracting || !this.lastPoint) return;

    if (this.mode === "push") {
      this.applyPushWarp(this.lastPoint.x, this.lastPoint.y, x, y, this.brushSize, this.brushStrength);
    } else if (this.mode === "shrink") {
      this.applyRadialWarp(x, y, this.brushSize, -this.brushStrength * 0.4);
    } else if (this.mode === "enlarge") {
      this.applyRadialWarp(x, y, this.brushSize, this.brushStrength * 0.4);
    } else if (this.mode === "reconstruct") {
      this.applyReconstruct(x, y, this.brushSize, this.brushStrength);
    }

    this.lastPoint = { x, y };
  }

  endStroke() {
    if (this.isInteracting) {
      this.isInteracting = false;
      this.lastPoint = null;
      this.pushHistory();
    }
  }

  /**
   * Forward Warp (Push): Smudges/drags pixels in stroke direction
   */
  applyPushWarp(x0, y0, x1, y1, radius, strength) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.5) return;

    const r = Math.round(radius);
    const minX = Math.max(0, Math.floor(Math.min(x0, x1) - r));
    const maxX = Math.min(this.width, Math.ceil(Math.max(x0, x1) + r));
    const minY = Math.max(0, Math.floor(Math.min(y0, y1) - r));
    const maxY = Math.min(this.height, Math.ceil(Math.max(y0, y1) + r));

    const w = maxX - minX;
    const h = maxY - minY;
    if (w <= 0 || h <= 0) return;

    const srcImg = this.outputCtx.getImageData(minX, minY, w, h);
    const srcData = srcImg.data;
    const dstImg = this.outputCtx.createImageData(w, h);
    const dstData = dstImg.data;

    // Copy original data first
    dstData.set(srcData);

    const rSq = radius * radius;

    for (let py = 0; py < h; py++) {
      const cy = minY + py;
      const ddy = cy - y0;

      for (let px = 0; px < w; px++) {
        const cx = minX + px;
        const ddx = cx - x0;
        const dSq = ddx * ddx + ddy * ddy;

        if (dSq < rSq) {
          const falloff = Math.pow(1.0 - dSq / rSq, 2.0);
          const pushAmt = falloff * strength;

          const sampleX = cx - dx * pushAmt;
          const sampleY = cy - dy * pushAmt;

          const sx = Math.min(w - 1, Math.max(0, Math.round(sampleX - minX)));
          const sy = Math.min(h - 1, Math.max(0, Math.round(sampleY - minY)));

          const dstIdx = (py * w + px) * 4;
          const srcIdx = (sy * w + sx) * 4;

          dstData[dstIdx] = srcData[srcIdx];
          dstData[dstIdx + 1] = srcData[srcIdx + 1];
          dstData[dstIdx + 2] = srcData[srcIdx + 2];
          dstData[dstIdx + 3] = srcData[srcIdx + 3];
        }
      }
    }

    this.outputCtx.putImageData(dstImg, minX, minY);
  }

  /**
   * Radial Warp (Shrink / Enlarge): Pinches or expands pixels outward/inward
   */
  applyRadialWarp(cx, cy, radius, factor) {
    const r = Math.round(radius);
    const minX = Math.max(0, Math.floor(cx - r));
    const maxX = Math.min(this.width, Math.ceil(cx + r));
    const minY = Math.max(0, Math.floor(cy - r));
    const maxY = Math.min(this.height, Math.ceil(cy + r));

    const w = maxX - minX;
    const h = maxY - minY;
    if (w <= 0 || h <= 0) return;

    const srcImg = this.outputCtx.getImageData(minX, minY, w, h);
    const srcData = srcImg.data;
    const dstImg = this.outputCtx.createImageData(w, h);
    const dstData = dstImg.data;
    dstData.set(srcData);

    const rSq = radius * radius;

    for (let py = 0; py < h; py++) {
      const y = minY + py;
      const dy = y - cy;

      for (let px = 0; px < w; px++) {
        const x = minX + px;
        const dx = x - cx;
        const dSq = dx * dx + dy * dy;

        if (dSq < rSq) {
          const falloff = Math.pow(1.0 - dSq / rSq, 2.0);
          const offsetFactor = 1.0 - factor * falloff;

          const sampleX = cx + dx * offsetFactor;
          const sampleY = cy + dy * offsetFactor;

          const sx = Math.min(w - 1, Math.max(0, Math.round(sampleX - minX)));
          const sy = Math.min(h - 1, Math.max(0, Math.round(sampleY - minY)));

          const dstIdx = (py * w + px) * 4;
          const srcIdx = (sy * w + sx) * 4;

          dstData[dstIdx] = srcData[srcIdx];
          dstData[dstIdx + 1] = srcData[srcIdx + 1];
          dstData[dstIdx + 2] = srcData[srcIdx + 2];
          dstData[dstIdx + 3] = srcData[srcIdx + 3];
        }
      }
    }

    this.outputCtx.putImageData(dstImg, minX, minY);
  }

  /**
   * Reconstruct: Restores modified pixels back to the original source photo
   */
  applyReconstruct(cx, cy, radius, strength) {
    const r = Math.round(radius);
    const minX = Math.max(0, Math.floor(cx - r));
    const maxX = Math.min(this.width, Math.ceil(cx + r));
    const minY = Math.max(0, Math.floor(cy - r));
    const maxY = Math.min(this.height, Math.ceil(cy + r));

    const w = maxX - minX;
    const h = maxY - minY;
    if (w <= 0 || h <= 0) return;

    const origImg = this.sourceCtx.getImageData(minX, minY, w, h).data;
    const currImg = this.outputCtx.getImageData(minX, minY, w, h);
    const currData = currImg.data;

    const rSq = radius * radius;

    for (let py = 0; py < h; py++) {
      const y = minY + py;
      const dy = y - cy;

      for (let px = 0; px < w; px++) {
        const x = minX + px;
        const dx = x - cx;
        const dSq = dx * dx + dy * dy;

        if (dSq < rSq) {
          const falloff = Math.pow(1.0 - dSq / rSq, 2.0);
          const blend = falloff * strength * 0.35;
          const idx = (py * w + px) * 4;

          currData[idx] = Math.round(currData[idx] * (1 - blend) + origImg[idx] * blend);
          currData[idx + 1] = Math.round(currData[idx + 1] * (1 - blend) + origImg[idx + 1] * blend);
          currData[idx + 2] = Math.round(currData[idx + 2] * (1 - blend) + origImg[idx + 2] * blend);
        }
      }
    }

    this.outputCtx.putImageData(currImg, minX, minY);
  }

  /**
   * Blemish & Acne Spot Healing:
   * Smoothly samples annulus surrounding the acne spot and patches it.
   */
  applyBlemishHeal(cx, cy, radius) {
    const r = Math.round(radius * 0.7);
    const minX = Math.max(0, Math.floor(cx - r));
    const maxX = Math.min(this.width, Math.ceil(cx + r));
    const minY = Math.max(0, Math.floor(cy - r));
    const maxY = Math.min(this.height, Math.ceil(cy + r));

    const w = maxX - minX;
    const h = maxY - minY;
    if (w <= 0 || h <= 0) return;

    const img = this.outputCtx.getImageData(minX, minY, w, h);
    const data = img.data;

    // Compute average color of border pixels (healthy surrounding skin)
    let sumR = 0, sumG = 0, sumB = 0, count = 0;
    const innerR = r * 0.45;
    const outerR = r * 0.95;

    for (let py = 0; py < h; py++) {
      const dy = minY + py - cy;
      for (let px = 0; px < w; px++) {
        const dx = minX + px - cx;
        const dist = Math.hypot(dx, dy);
        if (dist >= innerR && dist <= outerR) {
          const idx = (py * w + px) * 4;
          sumR += data[idx];
          sumG += data[idx + 1];
          sumB += data[idx + 2];
          count++;
        }
      }
    }

    if (count === 0) return;
    const avgR = sumR / count;
    const avgG = sumG / count;
    const avgB = sumB / count;

    // Blend inner spot with smooth cosine falloff
    for (let py = 0; py < h; py++) {
      const dy = minY + py - cy;
      for (let px = 0; px < w; px++) {
        const dx = minX + px - cx;
        const dist = Math.hypot(dx, dy);
        if (dist < r) {
          const t = dist / r;
          const blend = Math.cos(t * Math.PI * 0.5); // 1.0 at center, 0.0 at edge
          const idx = (py * w + px) * 4;

          data[idx] = Math.round(data[idx] * (1 - blend) + avgR * blend);
          data[idx + 1] = Math.round(data[idx + 1] * (1 - blend) + avgG * blend);
          data[idx + 2] = Math.round(data[idx + 2] * (1 - blend) + avgB * blend);
        }
      }
    }

    this.outputCtx.putImageData(img, minX, minY);
    this.pushHistory();
  }

  getOutputCanvas() {
    return this.outputCanvas;
  }
}
