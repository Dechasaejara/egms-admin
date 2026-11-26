import { describe, expect, it } from "vitest";
import {
  defaultCapExportLayers,
  laserMarkExportLayers,
} from "@/lib/cap-designer/export-layers";
import { capFlatSvg } from "@/lib/cap-designer/svg";
import { DEFAULT_CAP_DESIGN } from "@/lib/cap-designer/types";

const sample = {
  ...DEFAULT_CAP_DESIGN,
  stampUid: "ORGMVQQC5VEPRDMVR3DRUD06003349",
  uiId: "ORGMVQQC5VEPRDMVR3DRUD06003349",
  showDotCode: false,
  showQr: true,
  dotBitsBase64: "",
};

describe("capFlatSvg laser export", () => {
  it("full artwork still includes cap rings and side panels", () => {
    const svg = capFlatSvg(sample, { layers: defaultCapExportLayers(sample) });
    expect(svg).toMatch(/<circle\b/);
    expect(svg).toMatch(/<rect\b/);
  });

  it("laser mark omits decorative circles and frame rects", () => {
    const svg = capFlatSvg(sample, { layers: laserMarkExportLayers(sample) });
    expect(svg).not.toMatch(/<circle\b/);
    expect(svg).not.toMatch(/class="stamp-mark-block"><rect\b/);
    expect(svg).not.toMatch(/r="190"/);
    expect(svg).not.toMatch(/r="135"/);
    // Arc textPath defs form a circular container; omit when arcs unused.
    expect(svg).not.toMatch(/topTextArc|bottomTextArc/);
    expect(svg).not.toMatch(/<defs>/);
    // QR modules are paths — no decorative stroke box around the mark.
    expect(svg).toMatch(/class="stamp-mark-block">/);
    expect(svg).toMatch(/<path\b/);
  });
});
