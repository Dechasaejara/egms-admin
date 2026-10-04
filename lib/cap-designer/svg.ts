import { artboardSize } from "@/lib/cap-designer/layout";
import { resolvePhysicalSize } from "@/lib/cap-designer/physical-size";
import { printFontStack } from "@/lib/cap-designer/print-fonts";
import { GUIDE_STROKE } from "@/lib/cap-designer/print-tokens";
import { qrMarkPath } from "@/lib/cap-designer/qr-mark";
import type { CapDesignRegistryContext } from "@/lib/cap-designer/registry";
import type { CapDesignState } from "@/lib/cap-designer/types";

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

function generateDotCodeSvg(
  state: CapDesignState,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const rows = state.dotDensity;
  const cols = state.dotDensity;
  const cellW = w / cols;
  const cellH = h / rows;
  const isCircle = state.dotShape === "circle";
  const radius = Math.min(cellW, cellH) * 0.38;
  const text = val(state.stampUid, "EGMS-SAMPLE");
  let svg = `<g transform="translate(${x}, ${y})">`;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const cx = c * cellW + cellW / 2;
      const cy = r * cellH + cellH / 2;
      const charIdx = (r * cols + c) % text.length;
      const code = text.charCodeAt(charIdx) || 65;
      if ((code + r * 3 + c * 7) % 5 === 0) continue;
      if (isCircle) {
        svg += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${radius.toFixed(1)}" fill="${state.inkColor}"/>`;
      } else {
        const rw = radius * 1.8;
        svg += `<rect x="${(cx - rw / 2).toFixed(1)}" y="${(cy - rw / 2).toFixed(1)}" width="${rw.toFixed(1)}" height="${rw.toFixed(1)}" fill="${state.inkColor}"/>`;
      }
    }
  }
  return `${svg}</g>`;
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

