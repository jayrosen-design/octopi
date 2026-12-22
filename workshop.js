// The clay workshop: dress, sculpt and name an octopus. Works with a mouse, a finger or the keyboard,
// on WebGPU or on its WebGL 2 fallback.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {
  AGENT_LIMIT, PROPS, agentLook, animateAgent, blankShape, dressAgent, loadAgents, makeClayAgent, refreshNormals, refreshSculptDetails, removeAgent, saveAgent,
} from './clay-agent.js?v=rig1';
import {ClaySurface} from './clay-dynamics.js';
import {adaptiveResolution, coarse, whileVisible} from './clay-scene.js';
import {activateTool, toolForHit} from './clay-tools.js';
import {mountMusic} from './music.js?v=claypods1';

const $ = id => document.getElementById(id);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
mountMusic($('musicToggle'), 'reef');

// ---------- studio ----------
const canvas = $('clayCanvas'), studio = document.querySelector('.studio');
const renderer = new THREE.WebGPURenderer({canvas, antialias: true});
await renderer.init();
$('renderMode').textContent = renderer.backend.isWebGPUBackend ? 'Drawn with WebGPU.' : 'Drawn with WebGL 2.';
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const adaptResolution = adaptiveResolution(renderer);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0f4a61');
scene.fog = new THREE.Fog('#0f4a61', 9, 22);
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, {enableDamping: true, enablePan: false, minDistance: 3.2, maxDistance: 14, maxPolarAngle: Math.PI * 0.52});
scene.add(new THREE.HemisphereLight('#e9fbff', '#3c7a86', 1.9));
const sun = new THREE.DirectionalLight('#fff0d2', 3);
sun.position.set(-3, 7, 5);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(coarse ? 1024 : 2048);
Object.assign(sun.shadow.camera, {left: -3.4, right: 3.4, top: 4, bottom: -3});
sun.shadow.normalBias = 0.025;
const rim = new THREE.DirectionalLight('#8fe6ff', 2.4);
rim.position.set(4, 4, -5);
scene.add(sun, rim);

const ground = (geometry, color, y) => {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({color, roughness: 0.93}));
  mesh.position.y = y;
  mesh.receiveShadow = true;
  scene.add(mesh);
};
ground(new THREE.CircleGeometry(40, 48).rotateX(-Math.PI / 2), '#c5b184', -0.13);
ground(new THREE.CylinderGeometry(1.95, 2.05, 0.16, 64), '#e8dcb9', -0.06);

const drift = Array.from({length: 40}, () => ({x: (Math.random() - 0.5) * 9, y: Math.random() * 6, z: -Math.random() * 6 - 0.8, size: 0.3 + Math.random(), speed: 0.12 + Math.random() * 0.25}));
const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 10, 7), new THREE.MeshStandardMaterial({color: '#c7efff', transparent: true, opacity: 0.4, roughness: 0.05, depthWrite: false}), drift.length);
bubbles.frustumCulled = false;
scene.add(bubbles);

function resetCamera() {
  const portrait = canvas.clientWidth / canvas.clientHeight < 1;
  camera.position.set(portrait ? 1.6 : 2.8, 2.7, portrait ? 8.6 : 7.6);
  controls.target.set(0, 1.12, 0);
}
resetCamera();

// ---------- the octopus ----------
const blank = blankShape();
const hex = color => `#${color.toString(16).padStart(6, '0')}`;
const toNumber = value => parseInt(value.slice(1), 16);
const checked = name => document.querySelector(`input[name=${name}]:checked`).value;
for (const id of ['propSelect', 'secondProp']) $(id).append(new Option('Nothing', ''), ...Object.entries(PROPS).map(([type, [name, use]]) => new Option(`${name} · ${use.toLowerCase()}`, type)));

let agent, config, surfaces = [], undo = [];

