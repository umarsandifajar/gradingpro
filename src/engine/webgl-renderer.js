/**
 * WebGL2 Rendering Engine for GradingPro Studio
 * Handles GPU shader pipeline, 3D LUT texture binding, real-time uniform updates,
 * Split-screen comparison, and offscreen high-resolution FBO export.
 */

export const VERTEX_SHADER = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, aPos.y * -0.5 + 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

export const FRAGMENT_SHADER = `#version 300 es
precision highp float;
precision highp sampler3D;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uImage;
uniform sampler3D uLut;
uniform float uLutSize;
uniform float uLutIntensity;
uniform int uLutStage;       // 0 = early (LUT before tone), 1 = late (tone before LUT)
uniform int uShowBefore;     // 1 = bypass all grading
uniform float uSplitPos;     // 0.0 - 1.0 for before/after split slider, -1.0 to disable

// Basic Light & Tone
uniform float uExposure;
uniform float uContrast;
uniform float uHighlights;
uniform float uShadows;
uniform float uWhites;
uniform float uBlacks;

// Color & White Balance
uniform float uTemp;
uniform float uTint;
uniform float uVibrance;
uniform float uSaturation;

// Meitu Beauty & Retouch
uniform float uSkinSmooth;     // 0 - 100
uniform float uSkinRadiance;   // 0 - 100
uniform int uSkinToneMode;     // 0 = natural, 1 = porcelain, 2 = cold fair, 3 = peach milk, 4 = golden warm, 5 = rosy
uniform float uSkinToneAmt;    // 0 - 100
uniform float uTeethWhitening; // 0 - 100
uniform float uEyeBrightener;  // 0 - 100

// Texture & Creative Effects
uniform float uClarity;        // -100 to 100
uniform float uGlow;           // 0 to 100 (Pro-Mist Bloom)
uniform float uSharpness;      // 0 to 100
uniform float uVignette;       // 0 to 100
uniform float uGrainIntensity; // 0 to 100
uniform float uGrainSize;      // 0 to 100

// Background Bokeh & Camera Lens
uniform sampler2D uBokehMask;
uniform float uBokehAmount;    // 0 to 100
uniform int uBokehLens;        // 0=50mm, 1=85mm, 2=35mm, 3=Helios Swirly, 4=Anamorphic
uniform float uBokehHighlight; // 0 to 100

uniform vec2 uResolution;

// Luminance calculation (Rec. 709)
float lum(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

// Convert RGB to HSV
vec3 rgb2hsv(vec3 c) {
  float cMax = max(c.r, max(c.g, c.b));
  float cMin = min(c.r, min(c.g, c.b));
  float d = cMax - cMin;
  float h = 0.0;
  if (d > 1e-5) {
    if (cMax == c.r) h = mod((c.g - c.b) / d, 6.0);
    else if (cMax == c.g) h = (c.b - c.r) / d + 2.0;
    else h = (c.r - c.g) / d + 4.0;
    h /= 6.0;
  }
  float s = cMax <= 0.0 ? 0.0 : d / cMax;
  return vec3(h, s, cMax);
}

// Convert HSV to RGB
vec3 hsv2rgb(vec3 c) {
  float h = c.x * 6.0;
  float s = c.y;
  float v = c.z;
  float f = fract(h);
  float p = v * (1.0 - s);
  float q = v * (1.0 - f * s);
  float t = v * (1.0 - (1.0 - f) * s);
  if (h < 1.0) return vec3(v, t, p);
  if (h < 2.0) return vec3(q, v, p);
  if (h < 3.0) return vec3(p, v, t);
  if (h < 4.0) return vec3(p, q, v);
  if (h < 5.0) return vec3(t, p, v);
  return vec3(v, p, q);
}

// Skin detection mask based on human skin color in HSV
float getSkinMask(vec3 rgb) {
  vec3 hsv = rgb2hsv(rgb);
  float h = hsv.x;
  float dh = abs(h - 0.075);
  dh = min(dh, 1.0 - dh);
  float hueMask = smoothstep(0.065, 0.015, dh);
  float satMask = smoothstep(0.10, 0.28, hsv.y) * (1.0 - smoothstep(0.75, 0.95, hsv.y));
  float valMask = smoothstep(0.18, 0.45, hsv.z);
  return clamp(hueMask * satMask * valMask, 0.0, 1.0);
}

// Teeth & Sclera detection mask (high lightness, low-to-medium yellow/neutral saturation)
float getTeethMask(vec3 rgb) {
  vec3 hsv = rgb2hsv(rgb);
  float l = lum(rgb);
  float isBright = smoothstep(0.35, 0.85, l);
  float dhYellow = abs(hsv.x - 0.12);
  dhYellow = min(dhYellow, 1.0 - dhYellow);
  float yellowHue = smoothstep(0.10, 0.02, dhYellow);
  float lowSat = (1.0 - smoothstep(0.40, 0.80, hsv.y));
  return clamp(isBright * yellowHue * lowSat, 0.0, 1.0);
}

// Meitu Skin Smoothing & Polish (Surface-preserving bilateral filter)
vec3 applySkinPolish(vec3 c, vec2 uv, float smoothAmt, float radianceAmt) {
  if (smoothAmt <= 0.0 && radianceAmt <= 0.0) return c;
  float skin = getSkinMask(c);
  if (skin <= 0.01) return c;

  vec3 result = c;
  if (smoothAmt > 0.0) {
    vec2 px = (1.5 + smoothAmt * 0.035) / uResolution;
    vec3 c0 = texture(uImage, uv + vec2(-px.x, 0.0)).rgb;
    vec3 c1 = texture(uImage, uv + vec2( px.x, 0.0)).rgb;
    vec3 c2 = texture(uImage, uv + vec2(0.0, -px.y)).rgb;
    vec3 c3 = texture(uImage, uv + vec2(0.0,  px.y)).rgb;

    float w0 = exp(-dot(c - c0, c - c0) * 45.0);
    float w1 = exp(-dot(c - c1, c - c1) * 45.0);
    float w2 = exp(-dot(c - c2, c - c2) * 45.0);
    float w3 = exp(-dot(c - c3, c - c3) * 45.0);
    float totalW = 1.0 + w0 + w1 + w2 + w3;
    vec3 blurred = (c + c0 * w0 + c1 * w1 + c2 * w2 + c3 * w3) / totalW;

    float blendFactor = (smoothAmt / 100.0) * 0.88 * skin;
    result = mix(result, blurred, blendFactor);
  }

  // Radiance / Glass Glow highlight
  if (radianceAmt > 0.0) {
    float rad = (radianceAmt / 100.0) * 0.25 * skin;
    result += vec3(rad * 1.15, rad * 0.98, rad * 0.90);
  }

  return clamp(result, 0.0, 1.0);
}

// Meitu Skin Tone Shaping (Porcelain, Cold Fair, Peach Milk, Golden, Rosy)
vec3 applySkinTone(vec3 c, int mode, float amt) {
  if (mode == 0 || amt <= 0.0) return c;
  float skin = getSkinMask(c);
  if (skin <= 0.01) return c;

  float factor = (amt / 100.0) * skin * 0.40;
  vec3 target = c;

  if (mode == 1) { // Porcelain (Clear, clean, slightly lifted blue/magenta highlights)
    target = c * vec3(1.05, 1.02, 1.08);
    target = mix(target, vec3(lum(target)), 0.08);
  } else if (mode == 2) { // Cold Fair (Cool ivory white)
    target = c * vec3(0.98, 1.03, 1.12);
  } else if (mode == 3) { // Peach Milk (Creamy warm peach)
    target = c * vec3(1.12, 1.01, 0.96);
  } else if (mode == 4) { // Golden Warm (Subtle sun-kissed honey)
    target = c * vec3(1.14, 1.07, 0.92);
  } else if (mode == 5) { // Rosy Glow (Healthy pink blush)
    target = c * vec3(1.15, 0.98, 1.05);
  }

  return clamp(mix(c, target, factor), 0.0, 1.0);
}

// Teeth Whitening (Desaturates yellow hues and lifts lightness)
vec3 applyTeethWhitening(vec3 c, float amt) {
  if (amt <= 0.0) return c;
  float mask = getTeethMask(c);
  if (mask <= 0.01) return c;

  float f = (amt / 100.0) * mask;
  float l = lum(c);
  vec3 whitened = mix(c, vec3(l), f * 0.65);
  whitened += vec3(0.12 * f);
  return clamp(whitened, 0.0, 1.0);
}

// Eye Iris Brightener (Luminance & Local Contrast in eyes)
vec3 applyEyeBrightener(vec3 c, vec2 uv, float amt) {
  if (amt <= 0.0) return c;
  float l = lum(c);
  if (l < 0.15 || l > 0.85) return c;
  float eyeCatch = smoothstep(0.20, 0.65, l);
  c += vec3(0.10 * (amt / 100.0) * eyeCatch);
  return clamp(c, 0.0, 1.0);
}

// Temperature & Tint adjustment
vec3 applyWB(vec3 c, float temp, float tint) {
  float t = temp / 100.0;
  float g = tint / 100.0;
  c.r *= 1.0 + 0.15 * t;
  c.b *= 1.0 - 0.15 * t;
  c.g *= 1.0 + 0.10 * g;
  return clamp(c, 0.0, 1.0);
}

// Exposure curve
vec3 applyExposure(vec3 c, float ev) {
  return c * pow(2.0, ev);
}

// Contrast curve
vec3 applyContrast(vec3 c, float amount) {
  float a = amount / 100.0;
  return clamp((c - 0.5) * (1.0 + a) + 0.5, 0.0, 1.0);
}

// Highlights & Shadows
vec3 applyHiSh(vec3 c, float hi, float sh) {
  float l = lum(c);
  float hiW = smoothstep(0.40, 1.0, l);
  float shW = 1.0 - smoothstep(0.0, 0.45, l);
  c += hiW * (hi / 100.0) * 0.35;
  c += shW * (sh / 100.0) * 0.35;
  return clamp(c, 0.0, 1.0);
}

// Whites & Blacks
vec3 applyWhitesBlacks(vec3 c, float wh, float blk) {
  float l = lum(c);
  c += smoothstep(0.70, 1.0, l) * (wh / 100.0) * 0.25;
  c += (1.0 - smoothstep(0.0, 0.25, l)) * (blk / 100.0) * 0.25;
  return clamp(c, 0.0, 1.0);
}

// Saturation & Vibrance
vec3 applySatVib(vec3 c, float sat, float vib) {
  float l = lum(c);
  vec3 gray = vec3(l);
  c = mix(gray, c, 1.0 + sat / 100.0);
  float mx = max(c.r, max(c.g, c.b));
  float mn = min(c.r, min(c.g, c.b));
  float chroma = mx - mn;
  float vibMask = 1.0 - smoothstep(0.0, 0.50, chroma);
  c = mix(gray, c, 1.0 + (vib / 100.0) * vibMask);
  return clamp(c, 0.0, 1.0);
}

// 3D LUT Interpolation
vec3 applyLut(vec3 c) {
  if (uLutIntensity <= 0.0) return c;
  float scale = (uLutSize - 1.0) / uLutSize;
  float offset = 0.5 / uLutSize;
  vec3 lutColor = texture(uLut, c * scale + offset).rgb;
  return mix(c, lutColor, clamp(uLutIntensity, 0.0, 1.0));
}

// Clarity, Soft Glow (Pro-Mist Bloom), and Sharpening
vec3 applyClarityGlowSharp(vec3 c, vec2 uv, float clarity, float glow, float sharpness) {
  if (clarity == 0.0 && glow <= 0.0 && sharpness <= 0.0) return c;

  vec2 px = 2.0 / uResolution;
  vec3 c0 = texture(uImage, uv + vec2(-px.x, 0.0)).rgb;
  vec3 c1 = texture(uImage, uv + vec2( px.x, 0.0)).rgb;
  vec3 c2 = texture(uImage, uv + vec2(0.0, -px.y)).rgb;
  vec3 c3 = texture(uImage, uv + vec2(0.0,  px.y)).rgb;
  vec3 localAvg = (c0 + c1 + c2 + c3) * 0.25;

  // Clarity
  if (clarity != 0.0) {
    float l = lum(c);
    float midWeight = 4.0 * l * (1.0 - l);
    vec3 detail = c - localAvg;
    c += detail * (clarity / 100.0) * 0.75 * midWeight;
  }

  // Soft Glow / Pro-Mist Halation
  if (glow > 0.0) {
    float hi = smoothstep(0.50, 1.0, lum(localAvg));
    vec3 glowColor = localAvg * hi * (glow / 100.0) * 0.45;
    c = 1.0 - (1.0 - c) * (1.0 - glowColor);
  }

  // Sharpening
  if (sharpness > 0.0) {
    vec2 pxS = 1.0 / uResolution;
    vec3 s0 = texture(uImage, uv + vec2(-pxS.x, 0.0)).rgb;
    vec3 s1 = texture(uImage, uv + vec2( pxS.x, 0.0)).rgb;
    vec3 s2 = texture(uImage, uv + vec2(0.0, -pxS.y)).rgb;
    vec3 s3 = texture(uImage, uv + vec2(0.0,  pxS.y)).rgb;
    vec3 lap = c * 4.0 - (s0 + s1 + s2 + s3);
    c += lap * (sharpness / 100.0) * 0.35;
  }

  return clamp(c, 0.0, 1.0);
}

// Vignette
vec3 applyVignette(vec3 c, float amount) {
  if (amount <= 0.0) return c;
  vec2 p = vUv * 2.0 - 1.0;
  float r = dot(p, p);
  float v = 1.0 - (amount / 100.0) * smoothstep(0.25, 1.45, r);
  return c * v;
}

// Procedural Organic Film Grain
float filmGrainNoise(vec2 uv) {
  vec2 p = uv * vec2(12.9898, 78.233);
  return fract(sin(dot(p, vec2(1.0, 1.0))) * 43758.5453123) * 2.0 - 1.0;
}

vec3 applyGrain(vec3 c, float intensity, float size) {
  if (intensity <= 0.0) return c;
  float scale = max(1.0, size * 0.08);
  vec2 grainCoord = (vUv * uResolution) / scale;
  float n = filmGrainNoise(grainCoord);
  float l = lum(c);
  float grainWeight = clamp(4.0 * l * (1.0 - l), 0.0, 1.0);
  return clamp(c + n * (intensity / 100.0) * 0.12 * grainWeight, 0.0, 1.0);
}

// Combined Tone adjustment block
vec3 toneBlock(vec3 c) {
  c = applyExposure(c, uExposure);
  c = applyContrast(c, uContrast);
  c = applyHiSh(c, uHighlights, uShadows);
  c = applyWhitesBlacks(c, uWhites, uBlacks);
  return c;
}

// Combined Color adjustment block
vec3 colorBlock(vec3 c) {
  c = applyWB(c, uTemp, uTint);
  c = applySatVib(c, uSaturation, uVibrance);
  return c;
}

// Optical Vogel-disk Background Bokeh with Camera Lens Simulation
vec3 applyBackgroundBokeh(vec3 c, vec2 uv) {
  if (uBokehAmount <= 0.5) return c;

  float focusMask = texture(uBokehMask, uv).r;
  float blurFactor = (1.0 - smoothstep(0.18, 0.88, focusMask)) * (uBokehAmount / 100.0);
  if (blurFactor <= 0.005) return c;

  float lensScale = 0.018;
  if (uBokehLens == 1) lensScale = 0.028;      // 85mm f/1.4 (strong compression)
  else if (uBokehLens == 2) lensScale = 0.012; // 35mm f/1.4 (wide subtle)
  else if (uBokehLens == 3) lensScale = 0.022; // Helios 58mm Swirly
  else if (uBokehLens == 4) lensScale = 0.024; // Anamorphic 2.39:1

  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 maxRadius = vec2(lensScale / aspect, lensScale) * blurFactor;

  vec2 centerDir = uv - 0.5;
  float edgeDist = length(centerDir);

  vec3 acc = vec3(0.0);
  float totalW = 0.0;
  const int TAPS = 24;
  const float GOLDEN_ANGLE = 2.39996323;

  for (int i = 0; i < TAPS; i++) {
    float fi = float(i);
    float r = sqrt((fi + 0.5) / float(TAPS));
    float theta = fi * GOLDEN_ANGLE;
    vec2 offset = vec2(cos(theta), sin(theta)) * r;

    // Lens-specific optical distortion
    if (uBokehLens == 3) {
      // Helios 44-2 Swirly tangential stretch
      float angle = atan(centerDir.y, centerDir.x);
      float ca = cos(angle);
      float sa = sin(angle);
      vec2 rot = vec2(offset.x * ca - offset.y * sa, offset.x * sa + offset.y * ca);
      rot.x *= (1.0 - 0.45 * edgeDist);
      offset = vec2(rot.x * ca + rot.y * sa, -rot.x * sa + rot.y * ca);
    } else if (uBokehLens == 4) {
      // Anamorphic vertical oval bokeh
      offset.x *= 0.58;
      offset.y *= 1.65;
    }

    vec2 sampleUv = clamp(uv + offset * maxRadius, 0.001, 0.999);
    float sampleFocus = texture(uBokehMask, sampleUv).r;
    // Prevent foreground subject colors from bleeding into background bokeh
    float bgWeight = 1.0 - smoothstep(0.35, 0.90, sampleFocus);

    vec3 s = texture(uImage, sampleUv).rgb;
    // Specular highlight weighting for creamy bokeh orbs
    float l = lum(s);
    float specW = 1.0 + pow(l, 2.5) * (uBokehHighlight / 20.0);
    float w = max(bgWeight, 0.05) * specW;

    acc += s * w;
    totalW += w;
  }

  vec3 bokehColor = acc / max(totalW, 0.001);
  return mix(c, bokehColor, blurFactor);
}

void main() {
  vec3 orig = texture(uImage, vUv).rgb;

  // Bypass toggle
  if (uShowBefore == 1) {
    fragColor = vec4(orig, 1.0);
    return;
  }

  // Split-screen comparison (Sebelum / Sesudah)
  if (uSplitPos >= 0.0) {
    float d = vUv.x - uSplitPos;
    float halfLine = 1.5 / uResolution.x;
    if (abs(d) < halfLine) {
      fragColor = vec4(1.0, 1.0, 1.0, 1.0);
      return;
    }
    if (vUv.x < uSplitPos) {
      fragColor = vec4(orig, 1.0);
      return;
    }
  }

  vec3 c = orig;

  // 0. Optical Background Bokeh Pass
  c = applyBackgroundBokeh(c, vUv);

  // 1. Meitu Beauty & Retouch Pass
  c = applySkinPolish(c, vUv, uSkinSmooth, uSkinRadiance);
  c = applySkinTone(c, uSkinToneMode, uSkinToneAmt);
  c = applyTeethWhitening(c, uTeethWhitening);
  c = applyEyeBrightener(c, vUv, uEyeBrightener);

  // 2. Early or Late LUT Pipeline
  if (uLutStage == 0) {
    // Early: LUT -> Tone -> Color
    c = applyLut(c);
    c = toneBlock(c);
    c = colorBlock(c);
  } else {
    // Late: Tone -> Color -> LUT
    c = toneBlock(c);
    c = colorBlock(c);
    c = applyLut(c);
  }

  // 3. Texture, Atmosphere & Grain
  c = applyClarityGlowSharp(c, vUv, uClarity, uGlow, uSharpness);
  c = applyVignette(c, uVignette);
  c = applyGrain(c, uGrainIntensity, uGrainSize);

  fragColor = vec4(c, 1.0);
}
`;

