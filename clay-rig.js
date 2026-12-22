// The clay octopus material and geometry. One draw call per octopus: skin, suckers, face and
// accessories share a mesh, and the arms bend in the vertex shader, so phones only upload a few numbers.
import * as THREE from 'three';
import {Fn, attribute, cos, float, floor, fract, max, mix, normalLocal, normalView, positionLocal, positionViewDirection, select, sin, smoothstep, step, texture, uniform, uv, varying, vec3, vec4, bumpMap} from 'three/tsl';
import {clayTexture, clayAlbedo} from './clay-texture.js';

export const PATTERNS = ['plain', 'spots', 'stripes', 'freckles', 'dipped'];
// What each vertex belongs to; the shader moves each part differently.
const PART = {body: 0, arm: 1, eye: 2, lid: 3, mouth: 4, still: 5};
export const FACE = new THREE.Vector3(0, 1.315, 0.55);
const MOUTH = new THREE.Vector3(0, 0.985, 0.385);
const EYE_SIDE = 0.245;

// ---------- per-octopus state, read by the shared material ----------
export function clayState(color, cup) {
  return {
    skin: new THREE.Color(color),
    cup: new THREE.Color(cup),
    ink: new THREE.Color(0xffffff),
    pattern: 0,
    motion: new THREE.Vector4(0, 0, 0, 0), // time, phase, activity, sway
    look: new THREE.Vector4(0, 0, 0, 0), // yaw, pitch, lid 0 open..1 closed, mouth 0 shut..1 open
    press: new THREE.Vector4(0, 0, 0, 0), // local point, amount: a finger pinching the clay
    lean: new THREE.Vector4(0, 0, 1, 0), // local direction, amount: another object pressing in
    glow: 0,
  };
}
const read = (value, key) => uniform(value).onObjectUpdate(({object}) => (object.userData.clay || blank)[key]);
const blank = clayState(0xffffff, 0xffffff);
const skinColor = read(new THREE.Color(), 'skin');
const cupColor = read(new THREE.Color(), 'cup');
const inkColor = read(new THREE.Color(), 'ink');
const patternId = read(0, 'pattern');
const motion = read(new THREE.Vector4(), 'motion');
const look = read(new THREE.Vector4(), 'look');
const press = read(new THREE.Vector4(), 'press');
const lean = read(new THREE.Vector4(), 'lean');
const glow = read(0, 'glow');

const tint = attribute('tint', 'vec4'); // rgb and how much of it is painted rather than skin
const surface = attribute('surface', 'vec4'); // roughness, metalness, cup, shade
const rig = attribute('rig', 'vec4'); // part, arm number or eye side, lift, unused

// ---------- movement ----------
// The same wave is written twice: here for the skin, and in bendPoint() for tools held on the CPU.
const armBend = Fn(([p, arm, lift]) => {
  const time = motion.x;
  const phase = motion.y.add(arm.mul(0.8));
  const r = p.xz.length();
  const w = r.mul(r).div(2.4).min(1).mul(motion.z.add(1).saturate()); // activity -1 holds the arms still
  const amplitude = motion.z.mul(0.13).add(0.16);
  const speed = arm.mod(3).mul(0.19).add(1.45);
  const gesture = max(0, sin(time.mul(0.43).add(phase.mul(1.7)))).pow(3);
  const stroke = sin(time.mul(2.1).add(phase).sub(arm.mul(0.7)));
  const twist = sin(time.mul(speed).add(phase)).mul(0.17).add(gesture.mul(sin(time.mul(2.6).add(phase))).mul(0.24));
  const sway = sin(time.mul(1.25).add(phase)).mul(motion.w);
  const angle = twist.mul(w).sub(sway);
  const spread = stroke.mul(0.085).add(sin(time.mul(0.73).add(phase)).mul(0.045)).mul(w).add(1);
  const c = cos(angle), s = sin(angle);
  const y = p.y.add(sin(time.mul(speed).sub(r.mul(3.3)).add(phase)).mul(amplitude).add(gesture.mul(lift)).mul(w));
  return vec3(p.x.mul(c).sub(p.z.mul(s)).mul(spread), y, p.x.mul(s).add(p.z.mul(c)).mul(spread));
});
const turn = Fn(([p, yaw, pitch]) => {
  const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch);
  const q = vec3(p.x, p.y.mul(cp).sub(p.z.mul(sp)), p.y.mul(sp).add(p.z.mul(cp)));
  return vec3(q.x.mul(cy).add(q.z.mul(sy)), q.y, q.z.mul(cy).sub(q.x.mul(sy)));
});
// Eyes are flattened balls, so they turn as spheres and are squashed afterwards.
const FLAT = 0.66;
const LID_OPEN = -1.3, LID_SHUT = 1.02;
// Built fresh wherever it is used: a node shared between shader functions is only computed in the first one.
const lidAngle = () => mix(float(LID_OPEN), float(LID_SHUT), look.z);
const turnFlat = (p, yaw, pitch) => turn(p.div(vec3(1, 1, FLAT)), yaw, pitch).mul(vec3(1, 1, FLAT));
const faceCentre = vec3(FACE.x, FACE.y, FACE.z);
const partIs = id => rig.x.sub(id).abs().lessThan(0.5);