function renderCapSvg(state: CapDesignState, previewGuides: boolean) {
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
  const qrX = cx - qrBoxSize / 2;
  const qrY = cy - 75 + state.qrOffsetY;
  const qrPath = state.showQr ? qrMarkPath(val(state.stampUid, "EGMS-SAMPLE"), qrBoxSize, ink) : "";
  const dotBoxSize = Math.min(36, qrBoxSize * 0.35);
  const dotCodeSvg = state.showDotCode
    ? generateDotCodeSvg(state, qrX + qrBoxSize - dotBoxSize + 2, qrY + 2, dotBoxSize - 4, dotBoxSize - 4)
    : "";
  const topArcD = `M ${cx - state.companyRadius},${cy} A ${state.companyRadius},${state.companyRadius} 0 0,1 ${cx + state.companyRadius},${cy}`;
  const bottomArcD = `M ${cx - state.authorityRadius},${cy} A ${state.authorityRadius},${state.authorityRadius} 0 0,0 ${cx + state.authorityRadius},${cy}`;
  const guides = previewGuides
    ? `<g id="AlignmentGrid"><circle cx="${cx}" cy="${cy}" r="${outerR}" fill="none" stroke="${GUIDE_STROKE}" stroke-width="0.75" stroke-dasharray="4 4" opacity="0.4"/><circle cx="${cx}" cy="${cy}" r="${innerR}" fill="none" stroke="${GUIDE_STROKE}" stroke-width="0.75" stroke-dasharray="4 4" opacity="0.4"/><line x1="${cx}" y1="0" x2="${cx}" y2="400" stroke="${GUIDE_STROKE}" stroke-width="0.5" stroke-dasharray="2 2" opacity="0.3"/><line x1="0" y1="${cy}" x2="400" y2="${cy}" stroke="${GUIDE_STROKE}" stroke-width="0.5" stroke-dasharray="2 2" opacity="0.3"/></g>`
    : "";

  return `<defs><path id="topTextArc" d="${topArcD}"/><path id="bottomTextArc" d="${bottomArcD}"/></defs>${guides}<circle cx="${cx}" cy="${cy}" r="${outerR}" fill="${fill}" stroke="${ink}" stroke-width="${strokeW * 1.3}"/><circle cx="${cx}" cy="${cy}" r="${innerR}" fill="none" stroke="${ink}" stroke-width="${strokeW}"/><rect x="${cx - outerR}" y="${cy - dividerHeight / 2}" width="${dividerWidth}" height="${dividerHeight}" fill="${fill}" stroke="${ink}" stroke-width="${strokeW}"/>${state.showMorLogo ? logoSvg(state, "mor", cx - outerR + dividerWidth / 2, cy, 26) : ""}<rect x="${cx + innerR}" y="${cy - dividerHeight / 2}" width="${dividerWidth}" height="${dividerHeight}" fill="${fill}" stroke="${ink}" stroke-width="${strokeW}"/>${state.showCompanyLogo ? logoSvg(state, "prod", cx + innerR + dividerWidth / 2, cy, 26) : ""}${
    state.showCompanyName
      ? `<text font-family="${printFontStack(state.companyFont)}" font-weight="${state.companyWeight}" font-size="${state.companyNameSize}px" fill="${ink}" letter-spacing="${state.companySpacing}px"><textPath href="#topTextArc" startOffset="50%" text-anchor="middle">${esc(val(state.companyName, "COMPANY NAME"))}</textPath></text>`
      : ""
  }${
    state.showAuthority
      ? `<text font-family="${printFontStack(state.authorityFont)}" font-weight="${state.authorityWeight}" font-size="${state.authoritySize}px" fill="${ink}" letter-spacing="${state.authoritySpacing}px"><textPath href="#bottomTextArc" startOffset="50%" text-anchor="middle">${esc(val(state.authorityName, "MINISTRY OF REVENUE"))}</textPath></text>`
      : ""
  }${
    state.showQr || state.showDotCode
      ? `<g transform="translate(${qrX}, ${qrY})"><rect x="0" y="0" width="${qrBoxSize}" height="${qrBoxSize}" fill="${fill}" stroke="${ink}" stroke-width="${strokeW * 0.8}"/>${qrPath}${state.showDotCode ? `<rect x="${qrBoxSize - dotBoxSize}" y="0" width="${dotBoxSize}" height="${dotBoxSize}" fill="${fill}" stroke="${ink}" stroke-width="${strokeW * 0.8}"/>` : ""}</g>`
      : ""
  }${dotCodeSvg}${
    state.showUiId
      ? `<text x="${cx}" y="${qrY + qrBoxSize + 12 + state.uiIdOffsetY}" font-family="${printFontStack(state.uiIdFont)}" font-weight="${state.uiIdWeight}" font-size="${state.uiIdSize}px" fill="${ink}" text-anchor="middle">${esc(val(state.uiId, "UIID-000000"))}</text>`
      : ""
  }${
    state.showProductName
      ? `<text x="${cx}" y="${cy + 52 + state.productOffsetY}" font-family="${printFontStack(state.productFont)}" font-weight="${state.productWeight}" font-size="${state.productNameSize}px" fill="${ink}" text-anchor="middle" letter-spacing="0.5px">${esc(val(state.productName, "PRODUCT NAME"))}</text>`
      : ""
  }${
    state.showExpiry
      ? `<text x="${cx}" y="${cy + 70 + state.expiryOffsetY}" font-family="${printFontStack("JetBrains Mono")}" font-weight="700" font-size="${state.expirySize}px" fill="${ink}" text-anchor="middle">${esc(val(state.expiryDate, "EXP: YYYY-MM-DD"))}</text>`
      : ""
  }`;
}

