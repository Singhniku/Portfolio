/* Nikita in three dimensions.

   She was modelled in Blender from her portrait: the same outlines, wrapped in
   the same paint. The file holds shapes, bones and weights, squeezed with gzip,
   so the browser unpacks it itself and no model loader is needed.

   It comes in two: her, dressed for the desk, and then the other four outfits,
   which are fetched once she is on screen. */

import * as THREE from 'three';
import { makeFace } from './face.js';

const HERE = new URL('../assets/her/', import.meta.url);

async function unpack(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`model ${res.status}`);
  const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new Uint32Array(buf, 0, 1)[0];
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  const bytes = new Uint8Array(buf);
  let at = 4 + n;
  /* Values are stored column by column, as zigzagged steps from the one before. */
  const read = (rows, cols, bits, Out) => {
    const out = new Out(rows * cols);
    const count = rows * cols;
    const mask = bits > 8 ? 65535 : 255;
    for (let c = 0, k = 0; c < cols; c += 1) {
      let v = 0;
      for (let r = 0; r < rows; r += 1, k += 1) {
        const z = bytes[at + k] | (bits > 8 ? bytes[at + count + k] << 8 : 0);
        v = (v + (z & 1 ? -((z + 1) >> 1) : z >> 1)) & mask;
        out[r * cols + c] = v;
      }
    }
    at += count * (bits > 8 ? 2 : 1);
    return out;
  };
  for (const m of head.meshes) {
    const q = read(m.verts, 3, 16, Uint16Array);
    const pos = new Float32Array(q.length);
    for (let i = 0; i < q.length; i += 1) pos[i] = head.lo[i % 3] + (q[i] / 65535) * head.size;
    const o = read(m.verts, 2, 8, Uint8Array);
    const nor = new Float32Array(m.verts * 3);
    for (let i = 0; i < m.verts; i += 1) {
      let x = (o[i * 2] / 255) * 2 - 1, y = (o[i * 2 + 1] / 255) * 2 - 1;
      const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)];
      const l = Math.hypot(x, y, z) || 1;
      nor[i * 3] = x / l; nor[i * 3 + 1] = y / l; nor[i * 3 + 2] = z / l;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(read(m.verts, 2, 16, Uint16Array), 2, true));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(read(m.verts, 4, 8, Uint8Array), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(read(m.verts, 4, 8, Uint8Array), 4, true));
    g.setIndex(new THREE.BufferAttribute(read(m.tris, 3, 16, Uint16Array), 1));
    m.geometry = g;
  }
  return head;
}

/* Paint, not plaster: the portrait's colours exactly as drawn wherever she faces
   the light, and one soft step darker as a surface turns away. */