// Moves a point of any part. Normals reuse it for the arms, where the bend is strong enough to matter.
const place = Fn(([p]) => {
  const out = p.toVar();
  const eye = faceCentre.add(vec3(rig.y.mul(EYE_SIDE), 0, 0.125));
  out.assign(select(partIs(PART.arm), armBend(p, rig.y, rig.z), out));
  out.assign(select(partIs(PART.eye), turnFlat(p.sub(eye), look.x, look.y).add(eye), out));
  out.assign(select(partIs(PART.lid), turnFlat(p.sub(eye), float(0), lidAngle()).add(eye), out));
  const mouth = vec3(MOUTH.x, MOUTH.y, MOUTH.z);
  out.assign(select(partIs(PART.mouth), p.sub(mouth).mul(vec3(look.w.mul(0.35).add(0.65), look.w, 1)).add(mouth), out));
  // Soft contact: the clay leans away from whatever is touching it, and bulges around a pinch.
  const facing = p.normalize().dot(lean.xyz).max(0).pow(5).mul(lean.w).mul(0.22);
  const near = out.sub(press.xyz);
  const pinch = near.dot(near).div(-0.22).exp().mul(press.w);
  return out.sub(lean.xyz.mul(facing)).add(vec3(near.x.mul(-0.42), 0.34, near.z.mul(-0.42)).mul(pinch));
});

const deform = Fn(() => {
  const p = positionLocal.toVar(), n = normalLocal.toVar();
  const moved = place(p);
  const isArm = partIs(PART.arm);
  const side = n.cross(select(n.y.abs().greaterThan(0.9), vec3(1, 0, 0), vec3(0, 1, 0))).normalize();
  const other = n.cross(side);
  const bent = place(p.add(side.mul(0.02))).sub(moved).cross(place(p.add(other.mul(0.02))).sub(moved)).normalize();
  const turned = select(partIs(PART.eye), turn(n, look.x, look.y), select(partIs(PART.lid), turn(n, float(0), lidAngle()), n));
  normalLocal.assign(select(isArm, bent, turned));
  positionLocal.assign(moved);
}, 'void');

// ---------- surface ----------
const restPosition = varying(attribute('position', 'vec3'));
const patternMask = Fn(() => {
  const p = restPosition;
  // One jittered dot per cell; radii stay inside the cell so neighbours never need checking.
  const dots = Fn(([scale, size]) => {
    const cell = floor(p.mul(scale)), local = fract(p.mul(scale)).sub(0.5);
    const seed = fract(sin(cell.dot(vec3(127.1, 311.7, 74.7))).mul(43758.5453));
    const offset = vec3(seed.sub(0.5), fract(seed.mul(7.3)).sub(0.5), fract(seed.mul(13.7)).sub(0.5)).mul(0.4);
    return smoothstep(size, size.mul(0.8), local.sub(offset).length()).mul(step(0.22, seed));
  });
  const spots = dots(vec3(3.1), float(0.34)), freckles = dots(vec3(8.5), float(0.24));
  const stripes = smoothstep(0.1, 0.35, sin(p.y.mul(17).add(sin(p.x.mul(4).add(p.z.mul(3))).mul(0.9))));
  const dipped = smoothstep(1.62, 1.72, p.y.add(sin(p.x.mul(9)).mul(0.05)).add(sin(p.z.mul(8)).mul(0.05)));
  return select(patternId.equal(1), spots, select(patternId.equal(2), stripes, select(patternId.equal(3), freckles, select(patternId.equal(4), dipped, float(0)))));
});

