/* A 3D board that is wide on a laptop and follows the action on a phone. */
import { space, THREE } from '../kit/space.js';
import { group } from '../kit/toy.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/** `full` is the width of the whole scene, `wide` the part that must fit on the narrowest screen. */
export function stage(root, { full, wide, look = [0, 1, 0], ...rest }) {
  const S = space(root, { wide, look, ...rest }); const world = group(S.scene); const aim = new THREE.Vector3(...look);
  let want = 0; let x = 0; const ticks = [];
  const follow = (dt) => {
    const seen = 2 * S.camera.position.distanceTo(aim) * Math.tan((S.camera.fov * Math.PI) / 360) * S.camera.aspect; const room = Math.max(0, (full - seen) / 2);
    x += (clamp(want, -room, room) - x) * (dt ? Math.min(1, dt * 3.2) : 1); world.position.x = -x;
  };
  /* a label belongs to its thing, so it leaves the board together with it */
  const tags = []; const at = new THREE.Vector3();
  const label = (obj, text, o = {}) => { const l = S.label(obj, text, o); const tag = { obj, l, on: true }; tags.push(tag); return { ...l, show: (on) => { tag.on = on; } }; };
  const near = () => { S.camera.updateMatrixWorld(); world.updateMatrixWorld(); for (const g of tags) { g.obj.getWorldPosition(at).project(S.camera); g.l.show(g.on && Math.abs(at.x) < 0.94); } };
  const all = (dt, t) => { follow(dt); for (const f of ticks) f(dt, t); near(); };
  S.tick(all);
  return { S, world, label, focus: (v) => { want = v; }, tick: (f) => ticks.push(f), refresh: () => { all(0, 0); S.draw(); } };
}
