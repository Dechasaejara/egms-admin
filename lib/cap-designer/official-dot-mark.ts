import { decodeDotGrid } from "@/features/stamps/lib/dotcode-grid";

const GRID = 32;

/** Embed gateway dot bits (EGMS-DOT-1.1) into cap/sticker artwork coordinates. */
export function officialDotMarkSvgFragment(
  bitsBase64: string,
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string,
) {
  const cells = decodeDotGrid(bitsBase64);
  if (!cells) return "";
  const scaleX = width / GRID;
  const scaleY = height / GRID;
  const radius = Math.min(scaleX, scaleY) * 0.42;
  let dots = "";
  for (let index = 0; index < cells.length; index += 1) {
    if (!cells[index]) continue;
    const col = index % GRID;
    const row = Math.floor(index / GRID);
    const cx = x + (col + 0.5) * scaleX;
    const cy = y + (row + 0.5) * scaleY;
    dots += `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${radius.toFixed(2)}" fill="${fill}"/>`;
  }
  return `<g class="cap-official-dot-code">${dots}</g>`;
}