import { Button } from "@dechasaejara/react";
import { decodeDotGrid, dotCodeSvg } from "@/lib/dotcode-grid";
import { formatDateTime } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import type { StampMark } from "@/lib/api/types";

const GRID = 32;

function printableSvg(mark: StampMark, cells: boolean[]) {
  const official = mark.svg?.trim();
  if (official?.startsWith("<svg") && !/<script|on\w+=/i.test(official)) return official;
  return dotCodeSvg(cells, mark.pitchMm);
}

export function DotCodePreview({
  locale,
  mark,
}: {
  locale: Locale;
  mark: StampMark;
}) {
  const bits = mark.dotBitsBase64?.trim() ?? "";
  const payload = mark.qrPayload?.trim() ?? "";
  if (!bits && !payload) {
    return <p className="text-sm text-ink-soft">{t(locale, "ops.dotCodeHidden")}</p>;
  }
  const cells = bits ? decodeDotGrid(bits) : null;
  const pitch = mark.pitchMm && mark.pitchMm > 0 ? mark.pitchMm : 0.25;
  const sizeMm = (GRID * pitch).toFixed(2);
  const download = cells
    ? `data:image/svg+xml,${encodeURIComponent(printableSvg(mark, cells))}`
    : null;

  return (
    <div className="grid gap-5 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <div>
        {cells ? (
          <div className="dot-code-sheet" aria-hidden>
            <svg viewBox={`0 0 ${GRID} ${GRID}`}>
              {cells.map((on, index) =>
                on ? (
                  <circle
                    key={index}
                    cx={(index % GRID) + 0.5}
                    cy={Math.floor(index / GRID) + 0.5}
                    r={0.42}
                  />
                ) : null,
              )}
            </svg>
          </div>
        ) : (
          <p className="text-sm text-ink-soft">{t(locale, "ops.dotCodeBadBits")}</p>
        )}
        <p className="mt-2 text-sm text-ink-soft">
          {t(locale, "ops.dotCodeSize", { pitch: String(pitch), size: sizeMm })}
        </p>
        {download ? (
          <Button variant="secondary" className="mt-3" asChild>
            <a
              href={download}
              download={`${mark.uid || mark.stampId || "dot-code"}.svg`}
            >
              {t(locale, "ops.dotCodeDownload")}
            </a>
          </Button>
        ) : null}
      </div>
      <dl className="grid gap-3 text-sm">
        <div>
          <dt className="text-ink-soft">{t(locale, "ops.dotCodeProfile")}</dt>
          <dd className="font-mono">{mark.profile || "EGMS-DOT-1.1"}</dd>
        </div>
        <div>
          <dt className="text-ink-soft">{t(locale, "common.uid")}</dt>
          <dd className="font-mono break-all">{mark.uid || "—"}</dd>
        </div>
        <div>
          <dt className="text-ink-soft">{t(locale, "ops.dotCodeGenerated")}</dt>
          <dd>{mark.generatedAt ? formatDateTime(mark.generatedAt, locale) : "—"}</dd>
        </div>
        <div>
          <dt className="text-ink-soft">{t(locale, "ops.dotCodeQr")}</dt>
          <dd className="font-mono break-all">{payload || "—"}</dd>
        </div>
      </dl>
    </div>
  );
}
