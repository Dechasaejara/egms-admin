/** Bit 0 is the high bit of byte 0, then left to right, top to bottom, 32 per row. */

const GRID = 32;

function bytesFromBase64(cleaned: string): Uint8Array | null {
  try {
    if (typeof Buffer !== "undefined") {
      const buffer = Buffer.from(cleaned, "base64");
      return new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    }
    const binary = atob(cleaned.replace(/\s/g, ""));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
  } catch {
    return null;
  }
}

export function decodeDotGrid(encoded: string): boolean[] | null {
  const cleaned = encoded.trim();
  if (!cleaned) return null;
  const bytes = bytesFromBase64(cleaned);
  if (!bytes) return null;
  if (bytes.length < (GRID * GRID) / 8) return null;
  const cells = new Array<boolean>(GRID * GRID);
  for (let index = 0; index < cells.length; index += 1) {
    const byte = bytes[index >> 3] ?? 0;
    const shift = 7 - (index & 7);
    cells[index] = ((byte >> shift) & 1) === 1;
  }
  return cells;
}

export function dotCodeSvg(cells: boolean[], pitchMm = 0.25) {
  const pitch = pitchMm > 0 ? pitchMm : 0.25;
  const size = GRID * pitch;
  const radius = (pitch * 0.42).toFixed(3);
  let dots = "";
  for (let index = 0; index < cells.length; index += 1) {
    if (!cells[index]) continue;
    const col = index % GRID;
    const row = Math.floor(index / GRID);
    const cx = ((col + 0.5) * pitch).toFixed(3);
    const cy = ((row + 0.5) * pitch).toFixed(3);
    dots += `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="black"/>`;
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}mm" height="${size}mm" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="white"/>
  ${dots}
</svg>`;
}
