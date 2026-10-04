declare module "qrcode/lib/core/qrcode.js" {
  type QrCreateOptions = {
    errorCorrectionLevel?: "L" | "M" | "Q" | "H";
    version?: number;
    maskPattern?: number;
  };

  type QrSymbol = {
    modules: {
      size: number;
      get: (row: number, col: number) => boolean;
    };
  };

  export function create(data: string, options?: QrCreateOptions): QrSymbol;
}
