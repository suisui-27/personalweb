// Cubic handles share horizontal tangents at each crest and at the crossing.
// Both formats have a fixed coordinate system, independent of viewport height.
export function contour(lane: number, portrait: boolean, time = 0, energy = 0, focus = 0.5) {
  const lift = (x: number) => 7 * Math.sin(time * 0.78 - 10 * x)
    + energy * 16 * Math.exp(-((focus - x) ** 2) / 0.0144);
  const left = 610 - 270 * lane;
  const valley = 840 + 145 * lane;
  const right = 1080 + 230 * lane;
  const yScale = portrait ? 2.45 : 1.33;
  const y = (value: number) => Math.round(value * yScale * 100) / 100;
  const high = y(32 + 241 * lane + lift(0.39 + lane * 0.12));
  const low = y(240 + 44 * Math.sin(lane * 3.7) + lift(0.53));
  const second = y(116 + 158 * lane + lift(0.67 - lane * 0.1));
  const shoulder = portrait ? 146 : 103;
  return [
    `M-40 ${y(320)} C155 ${y(305)} ${left - 174} ${high} ${left} ${high}`,
    `C${left + shoulder} ${high} ${valley - 122} ${low} ${valley} ${low}`,
    `C${valley + 94} ${low} ${right - 123} ${second} ${right} ${second}`,
    `C${right + 173} ${second} 1440 ${y(298)} 1660 ${y(318)}`,
  ].join(" ");
}