class ClayMaterial extends THREE.MeshStandardNodeMaterial {
  setupPosition(builder) {
    deform();
    return super.setupPosition(builder);
  }
}
let shared = null;
export function clayMaterial() {
  if (shared) return shared;
  const height = clayTexture(1), albedo = clayAlbedo(height);
  shared = new ClayMaterial({side: THREE.FrontSide});
  shared.name = 'clay octopus';
  shared.castShadowPositionNode = place(positionLocal);
  const painted = varying(tint), finish = varying(surface);
  const skin = mix(skinColor, inkColor, patternMask()).mul(texture(albedo, uv()).rgb);
  const base = mix(mix(skin, cupColor, finish.z), painted.rgb, painted.a);
  shared.colorNode = vec4(base.mul(finish.w), 1);
  shared.roughnessNode = finish.x;
  shared.metalnessNode = finish.y;
  // Painted parts (eyes, glasses) are smooth, so the thumbprint relief fades out there.
  shared.normalNode = bumpMap(texture(height, uv()), painted.a.oneMinus().mul(0.11));
  // A light rim keeps every silhouette readable against deep water, like light passing through soft clay.
  const rim = positionViewDirection.dot(normalView).saturate().oneMinus().pow(3);
  shared.emissiveNode = base.mul(rim.mul(0.38).add(glow.mul(rim.add(0.12))));
  return shared;
}

// CPU twin of armBend(), used only for the few arms that hold a tool.
export function bendPoint(point, arm, lift, state, out) {
  const [time, basePhase, activity, swayAmount] = state.motion.toArray(scratch);
  const phase = basePhase + arm * 0.8, r = Math.hypot(point.x, point.z), w = Math.min(1, r * r / 2.4) * Math.min(1, Math.max(0, activity + 1));
  const speed = 1.45 + (arm % 3) * 0.19;
  const gesture = Math.max(0, Math.sin(time * 0.43 + phase * 1.7)) ** 3;
  const twist = Math.sin(time * speed + phase) * 0.17 + gesture * Math.sin(time * 2.6 + phase) * 0.24;
  const angle = twist * w - Math.sin(time * 1.25 + phase) * swayAmount;
  const spread = 1 + (0.085 * Math.sin(time * 2.1 + phase - arm * 0.7) + Math.sin(time * 0.73 + phase) * 0.045) * w;
  const c = Math.cos(angle), s = Math.sin(angle);
  return out.set(
    (point.x * c - point.z * s) * spread,
    point.y + (Math.sin(time * speed - r * 3.3 + phase) * (0.16 + activity * 0.13) + gesture * lift) * w,
    (point.x * s + point.z * c) * spread,
  );
}
const scratch = [];

// ---------- geometry ----------
const PAINT = {
  cream: [0xffecc8, 0.5, 0], ink: [0x182224, 0.2, 0], glint: [0xffffff, 0.3, 0], frame: [0x2a211d, 0.45, 0.1],
  brass: [0xd9b579, 0.3, 0.7], felt: [0x1f2c3a, 0.9, 0], tassel: [0xf0b449, 0.7, 0], straw: [0xe8c98a, 0.9, 0],
  ribbon: [0xd2574f, 0.8, 0], white: [0xf6f3e8, 0.85, 0], berry: [0xb63f54, 0.85, 0], leaf: [0x3f8f5c, 0.85, 0], petal: [0xf7b6c5, 0.85, 0], mouth: [0x5a2130, 0.6, 0],
};
const paintColor = new THREE.Color();

// Collects parts with matching attributes and merges them into one geometry.
export class ClayBuilder {
  constructor() { this.position = []; this.normal = []; this.uv = []; this.tint = []; this.surface = []; this.rig = []; this.index = []; }

