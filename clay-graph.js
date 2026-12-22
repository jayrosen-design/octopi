// Knowledge bubbles: a soap-film shell, clay beads for notes and links with light travelling along them.
// Everything shares three materials, so a reef full of graphs costs a handful of shader programs.
import * as THREE from 'three';
import {abs, attribute, cos, float, fract, mix, normalView, positionViewDirection, reflect, smoothstep, uniform, uv, vec3, vec4} from 'three/tsl';

const clock = uniform(0);
export function tickGraphs(time) { clock.value = time; }

const objectColor = uniform(new THREE.Color()).onObjectUpdate(({object}) => object.userData.color || white);
const objectGlow = uniform(0).onObjectUpdate(({object}) => object.userData.glow || 0);
const white = new THREE.Color(0xffffff);

let shell, bead, thread;
function shellMaterial() {
  if (shell) return shell;
  shell = new THREE.MeshBasicNodeMaterial({transparent: true, depthWrite: false});
  const facing = positionViewDirection.dot(normalView).saturate();
  const edge = facing.oneMinus();
  // Thin-film colours drift around the rim, where a real bubble shows them.
  const film = cos(vec3(0, 2.1, 4.2).add(edge.mul(7)).add(uv().y.mul(6)).add(clock.mul(0.35))).mul(0.5).add(0.5);
  const mirror = reflect(positionViewDirection.negate(), normalView);
  const window1 = smoothstep(0.965, 0.985, mirror.dot(vec3(-0.45, 0.68, 0.58))), window2 = smoothstep(0.985, 0.994, mirror.dot(vec3(0.5, -0.55, 0.67)));
  const tone = mix(objectColor.mul(0.8), film, edge.pow(1.5).mul(0.45)).add(vec3(0.75, 0.95, 1).mul(edge.pow(5).mul(0.6)));
  shell.colorNode = vec4(mix(tone, vec3(1), window1.add(window2.mul(0.6)).saturate()), 1);
  shell.opacityNode = edge.pow(1.8).mul(0.75).add(0.16).add(window1.mul(0.6)).add(window2.mul(0.3)).add(objectGlow.mul(0.12)).saturate();
  return shell;
}
function beadMaterial() {
  if (bead) return bead;
  bead = new THREE.MeshStandardNodeMaterial({roughness: 0.45});
  bead.colorNode = objectColor;
  const edge = positionViewDirection.dot(normalView).saturate().oneMinus();
  bead.emissiveNode = objectColor.mul(objectGlow.mul(0.9).add(0.22).add(edge.pow(2).mul(0.5)));
  return bead;
}
function threadMaterial() {
  if (thread) return thread;
  thread = new THREE.MeshBasicNodeMaterial({transparent: true, depthWrite: false});
  const along = attribute('along', 'vec2'); // position on the link, link seed
  const head = fract(clock.mul(0.22).add(along.y)).mul(1.4).sub(0.2);
  const spark = smoothstep(0.13, 0, abs(along.x.sub(head)));
  thread.colorNode = vec4(mix(vec3(0.42, 0.78, 0.84), vec3(1, 0.93, 0.68), spark), 1);
  thread.opacityNode = float(0.42).add(spark.mul(0.55));
  return thread;
}

const ball = new THREE.SphereGeometry(1, 40, 26), pearl = new THREE.SphereGeometry(1, 16, 12);
export function bubbleShell(radius, color) {
  const mesh = new THREE.Mesh(ball, shellMaterial());
  mesh.scale.setScalar(radius); mesh.userData.color = new THREE.Color(color); mesh.renderOrder = 2;
  return mesh;
}
export function noteBead(radius, color) {
  const mesh = new THREE.Mesh(pearl, beadMaterial());
  mesh.scale.setScalar(radius); mesh.userData.color = new THREE.Color(color); mesh.userData.radius = radius;
  return mesh;
}
// All links of one graph in a single mesh of thin five-sided rods. pairs: [[from, to], …] as Vector3.
export function linkThreads(pairs, thickness = 0.014) {
  const position = [], along = [], index = [], axis = new THREE.Vector3(), side = new THREE.Vector3(), other = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3(1, 0, 0);
  pairs.forEach(([a, b], n) => {
    axis.subVectors(b, a).normalize(); side.crossVectors(axis, Math.abs(axis.y) > 0.9 ? right : up).normalize(); other.crossVectors(axis, side);
    const base = position.length / 3, seed = (n * 0.37) % 1;
    for (const [end, u] of [[a, 0], [b, 1]]) for (let i = 0; i < 5; i++) { const t = i / 5 * Math.PI * 2, c = Math.cos(t) * thickness, s = Math.sin(t) * thickness; position.push(end.x + side.x * c + other.x * s, end.y + side.y * c + other.y * s, end.z + side.z * c + other.z * s); along.push(u, seed); }
    for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; index.push(base + i, base + i + 5, base + j, base + j, base + i + 5, base + j + 5); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('along', new THREE.Float32BufferAttribute(along, 2)); g.setIndex(index);
  const mesh = new THREE.Mesh(g, threadMaterial()); mesh.frustumCulled = false; mesh.raycast = () => {};
  return mesh;
}
