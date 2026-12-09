// TapSwap Coin mark, drawn in a 1024 x 1024 box: a coin in the middle with two arrows circling it,
// one over the top and one under the bottom: two people swapping, both sides at once.
// Shared by scripts/generate-icons.js (PNG app icons) and components/atoms/Logo (in-app SVG).
const C = 512; // center
const R = 330; // radius of the arrows' path
const ARROW_LENGTH = 120;
const ARROW_HALF_WIDTH = 100;

const point = deg => {
  const a = (deg * Math.PI) / 180;
  return [C + R * Math.cos(a), C - R * Math.sin(a)];
};
const round = n => Math.round(n * 10) / 10;
const pt = ([x, y]) => `${round(x)} ${round(y)}`;

// One arrow: a clockwise arc from startDeg to endDeg (degrees, counter-clockwise from 3 o'clock),
// ending in a triangular head that points along the circle.
const arrow = (startDeg, endDeg) => {
  const end = point(endDeg);
  const a = (endDeg * Math.PI) / 180;
  const dir = [Math.sin(a), Math.cos(a)]; // clockwise tangent at the end point (screen coordinates)
  const normal = [dir[1], -dir[0]];
  const tip = [end[0] + dir[0] * ARROW_LENGTH, end[1] + dir[1] * ARROW_LENGTH];
  const left = [end[0] + normal[0] * ARROW_HALF_WIDTH, end[1] + normal[1] * ARROW_HALF_WIDTH];
  const right = [end[0] - normal[0] * ARROW_HALF_WIDTH, end[1] - normal[1] * ARROW_HALF_WIDTH];
  return {
    arc: `M${pt(point(startDeg))} A${R} ${R} 0 0 1 ${pt(end)}`,
    head: `M${pt(tip)} L${pt(left)} L${pt(right)} Z`,
  };
};

module.exports = {
  viewBox: 1024,
  center: { x: C, y: C },
  colors: {
    arrows: '#FFFFFF',
    coin: '#2EE6B8',
    coinRing: '#4B32C3',
    gradientFrom: '#6A4CF0',
    gradientTo: '#2A1A80',
    accent: '#2EE6B8',
  },
  arrows: [arrow(160, 22), arrow(340, 202)],
  arrowWidth: 84,
  coin: { r: 150, ringR: 104, ringWidth: 22 },
  // Extent of the drawing (arrow heads included), for cropping the in-app logo.
  extent: { x: 110, y: 110, size: 804 },
};
