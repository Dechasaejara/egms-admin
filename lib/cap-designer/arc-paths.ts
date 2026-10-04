/** SVG arc paths on a circle centered at (cx, cy), sweep in degrees (30–180). */

function clampSweep(deg: number) {
  return Math.min(180, Math.max(30, deg));
}

export function topArcPathD(cx: number, cy: number, radius: number, sweepDeg: number) {
  const half = (clampSweep(sweepDeg) / 2) * (Math.PI / 180);
  const mid = -Math.PI / 2;
  const t1 = mid - half;
  const t2 = mid + half;
  const x1 = cx + radius * Math.cos(t1);
  const y1 = cy + radius * Math.sin(t1);
  const x2 = cx + radius * Math.cos(t2);
  const y2 = cy + radius * Math.sin(t2);
  const large = sweepDeg > 180 ? 1 : 0;
  return `M${x1} ${y1} A${radius} ${radius} 0 ${large} 1 ${x2} ${y2}`;
}

export function bottomArcPathD(cx: number, cy: number, radius: number, sweepDeg: number) {
  const half = (clampSweep(sweepDeg) / 2) * (Math.PI / 180);
  const mid = Math.PI / 2;
  const t1 = mid - half;
  const t2 = mid + half;
  const x1 = cx + radius * Math.cos(t1);
  const y1 = cy + radius * Math.sin(t1);
  const x2 = cx + radius * Math.cos(t2);
  const y2 = cy + radius * Math.sin(t2);
  const large = sweepDeg > 180 ? 1 : 0;
  return `M${x2} ${y2} A${radius} ${radius} 0 ${large} 1 ${x1} ${y1}`;
}
