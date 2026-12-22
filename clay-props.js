// The things octopi carry, modelled as chunky hand-made clay. Every prop is built around its grip: the
// origin sits in the middle of the curled arm, handles pass up through the curl and the business end
// stands clear above it, facing the front.
import * as THREE from 'three';

// type: [what it is, what it is for]
export const PROPS = {
  lens: ['Magnifying glass', 'Inspect evidence'],
  scroll: ['Treasure map', 'Chart the route'],
  compass: ['Compass', 'Keep direction'],
  book: ['Open book', 'Read sources'],
  quill: ['Quill pen', 'Write it down'],
  check: ['Clipboard', 'Review findings'],
  stamp: ['Approval stamp', 'Approve the final'],
  sample: ['Science flask', 'Examine a sample'],
  globe: ['Globe', 'Explore context'],
  database: ['Archive chest', 'Keep the archive'],
  tablet: ['Tablet', 'Compare data'],
  pencil: ['Pencil', 'Sketch ideas'],
  lantern: ['Lantern', 'Light dark corners'],
  spyglass: ['Spyglass', 'Look further ahead'],
  hourglass: ['Hourglass', 'Mind the time'],
  net: ['Catching net', 'Catch new sources'],
  bulb: ['Light bulb', 'Spark an idea'],
  chart: ['Chart sign', 'Show the numbers'],
  mug: ['Warm mug', 'Take a thinking break'],
  conch: ['Conch horn', 'Speak up clearly'],
  puzzle: ['Puzzle piece', 'Fit the pieces'],
  key: ['Old key', 'Unlock the question'],
};

const BRASS = 0xd9b579, NAVY = 0x1d3b52, WOOD = 0xa9713f, PAPER = 0xf4ead0, INK = 0x2b4b60, CORAL = 0xe4694f, TEAL = 0x36aab0, SUN = 0xf5c451, LEAF = 0x6fae5e, PLUM = 0x8a5bb8, CREAM = 0xfff6df;
const {PI} = Math;

