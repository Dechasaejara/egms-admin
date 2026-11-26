import { artboardSize } from "@/lib/cap-designer/layout";
import { resolvePhysicalSize } from "@/lib/cap-designer/physical-size";
import { printFontStack } from "@/lib/cap-designer/print-fonts";
import { GUIDE_STROKE } from "@/lib/cap-designer/print-tokens";
import { officialDotMarkSvgFragment } from "@/lib/cap-designer/official-dot-mark";
import { qrMarkPath } from "@/lib/cap-designer/qr-mark";
import {
  resolveStampMarkFrame,
  type StampMarkCell,
} from "@/lib/cap-designer/stamp-mark-layout";
import {
  defaultCapExportLayers,
  type CapExportLayers,
} from "@/lib/cap-designer/export-layers";
import type { CapDesignRegistryContext } from "@/lib/cap-designer/registry";
import { hasDesignerStampIdentity } from "@/lib/cap-designer/stamp-identity";
import type { CapDesignState } from "@/lib/cap-designer/types";

export type { CapExportLayers } from "@/lib/cap-designer/export-layers";
export {
  defaultCapExportLayers,
  laserMarkExportLayers,
} from "@/lib/cap-designer/export-layers";

function esc(value: string) {
  return value.replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&apos;",
    };
    return map[char] ?? char;
  });
}

function escHref(value: string) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

function val(value: string, fallback: string) {
  return value.trim() || fallback;
}

function substrate(state: CapDesignState) {
  return state.stampBgTransparent ? "none" : state.stampBgColor;
}

function dotMarkInCell(state: CapDesignState, cell: StampMarkCell) {
  const bits = state.dotBitsBase64.trim();
  // Only paint gateway-signed EGMS-DOT bits — never a local seeded stand-in.
  if (!bits) return "";
  return officialDotMarkSvgFragment(bits, cell.x, cell.y, cell.w, cell.h, state.inkColor);
}

function qrMarkInCell(data: string, cell: StampMarkCell, ink: string) {
  const size = Math.min(cell.w, cell.h);
  const offsetX = (cell.w - size) / 2;
  const offsetY = (cell.h - size) / 2;
  return `<g transform="translate(${cell.x + offsetX}, ${cell.y + offsetY})">${qrMarkPath(data, size, ink)}</g>`;
}

function buildStampMarkBlock(
  state: CapDesignState,
  baseSize: number,
  ink: string,
  fill: string,
  strokeW: number,
  includeMarkFrame: boolean,
) {
  const frame = resolveStampMarkFrame(
    state.stampMarkLayout,
    baseSize,
    state.showQr,
    state.showDotCode,
  );
  if (!hasDesignerStampIdentity(state)) {
    return { frameW: 0, frameH: 0, svg: "" };
  }

  if (!state.showQr && !state.showDotCode) {
    return { frameW: 0, frameH: 0, svg: "" };
  }

  const stampUid = state.stampUid.trim();
  const nestedQrDominant = state.stampMarkLayout === "nested_corner";
  const nestedDotDominant = state.stampMarkLayout === "nested_dot_emphasis";
  const nestedMerged = nestedQrDominant || nestedDotDominant;
  const split = state.showQr && state.showDotCode && !nestedMerged;
  let inner = "";

  if (nestedDotDominant && frame.dot && state.showDotCode) {
    inner += dotMarkInCell(state, frame.dot);
    if (frame.qr && state.showQr) {
      if (includeMarkFrame) {
        const pad = 2;
        const qr = frame.qr;
        inner += `<rect x="${qr.x - pad}" y="${qr.y - pad}" width="${qr.w + pad * 2}" height="${qr.h + pad * 2}" fill="${fill}" stroke="${ink}" stroke-width="${strokeW * 0.65}" rx="3"/>`;
      }
      inner += qrMarkInCell(stampUid, frame.qr, ink);
    }
  } else {
    if (frame.qr && state.showQr) {
      inner += qrMarkInCell(stampUid, frame.qr, ink);
    }
    if (frame.dot && state.showDotCode) {
      if (includeMarkFrame && nestedQrDominant) {
        const pad = 2;
        inner += `<rect x="${frame.dot.x - pad}" y="${frame.dot.y - pad}" width="${frame.dot.w + pad * 2}" height="${frame.dot.h + pad * 2}" fill="${fill}" stroke="${ink}" stroke-width="${strokeW * 0.65}" rx="3"/>`;
      }
      inner += dotMarkInCell(state, frame.dot);
    }
  }
  if (includeMarkFrame && split && frame.qr && frame.dot) {
    const splitX = frame.qr.x + frame.qr.w + 2;
    inner += `<line x1="${splitX}" y1="4" x2="${splitX}" y2="${frame.frameH - 4}" stroke="${ink}" stroke-width="${strokeW * 0.5}" opacity="0.35"/>`;
  }

  const frameRect = includeMarkFrame
    ? `<rect x="0" y="0" width="${frame.frameW}" height="${frame.frameH}" fill="${fill}" stroke="${ink}" stroke-width="${strokeW * 0.8}"/>`
    : "";
  const svg = `<g class="stamp-mark-block">${frameRect}${inner}</g>`;
  return { frameW: frame.frameW, frameH: frame.frameH, svg };
}