  add(geometry, {part = PART.still, side = 0, lift = 0, paint = null, cup = 0, matrix = null, shade = null, uvScale = [1, 1]} = {}) {
    const base = this.position.length / 3, p = geometry.attributes.position, n = geometry.attributes.normal, t = geometry.attributes.uv;
    const point = new THREE.Vector3(), normal = new THREE.Vector3(), turnBy = matrix && new THREE.Matrix3().getNormalMatrix(matrix);
    const [hex, rough, metal] = paint ? PAINT[paint] || paint : [0xffffff, 0.83, 0];
    paintColor.set(hex);
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i); normal.fromBufferAttribute(n, i);
      if (matrix) { point.applyMatrix4(matrix); normal.applyMatrix3(turnBy).normalize(); }
      this.position.push(point.x, point.y, point.z); this.normal.push(normal.x, normal.y, normal.z);
      this.uv.push((t ? t.getX(i) : 0) * uvScale[0], (t ? t.getY(i) : 0) * uvScale[1]);
      this.tint.push(paintColor.r, paintColor.g, paintColor.b, paint ? 1 : 0);
      this.surface.push(cup ? 0.7 : rough, metal, cup, shade ? shade(point) : 1);
      this.rig.push(part, side, lift, 0);
    }
    if (geometry.index) for (const i of geometry.index.array) this.index.push(base + i);
    else for (let i = 0; i < p.count; i++) this.index.push(base + i);
    return this;
  }

  build() {
    const g = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['tint', 4], ['surface', 4], ['rig', 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(this[name], size));
    g.setIndex(this.index);
    return g;
  }
}

const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

// Keep every second ring and column of a sculpted grid: saved shapes stay exact, just lighter to draw.
export function thinGrid(geometry, rows, columns, stepRow, stepColumn) {
  const pick = [], index = [];
  const keepRows = [], keepColumns = [];
  for (let r = 0; r < rows; r += stepRow) keepRows.push(r);
  for (let c = 0; c < columns; c += stepColumn) keepColumns.push(c);
  for (const r of keepRows) for (const c of keepColumns) pick.push([r, c]);
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const source = geometry.attributes[name], data = [];
    for (const [r, c] of pick) for (let k = 0; k < source.itemSize; k++) data.push(source.array[(r * columns + c) * source.itemSize + k]);
    out.setAttribute(name, new THREE.Float32BufferAttribute(data, source.itemSize));
  }
  const width = keepColumns.length;
  for (let r = 0; r < keepRows.length - 1; r++) for (let c = 0; c < width - 1; c++) { const a = r * width + c, b = a + width; index.push(a, b, a + 1, b, b + 1, a + 1); }
  out.setIndex(index);
  return out;
}

// A shallow bowl: a raised rim around a darker dimple reads as a sucker at any distance.
function suckerCup(sides) {
  const p = [], n = [], index = [], rings = [[1, 0, 1], [0.86, 0.34, 0.55], [0.42, 0.08, -0.5]];
  for (const [radius, height, out] of rings) for (let i = 0; i <= sides; i++) { const a = i / sides * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); p.push(x * radius, y * radius, height); const l = Math.hypot(out, 0.8); n.push(x * out / l, y * out / l, 0.8 / l); }
  for (let r = 0; r < 2; r++) for (let i = 0; i < sides; i++) { const a = r * (sides + 1) + i, b = a + sides + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const last = 2 * (sides + 1); for (let i = 1; i < sides - 1; i++) index.push(last, last + i, last + i + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(index); return g;
}

export const EXPRESSIONS = {
  curious: {brow: [0.04, 0.15], tilt: [-0.06, 0.24], smile: 0.8, lid: 0.04},
  happy: {brow: [0.1, 0.1], tilt: [0.16, -0.16], smile: 1.2, lid: 0.02},
  focused: {brow: [0.03, 0.03], tilt: [-0.3, 0.3], smile: 0.5, lid: 0.22},
  thoughtful: {brow: [0.02, 0.13], tilt: [-0.28, 0.12], smile: 0.6, lid: 0.26},
  surprised: {brow: [0.2, 0.2], tilt: [0.05, -0.05], smile: 0.55, lid: 0},
  sleepy: {brow: [0.06, 0.06], tilt: [0.22, -0.22], smile: 0.7, lid: 0.5},
};
export const EYEWEAR = ['none', 'round', 'square', 'monocle', 'goggles'];
export const HATS = ['none', 'graduate', 'beret', 'sailor', 'straw', 'flower', 'crown', 'party'];

const wire = (points, radius, sides = 6, segments = 14) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), segments, radius, sides, false);

