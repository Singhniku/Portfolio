/* The face from Nikita's portrait, drawn live.

   Every shape below is the portrait's own: the same points, colours and brush
   widths, in the portrait's own coordinates. The canvas is wrapped round the
   front of her head, so she looks exactly like the picture until something
   moves: her eyes follow you, she blinks, and now and then she grins. */

import * as THREE from 'three';

const K = 2;                                  // canvas pixels per portrait unit
const X0 = 400, Y0 = 400, W = 400, H = 490;   // the part of the portrait the canvas covers

/* A smooth line through points (Catmull-Rom), the way the portrait was inked. */
function curve(pts, closed = false, n = 10) {
  const P = closed ? [pts.at(-1), ...pts, pts[0], pts[1]]
    : [[2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]], ...pts, [2 * pts.at(-1)[0] - pts.at(-2)[0], 2 * pts.at(-1)[1] - pts.at(-2)[1]]];
  const out = [];
  for (let i = 1; i < P.length - 2; i += 1) {
    const [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    for (let k = 0; k < n; k += 1) {
      const t = k / n;
      out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)));
    }
  }
  if (!closed) out.push(P.at(-2));
  return out;
}
const trace = (pts, close = false) => {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  if (close) p.closePath();
  return p;
};
/* One brush stroke: thin, fat in the middle, thin again. */
function stroke(pts, w0, w1, wm) {
  const n = pts.length;
  const L = [], R = [];
  pts.forEach(([x, y], i) => {
    const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(n - 1, i + 1)];
    const l = Math.hypot(bx - ax, by - ay) || 1;
    const t = i / (n - 1), e = t < 0.5 ? w0 : w1;
    const w = (e + (wm - e) * Math.sin(t * Math.PI)) / 2;
    const nx = (-(by - ay) / l) * w, ny = ((bx - ax) / l) * w;
    L.push([x + nx, y + ny]); R.unshift([x - nx, y - ny]);
  });
  return trace([...L, ...R], true);
}

const EYE_TOP = [[-41, 2], [-30, -20], [-4, -31], [22, -24], [37, 4]];
const EYE_LOW = [[22, 25], [-4, 31], [-28, 22]];
const LID = [[-52, -9], [-41, -9], [-28, -22], [-3, -32], [22, -25], [37, 3]];
const TICK = [[-34, -14], [-41, -3], [-39, 6]];

