// Shared performance helpers for every 3D page: fewer draw calls, a resolution that follows the
// device's real speed, and render loops that stop when nobody can see them.
import * as THREE from 'three';

export const coarse = matchMedia('(pointer: coarse)').matches || innerWidth <= 800;

// Bakes a group's meshes into one mesh per material, in the group's own space.
export function mergeGroup(group) {
  group.updateMatrixWorld(true);
  const toLocal = group.matrixWorld.clone().invert(), byMaterial = new Map();
  group.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    if (!byMaterial.has(o.material)) byMaterial.set(o.material, []);
    byMaterial.get(o.material).push(o);
  });
  const merged = [...byMaterial].map(([material, meshes]) => {
    const position = [], normal = [], uv = [], index = [], point = new THREE.Vector3(), matrix = new THREE.Matrix4(), turn = new THREE.Matrix3();
    for (const mesh of meshes) {
      const g = mesh.geometry, base = position.length / 3;
      matrix.multiplyMatrices(toLocal, mesh.matrixWorld); turn.getNormalMatrix(matrix);
      for (let i = 0; i < g.attributes.position.count; i++) {
        point.fromBufferAttribute(g.attributes.position, i).applyMatrix4(matrix); position.push(point.x, point.y, point.z);
        point.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(turn).normalize(); normal.push(point.x, point.y, point.z);
        uv.push(g.attributes.uv.getX(i), g.attributes.uv.getY(i));
      }
      for (const i of g.index.array) index.push(base + i);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
    const mesh = new THREE.Mesh(g, material);
    mesh.castShadow = meshes.some(m => m.castShadow); mesh.receiveShadow = meshes.some(m => m.receiveShadow);
    return mesh;
  });
  group.clear(); group.add(...merged);
  return group;
}

// Starts at the sharpest setting the screen can use and steps down only if frames run late.
export function adaptiveResolution(renderer, max = coarse ? 2 : 1.75, min = 0.85) {
  const top = Math.min(devicePixelRatio, max);
  let ratio = top, total = 0, frames = 0, settle = 60, calm = 0;
  renderer.setPixelRatio(ratio);
  return dt => {
    if (settle-- > 0) return; // shader compilation makes the first second unrepresentative
    total += dt; frames++;
    if (frames < 40) return;
    const average = total / frames; total = frames = 0;
    let next = ratio;
    if (average > 1 / 38) { next = Math.max(min, ratio * 0.82); calm = 0; } else if (average < 1 / 55 && ++calm > 3) { next = Math.min(top, ratio * 1.12); calm = -6; }
    if (Math.abs(next - ratio) < 0.02) return;
    ratio = next; settle = 20; renderer.setPixelRatio(ratio);
  };
}

// Runs frame(now) only while the element is rendered and the tab is visible.
export function whileVisible(element, frame) {
  let shown = true, running = false;
  const loop = now => { if (!shown || document.hidden) { running = false; return; } requestAnimationFrame(loop); frame(now); };
  const wake = () => { if (!running && shown && !document.hidden) { running = true; requestAnimationFrame(loop); } };
  const set = value => { shown = value; wake(); };
  document.addEventListener('visibilitychange', wake);
  if ('contentVisibility' in document.documentElement.style && getComputedStyle(element).contentVisibility === 'auto') element.addEventListener('contentvisibilityautostatechange', e => set(!e.skipped));
  else new IntersectionObserver(entries => set(entries[entries.length - 1].isIntersecting), {rootMargin: '200px'}).observe(element);
  wake();
}
