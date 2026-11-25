export const STAMP_MARK_LAYOUTS = [
  "nested_corner",
  "nested_dot_emphasis",
  "split_equal",
  "qr_large",
  "dot_large",
] as const;

export type StampMarkLayout = (typeof STAMP_MARK_LAYOUTS)[number];

export type StampMarkCell = {
  x: number;
  y: number;
  w: number;
  h: number;
};

export type ResolvedStampMarkFrame = {
  frameW: number;
  frameH: number;
  qr: StampMarkCell | null;
  dot: StampMarkCell | null;
};

const LARGE_SHARE = 0.72;
const SMALL_SHARE = 1 - LARGE_SHARE;
const INSET = 2;

function cellAt(x: number, y: number, w: number, h: number): StampMarkCell {
  return { x: x + INSET, y: y + INSET, w: Math.max(0, w - INSET * 2), h: Math.max(0, h - INSET * 2) };
}

/** Position QR and dot cells inside the stamp security block. */
export function resolveStampMarkFrame(
  layout: StampMarkLayout,
  baseSize: number,
  showQr: boolean,
  showDotCode: boolean,
): ResolvedStampMarkFrame {
  const height = Math.max(48, baseSize);

  if (!showQr && !showDotCode) {
    return { frameW: height, frameH: height, qr: null, dot: null };
  }

  if (!showQr && showDotCode) {
    return {
      frameW: height,
      frameH: height,
      qr: null,
      dot: cellAt(0, 0, height, height),
    };
  }

  if (showQr && !showDotCode) {
    return {
      frameW: height,
      frameH: height,
      qr: cellAt(0, 0, height, height),
      dot: null,
    };
  }

  switch (layout) {
    case "split_equal": {
      const half = height / 2;
      return {
        frameW: height * 2,
        frameH: height,
        qr: cellAt(0, 0, half, height),
        dot: cellAt(half, 0, half, height),
      };
    }
    case "qr_large": {
      const qrW = height * (1 + SMALL_SHARE);
      const dotW = height * SMALL_SHARE;
      return {
        frameW: qrW + dotW,
        frameH: height,
        qr: cellAt(0, 0, qrW, height),
        dot: cellAt(qrW, 0, dotW, height),
      };
    }
    case "dot_large": {
      const qrW = height * SMALL_SHARE;
      const dotW = height * (1 + SMALL_SHARE);
      return {
        frameW: qrW + dotW,
        frameH: height,
        qr: cellAt(0, 0, qrW, height),
        dot: cellAt(qrW, 0, dotW, height),
      };
    }
    case "nested_dot_emphasis": {
      const qrInset = Math.min(Math.round(height * 0.38), height - 6);
      return {
        frameW: height,
        frameH: height,
        dot: cellAt(0, 0, height, height),
        qr: cellAt(0, 0, qrInset, qrInset),
      };
    }
    case "nested_corner":
    default: {
      const dotSide = Math.min(36, height * 0.38);
      return {
        frameW: height,
        frameH: height,
        qr: cellAt(0, 0, height, height),
        dot: cellAt(height - dotSide, 0, dotSide, dotSide),
      };
    }
  }
}

export function stampMarkLayoutLabelKey(layout: StampMarkLayout) {
  return `designer.stampMarkLayoutOptions.${layout}` as const;
}