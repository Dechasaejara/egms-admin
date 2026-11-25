import { resolveArtworkLayout } from "@/lib/cap-designer/layout";
import type { CapDesignRegistryContext } from "@/lib/cap-designer/registry";
import type { CapDesignState } from "@/lib/cap-designer/types";

export function capDesignDataJson(
  state: CapDesignState,
  context: CapDesignRegistryContext = {},
) {
  const layout = resolveArtworkLayout(state);
  return JSON.stringify(
    {
      format: "egms-artwork-design",
      version: 3,
      exportedAt: new Date().toISOString(),
      userInput: {
        format: state.format,
        companyName: state.companyName,
        authorityName: state.authorityName,
        productName: state.productName,
        expiryDate: state.showExpiry ? state.expiryDate : null,
        stampUid: state.stampUid,
        uiId: state.uiId,
        dotCode: state.dotCode,
        inkColor: state.inkColor,
        strokeWidth: state.strokeWidth,
        stampBgColor: state.stampBgTransparent ? null : state.stampBgColor,
        fonts: {
          company: { family: state.companyFont, weight: state.companyWeight, size: state.companyNameSize },
          authority: { family: state.authorityFont, weight: state.authorityWeight, size: state.authoritySize },
          product: { family: state.productFont, weight: state.productWeight, size: state.productNameSize },
          uiId: { family: state.uiIdFont, weight: state.uiIdWeight, size: state.uiIdSize },
        },
        visibility: {
          showCompanyName: state.showCompanyName,
          showAuthority: state.showAuthority,
          showProductName: state.showProductName,
          showExpiry: state.showExpiry,
          showQr: state.showQr,
          showUiId: state.showUiId,
          showDotCode: state.showDotCode,
          stampMarkLayout: state.stampMarkLayout,
          showMorLogo: state.showMorLogo,
          showCompanyLogo: state.showCompanyLogo,
        },
        hasMorLogo: Boolean(state.morLogoDataUrl.trim()),
        hasCompanyLogo: Boolean(state.companyLogoDataUrl.trim()),
      },
      measurements: {
        artboard: layout,
        companyRadius: state.companyRadius,
        authorityRadius: state.authorityRadius,
        qrSize: state.qrSize,
        qrOffsetY: state.qrOffsetY,
        stickerRadius: state.stickerRadius,
        stickerSplit: state.stickerSplit,
      },
      registry: context,
      design: state,
    },
    null,
    2,
  );
}
