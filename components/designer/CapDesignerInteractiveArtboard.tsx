export function CapDesignerInteractiveArtboard({
  previewSvg,
}: {
  previewSvg: string;
}) {
  return (
    <div className="cap-designer-artboard-inner" dangerouslySetInnerHTML={{ __html: previewSvg }} />
  );
}