function logoSvg(
  state: CapDesignState,
  kind: "mor" | "prod",
  cx: number,
  cy: number,
  baseSize: number,
) {
  const customUrl = kind === "mor" ? state.morLogoDataUrl : state.companyLogoDataUrl;
  const preset = kind === "mor" ? state.morLogoPreset : state.companyLogoPreset;
  const scale = (kind === "mor" ? state.morLogoScale : state.companyLogoScale) / 100;
  const size = baseSize * scale;
  const ink = state.inkColor;
  const half = size / 2;

  if (preset === "custom" && customUrl.trim()) {
    return `<image href="${escHref(customUrl)}" x="${cx - half}" y="${cy - half}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid meet"/>`;
  }

  if (kind === "mor") {
    if (preset === "ethiopia_seal") {
      return `<g transform="translate(${cx}, ${cy}) scale(${scale})"><circle cx="0" cy="0" r="14" fill="none" stroke="${ink}" stroke-width="1.5"/><circle cx="0" cy="0" r="11" fill="none" stroke="${ink}" stroke-width="1"/><polygon points="0,-9 3,-3 9,-3 4,1 6,7 0,3 -6,7 -4,1 -9,-3 -3,-3" fill="${ink}"/></g>`;
    }
    return `<g transform="translate(${cx}, ${cy}) scale(${scale})"><path d="M-10,-12 L10,-12 L10,2 C10,9 0,14 0,14 C0,14 -10,9 -10,2 Z" fill="none" stroke="${ink}" stroke-width="1.8"/><path d="M-5,-4 L5,-4 M0,-8 L0,6" stroke="${ink}" stroke-width="1.5"/></g>`;
  }

  if (preset === "brewery_star") {
    return `<g transform="translate(${cx}, ${cy}) scale(${scale})"><polygon points="0,-12 3.5,-3.5 12,0 3.5,3.5 0,12 -3.5,3.5 -12,0 -3.5,-3.5" fill="${ink}"/></g>`;
  }
  return `<g transform="translate(${cx}, ${cy}) scale(${scale})"><path d="M0,12 Q-6,2 -8,-8 M0,12 Q6,2 8,-8" fill="none" stroke="${ink}" stroke-width="1.5"/><ellipse cx="-4" cy="-3" rx="2.5" ry="4" fill="${ink}" transform="rotate(-20 -4 -3)"/><ellipse cx="4" cy="-3" rx="2.5" ry="4" fill="${ink}" transform="rotate(20 4 -3)"/><ellipse cx="-5" cy="-8" rx="2" ry="3.5" fill="${ink}" transform="rotate(-30 -5 -8)"/><ellipse cx="5" cy="-8" rx="2" ry="3.5" fill="${ink}" transform="rotate(30 5 -8)"/><circle cx="0" cy="-12" r="2.5" fill="${ink}"/></g>`;
}

