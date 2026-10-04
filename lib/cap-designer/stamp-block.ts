import { dotCodeMarkSvg } from "@/lib/cap-designer/dot-code-mark";
import { qrMarkSvg } from "@/lib/cap-designer/qr-mark";

export type StampBlockLayout = {
  qrX: number;
  qrY: number;
  qrSize: number;
  dotX: number;
  dotY: number;
  dotSize: number;
  frameX: number;
  frameY: number;
  frameW: number;
  frameH: number;
};

export function stampBlockLayout(
  centerX: number,
  centerY: number,
  qrSize: number,
  ratio: number,
): StampBlockLayout {
  const size = Math.max(72, qrSize);
  const dotSize = Math.round(size * Math.min(0.45, Math.max(0.22, ratio)));
  const qrX = centerX - size / 2;
  const qrY = centerY - size / 2;
  return {
    qrX,
    qrY,
    qrSize: size,
    dotX: qrX + size - dotSize,
    dotY: qrY,
    dotSize,
    frameX: qrX,
    frameY: qrY,
    frameW: size,
    frameH: size,
  };
}

export function stampBlockSvg(
  stampUid: string,
  dotCode: string,
  layout: StampBlockLayout,
  showDotCode: boolean,
  moduleFill: string,
  quietFill: string,
  accentFill: string,
) {
  const qr = qrMarkSvg(stampUid, layout.qrX, layout.qrY, layout.qrSize, moduleFill, quietFill);
  if (!showDotCode || !dotCode.trim()) return `<g class="stamp-block">${qr}</g>`;

  const pad = 3;
  const backing = `<rect x="${layout.dotX - pad}" y="${layout.dotY - pad}" width="${layout.dotSize + pad * 2}" height="${layout.dotSize + pad * 2}" fill="${quietFill}" stroke="${accentFill}" stroke-width="1.5" rx="4"/>`;
  const dots = dotCodeMarkSvg(
    dotCode,
    layout.dotX,
    layout.dotY,
    layout.dotSize,
    accentFill,
    "transparent",
  );
  return `<g class="stamp-block">${qr}${backing}${dots}</g>`;
}
