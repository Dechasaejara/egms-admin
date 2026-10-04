import { create as createQrMatrix } from "qrcode/lib/core/qrcode.js";
import { stampQrPayload } from "@/lib/cap-designer/stamp-identity";

type QrMatrix = {
  modules: {
    size: number;
    get: (row: number, col: number) => boolean;
  };
};

function createMatrix(data: string): QrMatrix {
  return createQrMatrix(data, { errorCorrectionLevel: "M" });
}

function matrixForData(data: string) {
  const payload = stampQrPayload(data);
  try {
    return createMatrix(payload);
  } catch {
    return createMatrix("EGMS-SAMPLE");
  }
}

/** ISO QR modules as a single SVG path (scannable with phone cameras). */
export function qrMarkPath(data: string, size: number, moduleFill: string) {
  const matrix = matrixForData(data);
  const count = matrix.modules.size;
  const cell = size / count;
  let pathD = "";
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (!matrix.modules.get(row, col)) continue;
      const x = (col * cell).toFixed(2);
      const y = (row * cell).toFixed(2);
      const w = cell.toFixed(2);
      pathD += `M ${x} ${y} h ${w} v ${w} h -${w} Z `;
    }
  }
  return `<path d="${pathD}" fill="${moduleFill}" shape-rendering="crispEdges"/>`;
}

export function qrMarkSvg(
  data: string,
  x: number,
  y: number,
  size: number,
  moduleFill: string,
  quietFill = "transparent",
) {
  const matrix = matrixForData(data);
  const count = matrix.modules.size;
  const cell = size / count;
  let rects = "";
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (!matrix.modules.get(row, col)) continue;
      rects += `<rect x="${x + col * cell}" y="${y + row * cell}" width="${cell}" height="${cell}" fill="${moduleFill}"/>`;
    }
  }
  const pad = cell * 4;
  return `<g><rect x="${x - pad}" y="${y - pad}" width="${size + pad * 2}" height="${size + pad * 2}" fill="${quietFill}" rx="${cell}"/>${rects}</g>`;
}