function renderCapSvg(
  state: CapDesignState,
  previewGuides: boolean,
  layers: CapExportLayers,
) {
  const cx = 200;
  const cy = 200;
  const outerR = 190;
  const innerR = 135;
  const ink = state.inkColor;
  const strokeW = state.strokeWidth;
  const fill = substrate(state);
  const dividerWidth = outerR - innerR;
  const dividerHeight = 52;
  const qrBoxSize = state.qrSize;
  const qrY = cy - 75 + state.qrOffsetY;
  const stampBlock = layers.includeStampMark
    ? buildStampMarkBlock(state, qrBoxSize, ink, fill, strokeW, layers.includeMarkFrame)
    : { frameW: 0, frameH: 0, svg: "" };
  const qrX = cx - stampBlock.frameW / 2;
  const stampBlockSvg = stampBlock.svg
    ? `<g transform="translate(${qrX}, ${qrY})">${stampBlock.svg}</g>`
    : "";
  const guides = previewGuides
    ? `<g id="AlignmentGrid"><circle cx="${cx}" cy="${cy}" r="${outerR}" fill="none" stroke="${GUIDE_STROKE}" stroke-width="0.75" stroke-dasharray="4 4" opacity="0.4"/><circle cx="${cx}" cy="${cy}" r="${innerR}" fill="none" stroke="${GUIDE_STROKE}" stroke-width="0.75" stroke-dasharray="4 4" opacity="0.4"/><line x1="${cx}" y1="0" x2="${cx}" y2="400" stroke="${GUIDE_STROKE}" stroke-width="0.5" stroke-dasharray="2 2" opacity="0.3"/><line x1="0" y1="${cy}" x2="400" y2="${cy}" stroke="${GUIDE_STROKE}" stroke-width="0.5" stroke-dasharray="2 2" opacity="0.3"/></g>`
    : "";

  const rings = layers.includeRings
    ? `<circle cx="${cx}" cy="${cy}" r="${outerR}" fill="${fill}" stroke="${ink}" stroke-width="${strokeW * 1.3}"/><circle cx="${cx}" cy="${cy}" r="${innerR}" fill="none" stroke="${ink}" stroke-width="${strokeW}"/>`
    : "";
  const sidePanels = layers.includeSidePanels
    ? `<rect x="${cx - outerR}" y="${cy - dividerHeight / 2}" width="${dividerWidth}" height="${dividerHeight}" fill="${fill}" stroke="${ink}" stroke-width="${strokeW}"/>${state.showMorLogo ? logoSvg(state, "mor", cx - outerR + dividerWidth / 2, cy, 26) : ""}<rect x="${cx + innerR}" y="${cy - dividerHeight / 2}" width="${dividerWidth}" height="${dividerHeight}" fill="${fill}" stroke="${ink}" stroke-width="${strokeW}"/>${state.showCompanyLogo ? logoSvg(state, "prod", cx + innerR + dividerWidth / 2, cy, 26) : ""}`
    : "";

  // Only emit arc defs when used — unused semicircle paths form a circular
  // container many laser importers still cut.
  const topArcDef = layers.includeCompanyName
    ? `<path id="topTextArc" d="M ${cx - state.companyRadius},${cy} A ${state.companyRadius},${state.companyRadius} 0 0,1 ${cx + state.companyRadius},${cy}"/>`
    : "";
  const bottomArcDef = layers.includeAuthority
    ? `<path id="bottomTextArc" d="M ${cx - state.authorityRadius},${cy} A ${state.authorityRadius},${state.authorityRadius} 0 0,0 ${cx + state.authorityRadius},${cy}"/>`
    : "";
  const arcDefs =
    topArcDef || bottomArcDef ? `<defs>${topArcDef}${bottomArcDef}</defs>` : "";

  return `${arcDefs}${guides}${rings}${sidePanels}${
    layers.includeCompanyName
      ? `<text font-family="${printFontStack(state.companyFont)}" font-weight="${state.companyWeight}" font-size="${state.companyNameSize}px" fill="${ink}" letter-spacing="${state.companySpacing}px"><textPath href="#topTextArc" startOffset="50%" text-anchor="middle">${esc(val(state.companyName, "COMPANY NAME"))}</textPath></text>`
      : ""
  }${
    layers.includeAuthority
      ? `<text font-family="${printFontStack(state.authorityFont)}" font-weight="${state.authorityWeight}" font-size="${state.authoritySize}px" fill="${ink}" letter-spacing="${state.authoritySpacing}px"><textPath href="#bottomTextArc" startOffset="50%" text-anchor="middle">${esc(val(state.authorityName, "MINISTRY OF REVENUE"))}</textPath></text>`
      : ""
  }${stampBlockSvg}${
    layers.includeUiId && hasDesignerStampIdentity(state)
      ? `<text x="${cx}" y="${qrY + stampBlock.frameH + 12 + state.uiIdOffsetY}" font-family="${printFontStack(state.uiIdFont)}" font-weight="${state.uiIdWeight}" font-size="${state.uiIdSize}px" fill="${ink}" text-anchor="middle">${esc(state.stampUid.trim())}</text>`
      : ""
  }${
    layers.includeProductName
      ? `<text x="${cx}" y="${cy + 52 + state.productOffsetY}" font-family="${printFontStack(state.productFont)}" font-weight="${state.productWeight}" font-size="${state.productNameSize}px" fill="${ink}" text-anchor="middle" letter-spacing="0.5px">${esc(val(state.productName, "PRODUCT NAME"))}</text>`
      : ""
  }${
    layers.includeExpiry
      ? `<text x="${cx}" y="${cy + 70 + state.expiryOffsetY}" font-family="${printFontStack("JetBrains Mono")}" font-weight="700" font-size="${state.expirySize}px" fill="${ink}" text-anchor="middle">${esc(val(state.expiryDate, "EXP: YYYY-MM-DD"))}</text>`
      : ""
  }`;
}