function renderStickerSvg(state: CapDesignState, previewGuides: boolean) {
  const width = 500;
  const height = 220;
  const ink = state.inkColor;
  const strokeW = state.strokeWidth;
  const radius = state.stickerRadius;
  const splitX = state.stickerSplit;
  const fill = substrate(state);
  const leftWidth = splitX - 5;
  const qrSize = Math.min(130, state.qrSize * 1.05);
  const qrX = Math.max(12, 5 + (leftWidth - qrSize) / 2);
  const qrY = Math.max(12, (height - qrSize) / 2 - 10 + state.qrOffsetY);
  const qrPath = state.showQr ? qrMarkPath(val(state.stampUid, "EGMS-SAMPLE"), qrSize, ink) : "";
  const dotBoxSize = Math.min(42, Math.max(28, qrSize * 0.35));
  const dotCodeSvg = state.showDotCode
    ? generateDotCodeSvg(state, qrX + qrSize - dotBoxSize + 2, qrY + 2, dotBoxSize - 4, dotBoxSize - 4)
    : "";
  const bottomRowY = 150;
  const logoSplitX = splitX + (width - splitX) / 2;
  const guides = previewGuides
    ? `<g id="AlignmentGrid"><line x1="0" y1="110" x2="500" y2="110" stroke="${GUIDE_STROKE}" stroke-width="0.5" stroke-dasharray="2 2" opacity="0.3"/><line x1="${splitX}" y1="0" x2="${splitX}" y2="220" stroke="${GUIDE_STROKE}" stroke-width="0.5" stroke-dasharray="2 2" opacity="0.3"/></g>`
    : "";

  return `${guides}<rect x="5" y="5" width="${width - 10}" height="${height - 10}" rx="${radius}" fill="${fill}" stroke="${ink}" stroke-width="${strokeW * 1.2}"/><line x1="${splitX}" y1="5" x2="${splitX}" y2="${height - 5}" stroke="${ink}" stroke-width="${strokeW}"/>${
    state.showQr || state.showDotCode
      ? `<g transform="translate(${qrX}, ${qrY})"><rect x="0" y="0" width="${qrSize}" height="${qrSize}" fill="${fill}" stroke="${ink}" stroke-width="${strokeW * 0.8}"/>${qrPath}${state.showDotCode ? `<rect x="${qrSize - dotBoxSize}" y="0" width="${dotBoxSize}" height="${dotBoxSize}" fill="${fill}" stroke="${ink}" stroke-width="${strokeW * 0.8}"/>` : ""}</g>`
      : ""
  }${dotCodeSvg}${
    state.showUiId
      ? `<text x="${qrX + qrSize / 2}" y="${qrY + qrSize + 14 + state.uiIdOffsetY}" font-family="${printFontStack(state.uiIdFont)}" font-weight="${state.uiIdWeight}" font-size="${state.uiIdSize}px" fill="${ink}" text-anchor="middle">${esc(val(state.uiId, "UIID-000000"))}</text>`
      : ""
  }${
    state.showAuthority
      ? `<text x="${splitX + 18}" y="42" font-family="${printFontStack(state.authorityFont)}" font-weight="${state.authorityWeight}" font-size="${state.authoritySize}px" fill="${ink}" letter-spacing="${state.authoritySpacing}px">${esc(val(state.authorityName, "MINISTRY OF REVENUE"))}</text>`
      : ""
  }${
    state.showProductName
      ? `<text x="${splitX + 18}" y="${80 + state.productOffsetY}" font-family="${printFontStack(state.productFont)}" font-weight="${state.productWeight}" font-size="${state.productNameSize}px" fill="${ink}">${esc(val(state.productName, "PRODUCT NAME"))}</text>`
      : ""
  }${
    state.showExpiry
      ? `<text x="${splitX + 18}" y="${118 + state.expiryOffsetY}" font-family="${printFontStack("JetBrains Mono")}" font-weight="700" font-size="${state.expirySize}px" fill="${ink}">${esc(val(state.expiryDate, "EXP: YYYY-MM-DD"))}</text>`
      : ""
  }<line x1="${splitX}" y1="${bottomRowY}" x2="${width - 5}" y2="${bottomRowY}" stroke="${ink}" stroke-width="${strokeW}"/><line x1="${logoSplitX}" y1="${bottomRowY}" x2="${logoSplitX}" y2="${height - 5}" stroke="${ink}" stroke-width="${strokeW}"/>${
    state.showMorLogo ? logoSvg(state, "mor", (splitX + logoSplitX) / 2, bottomRowY + (height - bottomRowY) / 2, 32) : ""
  }${
    state.showCompanyLogo
      ? logoSvg(state, "prod", (logoSplitX + width) / 2, bottomRowY + (height - bottomRowY) / 2, 32)
      : ""
  }`;
}

function artwork(state: CapDesignState, previewGuides: boolean) {
  return state.format === "sticker"
    ? renderStickerSvg(state, previewGuides)
    : renderCapSvg(state, previewGuides);
}

export type CapExportOptions = {
  /** Studio preview mat (white artboard card). Off when the canvas toggle is off. */
  includePreviewCard?: boolean;
};

export function capFlatSvg(state: CapDesignState, options: CapExportOptions = {}) {
  const size = artboardSize(state.format);
  const physical = resolvePhysicalSize(state);
  const widthMm = physical.widthMm;
  const heightMm = physical.heightMm;
  const previewCard =
    options.includePreviewCard === true
      ? `<rect x="0" y="0" width="${size.width}" height="${size.height}" fill="#ffffff"/>`
      : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${widthMm}mm" height="${heightMm}mm" viewBox="0 0 ${size.width} ${size.height}">${previewCard}${artwork(state, false)}</svg>`;
}

export function capPreviewSvg(state: CapDesignState, previewGuides = true) {
  const size = artboardSize(state.format);
  return `<svg viewBox="0 0 ${size.width} ${size.height}" xmlns="http://www.w3.org/2000/svg">${artwork(state, previewGuides)}</svg>`;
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