export async function makeFace(src) {
  const base = new Image();
  base.src = src;
  await base.decode();

  const canvas = document.createElement('canvas');
  canvas.width = W * K; canvas.height = H * K;
  const c = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const state = { lookX: 0, lookY: 0, blink: 0, mouth: 'soft', brow: 0 };
  let grin = 0;           // eased, so a smile arrives rather than appears
  let drawn = '';

  const fill = (p, colour, a = 1) => { c.globalAlpha = a; c.fillStyle = colour; c.fill(p); c.globalAlpha = 1; };
  const ink = (p, colour, w, a = 1) => { c.globalAlpha = a; c.strokeStyle = colour; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(p); c.globalAlpha = 1; };
  const oval = (x, y, rx, ry) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, 0, 0, 7); return p; };

  function eye(s, cx) {
    const cy = 682;
    const at = (pts) => pts.map(([a, b]) => [cx - s * a, cy + b]);
    const shut = (x) => 13 + 10 * (1 - (x / 42) ** 2);         // where the lids meet
    const b = state.blink;
    const drop = ([x, y]) => [x, y + (shut(x) - y) * b];
    c.save();
    c.translate(cx, cy); c.scale(1.12, 1.08); c.translate(-cx, -cy);
    if (b < 0.9) {
      const open = trace(at(curve([...EYE_TOP.map(drop), ...EYE_LOW.map(([x, y]) => [x, y + (shut(x) - y) * b * 0.9])], true)), true);
      fill(open, '#fffaf2');
      c.save(); c.clip(open);
      const ix = cx + state.lookX * 8, iy = cy + state.lookY * 6;
      const g = c.createLinearGradient(0, iy - 34, 0, iy + 28);
      g.addColorStop(0, '#1f120f'); g.addColorStop(0.45, '#3c231a'); g.addColorStop(0.85, '#76492f'); g.addColorStop(1, '#9a6540');
      const iris = oval(ix, iy - 3, 25, 31);
      fill(iris, g); ink(iris, '#1f120f', 3);
      fill(oval(ix, iy - 5, 11.5, 15), '#120a08');
      fill(trace(at([[-60, -50], [60, -50], [42, 4], [22, -13], [-4, -19], [-30, -9], [-46, 10]].map(drop)), true), '#5d3a2f', 0.32);
      fill(oval(ix - 9, iy - 13, 7.6, 9), '#fff');
      fill(oval(ix + 10, iy + 11, 3.6, 3.6), '#ffe9cf', 0.9);
      c.restore();
    }
    fill(stroke(at(curve(LID.map(drop))), 0.6, 2.5, 11 - 3 * b), '#2a1814');
    if (b < 0.5) fill(stroke(at(curve(TICK.map(drop))), 8, 1, 6), '#2a1814');
    if (b < 0.6) ink(trace(at(curve([[-24, 26], [-3, 32], [17, 28]]))), '#8a5140', 2.6);
    ink(trace(at(curve([[-34, -34 + 9 * b], [-6, -45 + 12 * b], [22, -37 + 9 * b]]))), '#b9765a', 2.6, 0.8);
    c.restore();
    const up = -6 * state.brow + 2.5 * b;
    fill(stroke(at(curve([[-56, -64 + up * 0.6], [-30, -80 + up], [2, -83 + up], [38, -73 + up * 0.8]])), 2, 5, 11), '#432b23');
  }

  function mouth() {
    if (grin < 0.5) {
      const e = grin * 6;                    // the corners lift before the grin opens
      fill(new Path2D('M568 812C580 806 592 803 600 806C608 803 620 806 632 812C616 819 584 819 568 812Z'), '#dd8076', 0.7);
      fill(new Path2D('M572 815C590 820 610 820 628 815C622 829 611 834 600 834C589 834 578 829 572 815Z'), '#ee978b', 0.78);
      fill(oval(600, 825, 10, 2.6), '#fff', 0.45);
      ink(new Path2D(`M${560 - e} ${808 - e}C577 817 590 818 600 816.5C610 818 623 817 ${640 + e} ${808 - e}`), '#8a3f38', 3.4);
      return;
    }
    const o = (grin - 0.5) * 2, y = 804;
    const low = y + 14 + 24 * o;
    const lips = new Path2D(`M553 ${y - 2}C574 ${y + 9} 626 ${y + 9} 647 ${y - 2}C640 ${low - 4} 620 ${low + 4} 600 ${low + 4}C580 ${low + 4} 560 ${low - 4} 553 ${y - 2}Z`);
    fill(lips, '#8a3f38');
    c.save(); c.clip(lips);
    fill(new Path2D(`M553 ${y - 4}C574 ${y + 7} 626 ${y + 7} 647 ${y - 4}L640 ${y + 11}C620 ${y + 17} 580 ${y + 17} 560 ${y + 11}Z`), '#fffaf2');
    fill(oval(600, low + 8, 25, 13), '#ee978b');
    c.restore();
    ink(lips, '#8a3f38', 3.4);
  }

  function draw() {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(base, 0, 0, W * K, H * K);
    c.setTransform(K, 0, 0, K, -X0 * K, (-Y0 - 12) * K);
    eye(-1, 512); eye(1, 688);
    ink(new Path2D('M590 768C595 774 606 775 613 768'), '#9a5641', 3.2);
    mouth();
    texture.needsUpdate = true;
  }

  return {
    texture, state,
    /* Redraw only when something has visibly changed. */
    commit() {
      const want = state.mouth === 'wide' ? 1 : 0;
      grin += (want - grin) * 0.25;
      if (Math.abs(want - grin) < 0.02) grin = want;
      const now = [state.lookX * 12, state.lookY * 12, state.blink * 12, state.brow * 4, grin * 12].map(Math.round).join();
      if (now === drawn) return;
      drawn = now;
      draw();
    },
  };
}