function renderStickerSvg(
  state: CapDesignState,
  previewGuides: boolean,
  layers: CapExportLayers,
) {
  const width = 500;
  const height = 220;
  const ink = state.inkColor;
  const strokeW = state.strokeWidth;
  const radius = state.stickerRadius;
  const splitX = state.stickerSplit;
  const fill = substrate(state);
  const leftWidth = splitX - 5;
  const qrSize = Math.min(130, state.qrSize * 1.05);
  const qrY = Math.max(12, (height - qrSize) / 2 - 10 + state.qrOffsetY);
  const stampBlock = layers.includeStampMark
    ? buildStampMarkBlock(state, qrSize, ink, fill, strokeW, layers.includeMarkFrame)
    : { frameW: 0, frameH: 0, svg: "" };
  const qrX = Math.max(12, 5 + (leftWidth - stampBlock.frameW) / 2);
  const stampBlockSvg = stampBlock.svg
    ? `<g transform="translate(${qrX}, ${qrY})">${stampBlock.svg}</g>`
    : "";
  const bottomRowY = 150;
  const logoSplitX = splitX + (width - splitX) / 2;
  const guides = previewGuides
    ? `<g id="AlignmentGrid"><line x1="0" y1="110" x2="500" y2="110" stroke="${GUIDE_STROKE}" stroke-width="0.5" stroke-dasharray="2 2" opacity="0.3"/><line x1="${splitX}" y1="0" x2="${splitX}" y2="220" stroke="${GUIDE_STROKE}" stroke-width="0.5" stroke-dasharray="2 2" opacity="0.3"/></g>`
    : "";

  const frame = layers.includeStickerFrame
    ? `<rect x="5" y="5" width="${width - 10}" height="${height - 10}" rx="${radius}" fill="${fill}" stroke="${ink}" stroke-width="${strokeW * 1.2}"/><line x1="${splitX}" y1="5" x2="${splitX}" y2="${height - 5}" stroke="${ink}" stroke-width="${strokeW}"/>`
    : "";
  const bottomChrome = layers.includeStickerFrame
    ? `<line x1="${splitX}" y1="${bottomRowY}" x2="${width - 5}" y2="${bottomRowY}" stroke="${ink}" stroke-width="${strokeW}"/><line x1="${logoSplitX}" y1="${bottomRowY}" x2="${logoSplitX}" y2="${height - 5}" stroke="${ink}" stroke-width="${strokeW}"/>${
        state.showMorLogo
          ? logoSvg(state, "mor", (splitX + logoSplitX) / 2, bottomRowY + (height - bottomRowY) / 2, 32)
          : ""
      }${
        state.showCompanyLogo
          ? logoSvg(state, "prod", (logoSplitX + width) / 2, bottomRowY + (height - bottomRowY) / 2, 32)
          : ""
      }`
    : "";

  return `${guides}${frame}${stampBlockSvg}${
    layers.includeUiId && hasDesignerStampIdentity(state)
      ? `<text x="${qrX + stampBlock.frameW / 2}" y="${qrY + stampBlock.frameH + 14 + state.uiIdOffsetY}" font-family="${printFontStack(state.uiIdFont)}" font-weight="${state.uiIdWeight}" font-size="${state.uiIdSize}px" fill="${ink}" text-anchor="middle">${esc(state.stampUid.trim())}</text>`
      : ""
  }${
    layers.includeAuthority
      ? `<text x="${splitX + 18}" y="42" font-family="${printFontStack(state.authorityFont)}" font-weight="${state.authorityWeight}" font-size="${state.authoritySize}px" fill="${ink}" letter-spacing="${state.authoritySpacing}px">${esc(val(state.authorityName, "MINISTRY OF REVENUE"))}</text>`
      : ""
  }${
    layers.includeProductName
      ? `<text x="${splitX + 18}" y="${80 + state.productOffsetY}" font-family="${printFontStack(state.productFont)}" font-weight="${state.productWeight}" font-size="${state.productNameSize}px" fill="${ink}">${esc(val(state.productName, "PRODUCT NAME"))}</text>`
      : ""
  }${
    layers.includeExpiry
      ? `<text x="${splitX + 18}" y="${118 + state.expiryOffsetY}" font-family="${printFontStack("JetBrains Mono")}" font-weight="700" font-size="${state.expirySize}px" fill="${ink}">${esc(val(state.expiryDate, "EXP: YYYY-MM-DD"))}</text>`
      : ""
  }${bottomChrome}`;
}