function readForm() {
  return {
    id: config?.id || `custom-${crypto.randomUUID()}`,
    name: $('agentName').value.trim(),
    role: $('agentRole').value,
    desc: $('agentBrief').value.trim(),
    color: toNumber($('clayColor').value),
    cupColor: toNumber($('cupColor').value),
    props: [$('propSelect').value, $('secondProp').value].filter(Boolean),
    look: {
      expression: checked('expression'), eyewear: checked('eyewear'), hat: checked('hat'), pattern: checked('pattern'), patternColor: toNumber($('patternColor').value), dots: $('crownDots').checked,
    },
  };
}
function writeForm(item) {
  const look = agentLook(item);
  $('agentName').value = item.name;
  $('namePreview').textContent = item.name;
  $('agentRole').value = item.role;
  $('agentBrief').value = item.desc;
  $('clayColor').value = hex(item.color);
  $('cupColor').value = hex(item.cupColor ?? 0xedbd8b);
  $('patternColor').value = hex(look.patternColor ?? 0x8fd3e0);
  const [first, second] = (item.props || [item.prop]).filter(type => PROPS[type]);
  $('propSelect').value = first || '';
  $('secondProp').value = second || '';
  $('crownDots').checked = look.dots;
  for (const name of ['expression', 'eyewear', 'hat', 'pattern']) document.querySelector(`input[name=${name}][value=${look[name]}]`).checked = true;
  markSwatch();
}
// Whole-shape sliders scale from wherever the clay was when the slider was picked up.
let held = null;
function resetSliders() {
  held = null;
  for (const id of ['headWidth', 'headHeight', 'armSpread']) $(id).value = $(id).dataset.last = '1';
}

function build(item) {
  if (agent) {
    scene.remove(agent);
    // The clay material and the props are shared with every octopus, so only this one's own clay is freed.
    for (const mesh of [...agent.userData.sculptMeshes, agent.userData.cups, agent.userData.face]) mesh.geometry.dispose();
  }
  config = item;
  agent = makeClayAgent({...item, x: 0, z: 0}, {detail: 'sculpt'});
  scene.add(agent);
  surfaces = agent.userData.sculptMeshes.map(mesh => {
    const surface = new ClaySurface(mesh.geometry.attributes.position.array);
    surface.original = blank[mesh.userData.sculptId]; // limits and "Reset shape" refer to fresh clay
    return {mesh, surface};
  });
  undo = [];
  $('undo').disabled = true;
  resetSliders();
  describeArms();
}
function describeArms() {
  const held = agent.userData.tentacles.map(arm => arm.userData.heldTool).filter(Boolean).map(tool => PROPS[tool.userData.toolType][0].toLowerCase());
  $('armTasks').textContent = held.length ? `Holding: ${held.join(' and ')}. The other ${8 - held.length} arms swim free.` : 'All eight arms swim free.';
}
function dress() {
  const {shape} = config;
  config = {...readForm(), shape};
  dressAgent(agent, config);
  describeArms();
}

// ---------- undo ----------
const snapshot = () => surfaces.map(s => s.surface.target.slice());
function remember() {
  undo.push(snapshot());
  if (undo.length > 12) undo.shift();
  $('undo').disabled = false;
}
function restore() {
  const entry = undo.pop();
  if (entry) surfaces.forEach((s, i) => s.surface.target.set(entry[i]));
  $('undo').disabled = !undo.length;
  resetSliders();
}
$('undo').onclick = restore;

// ---------- sculpting ----------
let tool = 'orbit', stroke = null, reaction = 0, reactionSide = 0;
const ray = new THREE.Raycaster(), pointer = new THREE.Vector2(), plane = new THREE.Plane(), worldHit = new THREE.Vector3();
function locate(event) {
  const r = canvas.getBoundingClientRect();
  pointer.set((event.clientX - r.left) / r.width * 2 - 1, 1 - (event.clientY - r.top) / r.height * 2);
  ray.setFromCamera(pointer, camera);
  return ray.intersectObjects(agent.userData.sculptMeshes, false)[0];
}
const falloff = (d, radius) => (d > radius ? 0 : (1 - d * d / (radius * radius)) ** 2);

