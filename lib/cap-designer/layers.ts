import type { CapDesignState } from "@/lib/cap-designer/types";

export const CAP_DESIGNER_LAYER_IDS = [
  "document",
  "company",
  "authority",
  "product",
  "expiry",
  "stamp",
  "morLogo",
  "companyLogo",
] as const;

export type CapDesignerLayerId = (typeof CAP_DESIGNER_LAYER_IDS)[number];

export type LayerVisibilityKey = keyof Pick<
  CapDesignState,
  | "showCompanyName"
  | "showAuthority"
  | "showProductName"
  | "showExpiry"
  | "showQr"
  | "showDotCode"
  | "showMorLogo"
  | "showCompanyLogo"
>;

export type LayerDef = {
  id: CapDesignerLayerId;
  labelKey: `designer.layer.${string}`;
  visibilityKey?: LayerVisibilityKey;
};

export const CAP_DESIGNER_LAYERS: LayerDef[] = [
  { id: "document", labelKey: "designer.layer.document" },
  { id: "company", labelKey: "designer.layer.company", visibilityKey: "showCompanyName" },
  { id: "authority", labelKey: "designer.layer.authority", visibilityKey: "showAuthority" },
  { id: "product", labelKey: "designer.layer.product", visibilityKey: "showProductName" },
  { id: "expiry", labelKey: "designer.layer.expiry", visibilityKey: "showExpiry" },
  { id: "stamp", labelKey: "designer.layer.stamp" },
  { id: "morLogo", labelKey: "designer.layer.morLogo", visibilityKey: "showMorLogo" },
  { id: "companyLogo", labelKey: "designer.layer.companyLogo", visibilityKey: "showCompanyLogo" },
];

export function layerDef(id: CapDesignerLayerId) {
  return CAP_DESIGNER_LAYERS.find((layer) => layer.id === id) ?? CAP_DESIGNER_LAYERS[0];
}

export function isLayerVisible(design: CapDesignState, layer: CapDesignerLayerId) {
  switch (layer) {
    case "document":
    case "stamp":
      return true;
    case "company":
      return design.showCompanyName;
    case "authority":
      return design.showAuthority;
    case "product":
      return design.showProductName;
    case "expiry":
      return design.showExpiry;
    case "morLogo":
      return design.showMorLogo;
    case "companyLogo":
      return design.showCompanyLogo;
    default:
      return false;
  }
}
