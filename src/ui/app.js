/**
 * GradingPro Web Studio — Main Application Controller
 * Connects WebGL2 rendering pipeline, Meitu Liquify/Beauty engine,
 * 3D LUT presets, frames, responsive touch UI, and high-resolution export.
 */

import { WebGLRenderer } from "../engine/webgl-renderer.js";
import { LiquifyEngine } from "../engine/liquify-engine.js";
import { FrameEngine } from "../engine/frame-engine.js";
import { BokehEngine } from "../engine/bokeh-engine.js";
import { parseCube, uploadLutToGL, createIdentityLut } from "../engine/lut-loader.js";
import { PRESETS as FILM_PRESETS, BRAND_CATEGORIES } from "../data/presets.js";
import { LIGHTROOM_PRESETS } from "../data/lightroom/presets.js";
import { getLutUint8Array, LUT_SIZE } from "../data/luts-bundle.js";

class GradingStudioApp {
  constructor() {
    this.glCanvas = document.getElementById("gl-canvas");
    this.overlayCanvas = document.getElementById("overlay-canvas");
    this.overlayCtx = this.overlayCanvas.getContext("2d");
    this.viewport = document.getElementById("viewport");

    this.renderer = new WebGLRenderer(this.glCanvas);
    this.liquify = new LiquifyEngine();
    this.frameEngine = new FrameEngine();
    this.bokeh = new BokehEngine();

    // Active state
    this.activePresetId = "none";
    this.activeBrand = "beauty";
    this.activeCropRatio = "original";
    this.activeFrame = "none";
    this.showDateStamp = false;
    this.dateText = "'98 11 26";
    this.polaroidCaption = "";

    // Split & Hold state
    this.isSplitActive = false;
    this.splitPos = -1.0;
    this.isHoldingBefore = false;

    // LUT textures cache
    this.lutTextures = new Map();
    this.currentLutTex = null;

    // Parameters state (Pure neutral: original photo untouched)
    this.params = {
      lutSize: 17.0,
      lutIntensity: 1.0,
      lutStage: "early",
      showBefore: false,
      splitPos: -1.0,

      // Light & Tone (Neutral 0)
      exposure: 0.0,
      contrast: 0.0,
      highlights: 0.0,
      shadows: 0.0,
      whites: 0.0,
      blacks: 0.0,

      // Color & WB (Neutral 0)
      temp: 0.0,
      tint: 0.0,
      vibrance: 0.0,
      saturation: 0.0,

      // Meitu Beauty (Neutral 0 - tidak mengubah wajah kecuali diatur pengguna)
      skin_smooth: 0.0,
      skin_radiance: 0.0,
      skin_tone_mode: 0, // 0 = Asli
      skin_tone_amt: 0.0,
      teeth_whitening: 0.0,
      eye_brightener: 0.0,

      // Creative FX (Neutral 0)
      clarity: 0.0,
      glow: 0.0,
      sharpness: 0.0,
      vignette: 0.0,
      grain_intensity: 0.0,
      grain_size: 10.0,

      // Background Bokeh & Lens (Neutral 0)
      bokeh_amount: 0.0,
      bokeh_lens: 0,
      bokeh_highlight: 40.0,
    };

    this.init();
  }

  async init() {
    this.initBrandTabs();
    this.initPresetCarousel();
    this.initLightroomCarousel();
    this.initSliderEvents();
    this.initDockNavigation();
    this.initRatioBar();
    this.initFileHandling();
    this.initSplitComparison();
    this.initTouchHoldOriginal();
    this.initLiquifyEvents();
    this.initBokehControls();
    this.initFrameControls();
    this.initExportModal();
    this.initSupportModal();
    this.initResizeObserver();

    // Preload Identity and initial neutral LUT (None / Asli)
    const identityLut = createIdentityLut(17);
    this.identityTex = uploadLutToGL(this.renderer.gl, identityLut.data, 17);
    this.lutTextures.set("identity", this.identityTex);

    // Initial state: Pure original photo (None)
    this.setNonePreset(true);
    this.syncAllSliderInputs();

    // Load default vector silhouette portrait
    await this.loadSampleImage("./assets/samples/silhouette.svg");
  }

  showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      toast.classList.remove("show");
    }, 2400);
  }

  async loadSampleImage(url) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      this.setImageSource(img);
      this.showToast("Foto model berhasil dimuat!");
    };
    img.onerror = () => {
      // Fallback: create an aesthetic gradient portrait if file cannot be read
      const fallback = document.createElement("canvas");
      fallback.width = 1080;
      fallback.height = 1350;
      const ctx = fallback.getContext("2d");
      ctx.fillStyle = "#1e1e24";
      ctx.fillRect(0, 0, 1080, 1350);
      ctx.fillStyle = "#f472b6";
      ctx.font = "bold 48px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("GradingPro Studio", 540, 675);
      this.setImageSource(fallback);
    };
    img.src = url;
  }

  setImageSource(imgElement) {
    this.sourceImage = imgElement;
    this.imgWidth = imgElement.naturalWidth || imgElement.width;
    this.imgHeight = imgElement.naturalHeight || imgElement.height;

    // Setup viewport canvas dimensions maintaining aspect ratio
    this.updateCanvasDimensions();

    // Setup Liquify Engine with new image
    this.liquify.setImage(imgElement);

    // Initial render
    this.renderer.setImage(this.liquify.getOutputCanvas());
    this.requestRender();

    // Generate AI Subject Mask for Background Bokeh in background
    this.bokeh.generateMask(imgElement).then(() => {
      this.renderer.setBokehMask(this.bokeh.getMaskCanvas());
      if (this.params.bokeh_amount > 0) this.requestRender();
    });

    // Update export dialog info
    const info = document.getElementById("export-resolution-info");
    if (info) {
      info.textContent = `Resolusi Ekspor: ${this.imgWidth} × ${this.imgHeight} px (100% GPU Native)`;
    }
  }

  initResizeObserver() {
    if (window.ResizeObserver && this.viewport) {
      let resizeTimer = null;
      const ro = new ResizeObserver(() => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          this.updateCanvasDimensions();
          this.requestRender();
        }, 16);
      });
      ro.observe(this.viewport);
    }
    window.addEventListener("resize", () => {
      this.updateCanvasDimensions();
      this.requestRender();
    });
  }

  updateCanvasDimensions() {
    if (!this.sourceImage) return;

    const vpWidth = this.viewport.clientWidth || window.innerWidth;
    const vpHeight = this.viewport.clientHeight || (window.innerHeight - 320);

    if (vpWidth <= 0 || vpHeight <= 0) return;

    const imgAspect = this.imgWidth / this.imgHeight;
    const vpAspect = vpWidth / vpHeight;

    let displayW, displayH;
    if (imgAspect > vpAspect) {
      displayW = Math.min(this.imgWidth, vpWidth * 0.95);
      displayH = displayW / imgAspect;
    } else {
      displayH = Math.min(this.imgHeight, vpHeight * 0.95);
      displayW = displayH * imgAspect;
    }

    displayW = Math.max(120, Math.round(displayW));
    displayH = Math.max(120, Math.round(displayH));

    // Use devicePixelRatio for razor-sharp HiDPI/Retina preview rendering
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const backingW = Math.min(this.imgWidth, Math.round(displayW * dpr));
    const backingH = Math.min(this.imgHeight, Math.round(displayH * dpr));

    this.glCanvas.width = backingW;
    this.glCanvas.height = backingH;
    this.glCanvas.style.width = `${displayW}px`;
    this.glCanvas.style.height = `${displayH}px`;

    this.overlayCanvas.width = backingW;
    this.overlayCanvas.height = backingH;
    this.overlayCanvas.style.width = `${displayW}px`;
    this.overlayCanvas.style.height = `${displayH}px`;
  }

  requestRender() {
    this.params.lutIntensity = parseFloat(document.getElementById("slider-lut-intensity")?.value || 100) / 100;
    this.params.showBefore = this.isHoldingBefore;
    this.params.splitPos = this.isSplitActive ? this.splitPos : -1.0;

    this.renderer.render(this.params);

    // If frame is active, composite frame on top of glCanvas via overlayCanvas
    if (this.activeFrame !== "none" || this.showDateStamp || this.activeCropRatio !== "original") {
      this.renderFrameOverlay();
      this.glCanvas.style.opacity = "0";
    } else {
      this.glCanvas.style.opacity = "1";
      this.overlayCtx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
    }
  }

  renderFrameOverlay() {
    const framed = this.frameEngine.renderWithFrame(this.glCanvas, {
      frame: this.activeFrame,
      cropRatio: this.activeCropRatio,
      showDateStamp: this.showDateStamp,
      dateText: this.dateText,
      captionText: this.polaroidCaption,
    });

    const ow = this.overlayCanvas.width;
    const oh = this.overlayCanvas.height;
    this.overlayCtx.clearRect(0, 0, ow, oh);

    // Preserve exact aspect ratio (object-fit: contain) so photo never stretches
    const framedAspect = framed.width / framed.height;
    const canvasAspect = ow / oh;
    let drawW = ow;
    let drawH = oh;
    let drawX = 0;
    let drawY = 0;

    if (framedAspect > canvasAspect) {
      drawW = ow;
      drawH = ow / framedAspect;
      drawY = (oh - drawH) / 2;
    } else {
      drawH = oh;
      drawW = oh * framedAspect;
      drawX = (ow - drawW) / 2;
    }

    this.overlayCtx.drawImage(
      framed,
      0, 0, framed.width, framed.height,
      drawX, drawY, drawW, drawH
    );
  }

  /* --------------------------------------------------------------------------
     PRESETS & BRANDS
     -------------------------------------------------------------------------- */
  initBrandTabs() {
    const container = document.getElementById("brand-carousel");
    if (!container) return;

    container.innerHTML = "";
    Object.entries(BRAND_CATEGORIES).forEach(([id, meta]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `brand-chip ${id === this.activeBrand ? "active" : ""}`;
      btn.innerHTML = `<span>${meta.icon}</span><span>${meta.name}</span>`;
      btn.onclick = () => {
        container.querySelectorAll(".brand-chip").forEach((c) => c.classList.remove("active"));
        btn.classList.add("active");
        this.activeBrand = id;
        this.initPresetCarousel();
      };
      container.appendChild(btn);
    });
  }

  initPresetCarousel() {
    const container = document.getElementById("presets-carousel");
    if (!container) return;

    container.innerHTML = "";

    // 0. Dedicated "None" / "Tanpa Filter" Card (Always first)
    const noneCard = document.createElement("div");
    noneCard.className = `preset-card ${this.activePresetId === "none" ? "active" : ""}`;
    noneCard.dataset.id = "none";
    noneCard.innerHTML = `
      <div class="preset-swatch" style="background: radial-gradient(circle at 50% 50%, #222738 0%, #0d1017 100%); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; box-shadow: inset 0 0 12px rgba(0,0,0,0.6);">
        <span class="preset-tag-pill" style="border-color: rgba(255,255,255,0.35); color:#f1f5f9; background:rgba(255,255,255,0.12); font-weight:800;">ASLI</span>
        <span class="preset-lut-sub" style="color: #94a3b8; font-weight:700;">RAW</span>
      </div>
      <div class="preset-meta">
        <div class="preset-name">None</div>
      </div>
    `;

    noneCard.onclick = () => {
      container.querySelectorAll(".preset-card").forEach((c) => c.classList.remove("active"));
      noneCard.classList.add("active");
      this.setNonePreset();
    };

    container.appendChild(noneCard);

    const BRAND_GRADIENTS = {
      beauty: "linear-gradient(135deg, #f472b6, #fda4af, #fbcfe8)",
      poles: "linear-gradient(135deg, #0284c7, #38bdf8, #fbbf24)",
      fujifilm: "linear-gradient(135deg, #047857, #10b981, #d97706)",
      kodak: "linear-gradient(135deg, #d97706, #fbbf24, #b45309)",
      leica: "linear-gradient(135deg, #dc2626, #475569, #0f172a)",
      hasselblad: "linear-gradient(135deg, #c2410c, #f97316, #78716c)",
      rico: "linear-gradient(135deg, #334155, #64748b, #94a3b8)",
      vintage: "linear-gradient(135deg, #9333ea, #ec4899, #f59e0b)",
      ilford: "linear-gradient(135deg, #0f172a, #475569, #94a3b8)",
      lightroom: "linear-gradient(135deg, #0ea5e9, #5eead4, #38bdf8)",
    };

    // Pick presets for the active brand
    const isLightroom = this.activeBrand === "lightroom";
    const presetList = isLightroom
      ? LIGHTROOM_PRESETS
      : FILM_PRESETS.filter((p) => p.camera_system === this.activeBrand);

    presetList.forEach((preset) => {
      const card = document.createElement("div");
      card.className = `preset-card ${preset.preset_id === this.activePresetId ? "active" : ""}`;
      card.dataset.id = preset.preset_id;

      const swatchGrad = BRAND_GRADIENTS[preset.camera_system] || "linear-gradient(135deg, #f59e0b, #12151f)";
      const lutLabel = isLightroom ? ".cube" : "17³ 3D";

      card.innerHTML = `
        <div class="preset-swatch" style="background: ${swatchGrad}; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; box-shadow: inset 0 0 12px rgba(0,0,0,0.3);">
          <span class="preset-tag-pill">${preset.tag || "LUT"}</span>
          <span class="preset-lut-sub">${lutLabel}</span>
        </div>
        <div class="preset-meta">
          <div class="preset-name">${preset.display_label || preset.look_name}</div>
        </div>
      `;

      card.onclick = () => {
        container.querySelectorAll(".preset-card").forEach((c) => c.classList.remove("active"));
        card.classList.add("active");
        this.loadPreset(preset.preset_id);
      };

      container.appendChild(card);
    });
  }

  initLightroomCarousel() {
    const container = document.getElementById("lightroom-carousel");
    if (!container) return;

    container.innerHTML = "";

    // 0. Dedicated "None" / "Tanpa Filter" Card (Always first)
    const noneCard = document.createElement("div");
    noneCard.className = `preset-card ${this.activePresetId === "none" ? "active" : ""}`;
    noneCard.dataset.id = "none";
    noneCard.innerHTML = `
      <div class="preset-swatch" style="background: radial-gradient(circle at 50% 50%, #222738 0%, #0d1017 100%); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; box-shadow: inset 0 0 12px rgba(0,0,0,0.6);">
        <span class="preset-tag-pill" style="border-color: rgba(255,255,255,0.35); color:#f1f5f9; background:rgba(255,255,255,0.12); font-weight:800;">ASLI</span>
        <span class="preset-lut-sub" style="color: #94a3b8; font-weight:700;">RAW</span>
      </div>
      <div class="preset-meta">
        <div class="preset-name">None</div>
      </div>
    `;

    noneCard.onclick = () => {
      this.setNonePreset();
    };

    container.appendChild(noneCard);

    const lrGrad = "linear-gradient(135deg, #0ea5e9, #38bdf8, #5eead4)";

    LIGHTROOM_PRESETS.forEach((preset) => {
      const card = document.createElement("div");
      card.className = `preset-card ${preset.preset_id === this.activePresetId ? "active" : ""}`;
      card.dataset.id = preset.preset_id;

      card.innerHTML = `
        <div class="preset-swatch" style="background: ${lrGrad}; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; box-shadow: inset 0 0 12px rgba(0,0,0,0.3);">
          <span class="preset-tag-pill">${preset.tag || "LR"}</span>
          <span class="preset-lut-sub">.cube</span>
        </div>
        <div class="preset-meta">
          <div class="preset-name">${preset.display_label || preset.look_name}</div>
        </div>
      `;

      card.onclick = () => {
        this.loadPreset(preset.preset_id);
      };

      container.appendChild(card);
    });
  }

  setNonePreset(silent = false) {
    this.activePresetId = "none";
    this.renderer.setLutTexture(this.identityTex);
    this.params.lutSize = 17.0;

    const badge = document.getElementById("active-look-badge");
    if (badge) badge.textContent = "None (Asli)";

    // Update active highlight on cards in BOTH carousels
    ["presets-carousel", "lightroom-carousel"].forEach((cid) => {
      const container = document.getElementById(cid);
      if (container) {
        container.querySelectorAll(".preset-card").forEach((c) => {
          c.classList.toggle("active", c.dataset.id === "none");
        });
      }
    });

    this.requestRender();
    if (!silent) this.showToast("Filter: None (Foto Asli)");
  }

  loadPreset(presetId) {
    if (presetId === "none") {
      this.setNonePreset();
      return;
    }

    this.activePresetId = presetId;

    // Sync active highlight across BOTH carousels
    ["presets-carousel", "lightroom-carousel"].forEach((cid) => {
      const container = document.getElementById(cid);
      if (container) {
        container.querySelectorAll(".preset-card").forEach((c) => {
          c.classList.toggle("active", c.dataset.id === presetId);
        });
      }
    });

    // Look in FILM_PRESETS first, then LIGHTROOM_PRESETS
    const preset =
      FILM_PRESETS.find((p) => p.preset_id === presetId) ||
      LIGHTROOM_PRESETS.find((p) => p.preset_id === presetId);
    if (!preset) return;

    // Update active badge in header
    const badge = document.getElementById("active-look-badge");
    if (badge) badge.textContent = preset.display_label || preset.look_name;

    // Check cache first
    const cached = this.lutTextures.get(presetId);
    if (cached) {
      this.renderer.setLutTexture(cached);
      this.params.lutStage = preset.lut_stage || "early";
      this.requestRender();
      this.showToast(`Filter: ${preset.display_label || preset.look_name}`);
      return;
    }

    // Lightroom presets: load .cube via fetch
    if (preset.lut_asset_path) {
      fetch(preset.lut_asset_path)
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status} loading ${preset.lut_asset_path}`);
          return r.text();
        })
        .then((text) => {
          const { size, data } = parseCube(text);
          const tex = uploadLutToGL(this.renderer.gl, data, size);
          this.lutTextures.set(presetId, tex);
          if (this.activePresetId === presetId) {
            this.renderer.setLutTexture(tex);
            this.params.lutStage = preset.lut_stage || "early";
            this.requestRender();
            this.showToast(`Filter: ${preset.display_label || preset.look_name}`);
          }
        })
        .catch((err) => {
          console.warn("Gagal memuat LUT:", err);
          this.showToast(`Gagal memuat preset: ${preset.display_label}`);
          this.setNonePreset(true);
        });
      this.showToast(`Memuat ${preset.display_label}...`);
      return;
    }

    // Built-in Film LUTs: get from bundled JS
    const lutBytes = getLutUint8Array(presetId);
    if (lutBytes) {
      const tex = uploadLutToGL(this.renderer.gl, lutBytes, LUT_SIZE);
      this.lutTextures.set(presetId, tex);
      this.renderer.setLutTexture(tex);
    } else {
      this.renderer.setLutTexture(this.identityTex);
    }

    this.params.lutStage = preset.lut_stage || "early";
    this.requestRender();
    this.showToast(`Filter: ${preset.display_label || preset.look_name}`);
  }

  /* --------------------------------------------------------------------------
     SLIDERS & CONTROLS
     -------------------------------------------------------------------------- */
  initSliderEvents() {
    const bindSlider = (id, paramKey, scale = 1, unit = "") => {
      const slider = document.getElementById(`slider-${id}`);
      const valEl = document.getElementById(`val-${id}`);
      if (!slider || !valEl) return;

      slider.addEventListener("input", (e) => {
        const raw = parseFloat(e.target.value);
        const val = raw * scale;
        this.params[paramKey] = val;
        valEl.textContent = Number.isInteger(val) ? `${val}${unit}` : `${val.toFixed(2)}${unit}`;
        this.requestRender();
      });

      // Double-click label or value to reset to 0
      const label = slider.closest(".slider-group")?.querySelector(".slider-label");
      if (label) {
        label.addEventListener("dblclick", () => {
          slider.value = 0;
          slider.dispatchEvent(new Event("input"));
        });
      }
    };

    // LUT Intensity (shared between Film LUTs & Lightroom)
    const intensitySlider = document.getElementById("slider-lut-intensity");
    const intensityVal = document.getElementById("val-lut-intensity");
    const lrIntensitySlider = document.getElementById("slider-lr-intensity");
    const lrIntensityVal = document.getElementById("val-lr-intensity");

    const syncIntensity = (val) => {
      if (intensitySlider) intensitySlider.value = val;
      if (intensityVal) intensityVal.textContent = `${val}%`;
      if (lrIntensitySlider) lrIntensitySlider.value = val;
      if (lrIntensityVal) lrIntensityVal.textContent = `${val}%`;
      this.requestRender();
    };

    if (intensitySlider) {
      intensitySlider.addEventListener("input", (e) => syncIntensity(e.target.value));
    }
    if (lrIntensitySlider) {
      lrIntensitySlider.addEventListener("input", (e) => syncIntensity(e.target.value));
    }

    // Light sliders
    bindSlider("exposure", "exposure", 0.01, " EV");
    bindSlider("contrast", "contrast", 1);
    bindSlider("highlights", "highlights", 1);
    bindSlider("shadows", "shadows", 1);
    bindSlider("whites", "whites", 1);
    bindSlider("blacks", "blacks", 1);

    // Color sliders
    bindSlider("temp", "temp", 1);
    bindSlider("tint", "tint", 1);
    bindSlider("vibrance", "vibrance", 1);
    bindSlider("saturation", "saturation", 1);

    // Meitu Beauty sliders
    bindSlider("skintone-amt", "skin_tone_amt", 1, "%");
    bindSlider("skin-smooth", "skin_smooth", 1, "%");
    bindSlider("skin-radiance", "skin_radiance", 1, "%");
    bindSlider("teeth-whitening", "teeth_whitening", 1, "%");
    bindSlider("eye-brightener", "eye_brightener", 1, "%");

    // Creative FX sliders
    bindSlider("clarity", "clarity", 1);
    bindSlider("glow", "glow", 1, "%");
    bindSlider("sharpness", "sharpness", 1, "%");
    bindSlider("vignette", "vignette", 1, "%");
    bindSlider("grain-intensity", "grain_intensity", 1, "%");
    bindSlider("grain-size", "grain_size", 1);

    // Skin Tone Chips
    const skintoneNames = ["Asli", "Porcelain", "Cold Fair", "Peach Milk", "Golden", "Rosy"];
    const stChips = document.getElementById("skintone-chips");
    if (stChips) {
      stChips.querySelectorAll(".skintone-item, .subtab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          stChips.querySelectorAll(".skintone-item, .subtab-btn").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          const mode = parseInt(btn.dataset.skintone, 10);
          this.params.skin_tone_mode = mode;
          const valEl = document.getElementById("val-skintone-name");
          if (valEl) valEl.textContent = skintoneNames[mode];
          this.requestRender();
        });
      });
    }

    // Color Subtabs switching (Light / Color / FX)
    const colorSubtabs = document.getElementById("color-subtabs");
    if (colorSubtabs) {
      colorSubtabs.querySelectorAll(".subtab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          colorSubtabs.querySelectorAll(".subtab-btn").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          const tab = btn.dataset.tab;
          document.getElementById("deck-light").style.display = tab === "light" ? "flex" : "none";
          document.getElementById("deck-color").style.display = tab === "color" ? "flex" : "none";
          document.getElementById("deck-fx").style.display = tab === "fx" ? "flex" : "none";
        });
      });
    }

    // Reset All Button
    const btnReset = document.getElementById("btn-reset");
    if (btnReset) {
      btnReset.addEventListener("click", () => {
        this.resetAllAdjustments();
      });
    }
  }

  syncAllSliderInputs() {
    const syncOne = (id, paramKey, scale = 1, unit = "") => {
      const slider = document.getElementById(`slider-${id}`);
      const valEl = document.getElementById(`val-${id}`);
      if (!slider || !valEl) return;
      const val = this.params[paramKey] || 0;
      slider.value = val / scale;
      valEl.textContent = Number.isInteger(val) ? `${val}${unit}` : `${val.toFixed(2)}${unit}`;
    };

    syncOne("exposure", "exposure", 0.01, " EV");
    syncOne("contrast", "contrast", 1);
    syncOne("highlights", "highlights", 1);
    syncOne("shadows", "shadows", 1);
    syncOne("whites", "whites", 1);
    syncOne("blacks", "blacks", 1);

    syncOne("temp", "temp", 1);
    syncOne("tint", "tint", 1);
    syncOne("vibrance", "vibrance", 1);
    syncOne("saturation", "saturation", 1);

    syncOne("skintone-amt", "skin_tone_amt", 1, "%");
    syncOne("skin-smooth", "skin_smooth", 1, "%");
    syncOne("skin-radiance", "skin_radiance", 1, "%");
    syncOne("teeth-whitening", "teeth_whitening", 1, "%");
    syncOne("eye-brightener", "eye_brightener", 1, "%");

    syncOne("clarity", "clarity", 1);
    syncOne("glow", "glow", 1, "%");
    syncOne("sharpness", "sharpness", 1, "%");
    syncOne("vignette", "vignette", 1, "%");
    syncOne("grain-intensity", "grain_intensity", 1, "%");
    syncOne("grain-size", "grain_size", 1);
  }

  resetAllAdjustments() {
    this.setNonePreset(true);
    Object.assign(this.params, {
      exposure: 0,
      contrast: 0,
      highlights: 0,
      shadows: 0,
      whites: 0,
      blacks: 0,
      temp: 0,
      tint: 0,
      vibrance: 0,
      saturation: 0,
      skin_smooth: 0,
      skin_radiance: 0,
      skin_tone_amt: 0,
      skin_tone_mode: 0,
      teeth_whitening: 0,
      eye_brightener: 0,
      clarity: 0,
      glow: 0,
      sharpness: 0,
      vignette: 0,
      grain_intensity: 0,
      grain_size: 10,
    });

    const stChips = document.getElementById("skintone-chips");
    if (stChips) {
      stChips.querySelectorAll(".skintone-item").forEach((b) => {
        b.classList.toggle("active", b.dataset.skintone === "0");
      });
      const valEl = document.getElementById("val-skintone-name");
      if (valEl) valEl.textContent = "Asli";
    }

    this.syncAllSliderInputs();
    this.requestRender();
    this.showToast("Semua penyesuaian direset ke 0 (None)");
  }

  /* --------------------------------------------------------------------------
     NAVIGATION DOCK
     -------------------------------------------------------------------------- */
  initDockNavigation() {
    const dockItems = document.querySelectorAll(".floating-dock .dock-item[data-panel]");
    const panels = document.querySelectorAll(".panel-view");

    dockItems.forEach((btn) => {
      btn.addEventListener("click", () => {
        dockItems.forEach((b) => b.classList.remove("active"));
        panels.forEach((p) => p.classList.remove("active"));

        btn.classList.add("active");
        btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        const panelId = `panel-${btn.dataset.panel}`;
        const targetPanel = document.getElementById(panelId);
        if (targetPanel) targetPanel.classList.add("active");
      });
    });
  }

  /* --------------------------------------------------------------------------
     ASPECT RATIO CROP BAR
     -------------------------------------------------------------------------- */
  initRatioBar() {
    const pills = document.querySelectorAll(".ratio-pill");
    pills.forEach((pill) => {
      pill.addEventListener("click", () => {
        pills.forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        pill.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        this.activeCropRatio = pill.dataset.ratio;
        this.requestRender();
        this.showToast(`Rasio Potong: ${pill.textContent}`);
      });
    });
  }

  /* --------------------------------------------------------------------------
     FILE OPEN & DRAG-AND-DROP
     -------------------------------------------------------------------------- */
  initFileHandling() {
    const fileInput = document.getElementById("input-file");
    if (!fileInput) return;

    fileInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (file) this.handleIncomingFile(file);
    });

    // Switch Sample Model Photos
    const btnSwitchSample = document.getElementById("btn-switch-sample");
    if (btnSwitchSample) {
      let sampleIndex = 0;
      const samples = [
        { url: "./assets/samples/portrait.jpg", name: "Model Senyum Alami" },
        { url: "./assets/samples/portrait_editorial.jpg", name: "Model Editorial Studio" },
      ];
      btnSwitchSample.addEventListener("click", () => {
        sampleIndex = (sampleIndex + 1) % samples.length;
        this.loadSampleImage(samples[sampleIndex].url);
        this.showToast(`Contoh Foto: ${samples[sampleIndex].name}`);
      });
    }

    // Window Drag & Drop
    window.addEventListener("dragover", (e) => e.preventDefault());
    window.addEventListener("drop", (e) => {
      e.preventDefault();
      if (e.dataTransfer.files.length > 0) {
        this.handleIncomingFile(e.dataTransfer.files[0]);
      }
    });
  }

  handleIncomingFile(file) {
    if (file.name.endsWith(".cube")) {
      // Custom 3D LUT File
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const parsed = parseCube(e.target.result);
          const tex = uploadLutToGL(this.renderer.gl, parsed.data, parsed.size);
          const customId = `custom_${Date.now()}`;
          this.lutTextures.set(customId, tex);
          this.renderer.setLutTexture(tex);
          this.params.lutSize = parsed.size;
          this.activePresetId = customId;

          const badge = document.getElementById("active-look-badge");
          if (badge) badge.textContent = file.name.replace(".cube", "");

          this.requestRender();
          this.showToast(`Custom LUT Dimuat: ${file.name}`);
        } catch (err) {
          alert("Gagal membaca file .cube: " + err.message);
        }
      };
      reader.readAsText(file);
    } else if (file.type.startsWith("image/")) {
      // Photo Image
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          this.setImageSource(img);
          this.showToast(`Foto Dimuat: ${file.name}`);
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  /* --------------------------------------------------------------------------
     SPLIT VIEW & TOUCH HOLD FOR ORIGINAL
     -------------------------------------------------------------------------- */
  initSplitComparison() {
    const btnToggle = document.getElementById("btn-toggle-split");
    const divider = document.getElementById("split-divider");
    const handle = document.getElementById("split-handle");
    if (!btnToggle || !divider) return;

    btnToggle.addEventListener("click", () => {
      this.isSplitActive = !this.isSplitActive;
      btnToggle.classList.toggle("active", this.isSplitActive);
      divider.style.display = this.isSplitActive ? "block" : "none";
      if (this.isSplitActive) {
        this.splitPos = 0.5;
        this.updateSplitDividerPos(0.5);
      } else {
        this.splitPos = -1.0;
      }
      this.requestRender();
    });

    // Handle dragging
    let isDragging = false;
    const onStart = (e) => {
      isDragging = true;
      e.preventDefault();
    };

    const onMove = (e) => {
      if (!isDragging) return;
      const rect = this.glCanvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const relativeX = (clientX - rect.left) / rect.width;
      const clamped = Math.max(0.01, Math.min(0.99, relativeX));
      this.splitPos = clamped;
      this.updateSplitDividerPos(clamped);
      this.requestRender();
    };

    const onEnd = () => {
      isDragging = false;
    };

    handle.addEventListener("mousedown", onStart);
    handle.addEventListener("touchstart", onStart, { passive: false });
    window.addEventListener("mousemove", onMove);
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("mouseup", onEnd);
    window.addEventListener("touchend", onEnd);
  }

  updateSplitDividerPos(pos) {
    const divider = document.getElementById("split-divider");
    const rect = this.glCanvas.getBoundingClientRect();
    const vpRect = this.viewport.getBoundingClientRect();
    const pixelLeft = rect.left - vpRect.left + rect.width * pos;
    divider.style.left = `${pixelLeft}px`;
    divider.style.top = `${rect.top - vpRect.top}px`;
    divider.style.height = `${rect.height}px`;
  }

  initTouchHoldOriginal() {
    const badge = document.getElementById("badge-original");
    let holdTimer = null;

    const startHold = () => {
      this.isHoldingBefore = true;
      if (badge) badge.classList.add("visible");
      this.requestRender();
    };

    const stopHold = () => {
      this.isHoldingBefore = false;
      if (badge) badge.classList.remove("visible");
      this.requestRender();
    };

    // Long press on canvas viewport (when not interacting with liquify brush)
    this.glCanvas.addEventListener("pointerdown", (e) => {
      const activeDock = document.querySelector(".floating-dock .dock-item.active");
      if (activeDock?.dataset.panel === "liquify") return; // Liquify owns pointer

      holdTimer = setTimeout(startHold, 300);
    });

    const cancelHold = () => {
      clearTimeout(holdTimer);
      if (this.isHoldingBefore) stopHold();
    };

    window.addEventListener("pointerup", cancelHold);
    window.addEventListener("pointercancel", cancelHold);
  }

  /* --------------------------------------------------------------------------
     MEITU LIQUIFY / RESHAPE BRUSH
     -------------------------------------------------------------------------- */
  initLiquifyEvents() {
    const cursor = document.getElementById("brush-cursor");
    const undoBtn = document.getElementById("btn-undo");
    const redoBtn = document.getElementById("btn-redo");
    const resetLiquifyBtn = document.getElementById("btn-reset-liquify");

    // Liquify Tool Mode Chips
    const toolChips = document.getElementById("liquify-tools");
    if (toolChips) {
      toolChips.querySelectorAll(".subtab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          toolChips.querySelectorAll(".subtab-btn").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          this.liquify.mode = btn.dataset.mode;
        });
      });
    }

    // Brush Radius Slider
    const sizeSlider = document.getElementById("slider-brush-size");
    const sizeVal = document.getElementById("val-brush-size");
    if (sizeSlider && sizeVal) {
      sizeSlider.addEventListener("input", (e) => {
        this.liquify.brushSize = parseInt(e.target.value, 10);
        sizeVal.textContent = `${this.liquify.brushSize} px`;
        this.updateBrushCursorSize();
      });
    }

    // Brush Strength Slider
    const strSlider = document.getElementById("slider-brush-strength");
    const strVal = document.getElementById("val-brush-strength");
    if (strSlider && strVal) {
      strSlider.addEventListener("input", (e) => {
        this.liquify.brushStrength = parseInt(e.target.value, 10) / 100;
        strVal.textContent = `${e.target.value}%`;
      });
    }

    // Undo / Redo buttons
    if (undoBtn) {
      undoBtn.addEventListener("click", () => {
        if (this.liquify.undo()) {
          this.renderer.setImage(this.liquify.getOutputCanvas());
          this.requestRender();
          this.updateUndoRedoButtons();
          this.showToast("Urungkan (Undo) berhasil");
        }
      });
    }

    if (redoBtn) {
      redoBtn.addEventListener("click", () => {
        if (this.liquify.redo()) {
          this.renderer.setImage(this.liquify.getOutputCanvas());
          this.requestRender();
          this.updateUndoRedoButtons();
          this.showToast("Ulangi (Redo) berhasil");
        }
      });
    }

    if (resetLiquifyBtn) {
      resetLiquifyBtn.addEventListener("click", () => {
        this.liquify.resetAll();
        this.renderer.setImage(this.liquify.getOutputCanvas());
        this.requestRender();
        this.updateUndoRedoButtons();
        this.showToast("Bentuk wajah dipulihkan");
      });
    }

    // Pointer events on canvas viewport for brushing
    let isBrushing = false;

    const toCanvasCoords = (e) => {
      const rect = this.glCanvas.getBoundingClientRect();
      const scaleX = this.liquify.width / rect.width;
      const scaleY = this.liquify.height / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      };
    };

    this.viewport.addEventListener("pointerdown", (e) => {
      const activeDock = document.querySelector(".floating-dock .dock-item.active");
      if (activeDock?.dataset.panel !== "liquify") return;

      isBrushing = true;
      const pt = toCanvasCoords(e);
      this.liquify.startStroke(pt.x, pt.y);
      if (cursor) cursor.style.display = "block";
    });

    this.viewport.addEventListener("pointermove", (e) => {
      const activeDock = document.querySelector(".floating-dock .dock-item.active");
      if (activeDock?.dataset.panel !== "liquify") return;

      if (cursor) {
        cursor.style.display = "block";
        cursor.style.left = `${e.clientX}px`;
        cursor.style.top = `${e.clientY}px`;
      }

      if (!isBrushing) return;
      const pt = toCanvasCoords(e);
      this.liquify.moveStroke(pt.x, pt.y);

      // Re-upload modified texture to WebGL
      this.renderer.setImage(this.liquify.getOutputCanvas());
      this.requestRender();
    });

    const stopBrushing = () => {
      if (isBrushing) {
        isBrushing = false;
        this.liquify.endStroke();
        this.renderer.setImage(this.liquify.getOutputCanvas());
        this.requestRender();
        this.updateUndoRedoButtons();
      }
    };

    window.addEventListener("pointerup", stopBrushing);
    window.addEventListener("pointercancel", stopBrushing);
    this.viewport.addEventListener("pointerleave", () => {
      if (cursor) cursor.style.display = "none";
    });

    this.updateBrushCursorSize();
  }

  updateBrushCursorSize() {
    const cursor = document.getElementById("brush-cursor");
    if (!cursor) return;
    const rect = this.glCanvas.getBoundingClientRect();
    const scale = rect.width / (this.liquify.width || 1);
    const displaySize = Math.round(this.liquify.brushSize * scale * 2);
    cursor.style.width = `${displaySize}px`;
    cursor.style.height = `${displaySize}px`;
  }

  updateUndoRedoButtons() {
    const undoBtn = document.getElementById("btn-undo");
    const redoBtn = document.getElementById("btn-redo");
    if (undoBtn) undoBtn.disabled = !this.liquify.canUndo();
    if (redoBtn) redoBtn.disabled = !this.liquify.canRedo();
  }

  /* --------------------------------------------------------------------------
     BACKGROUND BOKEH & CAMERA LENS
     -------------------------------------------------------------------------- */
  initBokehControls() {
    const lensChips = document.getElementById("bokeh-lens-chips");
    const lensVal = document.getElementById("val-bokeh-lens");
    if (lensChips) {
      lensChips.querySelectorAll(".subtab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          lensChips.querySelectorAll(".subtab-btn").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          this.params.bokeh_lens = parseInt(btn.dataset.lens, 10);
          if (lensVal) lensVal.textContent = btn.dataset.name;
          this.requestRender();
          this.showToast(`Lensa: ${btn.dataset.name}`);
        });
      });
    }

    const amountSlider = document.getElementById("slider-bokeh-amount");
    const amountVal = document.getElementById("val-bokeh-amount");
    if (amountSlider && amountVal) {
      amountSlider.addEventListener("input", (e) => {
        this.params.bokeh_amount = parseFloat(e.target.value);
        amountVal.textContent = `${e.target.value}%`;
        this.requestRender();
      });
    }

    const hiSlider = document.getElementById("slider-bokeh-highlight");
    const hiVal = document.getElementById("val-bokeh-highlight");
    if (hiSlider && hiVal) {
      hiSlider.addEventListener("input", (e) => {
        this.params.bokeh_highlight = parseFloat(e.target.value);
        hiVal.textContent = `${e.target.value}%`;
        this.requestRender();
      });
    }

    const btnAuto = document.getElementById("btn-auto-bokeh-mask");
    if (btnAuto) {
      btnAuto.addEventListener("click", async () => {
        this.showToast("Mendeteksi subjek dengan AI...");
        const ok = await this.bokeh.generateMask(this.liquify.getOutputCanvas());
        this.renderer.setBokehMask(this.bokeh.getMaskCanvas());
        this.requestRender();
        this.showToast(ok ? "Area subjek AI diperbarui!" : "Menggunakan mode kedalaman radial.");
      });
    }

    const brushModes = document.getElementById("bokeh-brush-modes");
    if (brushModes) {
      brushModes.querySelectorAll(".subtab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          brushModes.querySelectorAll(".subtab-btn").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          this.bokeh.brushMode = btn.dataset.bmode;
        });
      });
    }

    // Manual precision brush on viewport when Bokeh panel is active
    let isPaintingMask = false;
    const toMaskCoords = (e) => {
      const rect = this.glCanvas.getBoundingClientRect();
      const scaleX = this.bokeh.width / rect.width;
      const scaleY = this.bokeh.height / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      };
    };

    this.viewport.addEventListener("pointerdown", (e) => {
      const activeDock = document.querySelector(".floating-dock .dock-item.active");
      if (activeDock?.dataset.panel !== "bokeh") return;
      isPaintingMask = true;
      const pt = toMaskCoords(e);
      this.bokeh.paintMask(pt.x, pt.y);
      this.renderer.setBokehMask(this.bokeh.getMaskCanvas());
      this.requestRender();
    });

    this.viewport.addEventListener("pointermove", (e) => {
      const activeDock = document.querySelector(".floating-dock .dock-item.active");
      if (activeDock?.dataset.panel !== "bokeh" || !isPaintingMask) return;
      const pt = toMaskCoords(e);
      this.bokeh.paintMask(pt.x, pt.y);
      this.renderer.setBokehMask(this.bokeh.getMaskCanvas());
      this.requestRender();
    });

    window.addEventListener("pointerup", () => {
      isPaintingMask = false;
    });
  }

  /* --------------------------------------------------------------------------
     FRAMES & VINTAGE DATE STAMP
     -------------------------------------------------------------------------- */
  initFrameControls() {
    const frameStyles = document.getElementById("frame-styles");
    if (frameStyles) {
      frameStyles.querySelectorAll(".subtab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          frameStyles.querySelectorAll(".subtab-btn").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          this.activeFrame = btn.dataset.frame;
          this.requestRender();
          this.showToast(`Bingkai: ${btn.textContent}`);
        });
      });
    }

    const checkDate = document.getElementById("check-date-stamp");
    const inputDate = document.getElementById("input-date-text");
    if (checkDate) {
      checkDate.addEventListener("change", (e) => {
        this.showDateStamp = e.target.checked;
        this.requestRender();
      });
    }

    if (inputDate) {
      inputDate.addEventListener("input", (e) => {
        this.dateText = e.target.value;
        if (this.showDateStamp) this.requestRender();
      });
    }

    const inputCaption = document.getElementById("input-polaroid-caption");
    if (inputCaption) {
      inputCaption.addEventListener("input", (e) => {
        this.polaroidCaption = e.target.value;
        if (this.activeFrame === "polaroid") this.requestRender();
      });
    }
  }

  /* --------------------------------------------------------------------------
     EXPORT HD MODAL & DOWNLOAD
     -------------------------------------------------------------------------- */
  initExportModal() {
    const modal = document.getElementById("modal-export");
    const btnOpen = document.getElementById("btn-export-modal");
    const btnClose = document.getElementById("btn-close-export");
    const btnConfirm = document.getElementById("btn-confirm-export");
    const qualitySlider = document.getElementById("slider-export-quality");
    const qualityVal = document.getElementById("val-export-quality");
    const formatChips = document.getElementById("export-format-chips");

    let exportFormat = "image/jpeg";
    let exportQuality = 0.95;

    if (btnOpen) btnOpen.addEventListener("click", () => modal?.classList.add("active"));
    if (btnClose) btnClose.addEventListener("click", () => modal?.classList.remove("active"));

    if (formatChips) {
      formatChips.querySelectorAll(".subtab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          formatChips.querySelectorAll(".subtab-btn").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          exportFormat = btn.dataset.fmt;
          const qGroup = document.getElementById("group-export-quality");
          if (qGroup) qGroup.style.display = exportFormat === "image/png" ? "none" : "flex";
        });
      });
    }

    if (qualitySlider && qualityVal) {
      qualitySlider.addEventListener("input", (e) => {
        qualityVal.textContent = `${e.target.value}%`;
        exportQuality = parseInt(e.target.value, 10) / 100;
      });
    }

    if (btnConfirm) {
      btnConfirm.addEventListener("click", () => {
        this.exportFullResolution(exportFormat, exportQuality);
        modal?.classList.remove("active");
      });
    }
  }

  exportFullResolution(format, quality) {
    this.showToast("Merender resolusi penuh di GPU...");

    // Save current display canvas dimensions
    const origW = this.glCanvas.width;
    const origH = this.glCanvas.height;
    const origStyleW = this.glCanvas.style.width;
    const origStyleH = this.glCanvas.style.height;

    // Temporarily resize glCanvas to source photo dimensions
    this.glCanvas.width = this.imgWidth;
    this.glCanvas.height = this.imgHeight;

    // Render at native photo resolution using active WebGL context and 3D LUT
    const renderParams = { ...this.params, splitPos: -1.0, showBefore: false };
    this.renderer.render(renderParams);

    // Apply active frame, crop ratio, and vintage date stamp
    const framedResult = this.frameEngine.renderWithFrame(this.glCanvas, {
      frame: this.activeFrame,
      cropRatio: this.activeCropRatio,
      showDateStamp: this.showDateStamp,
      dateText: this.dateText,
      captionText: this.polaroidCaption,
    });

    const ext = format === "image/png" ? "png" : "jpg";
    const filename = `GradingPro_${this.activePresetId.replace(".", "_")}_${Date.now()}.${ext}`;

    framedResult.toBlob(
      (blob) => {
        // Restore display canvas size
        this.glCanvas.width = origW;
        this.glCanvas.height = origH;
        this.glCanvas.style.width = origStyleW;
        this.glCanvas.style.height = origStyleH;
        this.requestRender();

        if (!blob) {
          this.showToast("Gagal membuat file gambar.");
          return;
        }

        const link = document.createElement("a");
        link.download = filename;
        link.href = URL.createObjectURL(blob);
        link.click();
        URL.revokeObjectURL(link.href);
        this.showToast(`Foto berhasil diekspor: ${filename}`);

        // Gracefully open Support Bestie modal after export download
        setTimeout(() => {
          const supportModal = document.getElementById("modal-support");
          if (supportModal) supportModal.classList.add("active");
        }, 650);
      },
      format,
      quality
    );
  }

  initSupportModal() {
    const modal = document.getElementById("modal-support");
    const btnOpenDock = document.getElementById("btn-open-support");
    const btnClose = document.getElementById("btn-close-support");
    const btnExportSupport = document.getElementById("btn-export-support");

    if (!modal) return;

    const openModal = () => {
      modal.classList.add("active");
    };

    const closeModal = () => {
      modal.classList.remove("active");
    };

    if (btnOpenDock) {
      btnOpenDock.addEventListener("click", () => {
        openModal();
      });
    }

    if (btnExportSupport) {
      btnExportSupport.addEventListener("click", () => {
        const exportModal = document.getElementById("modal-export");
        if (exportModal) exportModal.classList.remove("active");
        openModal();
      });
    }

    if (btnClose) {
      btnClose.addEventListener("click", closeModal);
    }

    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("active")) {
        closeModal();
      }
    });
  }
}

// Start App when DOM is loaded
window.addEventListener("DOMContentLoaded", () => {
  window.app = new GradingStudioApp();
});
