// A painted face, not a sculpted one.
//
// Stylised 3D characters never model eyes and mouths as geometry — they paint
// them flat onto a simple head and light them not at all. That is why a Ghibli
// face reads at 40px and a ball with spheres stuck to it does not. So the whole
// face here is one canvas, drawn on demand, mapped to a patch that hugs the
// skull, on an unlit material so it can never fall into shadow.
//
// It redraws only when something actually changes, so the cost is a handful of
// canvas paths a few times a second, not every frame.

import * as THREE from 'three';

const INK = "#6b3547";
const SKIN_SHADE = "rgba(146, 86, 52, 0.32)";
const SCLERA = "#fffaf6";

const S = 512; // texture is square; the patch is square too, so nothing stretches

// Design space is 0..1 across the patch. These are the only numbers that decide
// whether she looks like a person, so they are named rather than inlined.
const EYE_Y = 0.465;
const EYE_X = 0.193;
const EYE_W = 0.143; // half-width
const EYE_H = 0.121; // half-height
const BROW_Y = 0.222;

function lerp(a, b, t) { return a + (b - a) * t; }

export function makeFace() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d");

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  // What the face is doing. Everything the character wants to express goes
  // through here; nothing else touches the canvas.
  const state = {
    lookX: 0,     // -1..1, where the irises sit inside the eyes
    lookY: 0,
    blink: 0,     // 0 open, 1 shut
    mouth: "soft", // soft | wide | line | oh
    brow: 0,      // -1 worried, 0 neutral, 1 raised
    specs: false,
  };

  let drawn = null; // last state committed to the canvas

  function px(v) { return v * S; }

  // One eye. side = -1 left of centre, +1 right.
  function eye(side) {
    const cx = px(0.5 + EYE_X * side);
    const cy = px(EYE_Y);
    const w = px(EYE_W);
    const h = px(EYE_H) * (1 - state.blink * 0.94);

    if (state.blink > 0.82) {
      // Shut: just the lash line, curved the way a closed lid curves.
      ctx.beginPath();
      ctx.moveTo(cx - w, cy);
      ctx.quadraticCurveTo(cx, cy + px(0.028), cx + w, cy - px(0.006));
      ctx.strokeStyle = INK;
      ctx.lineWidth = px(0.018);
      ctx.lineCap = "round";
      ctx.stroke();
      return;
    }

    // The eye opening: a rounded almond, flatter underneath than on top.
    const path = new Path2D();
    path.moveTo(cx - w, cy + h * 0.1);
    path.bezierCurveTo(cx - w * 0.75, cy - h * 1.25, cx + w * 0.7, cy - h * 1.25, cx + w, cy - h * 0.15);
    path.bezierCurveTo(cx + w * 0.78, cy + h * 1.02, cx - w * 0.72, cy + h * 1.02, cx - w, cy + h * 0.1);
    path.closePath();

    ctx.save();
    ctx.fillStyle = SCLERA;
    ctx.fill(path);
    ctx.clip(path);

    // Iris. It moves inside the opening, which is what makes her look at you
    // rather than merely face you.
    const ir = Math.min(w * 0.62, px(EYE_H) * 0.95);
    const ix = cx + state.lookX * w * 0.26;
    const iy = cy + state.lookY * px(EYE_H) * 0.34;

    // Lit from below, as painted irises are: dark at the top, bright at the base.
    const g = ctx.createLinearGradient(ix, iy - ir, ix, iy + ir);
    g.addColorStop(0, "#2b1709");
    g.addColorStop(0.55, "#6d4320");
    g.addColorStop(1, "#b07c42");
    ctx.beginPath();
    ctx.arc(ix, iy, ir, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();

    ctx.beginPath(); // pupil
    ctx.arc(ix, iy + ir * 0.04, ir * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = "#1c0f05";
    ctx.fill();

    // A bright crescent low in the iris: the thing that makes a painted eye
    // look wet rather than printed.
    ctx.beginPath();
    ctx.ellipse(ix, iy + ir * 0.52, ir * 0.62, ir * 0.30, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(244, 208, 150, 0.50)";
    ctx.fill();

    ctx.beginPath(); // the big catchlight, clear of the pupil
    ctx.arc(ix - ir * 0.46, iy - ir * 0.46, ir * 0.27, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    ctx.beginPath(); // a second, smaller one opposite
    ctx.arc(ix + ir * 0.42, iy + ir * 0.30, ir * 0.13, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.fill();

    // Lid shadow across the top of the eyeball.
    ctx.beginPath();
    ctx.moveTo(cx - w, cy - h * 0.2);
    ctx.bezierCurveTo(cx - w * 0.7, cy - h * 1.3, cx + w * 0.7, cy - h * 1.3, cx + w, cy - h * 0.25);
    ctx.lineTo(cx + w, cy - h * 1.4);
    ctx.lineTo(cx - w, cy - h * 1.4);
    ctx.closePath();
    ctx.fillStyle = "rgba(60, 32, 12, 0.15)";
    ctx.fill();
    ctx.restore();

    // The upper lash line, drawn last and heaviest, with a flick past the
    // outer corner. Weight here is what makes the eye look drawn.
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = px(0.021);
    ctx.beginPath();
    ctx.moveTo(cx - w * 1.02, cy + h * 0.06);
    ctx.bezierCurveTo(cx - w * 0.75, cy - h * 1.3, cx + w * 0.7, cy - h * 1.3, cx + w * 1.04, cy - h * 0.2);
    ctx.stroke();

    // Outer-corner lashes.
    ctx.lineWidth = px(0.013);
    const ox = cx + w * side * 0; // lashes go on the temple side
    for (let i = 0; i < 3; i += 1) {
      const t = 0.72 + i * 0.1;
      const lx = lerp(cx - w, cx + w, side > 0 ? t : 1 - t);
      const ly = cy - h * (0.95 - i * 0.16);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + px(0.030) * side, ly - px(0.030) - i * px(0.004));
      ctx.stroke();
    }
    void ox;

    // Thin lower lid, only under the outer half.
    ctx.lineWidth = px(0.009);
    ctx.strokeStyle = "rgba(120,60,80,0.5)";
    ctx.beginPath();
    ctx.moveTo(cx + w * 0.1 * side, cy + h * 0.88);
    ctx.quadraticCurveTo(cx + w * 0.7 * side, cy + h * 0.80, cx + w * 1.0 * side, cy + h * 0.35);
    ctx.stroke();
    ctx.restore();
  }

  function brow(side) {
    const cx = px(0.5 + EYE_X * side);
    const lift = state.brow * px(0.030) - state.blink * px(0.004);
    const cy = px(BROW_Y) - lift;
    const w = px(EYE_W) * 1.05;
    const arch = state.brow < 0 ? -px(0.012) : px(0.030) + state.brow * px(0.012);

    ctx.save();
    ctx.strokeStyle = "#2f1d10";
    ctx.lineCap = "round";
    ctx.lineWidth = px(0.026);
    ctx.beginPath();
    // Inner end sits lower; the arch peaks two-thirds out.
    ctx.moveTo(cx - w * 0.85 * side, cy + px(0.012) - state.brow * px(0.006));
    ctx.quadraticCurveTo(cx + w * 0.1 * side, cy - arch, cx + w * 0.95 * side, cy + px(0.004));
    ctx.stroke();
    ctx.restore();
  }

  function mouth() {
    const cx = px(0.5);
    const cy = px(0.700);
    ctx.save();
    ctx.strokeStyle = "#c0526f";
    ctx.fillStyle = "#d9728c";
    ctx.lineCap = "round";
    ctx.lineWidth = px(0.019);

    if (state.mouth === "line") {
      // Concentrating. A short line that turns up only at one end.
      ctx.beginPath();
      ctx.moveTo(cx - px(0.050), cy - px(0.004));
      ctx.quadraticCurveTo(cx, cy + px(0.016), cx + px(0.050), cy - px(0.004));
      ctx.stroke();
    } else if (state.mouth === "wide") {
      // A real grin: filled, with the teeth suggested as a pale band.
      ctx.beginPath();
      ctx.moveTo(cx - px(0.085), cy - px(0.012));
      ctx.quadraticCurveTo(cx, cy + px(0.075), cx + px(0.085), cy - px(0.012));
      ctx.quadraticCurveTo(cx, cy + px(0.012), cx - px(0.085), cy - px(0.012));
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - px(0.070), cy - px(0.006));
      ctx.quadraticCurveTo(cx, cy + px(0.016), cx + px(0.070), cy - px(0.006));
      ctx.closePath();
      ctx.fillStyle = "#fff6f2";
      ctx.fill();
    } else if (state.mouth === "oh") {
      ctx.beginPath();
      ctx.ellipse(cx, cy + px(0.014), px(0.040), px(0.052), 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Resting: a small, content upward curve.
      ctx.beginPath();
      ctx.moveTo(cx - px(0.072), cy - px(0.014));
      ctx.quadraticCurveTo(cx, cy + px(0.046), cx + px(0.072), cy - px(0.014));
      ctx.stroke();
    }
    ctx.restore();
  }

  function trimmings() {
    // Nose: the faintest wedge of shadow. Any more and it becomes a snout.
    ctx.save();
    ctx.strokeStyle = SKIN_SHADE;
    ctx.lineCap = "round";
    ctx.lineWidth = px(0.012);
    ctx.beginPath();
    ctx.moveTo(px(0.492), px(0.560));
    ctx.lineTo(px(0.516), px(0.582));
    ctx.stroke();
    ctx.restore();

    // Blush, soft enough to read as skin rather than paint.
    for (const side of [-1, 1]) {
      const cx = px(0.5 + 0.275 * side);
      const cy = px(0.625);
      const r = px(0.090);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, "rgba(255, 112, 146, 0.42)");
      g.addColorStop(1, "rgba(255, 112, 146, 0)");
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.72, 0, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
    }
  }

  function spectacles() {
    if (!state.specs) return;
    ctx.save();
    ctx.strokeStyle = "#c25b7f";
    ctx.lineWidth = px(0.012);
    ctx.lineJoin = "round";
    for (const side of [-1, 1]) {
      const cx = px(0.5 + EYE_X * side);
      const cy = px(EYE_Y);
      ctx.beginPath();
      ctx.ellipse(cx, cy + px(0.010), px(EYE_W) * 1.22, px(EYE_H) * 1.44, 0, 0, Math.PI * 2);
      ctx.stroke();
      // A sheen, so glass reads as glass.
      ctx.save();
      ctx.globalAlpha = 0.30;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = px(0.020);
      ctx.beginPath();
      ctx.moveTo(cx - px(0.052), cy - px(0.066));
      ctx.lineTo(cx + px(0.010), cy + px(0.014));
      ctx.stroke();
      ctx.restore();
    }
    // Bridge, slightly arched.
    ctx.beginPath();
    ctx.moveTo(px(0.5 - EYE_X + EYE_W * 1.20), px(EYE_Y) + px(0.004));
    ctx.quadraticCurveTo(px(0.5), px(EYE_Y) - px(0.030), px(0.5 + EYE_X - EYE_W * 1.20), px(EYE_Y) + px(0.004));
    ctx.stroke();
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, S, S);
    trimmings();
    for (const side of [-1, 1]) eye(side);
    for (const side of [-1, 1]) brow(side);
    mouth();
    spectacles();
    texture.needsUpdate = true;
    drawn = { ...state };
  }

  // Only repaint when it would actually look different.
  function commit() {
    if (!drawn) { draw(); return; }
    const moved =
      Math.abs(drawn.lookX - state.lookX) > 0.04 ||
      Math.abs(drawn.lookY - state.lookY) > 0.04 ||
      Math.abs(drawn.blink - state.blink) > 0.06 ||
      Math.abs(drawn.brow - state.brow) > 0.06 ||
      drawn.mouth !== state.mouth ||
      drawn.specs !== state.specs;
    if (moved) draw();
  }

  draw();

  return {
    texture,
    state,
    commit,
    redraw: draw,
  };
}

// A square patch wrapped onto the front of the skull, which is an ellipsoid. The
// UVs stay planar so the drawing lands undistorted, and the patch follows the
// skull exactly: bent to a plain sphere it dipped behind the forehead and the
// brows came out in pieces.
export function facePatch(span, [rx, ry, rz]) {
  const n = 28;
  const geo = new THREE.PlaneGeometry(span, span, n, n);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const left = 1 - (x / rx) ** 2 - (y / ry) ** 2;
    pos.setZ(i, rz * Math.sqrt(Math.max(left, 0.02)));
  }
  geo.computeVertexNormals();
  return geo;
}