export function clayProp(type) {
  const group = new THREE.Group(), materials = new Map();
  const paint = (color, rough = 0.62, metal = 0) => {
    const key = `${color}${rough}${metal}`;
    if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({color, roughness: rough, metalness: metal}));
    return materials.get(key);
  };
  const brass = () => paint(BRASS, 0.3, 0.7), glass = new THREE.MeshStandardMaterial({color: 0xbdeff6, transparent: true});
  const put = (geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geometry, typeof material === 'number' ? paint(material) : material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    group.add(mesh);
    return mesh;
  };
  const ball = (r, material, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = put(new THREE.SphereGeometry(r, 14, 10), material, x, y, z); m.scale.set(sx, sy, sz); return m; };
  const rod = (r, length, material, x, y, z, rx, ry, rz, r2 = r) => put(new THREE.CylinderGeometry(r2, r, length, 14), material, x, y, z, rx, ry, rz);
  const ring = (r, thick, material, x, y, z, rx, ry, rz) => put(new THREE.TorusGeometry(r, thick, 8, 26), material, x, y, z, rx, ry, rz);
  const spin = (profile, material, x, y, z, rx, ry, rz) => put(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), 22), material, x, y, z, rx, ry, rz);
  // A pillow-edged slab: the clay version of a box.
  const outline = (w, h, r) => {
    const s = new THREE.Shape(), x = w / 2, y = h / 2;
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
    return s;
  };
  const cut = (shape, depth, material, x, y, z, rx, ry, rz, bevel = 0.018) => {
    const g = new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6});
    g.translate(0, 0, -depth / 2);
    return put(g, material, x, y, z, rx, ry, rz);
  };
  const slab = (w, h, d, material, x, y, z, rx, ry, rz) => { const b = Math.min(0.018, d / 3); return cut(outline(w - b * 2, h - b * 2, Math.min(w, h) * 0.14), d - b * 2, material, x, y, z, rx, ry, rz, b); };
  const line = (w, material, x, y, z, rz = 0) => put(new THREE.CapsuleGeometry(0.011, w, 2, 6), material, x, y, z, 0, 0, PI / 2 + rz);
  const tube = (points, r, material, segments = 18) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), segments, r, 7), material);

  const make = {
    lens() {
      rod(0.055, 0.46, NAVY, 0, 0.08, 0); ball(0.062, brass(), 0, -0.16, 0); rod(0.066, 0.07, brass(), 0, 0.33, 0);
      ring(0.29, 0.05, brass(), 0, 0.68, 0); ring(0.245, 0.018, NAVY, 0, 0.68, 0.03);
      ball(0.25, glass, 0, 0.68, 0, 1, 1, 0.16); group.rotation.z = -0.2;
    },
    scroll() {
      const map = new THREE.BoxGeometry(0.6, 0.5, 0.022, 14, 1, 1), p = map.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.cos(p.getX(i) * 5.2) * 0.05);
      map.computeVertexNormals();
      put(map, PAPER, 0, 0.56, 0);
      for (const s of [-1, 1]) { rod(0.05, 0.58, PAPER, s * 0.31, 0.56, 0.01); for (const e of [-1, 1]) ball(0.042, CORAL, s * 0.31, 0.56 + e * 0.31, 0.01); }
      const at = x => 0.013 + Math.cos(x * 5.2) * 0.05;
      [[-0.2, 0.42], [-0.13, 0.5], [-0.05, 0.53], [0.02, 0.5], [0.08, 0.55]].forEach(([x, y]) => ball(0.016, INK, x, y, at(x), 1, 1, 0.6));
      for (const r of [-0.8, 0.8]) line(0.085, CORAL, 0.16, 0.65, at(0.16) + 0.008, r);
      ball(0.055, TEAL, -0.15, 0.68, at(-0.15), 1, 0.7, 0.3); ball(0.04, LEAF, 0.14, 0.43, at(0.14), 1.3, 0.7, 0.3);
      group.rotation.set(-0.1, 0, -0.08);
    },
    compass() {
      rod(0.25, 0.1, brass(), 0, 0.5, 0, PI / 2); rod(0.2, 0.02, CREAM, 0, 0.5, 0.052, PI / 2); ring(0.215, 0.026, brass(), 0, 0.5, 0.055);
      const needle = r => put(new THREE.ConeGeometry(0.042, 0.16, 4), r ? CORAL : INK, r ? 0.05 : -0.05, r ? 0.56 : 0.44, 0.078, 0, 0, r ? -0.7 : PI - 0.7); needle(1); needle(0);
      ball(0.028, brass(), 0, 0.5, 0.085); for (let i = 0; i < 4; i++) ball(0.016, INK, Math.sin(i * PI / 2) * 0.165, 0.5 + Math.cos(i * PI / 2) * 0.165, 0.062);
      rod(0.03, 0.07, brass(), 0, 0.77, 0); ring(0.055, 0.018, brass(), 0, 0.84, 0); rod(0.03, 0.2, brass(), 0, 0.17, 0);
    },
    book() {
      for (const s of [-1, 1]) {
        slab(0.36, 0.5, 0.05, CORAL, s * 0.175, 0.54, -0.02, 0, s * -0.3); slab(0.32, 0.45, 0.075, PAPER, s * 0.165, 0.545, 0.03, 0, s * -0.3);
        for (let i = 0; i < 4; i++) { const w = [0.17, 0.19, 0.14, 0.18][i]; if (s < 0 || i > 1) line(w, INK, s * 0.17, 0.68 - i * 0.085, 0.122, 0).rotation.y = 0; }
      }
      ball(0.06, SUN, 0.17, 0.665, 0.115, 1, 1, 0.35); rod(0.034, 0.52, brass(), 0, 0.54, -0.04);
      slab(0.05, 0.3, 0.016, TEAL, 0.03, 0.4, 0.1); group.rotation.set(-0.12, 0, 0.06);
    },
    quill() {
      const s = new THREE.Shape(); s.moveTo(0, 0.2); s.bezierCurveTo(0.17, 0.3, 0.2, 0.62, 0.03, 0.98); s.lineTo(-0.02, 0.98); s.bezierCurveTo(-0.13, 0.76, -0.13, 0.5, -0.05, 0.4); s.lineTo(-0.09, 0.36); s.bezierCurveTo(-0.08, 0.3, -0.05, 0.24, 0, 0.2);
      cut(s, 0.012, PLUM, 0, 0, 0, 0, 0, 0, 0.012); tube([[0, -0.2, 0.012], [0, 0.2, 0.02], [0.025, 0.6, 0.026], [0.005, 0.96, 0.016]], 0.018, CREAM);
      put(new THREE.ConeGeometry(0.032, 0.13, 10), brass(), 0, -0.24, 0.012, PI); for (let i = 0; i < 3; i++) line(0.08, 0xb48fd8, 0.075, 0.42 + i * 0.14, 0.024, 0.75);
      group.rotation.z = -0.35;
    },
    check() {
      slab(0.52, 0.68, 0.05, WOOD, 0, 0.62, 0); slab(0.45, 0.57, 0.02, PAPER, 0, 0.59, 0.034); slab(0.22, 0.09, 0.05, brass(), 0, 0.93, 0.03); ring(0.04, 0.014, brass(), 0, 0.99, 0.03);
      for (let i = 0; i < 3; i++) { const y = 0.75 - i * 0.16; line(0.17, INK, 0.07, y, 0.052); line(0.045, LEAF, -0.155, y - 0.012, 0.056, -0.8); line(0.085, LEAF, -0.11, y + 0.01, 0.056, 0.85); }
      group.rotation.set(-0.1, 0, 0.08);
    },
    stamp() {
      spin([[0, 0], [0.1, 0], [0.075, 0.06], [0.05, 0.15], [0.06, 0.26], [0.13, 0.33], [0.145, 0.42], [0.1, 0.5], [0, 0.53]], WOOD, 0, 0.5, 0);
      slab(0.42, 0.15, 0.3, CORAL, 0, 0.43, 0); slab(0.36, 0.06, 0.25, NAVY, 0, 0.33, 0); rod(0.105, 0.03, brass(), 0, 0.52, 0);
      line(0.06, CREAM, -0.05, 0.42, 0.155, -0.8); line(0.13, CREAM, 0.03, 0.445, 0.155, 0.85); group.rotation.set(0.1, -0.2, 0.16);
    },
    sample() {
      const flask = [[0, 0.24], [0.24, 0.24], [0.26, 0.29], [0.09, 0.66], [0.085, 0.86], [0.105, 0.88]];
      spin(flask, glass); spin([[0, 0.26], [0.225, 0.26], [0.235, 0.3], [0.155, 0.47], [0, 0.47]], 0xe06aa5); ring(0.1, 0.02, CREAM, 0, 0.87, 0, PI / 2); rod(0.085, 0.11, WOOD, 0, 0.92, 0, 0, 0, 0, 0.1);
      [[0.05, 0.4], [-0.06, 0.35], [0.0, 0.54], [0.03, 0.63]].forEach(([x, y], i) => ball(0.03 - i * 0.004, 0xffc4e2, x, y, 0.1 - i * 0.025));
    },
    globe() {
      ball(0.25, TEAL, 0, 0.6, 0); [[0.3, 0.2, 1], [-0.6, 0.5, 0.9], [0.9, -0.5, 0.7], [-0.3, -0.7, 0.8], [2.4, 0.1, 1.1], [3.6, -0.3, 1]].forEach(([a, h, s]) => ball(0.11 * s, LEAF, Math.sin(a) * 0.19 * Math.cos(h), 0.6 + Math.sin(h) * 0.19, Math.cos(a) * 0.19 * Math.cos(h)));
      ring(0.3, 0.024, brass(), 0, 0.6, 0, 0, 0.35, 0.4); for (const s of [-1, 1]) ball(0.036, brass(), s * -0.12, 0.6 + s * 0.29, 0);
      spin([[0, 0], [0.18, 0], [0.17, 0.04], [0.05, 0.08], [0.035, 0.2], [0, 0.2]], WOOD, 0, 0.12, 0);
    },
    database() {
      slab(0.52, 0.28, 0.34, WOOD, 0, 0.42, 0); put(new THREE.CylinderGeometry(0.17, 0.17, 0.5, 18, 1, false, 0, PI), WOOD, 0, 0.63, -0.16, -0.5, 0, PI / 2);
      for (const x of [-0.17, 0.17]) slab(0.06, 0.3, 0.36, brass(), x, 0.42, 0); slab(0.1, 0.11, 0.05, brass(), 0, 0.5, 0.18); ball(0.02, NAVY, 0, 0.5, 0.21);
      [[-0.14, 0.7, 0.2, PAPER], [0, 0.74, -0.08, 0xcfe8ec], [0.13, 0.7, -0.25, 0xf7d9c4]].forEach(([x, y, r, c]) => { rod(0.045, 0.32, c, x, y, 0.02, 0.1, 0, r); ring(0.045, 0.012, CORAL, x, y, 0.02, PI / 2 + 0.1, r); });
    },
    tablet() {
      slab(0.48, 0.66, 0.06, NAVY, 0, 0.6, 0); slab(0.4, 0.54, 0.012, 0xa8e6e0, 0, 0.61, 0.032); ball(0.017, brass(), 0, 0.305, 0.034);
      [[-0.12, 0.13, CORAL], [-0.02, 0.21, SUN], [0.08, 0.29, PLUM]].forEach(([x, h, c]) => slab(0.07, h, 0.02, c, x + 0.02, 0.41 + h / 2, 0.045)); tube([[-0.15, 0.6, 0.05], [-0.05, 0.66, 0.05], [0.04, 0.71, 0.05], [0.15, 0.81, 0.05]], 0.013, NAVY); ball(0.026, NAVY, 0.15, 0.81, 0.05);
      group.rotation.set(-0.12, 0, -0.1);
    },
    pencil() {
      const six = (r, h, m, y, r2 = r) => put(new THREE.CylinderGeometry(r2, r, h, 6), m, 0, y, 0);
      six(0.075, 0.68, SUN, 0.34); six(0.075, 0.15, 0xf2d3a4, 0.755, 0.028); put(new THREE.ConeGeometry(0.03, 0.08, 6), NAVY, 0, 0.865, 0); rod(0.08, 0.08, brass(), 0, -0.03, 0); rod(0.074, 0.1, 0xee8fa4, 0, -0.11, 0); group.rotation.z = 0.35;
    },
    lantern() {
      spin([[0, 0], [0.17, 0], [0.18, 0.05], [0.12, 0.09], [0, 0.09]], NAVY, 0, 0.24, 0); spin([[0.12, 0], [0.165, 0.09], [0.165, 0.24], [0.12, 0.33]], glass, 0, 0.33, 0); spin([[0, 0.13], [0.05, 0.12], [0.18, 0.02], [0.18, 0]], NAVY, 0, 0.66, 0);
      ball(0.085, 0xffd24a, 0, 0.45, 0, 1, 1.35, 1); ball(0.045, 0xfff3b8, 0, 0.45, 0.055, 1, 1.4, 1); for (let i = 0; i < 4; i++) rod(0.013, 0.34, brass(), Math.cos(i * PI / 2 + 0.8) * 0.165, 0.5, Math.sin(i * PI / 2 + 0.8) * 0.165);
      ring(0.09, 0.018, brass(), 0, 0.87, 0);
    },
    spyglass() {
      const tubeOf = (r, l, m, x) => rod(r, l, m, x, 0, 0, 0, 0, PI / 2), scope = new THREE.Group();
      tubeOf(0.12, 0.3, NAVY, 0.22); tubeOf(0.095, 0.26, CORAL, -0.04); tubeOf(0.07, 0.24, NAVY, -0.26);
      for (const [x, r] of [[0.37, 0.13], [0.08, 0.125], [-0.16, 0.1], [-0.38, 0.08]]) tubeOf(r, 0.045, brass(), x);
      ball(0.105, glass, 0.39, 0, 0, 0.3, 1, 1); scope.add(...group.children); scope.position.y = 0.5; scope.rotation.set(0, -0.55, 0.32); group.add(scope); rod(0.045, 0.34, brass(), 0, 0.26, 0);
    },
    hourglass() {
      for (const y of [0.24, 0.86]) { rod(0.2, 0.06, WOOD, 0, y, 0); ring(0.19, 0.016, brass(), 0, y, 0, PI / 2); }
      for (let i = 0; i < 3; i++) rod(0.022, 0.6, WOOD, Math.cos(i * 2.09 + 0.5) * 0.165, 0.55, Math.sin(i * 2.09 + 0.5) * 0.165);
      spin([[0.13, 0.28], [0.135, 0.38], [0.03, 0.55], [0.135, 0.72], [0.13, 0.82]], glass); spin([[0, 0.28], [0.12, 0.28], [0.11, 0.35], [0, 0.45]], SUN); spin([[0, 0.57], [0.075, 0.65], [0, 0.66]], SUN); rod(0.008, 0.16, SUN, 0, 0.5, 0);
    },
    net() {
      rod(0.036, 0.62, WOOD, 0, 0.1, 0); rod(0.05, 0.08, brass(), 0, 0.4, 0); ring(0.24, 0.028, brass(), 0, 0.66, 0.02, 0.25);
      const back = (a, d) => [Math.cos(a) * 0.235 * (1 - d * d * 0.85), 0.66 + Math.sin(a) * 0.235 * (1 - d * d * 0.85) - d * 0.1, 0.02 - d * 0.38];
      for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; tube([back(a, 0), back(a, 0.35), back(a, 0.7), back(a, 1)], 0.009, CREAM, 6); }
      for (const d of [0.35, 0.68]) tube(Array.from({length: 11}, (_, i) => back(i / 10 * PI * 2, d)), 0.009, CREAM, 22);
      ball(0.075, SUN, 0.03, 0.62, -0.1); ball(0.05, TEAL, -0.09, 0.57, -0.08); group.rotation.z = 0.18;
    },
    bulb() {
      spin([[0, 0.95], [0.12, 0.92], [0.2, 0.83], [0.215, 0.72], [0.17, 0.6], [0.1, 0.5], [0.09, 0.44], [0, 0.44]].reverse(), paint(0xffe07a, 0.25)); ball(0.05, CREAM, -0.09, 0.82, 0.135, 0.8, 1.3, 0.5);
      for (let i = 0; i < 3; i++) ring(0.085, 0.024, brass(), 0, 0.42 - i * 0.05, 0, PI / 2); ball(0.06, NAVY, 0, 0.27, 0);
      for (let i = 0; i < 5; i++) { const a = -0.3 + i * (PI + 0.6) / 4; rod(0.018, 0.1, SUN, Math.cos(a) * 0.33, 0.73 + Math.sin(a) * 0.33, 0, 0, 0, a + PI / 2); }
    },
    chart() {
      rod(0.036, 0.5, WOOD, 0, 0.1, -0.03); slab(0.62, 0.5, 0.045, CREAM, 0, 0.62, 0); [[-0.19, 0.12, TEAL], [-0.05, 0.2, SUN], [0.09, 0.27, CORAL]].forEach(([x, h, c]) => slab(0.1, h, 0.05, c, x, 0.43 + h / 2, 0.03));
      tube([[-0.24, 0.6, 0.06], [-0.08, 0.69, 0.06], [0.06, 0.74, 0.06], [0.2, 0.8, 0.06]], 0.015, NAVY); put(new THREE.ConeGeometry(0.036, 0.08, 10), NAVY, 0.235, 0.815, 0.06, 0, 0, -1.15); group.rotation.set(-0.08, 0, 0.08);
    },
    mug() {
      spin([[0, 0.26], [0.17, 0.26], [0.19, 0.3], [0.19, 0.6], [0.165, 0.61], [0.16, 0.56], [0, 0.56]], TEAL); rod(0.155, 0.02, 0x6b4127, 0, 0.565, 0); ring(0.1, 0.034, TEAL, 0.2, 0.44, 0); ring(0.18, 0.017, CREAM, 0, 0.34, 0, PI / 2);
      ball(0.05, CORAL, -0.025, 0.47, 0.185, 1, 1, 0.4); ball(0.05, CORAL, 0.035, 0.47, 0.183, 1, 1, 0.4); ball(0.045, CORAL, 0.005, 0.43, 0.187, 1, 1, 0.4);
      for (const [x, h] of [[-0.06, 0], [0.05, 0.06]]) tube([[x, 0.63, 0], [x + 0.04, 0.71 + h, 0], [x - 0.02, 0.79 + h, 0], [x + 0.02, 0.87 + h, 0]], 0.017, CREAM);
    },
    conch() {
      for (let i = 0; i < 11; i++) { const a = i * 0.95, r = 0.19 * 0.84 ** i; ball(r, i % 2 ? 0xffc2a6 : 0xf59a86, Math.cos(a) * r * 0.34, 0.45 + (1 - 0.84 ** i) * 0.5, Math.sin(a) * r * 0.34, 1, 0.8, 1); }
      spin([[0.02, 0], [0.09, 0.08], [0.17, 0.25], [0.21, 0.27], [0.15, 0.2], [0.04, 0.02]], 0xfff0dd, 0.06, 0.42, 0.06, 0.9, 0, -0.9); group.rotation.set(0.1, 0, -0.25);
    },
    puzzle() {
      const s = new THREE.Shape(), q = 0.19; s.moveTo(-q, -q); s.lineTo(-0.06, -q); s.absarc(0, -q - 0.01, 0.062, PI, 0, true); s.lineTo(q, -q); s.lineTo(q, -0.06); s.absarc(q + 0.045, 0, 0.072, -PI * 0.72, PI * 0.72, false); s.lineTo(q, 0.06); s.lineTo(q, q); s.lineTo(0.06, q); s.absarc(0, q + 0.045, 0.072, -PI * 0.22, PI * 1.22, false); s.lineTo(-0.06, q); s.lineTo(-q, q); s.lineTo(-q, 0.06); s.absarc(-q - 0.01, 0, 0.062, PI / 2, -PI / 2, true); s.lineTo(-q, -q);
      cut(s, 0.075, 0xf09a3e, 0, 0.56, 0, 0, 0, 0.25, 0.024);
    },
    key() {
      rod(0.036, 0.62, brass(), 0, 0.2, 0); ring(0.13, 0.042, brass(), 0, 0.66, 0); ring(0.045, 0.026, brass(), 0, 0.66, 0); for (const s of [-1, 1]) ball(0.05, brass(), s * 0.16, 0.76, 0); ball(0.05, brass(), 0, 0.84, 0);
      slab(0.15, 0.06, 0.05, brass(), 0.08, -0.05, 0); slab(0.11, 0.06, 0.05, brass(), 0.07, 0.05, 0); ball(0.04, CORAL, 0, 0.66, 0.02, 1, 1, 0.6); group.rotation.z = -0.3;
    },
  };
  (make[type] || make.check)();
  const holder = new THREE.Group();
  holder.add(group);
  return holder;
}
