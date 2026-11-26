/**
 * LUT Loader & Parser for GradingPro Studio
 * Handles 3D LUT .cube files (17^3, 33^3, etc.), conversion to Uint8/Float32,
 * and WebGL2 3D texture uploading.
 */

export function parseCube(text) {
  const lines = text.split(/\r?\n/);
  let size = 0;
  const values = [];

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#") || line.startsWith("TITLE") || line.startsWith("DOMAIN_")) {
      continue;
    }
    if (line.startsWith("LUT_3D_SIZE")) {
      size = parseInt(line.split(/\s+/)[1], 10);
      continue;
    }
    if (line.startsWith("LUT_1D_SIZE")) {
      throw new Error("1D LUT is not supported. Please use a 3D .cube LUT.");
    }
    const parts = line.split(/\s+/).map(Number);
    if (parts.length >= 3 && parts.every((n) => Number.isFinite(n))) {
      values.push(parts[0], parts[1], parts[2]);
    }
  }

  if (!size) {
    throw new Error("Invalid .cube file: Missing LUT_3D_SIZE header.");
  }

  const expected = size * size * size * 3;
  if (values.length !== expected) {
    throw new Error(`Invalid .cube data: Expected ${expected} numbers, got ${values.length}.`);
  }

  const out = new Uint8Array(expected);
  for (let i = 0; i < values.length; i++) {
    out[i] = Math.min(255, Math.max(0, Math.round(values[i] * 255)));
  }

  return { size, data: out };
}

export function createIdentityLut(size = 17) {
  const data = new Uint8Array(size * size * size * 3);
  let i = 0;
  for (let b = 0; b < size; b++) {
    for (let g = 0; g < size; g++) {
      for (let r = 0; r < size; r++) {
        data[i++] = Math.round((r / (size - 1)) * 255);
        data[i++] = Math.round((g / (size - 1)) * 255);
        data[i++] = Math.round((b / (size - 1)) * 255);
      }
    }
  }
  return { size, data };
}

export function uploadLutToGL(gl, lutData, size, existingTexture = null) {
  const tex = existingTexture || gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, tex);

  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);

  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage3D(
    gl.TEXTURE_3D,
    0,
    gl.RGB8,
    size,
    size,
    size,
    0,
    gl.RGB,
    gl.UNSIGNED_BYTE,
    lutData
  );

  return tex;
}