// Which vertices touch which. Seam vertices that share a position count as one, so smoothing never opens a crack.
function neighbours(mesh) {
  if (mesh.userData.neighbours) return mesh.userData.neighbours;
  const rest = blank[mesh.userData.sculptId], count = rest.length / 3, first = new Map(), same = new Int32Array(count), touching = Array.from({length: count}, () => new Set());
  for (let i = 0; i < count; i++) {
    const key = [0, 1, 2].map(a => rest[i * 3 + a].toFixed(4)).join();
    if (!first.has(key)) first.set(key, i);
    same[i] = first.get(key);
  }
  const index = mesh.geometry.index.array;
  for (let i = 0; i < index.length; i += 3) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (same[index[i + a]] !== same[index[i + b]]) touching[same[index[i + a]]].add(same[index[i + b]]);
  mesh.userData.neighbours = {same, touching: touching.map(set => [...set])};
  return mesh.userData.neighbours;
}
function smooth({mesh, surface}, point, radius, pressure) {
  const {target} = surface, before = target.slice(), {same, touching} = neighbours(mesh);
  for (let i = 0; i < same.length; i++) {
    const near = touching[same[i]], w = falloff(Math.hypot(before[i * 3] - point.x, before[i * 3 + 1] - point.y, before[i * 3 + 2] - point.z), radius);
    if (!w || !near.length) continue;
    for (let a = 0; a < 3; a++) {
      let sum = 0;
      for (const j of near) sum += before[j * 3 + a];
      target[i * 3 + a] += (sum / near.length - before[i * 3 + a]) * w * pressure * 0.6;
    }
  }
}
function swell({surface}, point, normal, radius, amount) {
  const {target} = surface;
  for (let i = 0; i < target.length; i += 3) {
    const w = falloff(Math.hypot(target[i] - point.x, target[i + 1] - point.y, target[i + 2] - point.z), radius);
    if (w) for (let a = 0; a < 3; a++) target[i + a] = surface.constrain(i + a, target[i + a] + normal.getComponent(a) * amount * w);
  }
}
function drag({surface}, start, point, delta, radius) {
  const {target} = surface;
  for (let i = 0; i < target.length; i += 3) {
    const w = falloff(Math.hypot(start[i] - point.x, start[i + 1] - point.y, start[i + 2] - point.z), radius);
    if (w) for (let a = 0; a < 3; a++) target[i + a] = surface.constrain(i + a, start[i + a] + delta.getComponent(a) * w);
  }
}
const flip = v => v.clone().setX(-v.x);
function edit(hit) {
  const {item, start, point: origin} = stroke, radius = +$('brushSize').value, pressure = +$('strength').value / 100;
  const twice = $('mirror').checked && item.mesh.userData.sculptId === 'mantle';
  reaction = 1;
  if (tool === 'grab') {
    if (!ray.ray.intersectPlane(plane, worldHit)) return;
    const delta = item.mesh.worldToLocal(worldHit.clone()).sub(origin).clampLength(0, 0.55);
    // Both halves start from the same clay, so a stroke down the middle is not pulled twice.
    if (twice && Math.abs(origin.x) > 0.04) {
      item.surface.target.set(start);
      drag(item, start, origin, delta, radius);
      const half = item.surface.target.slice();
      drag(item, half, flip(origin), flip(delta), radius);
      for (let i = 0; i < half.length; i++) if (item.surface.target[i] === start[i]) item.surface.target[i] = half[i];
    } else drag(item, start, origin, delta, radius);
    return;
  }
  const point = item.mesh.worldToLocal(hit.point.clone()), normal = hit.face.normal;
  reactionSide = THREE.MathUtils.clamp(hit.point.x, -1, 1);
  for (const [at, facing] of twice && Math.abs(point.x) > 0.04 ? [[point, normal], [flip(point), flip(normal)]] : [[point, normal]]) {
    if (tool === 'smooth') smooth(item, at, radius, pressure);
    else swell(item, at, facing, radius, (tool === 'push' ? -1 : 1) * pressure * 0.045);
  }
}
function endStroke() {
  if (!stroke) return;
  stroke = null;
  agent.userData.waterSound?.('pop');
}

