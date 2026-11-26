/**
 * AI Subject Segmentation & Precision Bokeh Mask Engine
 * Uses MediaPipe ImageSegmenter (Selfie Segmenter) for accurate person/background
 * separation, with edge feathering and manual Focus/Bokeh brush refinement.
 */

export class BokehEngine {
  constructor() {
    this.maskCanvas = document.createElement("canvas");
    this.maskCtx = this.maskCanvas.getContext("2d", { willReadFrequently: true });

    this.rawMaskCanvas = document.createElement("canvas");
    this.rawMaskCtx = this.rawMaskCanvas.getContext("2d", { willReadFrequently: true });

    this.width = 0;
    this.height = 0;
    this.segmenter = null;
    this.isModelLoading = false;
    this.hasAIMask = false;

    // Brush mode: "focus" (keep sharp) | "bokeh" (blur background)
    this.brushMode = "focus";
    this.brushSize = 45;
  }

  async ensureSegmenter() {
    if (this.segmenter) return this.segmenter;
    if (this.isModelLoading) return null;

    this.isModelLoading = true;
    try {
      const vision = await import(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm"
      );
      const { ImageSegmenter, FilesetResolver } = vision;

      const fileset = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
      );

      this.segmenter = await ImageSegmenter.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite",
          delegate: "GPU",
        },
        runningMode: "IMAGE",
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      });

      return this.segmenter;
    } catch (err) {
      console.warn("MediaPipe segmenter fallback (offline/GPU unavailable):", err);
      return null;
    } finally {
      this.isModelLoading = false;
    }
  }

  initDimensions(w, h) {
    this.width = w;
    this.height = h;
    this.maskCanvas.width = w;
    this.maskCanvas.height = h;
    this.rawMaskCanvas.width = w;
    this.rawMaskCanvas.height = h;
  }

  /**
   * Generates AI subject mask (white = subject in focus, black = background bokeh)
   */
  async generateMask(imageSource) {
    const w = imageSource.naturalWidth || imageSource.width;
    const h = imageSource.naturalHeight || imageSource.height;
    this.initDimensions(w, h);

    const segmenter = await this.ensureSegmenter();
    if (!segmenter) {
      this.generateRadialFallback(0.5, 0.42);
      return false;
    }

    try {
      const result = segmenter.segment(imageSource);
      const confMask = result.confidenceMasks?.[0];
      if (!confMask) {
        this.generateRadialFallback(0.5, 0.42);
        return false;
      }

      const floatData = confMask.getAsFloat32Array();
      const mw = confMask.width;
      const mh = confMask.height;

      const tempCanvas = document.createElement("canvas");
      tempCanvas.width = mw;
      tempCanvas.height = mh;
      const tempCtx = tempCanvas.getContext("2d");
      const imgData = tempCtx.createImageData(mw, mh);
      const data = imgData.data;

      for (let i = 0; i < floatData.length; i++) {
        // Sharpen confidence curve slightly for cleaner subject separation
        const conf = floatData[i];
        const val = Math.min(255, Math.max(0, Math.round(conf * 255)));
        const idx = i * 4;
        data[idx] = val;
        data[idx + 1] = val;
        data[idx + 2] = val;
        data[idx + 3] = 255;
      }

      tempCtx.putImageData(imgData, 0, 0);

      // Draw scaled with subtle edge feathering
      this.maskCtx.save();
      this.maskCtx.clearRect(0, 0, w, h);
      this.maskCtx.filter = "blur(2.5px)";
      this.maskCtx.drawImage(tempCanvas, 0, 0, w, h);
      this.maskCtx.restore();

      confMask.close();
      this.hasAIMask = true;
      return true;
    } catch (err) {
      console.warn("AI segmentation error, using radial fallback:", err);
      this.generateRadialFallback(0.5, 0.42);
      return false;
    }
  }

  /**
   * Fallback radial depth mask centered on focus point (nx, ny in 0..1)
   */
  generateRadialFallback(nx = 0.5, ny = 0.45) {
    if (!this.width || !this.height) return;
    const ctx = this.maskCtx;
    const cx = this.width * nx;
    const cy = this.height * ny;
    const rInner = Math.min(this.width, this.height) * 0.24;
    const rOuter = Math.min(this.width, this.height) * 0.58;

    const grad = ctx.createRadialGradient(cx, cy, rInner, cx, cy, rOuter);
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.55, "rgba(200, 200, 200, 1)");
    grad.addColorStop(1, "rgba(0, 0, 0, 1)");

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
    this.hasAIMask = false;
  }

  /**
   * Manual brush refinement: paint sharp focus (white) or bokeh blur (black)
   */
  paintMask(x, y, radius = this.brushSize, isFocus = this.brushMode === "focus") {
    const ctx = this.maskCtx;
    ctx.save();
    const grad = ctx.createRadialGradient(x, y, radius * 0.25, x, y, radius);
    const col = isFocus ? "255, 255, 255" : "0, 0, 0";
    grad.addColorStop(0, `rgba(${col}, 0.85)`);
    grad.addColorStop(1, `rgba(${col}, 0)`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  getMaskCanvas() {
    return this.maskCanvas;
  }
}