/* The hour of the day, laid over all of her paint (js/character.js sets it). */
export const TONE = { value: new THREE.Vector3(1, 1, 1) };
function paint(map, colour = 0xffffff, shade = [0.86, 0.76, 0.76], side = THREE.FrontSide) {
  const m = new THREE.MeshBasicMaterial({ map, color: colour, side });
  m.onBeforeCompile = (s) => {
    s.uniforms.uShade = { value: new THREE.Vector3(...shade) };
    s.uniforms.uTone = TONE;
    s.vertexShader = `varying vec3 vTurn;\n${s.vertexShader}`.replace('#include <project_vertex>', 'vTurn = transformedNormal;\n#include <project_vertex>');
    s.fragmentShader = `varying vec3 vTurn;\nuniform vec3 uShade;\nuniform vec3 uTone;\n${s.fragmentShader}`.replace('#include <map_fragment>', `#include <map_fragment>
      float turn = dot(normalize(vTurn), normalize(vec3(0.34, 0.42, 0.84)));
      // a broad soft shadow, a smaller deeper one inside it, and light along the edge
      diffuseColor.rgb *= mix(uShade, vec3(1.0), smoothstep(-0.25, 0.42, turn)) * mix(vec3(0.95, 0.93, 0.93), vec3(1.0), smoothstep(-0.55, -0.2, turn));
      float rim = pow(1.0 - clamp(normalize(vTurn).z, 0.0, 1.0), 3.0) * smoothstep(-0.1, 0.6, normalize(vTurn).x * 0.5 + normalize(vTurn).y * 0.6 + 0.2);
      diffuseColor.rgb *= uTone;
      diffuseColor.rgb += (1.0 - diffuseColor.rgb) * rim * 0.32;`);
  };
  return m;
}
/* A pencil line round every shape: the same shape a hair bigger, seen from inside. */
const inks = new Map();
function ink(colour) {
  if (inks.has(colour)) return inks.get(colour);
  const m = new THREE.MeshBasicMaterial({ color: colour, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uLine = LINE;
    s.vertexShader = `uniform float uLine;\n${s.vertexShader}`.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * uLine;')
      .replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z += 0.00014 * gl_Position.w;');      // a breath behind, so it never freckles thin strands
  };
  inks.set(colour, m);
  return m;
}
export const LINE = { value: 0.006 };

/* How far each cloth darkens as it turns from the light. */
const SHADE = { hair: [0.74, 0.68, 0.7], blouse: [0.7, 0.68, 0.76], skin: [0.92, 0.79, 0.74], face: [0.93, 0.82, 0.77] };
const CLOTH = [0.84, 0.78, 0.74];
const PAINT = ['hair', 'skin', 'blouse', 'wide'];
const PAINT_LATER = ['sweater', 'tee', 'kurti', 'henley', 'jeans', 'jogger', 'skirt'];

export async function loadNikita() {
  const tex = async (name) => {
    const t = await new THREE.TextureLoader().loadAsync(new URL(`${name}.webp`, HERE).href);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const [file, face, ...cloth] = await Promise.all([
    unpack(new URL('her.bin', HERE)), makeFace(new URL('face.webp', HERE).href), ...PAINT.map(tex),
  ]);
  const maps = { face: face.texture, ...Object.fromEntries(PAINT.map((n, i) => [n, cloth[i]])) };

  const bones = file.bones.map(([name]) => { const b = new THREE.Bone(); b.name = name; b.target = new THREE.Euler(); return b; });
  file.bones.forEach(([, parent, p], i) => {
    const q = parent < 0 ? [0, 0, 0] : file.bones[parent][2];
    bones[i].position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    bones[i].home = bones[i].position.clone();
    if (parent >= 0) bones[parent].add(bones[i]);
  });
  bones[0].updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  const group = new THREE.Group();
  group.add(bones[0]);

  const parts = {};
  function sew(meshes) {
    for (const m of meshes) {
      const flat = m.tex.startsWith('#');
      const mat = paint(flat ? null : maps[m.tex], flat ? m.tex : 0xffffff, SHADE[m.tex] || CLOTH, m.tex === 'hair' ? THREE.DoubleSide : THREE.FrontSide);
      const mesh = new THREE.SkinnedMesh(m.geometry, mat);
      mesh.bind(skeleton, new THREE.Matrix4());
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      if (m.ink) {
        const line = new THREE.SkinnedMesh(m.geometry, ink(m.ink));
        line.bind(skeleton, new THREE.Matrix4());
        line.frustumCulled = false;
        mesh.add(line);
      }
      group.add(mesh);
      parts[m.name] = mesh;
    }
  }
  sew(file.meshes);
  async function wardrobe() {
    const [more, ...cloth2] = await Promise.all([unpack(new URL('wardrobe.bin', HERE)), ...PAINT_LATER.map(tex)]);
    PAINT_LATER.forEach((n, i) => { maps[n] = cloth2[i]; });
    sew(more.meshes);
  }
  const bone = Object.fromEntries(bones.map((b) => [b.name, b]));
  return { group, bone, parts, face, wardrobe, rest: Object.fromEntries(file.bones.map(([n, , p]) => [n, p])) };
}