// One finger on the clay sculpts; one finger on the water turns the view; two fingers always turn and zoom.
const touches = new Map();
let pinch = null;
const spread = () => { const [a, b] = [...touches.values()]; return {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, size: Math.hypot(a.x - b.x, a.y - b.y)}; };
function movePinch() {
  const now = spread(), offset = camera.position.clone().sub(controls.target), orbit = new THREE.Spherical().setFromVector3(offset);
  orbit.theta -= (now.x - pinch.x) * 0.006;
  orbit.phi = THREE.MathUtils.clamp(orbit.phi - (now.y - pinch.y) * 0.006, 0.05, controls.maxPolarAngle);
  orbit.radius = THREE.MathUtils.clamp(orbit.radius * pinch.size / Math.max(20, now.size), controls.minDistance, controls.maxDistance);
  camera.position.copy(controls.target).add(offset.setFromSpherical(orbit));
  pinch = now;
}
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch') touches.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (stroke) { // a second finger turns the sculpting touch into a camera move
    if (touches.size === 2) { restore(); stroke = null; pinch = spread(); }
    e.stopImmediatePropagation();
    return;
  }
  if (tool === 'orbit' || touches.size > 1 || e.button) return;
  const hit = locate(e);
  if (!hit) return;
  e.stopImmediatePropagation(); // keep the orbit controls out of this gesture
  canvas.setPointerCapture(e.pointerId);
  remember();
  const item = surfaces.find(s => s.mesh === hit.object);
  stroke = {item, id: e.pointerId, point: item.mesh.worldToLocal(hit.point.clone()), start: item.surface.target.slice()};
  plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), hit.point);
  edit(hit);
}, {capture: true});
canvas.addEventListener('pointermove', e => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (pinch) { if (touches.size === 2) movePinch(); return; }
  showBrush(e);
  if (!stroke || e.pointerId !== stroke.id) return;
  const hit = locate(e);
  if (tool === 'grab') edit(null);
  else if (hit?.object === stroke.item.mesh) edit(hit);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  canvas.addEventListener(type, e => {
    touches.delete(e.pointerId);
    if (!touches.size) pinch = null;
    if (e.pointerId === stroke?.id) endStroke();
    if (e.pointerType === 'touch') $('brushCursor').style.display = 'none';
  });
}
canvas.addEventListener('pointerleave', () => { $('brushCursor').style.display = 'none'; });
function showBrush(e) {
  const cursor = $('brushCursor');
  if (tool === 'orbit' || (e.pointerType === 'touch' && !stroke)) { cursor.style.display = 'none'; return; }
  const r = canvas.getBoundingClientRect(), size = +$('brushSize').value * r.height / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / camera.position.distanceTo(controls.target);
  Object.assign(cursor.style, {display: 'block', width: `${size}px`, height: `${size}px`, translate: `${e.clientX - r.left - size / 2}px ${e.clientY - r.top - size / 2}px`});
}

const hints = {
  orbit: 'Drag to turn your octopus. Tap a prop to try it.', pull: 'Stroke the clay to build a raised shape.', push: 'Press and drag to make a soft dent.', grab: 'Take hold of the clay and pull it into a new shape.', smooth: 'Brush over an area to soften its contours.',
};
function useTool(name) {
  tool = name;
  studio.dataset.tool = name;
  all('[data-tool]', studio).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tool === name)));
  $('toolHint').textContent = hints[name];
  if (name !== 'orbit') swim(false);
}
all('.brush-tools [data-tool]').forEach(b => { b.onclick = () => useTool(b.dataset.tool); });

// Tapping a prop plays its little animation.
let tap = null;
canvas.addEventListener('pointerdown', e => { tap = tool === 'orbit' ? {x: e.clientX, y: e.clientY} : null; });
canvas.addEventListener('pointerup', e => {
  if (!tap || Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 6) return;
  locate(e);
  const hit = ray.intersectObjects(agent.userData.tentacles.map(arm => arm.userData.heldTool).filter(Boolean), true)[0];
  if (hit) activateTool(toolForHit(hit.object));
});

// ---------- workbench ----------
const tabs = all('[role=tab]');
function openTab(name, focus = false) {
  for (const tab of tabs) {
    const on = tab.dataset.tab === name;
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
    $(`panel-${tab.dataset.tab}`).hidden = !on;
    if (on && focus) tab.focus();
  }
  document.querySelector('.brush-tools').hidden = name !== 'sculpt';
  useTool(name === 'sculpt' ? 'pull' : 'orbit');
}
tabs.forEach((tab, i) => {
  tab.onclick = () => openTab(tab.dataset.tab);
  tab.onkeydown = e => {
    const next = {ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1}[e.key];
    if (next === undefined) return;
    e.preventDefault();
    openTab(tabs[(next + tabs.length) % tabs.length].dataset.tab, true);
  };
});