// Eyes, lids, brows and mouth, plus glasses. Everything is placed around the FACE point.
export function addFace(b, look3d, fine = false) {
  const [w, h] = fine ? [28, 20] : [14, 10], rings = fine ? 32 : 18;
  const ball = new THREE.SphereGeometry(1, w, h), small = new THREE.SphereGeometry(1, fine ? 12 : 9, fine ? 9 : 6);
  const mood = EXPRESSIONS[look3d.expression] || EXPRESSIONS.curious;
  const {x, y, z} = FACE;
  for (const [i, side] of [-1, 1].entries()) {
    const ex = x + side * EYE_SIDE;
    b.add(ball, {matrix: at(ex, y, z + 0.04, 0.245, 0.245, 0.135)});
    b.add(ball, {part: PART.eye, side, paint: 'cream', matrix: at(ex, y, z + 0.125, 0.205, 0.205, 0.205 * FLAT)});
    b.add(small, {part: PART.eye, side, paint: 'ink', matrix: at(ex - side * 0.012, y - 0.009, z + 0.225, 0.115, 0.115, 0.046)});
    b.add(small, {part: PART.eye, side, paint: 'glint', matrix: at(ex - 0.035, y + 0.04, z + 0.264, 0.027, 0.027, 0.014)});
    b.add(new THREE.SphereGeometry(1, w, 7, 0, Math.PI * 2, 0, Math.PI * 0.5), {part: PART.lid, side, matrix: at(ex, y, z + 0.125, 0.24, 0.24, 0.24 * FLAT)});
    // Brows are rolled clay in the skin colour, as on the hand-made figures.
    const lift = mood.brow[i], tilt = mood.tilt[i];
    b.add(new THREE.CapsuleGeometry(0.052, 0.22, fine ? 4 : 2, fine ? 10 : 6), {matrix: at(ex + side * 0.01, y + 0.275 + lift, z + 0.19, 1, 1, 1, 0, side * 0.36, Math.PI / 2 + tilt), shade: () => 0.84});
  }
  const curve = mood.smile * 0.05, my = MOUTH.y, mz = MOUTH.z;
  b.add(wire([[-0.15, my + 0.012 + curve, mz - 0.055], [-0.06, my - curve * 0.35, mz], [0.06, my - curve * 0.35, mz], [0.15, my + 0.012 + curve, mz - 0.055]], 0.015), {paint: 'mouth'});
  b.add(small, {part: PART.mouth, paint: 'mouth', matrix: at(0, my - 0.005, mz - 0.02, 0.095, 0.07, 0.05)});
  addEyewear(b, look3d.eyewear, rings);
}

function addEyewear(b, kind, rings) {
  if (!kind || kind === 'none') return;
  const {y, z} = FACE, front = z + 0.27, add = (g, m, paint = 'frame') => b.add(g, {paint, matrix: m});
  if (kind === 'monocle') {
    add(new THREE.TorusGeometry(0.235, 0.022, 6, rings), at(EYE_SIDE, y, front), 'brass');
    b.add(wire([[EYE_SIDE + 0.2, y - 0.12, front], [EYE_SIDE + 0.3, y - 0.4, front - 0.1], [EYE_SIDE + 0.22, y - 0.62, front - 0.2]], 0.009), {paint: 'brass'});
    return;
  }
  const square = kind === 'square', thick = kind === 'goggles' ? 0.05 : 0.024;
  for (const side of [-1, 1]) add(new THREE.TorusGeometry(0.236, thick, 6, square ? 4 : rings), at(side * EYE_SIDE, y, front, square ? 1.12 : 1, square ? 1 : 1, 1, 0, 0, square ? Math.PI / 4 : 0), kind === 'goggles' ? 'brass' : 'frame');
  b.add(wire([[-0.05, y + 0.07, front + 0.01], [0, y + 0.1, front + 0.025], [0.05, y + 0.07, front + 0.01]], thick * 0.9), {paint: kind === 'goggles' ? 'brass' : 'frame'});
  for (const side of [-1, 1]) b.add(wire([[side * 0.47, y + 0.03, front], [side * 0.56, y + 0.05, front - 0.2], [side * 0.5, y + 0.02, front - 0.5]], thick * 0.8), {paint: kind === 'goggles' ? 'felt' : 'frame'});
}

