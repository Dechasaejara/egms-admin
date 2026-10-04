/** Square dot-code mark (QR-style grid, seeded from dot code string — not stamp UID). */
const SIZE = 15;

function hashByte(data: string, index: number) {
  let h = 2166136261 ^ index;
  for (let i = 0; i < data.length; i += 1) {
    h ^= data.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h & 255;
}

/** Smaller corner finder — visually distinct from the main QR stamp mark. */
function dotFinderModule(localRow: number, localCol: number) {
  const border = localRow === 0 || localRow === 6 || localCol === 0 || localCol === 6;
  const core = localRow >= 2 && localRow <= 4 && localCol >= 2 && localCol <= 4;
  return border || core;
}

function moduleAt(code: string, row: number, col: number) {
  if (row < 7 && col < 7) return dotFinderModule(row, col);
  if (row === 7 || col === 7) return false;
  return hashByte(code, row * SIZE + col + 4099) % 3 !== 0;
}

export function dotCodeMarkSvg(
  code: string,
  x: number,
  y: number,
  size: number,
  moduleFill: string,
  quietFill = "transparent",
) {
  const cell = size / SIZE;
  let dots = "";
  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      if (!moduleAt(code, row, col)) continue;
      const cx = x + col * cell + cell / 2;
      const cy = y + row * cell + cell / 2;
      const r = cell * 0.44;
      dots += `<circle cx="${cx.toFixed(3)}" cy="${cy.toFixed(3)}" r="${r.toFixed(3)}" fill="${moduleFill}"/>`;
    }
  }
  const pad = cell * 1.5;
  return `<g class="cap-dot-code-mark"><rect x="${x - pad}" y="${y - pad}" width="${size + pad * 2}" height="${size + pad * 2}" fill="${quietFill}" rx="${cell * 1.2}"/>${dots}</g>`;
}