const CLAYS = [['Lagoon', '#269cb8'], ['Violet', '#7a4fb5'], ['Raspberry', '#b83a66'], ['Kelp', '#2f7a45'], ['Coral', '#e8694f'], ['Mango', '#eea037'], ['Rose', '#e58ab0'], ['Mint', '#4fc3a1'], ['Sky', '#6aa5e8'], ['Terracotta', '#b4613f'], ['Pearl', '#e9e2d2'], ['Ink', '#3c4a63']];
for (const [name, color] of CLAYS) {
  const label = document.createElement('label'), input = document.createElement('input'), dot = document.createElement('span');
  Object.assign(input, {type: 'radio', name: 'swatch', value: color});
  input.setAttribute('aria-label', name);
  dot.style.setProperty('--clay', color);
  input.onchange = () => { $('clayColor').value = color; $('patternColor').value = hex(new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.5).getHex()); dress(); };
  label.append(input, dot);
  $('swatches').append(label);
}
function markSwatch() { all('input[name=swatch]').forEach(input => { input.checked = input.value === $('clayColor').value; }); }
$('clayColor').oninput = () => { markSwatch(); dress(); };
for (const id of ['cupColor', 'patternColor', 'crownDots', 'propSelect', 'secondProp', 'agentRole']) $(id).addEventListener(id.endsWith('Color') ? 'input' : 'change', dress);
all('.picker input:not([name=swatch])').forEach(input => { input.onchange = dress; });
$('agentName').oninput = () => { $('namePreview').textContent = $('agentName').value || 'Your octopus'; };
for (const id of ['brushSize', 'strength', 'softness']) $(id).oninput = () => { $(`${id}Value`).textContent = id === 'brushSize' ? (+$(id).value).toFixed(2) : `${$(id).value}%`; };

function shapeSlider(id) {
  const input = $(id);
  if (held?.id !== id) { remember(); held = {id, from: snapshot(), value: +input.dataset.last}; }
  const ratio = +input.value / held.value;
  surfaces.forEach(({mesh, surface}, index) => {
    if ((mesh.userData.sculptId === 'mantle') === (id === 'armSpread')) return;
    const from = held.from[index];
    for (let i = 0; i < from.length; i += 3) {
      if (id === 'headHeight') surface.target[i + 1] = 0.5 + (from[i + 1] - 0.5) * ratio;
      else { surface.target[i] = from[i] * ratio; surface.target[i + 2] = from[i + 2] * ratio; }
    }
  });
}
for (const id of ['headWidth', 'headHeight', 'armSpread']) {
  $(id).oninput = () => shapeSlider(id);
  $(id).onchange = () => { $(id).dataset.last = $(id).value; held = null; };
}
$('resetShape').onclick = () => {
  remember();
  surfaces.forEach(({surface}) => surface.target.set(surface.original));
  resetSliders();
};
$('resetCamera').onclick = resetCamera;

let swimming = false, calm = -1;
function swim(on) {
  swimming = on;
  $('swim').setAttribute('aria-pressed', String(on));
}
$('swim').onclick = () => {
  if (!swimming && tool !== 'orbit') useTool('orbit');
  swim(!swimming);
};
const pick = list => list[Math.floor(Math.random() * list.length)];
$('surprise').onclick = () => {
  for (const name of ['expression', 'eyewear', 'hat', 'pattern']) pick(all(`input[name=${name}]`)).checked = true;
  const clay = new THREE.Color(pick(CLAYS)[1]);
  $('clayColor').value = hex(clay.getHex());
  $('patternColor').value = hex(clay.clone().lerp(new THREE.Color(pick(['#ffffff', '#ffe0a0', '#143b5a'])), 0.5).getHex());
  const [first, second] = Object.keys(PROPS).sort(() => Math.random() - 0.5);
  $('propSelect').value = first;
  $('secondProp').value = Math.random() < 0.5 ? second : '';
  markSwatch();
  dress();
  reaction = 1;
  agent.userData.waterSound?.('appear');
};