export class WebGLRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext("webgl2", {
      antialias: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });

    if (!this.gl) {
      throw new Error("WebGL2 is not supported in this browser.");
    }

    this.program = null;
    this.quadVAO = null;
    this.imageTexture = null;
    this.lutTexture = null;
    this.uniforms = {};
    this.image = null;

    this.initPipeline();
  }

  initPipeline() {
    const gl = this.gl;

    // Compile vertex shader
    const vs = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vs, VERTEX_SHADER);
    gl.compileShader(vs);
    if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
      throw new Error("VS Error: " + gl.getShaderInfoLog(vs));
    }

    // Compile fragment shader
    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fs, FRAGMENT_SHADER);
    gl.compileShader(fs);
    if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
      throw new Error("FS Error: " + gl.getShaderInfoLog(fs));
    }

    // Link Program
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error("Program Link Error: " + gl.getProgramInfoLog(prog));
    }
    this.program = prog;

    // Screen-filling quad
    const quadVertices = new Float32Array([
      -1, -1,
       1, -1,
      -1,  1,
      -1,  1,
       1, -1,
       1,  1,
    ]);

    this.quadVAO = gl.createVertexArray();
    gl.bindVertexArray(this.quadVAO);

    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, quadVertices, gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    // Cache Uniform Locations
    gl.useProgram(prog);
    const uniformNames = [
      "uImage", "uLut", "uLutSize", "uLutIntensity", "uLutStage",
      "uShowBefore", "uSplitPos", "uExposure", "uContrast", "uHighlights",
      "uShadows", "uWhites", "uBlacks", "uTemp", "uTint", "uVibrance",
      "uSaturation", "uSkinSmooth", "uSkinRadiance", "uSkinToneMode",
      "uSkinToneAmt", "uTeethWhitening", "uEyeBrightener", "uClarity",
      "uGlow", "uSharpness", "uVignette", "uGrainIntensity", "uGrainSize",
      "uBokehMask", "uBokehAmount", "uBokehLens", "uBokehHighlight",
      "uResolution"
    ];

    for (const name of uniformNames) {
      this.uniforms[name] = gl.getUniformLocation(prog, name);
    }

    gl.uniform1i(this.uniforms.uImage, 0);
    gl.uniform1i(this.uniforms.uLut, 1);
    gl.uniform1i(this.uniforms.uBokehMask, 2);

    // Default 1x1 white mask (everything in focus)
    this.bokehMaskTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.bokehMaskTexture);
    gl.texImage2D(
      gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0,
      gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255])
    );
  }

  setImage(imageSource) {
    this.image = imageSource;
    const gl = this.gl;

    if (!this.imageTexture) {
      this.imageTexture = gl.createTexture();
    }

    gl.bindTexture(gl.TEXTURE_2D, this.imageTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA8,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      imageSource
    );
  }

  setLutTexture(lutTexture) {
    this.lutTexture = lutTexture;
  }

  setBokehMask(maskSource) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.bokehMaskTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, maskSource
    );
  }

  render(params) {
    if (!this.image) return;
    const gl = this.gl;

    gl.useProgram(this.program);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);

    // Texture Unit 0: Source Image
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.imageTexture);

    // Texture Unit 1: 3D LUT
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_3D, this.lutTexture);

    // Texture Unit 2: Bokeh Subject Mask
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.bokehMaskTexture);

    // Bokeh Uniforms
    gl.uniform1f(this.uniforms.uBokehAmount, params.bokeh_amount || 0.0);
    gl.uniform1i(this.uniforms.uBokehLens, params.bokeh_lens || 0);
    gl.uniform1f(this.uniforms.uBokehHighlight, params.bokeh_highlight || 40.0);

    // Bind Uniforms
    gl.uniform1f(this.uniforms.uLutSize, params.lutSize || 17.0);
    gl.uniform1f(this.uniforms.uLutIntensity, params.lutIntensity !== undefined ? params.lutIntensity : 1.0);
    gl.uniform1i(this.uniforms.uLutStage, params.lutStage === "late" ? 1 : 0);
    gl.uniform1i(this.uniforms.uShowBefore, params.showBefore ? 1 : 0);
    gl.uniform1f(this.uniforms.uSplitPos, params.splitPos !== undefined ? params.splitPos : -1.0);

    // Tone & Light
    gl.uniform1f(this.uniforms.uExposure, params.exposure || 0.0);
    gl.uniform1f(this.uniforms.uContrast, params.contrast || 0.0);
    gl.uniform1f(this.uniforms.uHighlights, params.highlights || 0.0);
    gl.uniform1f(this.uniforms.uShadows, params.shadows || 0.0);
    gl.uniform1f(this.uniforms.uWhites, params.whites || 0.0);
    gl.uniform1f(this.uniforms.uBlacks, params.blacks || 0.0);

    // Color & WB
    gl.uniform1f(this.uniforms.uTemp, params.temp || 0.0);
    gl.uniform1f(this.uniforms.uTint, params.tint || 0.0);
    gl.uniform1f(this.uniforms.uVibrance, params.vibrance || 0.0);
    gl.uniform1f(this.uniforms.uSaturation, params.saturation || 0.0);

    // Meitu Retouch
    gl.uniform1f(this.uniforms.uSkinSmooth, params.skin_smooth || 0.0);
    gl.uniform1f(this.uniforms.uSkinRadiance, params.skin_radiance || 0.0);
    gl.uniform1i(this.uniforms.uSkinToneMode, params.skin_tone_mode || 0);
    gl.uniform1f(this.uniforms.uSkinToneAmt, params.skin_tone_amt || 0.0);
    gl.uniform1f(this.uniforms.uTeethWhitening, params.teeth_whitening || 0.0);
    gl.uniform1f(this.uniforms.uEyeBrightener, params.eye_brightener || 0.0);

    // Creative FX
    gl.uniform1f(this.uniforms.uClarity, params.clarity || 0.0);
    gl.uniform1f(this.uniforms.uGlow, params.glow || 0.0);
    gl.uniform1f(this.uniforms.uSharpness, params.sharpness || 0.0);
    gl.uniform1f(this.uniforms.uVignette, params.vignette || 0.0);
    gl.uniform1f(this.uniforms.uGrainIntensity, params.grain_intensity || 0.0);
    gl.uniform1f(this.uniforms.uGrainSize, params.grain_size || 10.0);

    gl.uniform2f(this.uniforms.uResolution, this.canvas.width, this.canvas.height);

    // Draw Quad
    gl.bindVertexArray(this.quadVAO);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
}