function artwork(
  state: CapDesignState,
  previewGuides: boolean,
  layers: CapExportLayers,
) {
  return state.format === "sticker"
    ? renderStickerSvg(state, previewGuides, layers)
    : renderCapSvg(state, previewGuides, layers);
}

export type CapExportOptions = {
  /** Studio preview mat (white artboard card). Off when the canvas toggle is off. */
  includePreviewCard?: boolean;
  /** Include toggles for print SVG (defaults match a full artwork export). */
  layers?: Partial<CapExportLayers>;
};

function resolveExportLayers(
  state: CapDesignState,
  options: CapExportOptions,
): CapExportLayers {
  return { ...defaultCapExportLayers(state), ...options.layers };
}

export function capFlatSvg(state: CapDesignState, options: CapExportOptions = {}) {
  const size = artboardSize(state.format);
  const physical = resolvePhysicalSize(state);
  const widthMm = physical.widthMm;
  const heightMm = physical.heightMm;
  const layers = resolveExportLayers(state, options);
  const previewCard =
    options.includePreviewCard === true
      ? `<rect x="0" y="0" width="${size.width}" height="${size.height}" fill="#ffffff"/>`
      : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${widthMm}mm" height="${heightMm}mm" viewBox="0 0 ${size.width} ${size.height}">${previewCard}${artwork(state, false, layers)}</svg>`;
}

export function capPreviewSvg(
  state: CapDesignState,
  previewGuides = true,
  options: CapExportOptions = {},
) {
  const size = artboardSize(state.format);
  const layers = resolveExportLayers(state, options);
  return `<svg viewBox="0 0 ${size.width} ${size.height}" xmlns="http://www.w3.org/2000/svg">${artwork(state, previewGuides, layers)}</svg>`;
}

export function capMockSvg(state: CapDesignState) {
  return capPreviewSvg(state);
}

export function capPrintSpecJson(state: CapDesignState, context: CapDesignRegistryContext = {}) {
  const physical = resolvePhysicalSize(state);
  const formatLabel =
    state.format === "sticker"
      ? `${physical.heightMm} x ${physical.widthMm} mm sticker`
      : `${physical.diameterMm ?? physical.widthMm} mm crown cork`;
  return JSON.stringify(
    {
      format: formatLabel,
      physical,
      safeArtworkDiameterMm: state.format === "cap" ? Math.max(physical.diameterMm! - 4, 20) : undefined,
      bleedMm: 1.2,
      printResolution: "300 DPI PNG / scalable SVG",
      stampUid: state.stampUid,
      uiId: state.uiId,
      dotCode: state.dotCode,
      companyName: state.companyName,
      authorityName: state.authorityName,
      productName: state.productName,
      expiryDate: state.showExpiry ? state.expiryDate : null,
      inkColor: state.inkColor,
      strokeWidth: state.strokeWidth,
      organizationId: context.organizationId,
      organizationName: context.organizationName,
      productId: context.productId,
      stampId: context.stampId,
      design: state,
    },
    null,
    2,
  );
}

export function capFileSlug(state: CapDesignState) {
  const line = val(state.productName, state.format).replace(/\s+/g, "-").toLowerCase();
  return `${state.format}-${line}`.slice(0, 48);
}

export function downloadTextFile(filename: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export async function downloadCapPng(state: CapDesignState, options: CapExportOptions = {}) {
  const svg = capFlatSvg(state, options);
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  const image = new Image();
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("png-render"));
    image.src = url;
  });
  const physical = resolvePhysicalSize(state);
  const mmW = physical.widthMm;
  const mmH = physical.heightMm;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round((mmW / 25.4) * 300);
  canvas.height = Math.round((mmH / 25.4) * 300);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    URL.revokeObjectURL(url);
    throw new Error("png-context");
  }
  if (options.includePreviewCard) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  URL.revokeObjectURL(url);
  const anchor = document.createElement("a");
  anchor.href = canvas.toDataURL("image/png");
  anchor.download = `${capFileSlug(state)}-artwork-300dpi.png`;
  anchor.click();
}