// How far down from the crown the hair reaches, by angle round the head
// (0 is the front). A centre parting: highest in the middle, sweeping down to
// the temples and then all the way to the nape. The face is painted inside
// about 38 degrees either side, so the sweep happens outside that.
function hairline(a) {
  const d = Math.abs(a) * 180 / Math.PI;
  const sweep = 1.25 / (1 + Math.exp(-(d - 56) / 6.5));     // the drop at the temples, in one smooth curve
  return Math.min(2.35, 0.70 + 0.0095 * Math.min(d, 75) + sweep);
}

/** The hair on her head, as a surface that stops at the hairline. `grow` pushes the edge out, for the ink line. */
export function hairShell(rx, ry, rz, grow = 0) {
  const around = 180;
  const down = 22;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= around; i += 1) {
    const a = (i / around) * Math.PI * 2 - Math.PI;
    const reach = hairline(a) + grow;
    for (let j = 0; j <= down; j += 1) {
      const v = j / down;
      const th = v * reach;
      // a little lift either side of the parting, so it is not a swimming cap
      const part = Math.exp(-((a / 0.22) ** 2)) * Math.max(0, 1 - Math.abs(th - 0.35) * 1.4);
      const r = 1 - part * 0.03;
      pos.push(Math.sin(th) * Math.sin(a) * rx * r, Math.cos(th) * ry * r, Math.sin(th) * Math.cos(a) * rz * r);
      uv.push(i / around, 1 - v);
    }
  }
  const row = down + 1;
  for (let i = 0; i < around; i += 1) {
    for (let j = 0; j < down; j += 1) {
      const p = i * row + j;
      idx.push(p, p + 1, p + row, p + 1, p + row + 1, p + row);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function strands(g, w, h, n, dark, light) {
  for (let i = 0; i < n; i += 1) {
    const x = ((i + Math.sin(i * 12.9) * 0.45) / n) * w;
    g.strokeStyle = i % 3 ? dark : light;
    g.lineWidth = 1 + Math.abs(Math.sin(i * 7.3)) * 2;
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + 3, h * 0.3, x - 3, h * 0.65, x + Math.sin(i) * 4, h);
    g.stroke();
  }
}

// The crown: dark roots, a few strands, and the ring of light drawn hair always has.
export function hairStrands() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#2c1b13';
  g.fillRect(0, 0, c.width, c.height);
  strands(g, c.width, c.height, 120, 'rgba(18, 9, 5, 0.55)', 'rgba(104, 68, 42, 0.45)');
  for (let i = 0; i < 90; i += 1) {
    const x = (i / 90) * c.width;
    const tall = 14 + Math.abs(Math.sin(i * 2.7)) * 26;
    g.fillStyle = 'rgba(158, 108, 66, 0.42)';
    g.beginPath();
    g.ellipse(x, 104 + Math.sin(i * 1.3) * 6, 5.5, tall, 0, 0, Math.PI * 2);
    g.fill();
  }
  // the parting itself (the seam at the back of the texture is the back of her head)
  g.strokeStyle = 'rgba(222, 164, 120, 0.85)';
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(512, 30); g.lineTo(512, 256); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// The length: dark roots fading to caramel ends, with strands. Image top maps to
// v = 1, the top of each lock, so the dark end goes first.
export function hairOmbre(root = '#2a1a12', mid = '#6b4523', tip = '#b97f48') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, c.height);
  grd.addColorStop(0, root);
  grd.addColorStop(0.42, root);
  grd.addColorStop(0.72, mid);
  grd.addColorStop(1, tip);
  g.fillStyle = grd;
  g.fillRect(0, 0, c.width, c.height);
  strands(g, c.width, c.height, 44, 'rgba(20, 10, 5, 0.28)', 'rgba(230, 170, 110, 0.24)');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