// ---------- saving ----------
function say(...nodes) {
  $('saveStatus').replaceChildren(...nodes);
  $('saveStatus').hidden = false;
}
$('saveAgent').onclick = () => {
  const next = readForm(), others = loadAgents().filter(a => a.id !== next.id);
  if (!next.name || !next.desc) { openTab('agent'); say('Give your agent a name and a purpose first.'); return; }
  if (others.length >= AGENT_LIMIT) { openTab('agent'); say(`Your reef holds ${AGENT_LIMIT} custom agents. Remove one below to make room.`); return; }
  // Untouched clay is not stored: the standard shape is already part of the app.
  const touched = surfaces.some(({surface}) => surface.target.some((value, i) => Math.abs(value - surface.original[i]) > 1e-4));
  if (touched) next.shape = Object.fromEntries(surfaces.map(({mesh, surface}) => [mesh.userData.sculptId, Array.from(surface.target, x => Number(x.toFixed(4)))]));
  next.template = `Act as ${next.name}, a ${next.role}. ${next.desc}\n\nResearch question: `;
  try { saveAgent(next); } catch { say('Storage is full. Your model is still here; clear old site data before saving.'); return; }
  config = next;
  const link = document.createElement('a');
  link.href = `index.html?agent=${encodeURIComponent(next.id)}`;
  link.textContent = 'Meet your agent in the reef →';
  say('Saved on this device. ', link);
  listSaved();
};
function listSaved() {
  const saved = loadAgents();
  $('savedAgents').replaceChildren(...saved.map(item => {
    const row = document.createElement('div'), open = document.createElement('button'), remove = document.createElement('button'), dot = document.createElement('i');
    row.className = 'saved-agent';
    open.type = remove.type = 'button';
    dot.style.background = hex(item.color);
    open.append(dot, `${item.name} · ${item.role}`);
    open.onclick = () => { writeForm(item); build(item); say(`Editing ${item.name}. Save to my reef keeps the changes.`); };
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove ${item.name}`);
    remove.onclick = () => {
      if (remove.dataset.sure) { removeAgent(item.id); listSaved(); say(`${item.name} was removed from your reef.`); return; }
      remove.dataset.sure = 'yes';
      remove.textContent = 'Really remove?';
      setTimeout(() => { delete remove.dataset.sure; remove.textContent = 'Remove'; }, 3500);
    };
    row.append(open, remove);
    return row;
  }));
  if (!saved.length) $('savedAgents').textContent = `None yet. Up to ${AGENT_LIMIT} live in your reef, saved on this device.`;
}
$('newClay').onclick = () => {
  config = null;
  build(readForm());
  say('Fresh clay is ready on the turntable.');
};

// ---------- start ----------
const wanted = loadAgents().find(a => a.id === new URLSearchParams(location.search).get('agent'));
if (wanted) writeForm(wanted);
markSwatch();
build(wanted || readForm());
listSaved();
openTab('look');

let last = performance.now(), time = 0, details = 0, stale = false, width = 0, height = 0;
const seat = new THREE.Object3D(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function settleClay(dt, now) {
  let moving = false;
  for (const {mesh, surface} of surfaces) {
    if (!surface.step(dt, +$('softness').value / 100)) continue;
    moving = true;
    mesh.geometry.attributes.position.needsUpdate = true;
    refreshNormals(mesh);
    mesh.geometry.computeBoundingSphere();
  }
  stale ||= moving;
  // Suckers, face and hat ride on the clay. They are rebuilt a few times a second, then once it rests.
  if (stale && (!moving || now - details > (coarse ? 260 : 120))) { refreshSculptDetails(agent); details = now; stale = moving; }
}
whileVisible(canvas, now => {
  const passed = (now - last) / 1000, dt = Math.min(Math.max(passed, 0), 0.05);
  last = now;
  adaptResolution(passed);
  if (canvas.clientWidth !== width || canvas.clientHeight !== height) {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    renderer.setSize(Math.max(1, width), Math.max(1, height), false);
    camera.aspect = Math.max(1, width) / Math.max(1, height);
    camera.updateProjectionMatrix();
  }
  time += dt;
  controls.update();
  settleClay(dt, now);
  reaction *= Math.exp(-dt * 4);
  calm += ((swimming ? 0.7 : -1) - calm) * (1 - Math.exp(-dt * 4));
  const wobble = Math.sin(now * 0.022) * reaction, {body} = agent.userData, float = (calm + 1) / 1.7;
  body.rotation.z = wobble * 0.045 + reactionSide * reaction * 0.035;
  body.position.y = Math.abs(wobble) * 0.035 + float * (0.42 + Math.sin(time * 0.9) * 0.16);
  animateAgent(agent, time, dt, {activity: calm, sway: float * 0.08, lookAt: camera.position});
  if (!still) {
    drift.forEach((b, i) => {
      b.y = (b.y + b.speed * dt) % 6;
      seat.position.set(b.x + Math.sin(time + i) * 0.1, b.y, b.z);
      seat.scale.setScalar(b.size);
      seat.updateMatrix();
      bubbles.setMatrixAt(i, seat.matrix);
    });
    bubbles.instanceMatrix.needsUpdate = true;
  }
  renderer.render(scene, camera);
});