// Hats sit on the crown of the sculpted head, wherever sculpting has moved it.
export function addHat(b, kind, crown) {
  if (!kind || kind === 'none') return;
  const on = (g, paint, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => b.add(g, {paint, matrix: at(crown.x, crown.y - 0.04, crown.z, 1, 1, 1, -0.05, 0, 0.1).multiply(at(x, y, z, sx, sy, sz, rx, ry, rz))});
  const cylinder = (top, bottom, height, sides = 28) => new THREE.CylinderGeometry(top, bottom, height, sides);
  if (kind === 'graduate') {
    on(cylinder(0.36, 0.42, 0.2), 'felt', 0, 0.02, 0);
    on(new THREE.BoxGeometry(1.02, 0.045, 1.02), 'felt', 0, 0.14, 0, 1, 1, 1, 0, Math.PI / 4);
    on(new THREE.SphereGeometry(0.035, 10, 8), 'tassel', 0, 0.18, 0);
    on(wire([[0, 0.17, 0], [0.3, 0.18, 0.2], [0.5, 0.1, 0.32], [0.52, -0.16, 0.33]], 0.014), 'tassel', 0, 0, 0);
    on(cylinder(0.03, 0.05, 0.15, 10), 'tassel', 0.52, -0.22, 0.33);
  } else if (kind === 'beret') {
    on(new THREE.SphereGeometry(1, 28, 16), 'berry', 0.1, 0.05, -0.02, 0.52, 0.16, 0.5, 0, 0, -0.14);
    on(new THREE.TorusGeometry(0.36, 0.045, 8, 32), 'berry', 0, -0.05, 0, 1, 1, 1, Math.PI / 2);
    on(cylinder(0.018, 0.028, 0.12, 8), 'berry', 0.12, 0.23, -0.02);
  } else if (kind === 'sailor') {
    on(cylinder(0.32, 0.36, 0.2), 'white', 0, 0.07, 0);
    on(new THREE.TorusGeometry(0.39, 0.085, 10, 32), 'white', 0, 0, 0, 1, 1, 1.25, Math.PI / 2);
    on(new THREE.TorusGeometry(0.365, 0.026, 8, 32), 'felt', 0, 0.12, 0, 1, 1, 1, Math.PI / 2);
  } else if (kind === 'straw') {
    on(cylinder(0.72, 0.76, 0.045, 36), 'straw', 0, -0.03, 0);
    on(new THREE.SphereGeometry(0.4, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), 'straw', 0, -0.02, 0, 1, 0.8, 1);
    on(new THREE.TorusGeometry(0.4, 0.045, 8, 36), 'ribbon', 0, 0.03, 0, 1, 1, 1, Math.PI / 2);
  } else if (kind === 'flower') {
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; on(new THREE.SphereGeometry(0.11, 14, 10), 'petal', 0.2 + Math.cos(a) * 0.13, 0.06 + Math.sin(a) * 0.05, 0.22 + Math.sin(a) * 0.12, 1, 0.6, 1); }
    on(new THREE.SphereGeometry(0.075, 14, 10), 'tassel', 0.2, 0.12, 0.24);
    on(new THREE.SphereGeometry(0.14, 12, 8), 'leaf', 0.02, 0.0, 0.2, 1, 0.25, 0.5, 0, 0.6, 0.2);
  } else if (kind === 'crown') {
    on(new THREE.CylinderGeometry(0.4, 0.36, 0.17, 32), 'brass', 0, 0.02, 0);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; on(new THREE.ConeGeometry(0.075, 0.2, 8), 'brass', Math.cos(a) * 0.37, 0.19, Math.sin(a) * 0.37); on(new THREE.SphereGeometry(0.032, 8, 6), 'ribbon', Math.cos(a) * 0.37, 0.3, Math.sin(a) * 0.37); }
  } else if (kind === 'party') {
    on(new THREE.ConeGeometry(0.33, 0.68, 28), 'ribbon', 0, 0.28, 0);
    on(new THREE.SphereGeometry(0.075, 12, 9), 'white', 0, 0.64, 0);
    for (let i = 0; i < 3; i++) on(new THREE.TorusGeometry(0.29 - i * 0.085, 0.018, 6, 28), 'white', 0, 0.04 + i * 0.18, 0, 1, 1, 1, Math.PI / 2);
  }
}

// Raised thumb-dots on the crown, copied from the concept figures. `surfaceAt` samples the sculpted head.
export function addCrownDots(b, surfaceAt) {
  const dot = new THREE.SphereGeometry(1, 10, 7), z = new THREE.Vector3(0, 0, 1);
  for (const [u, v, size] of [[0.1, 0.83, 0.075], [0.145, 0.79, 0.058], [0.1, 0.755, 0.05], [0.165, 0.85, 0.045], [0.135, 0.72, 0.036]]) {
    const {point, normal} = surfaceAt(u, v);
    b.add(dot, {matrix: new THREE.Matrix4().compose(point, new THREE.Quaternion().setFromUnitVectors(z, normal), new THREE.Vector3(size, size, size * 0.45))});
  }
}
export {PART, suckerCup};
