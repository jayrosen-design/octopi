// Living octopi inside ordinary page layout: one transparent canvas lies over a container and draws an
// animated octopus in each slot, so a whole row of cards costs a single WebGL context and a single pass.
import * as THREE from 'three';
import {animateAgent, makeClayAgent} from './clay-agent.js?v=rig1';
import {adaptiveResolution, whileVisible} from './clay-scene.js';
import {reflectionEnvironment} from './clay-texture.js';

const HEIGHT = 2.75; // an octopus with a hat, in its own units
// slots: [{element, agent, turn, near}]; a higher `near` stands in front. Each octopus is as tall as its element and stands in its centre.
export async function lineup(host, slots) {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGPURenderer({canvas, antialias: true, alpha: true});
  await renderer.init();
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const adaptResolution = adaptiveResolution(renderer);
  host.style.position = 'relative';
  host.append(canvas);

  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000);
  camera.position.z = 2000;
  scene.environment = reflectionEnvironment();
  scene.environmentIntensity = 0.35;
  scene.add(new THREE.HemisphereLight('#f2ffff', '#5d8f97', 2));
  const sun = new THREE.DirectionalLight('#fff0d5', 2.6), rim = new THREE.DirectionalLight('#9ff0ff', 1.6);
  sun.position.set(-3, 5, 6);
  rim.position.set(4, 3, -4);
  scene.add(sun, rim);

  const crew = slots.map(({element, agent, turn = 0, near = 0}, i) => {
    const octopus = makeClayAgent({...agent, x: 0, z: 0}, {detail: 'near'});
    octopus.rotation.x = 0.16; // seen slightly from above, like the reef
    scene.add(octopus);
    const slot = {element, octopus, turn, near, hop: 0, beat: i * 1.7};
    element.addEventListener('pointerenter', () => { slot.hop = Math.max(slot.hop, 0.6); });
    element.addEventListener('click', () => { slot.hop = 1; octopus.userData.waterSound?.('pop'); });
    return slot;
  });

  const eyes = new THREE.Vector3(), mouse = {x: 0, y: 0, seen: false};
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true; }, {passive: true});
  let width = 0, height = 0, places = [], frames = 0, last = performance.now(), time = 0, drawn = false;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function measure() {
    const box = host.getBoundingClientRect();
    width = host.clientWidth;
    height = host.scrollHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    Object.assign(camera, {left: -width / 2, right: width / 2, top: height / 2, bottom: -height / 2});
    camera.updateProjectionMatrix();
    places = crew.map(({element}) => {
      const r = element.getBoundingClientRect();
      return {x: r.left - box.left - host.clientLeft + host.scrollLeft + r.width / 2, y: r.top - box.top - host.clientTop + host.scrollTop + r.height, size: r.height, shown: r.width > 0};
    });
    frames = 0;
  }
  const resized = new ResizeObserver(measure);
  resized.observe(host);
  crew.forEach(slot => resized.observe(slot.element));
  measure();

  whileVisible(canvas, now => {
    const passed = (now - last) / 1000, dt = Math.min(Math.max(passed, 0), 0.05);
    last = now;
    if (!width || (still && frames++ > 6)) return;
    adaptResolution(passed);
    if (!still) time += dt;
    const box = mouse.seen ? canvas.getBoundingClientRect() : null;
    crew.forEach((slot, i) => {
      const {octopus, turn, beat} = slot, place = places[i], {body} = octopus.userData, scale = place.size / HEIGHT;
      octopus.visible = place.shown;
      slot.hop = Math.max(0, slot.hop - dt * 1.4);
      const hop = Math.sin(slot.hop * Math.PI), breath = Math.sin(time * 1.6 + beat);
      octopus.scale.setScalar(scale);
      octopus.position.set(place.x - width / 2, height / 2 - place.y + place.size * 0.03, slot.near * 400);
      octopus.rotation.y = turn + Math.sin(time * 0.4 + beat) * 0.16;
      body.position.y = 0.05 + (breath + 1) * 0.03 + hop * 0.32;
      body.scale.set(1 - breath * 0.012 - hop * 0.05, 1 + breath * 0.018 + hop * 0.08, 1 - breath * 0.012 - hop * 0.05);
      body.rotation.z = Math.sin(time * 0.7 + beat) * 0.03 + Math.sin(slot.hop * 14) * slot.hop * 0.06;
      if (box) eyes.set(mouse.x - box.left - width / 2, height / 2 - (mouse.y - box.top), place.size * 2.4); else eyes.set(place.x - width / 2, height / 2 - place.y + place.size * 0.5, 900);
      animateAgent(octopus, time, dt, {activity: 0.15 + hop * 0.6, sway: 0.03, lookAt: eyes});
    });
    renderer.render(scene, camera);
    if (!drawn) { drawn = true; for (const {element} of crew) element.querySelector('img')?.style.setProperty('visibility', 'hidden'); }
  });
  return {canvas, crew};
}
// Starts a lineup only once its container comes near the screen.
export function lineupWhenSeen(host, slots) {
  const watch = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    watch.disconnect();
    lineup(host, slots()).catch(error => { console.warn('The living octopi could not start; their pictures stay.', error); });
  }, {rootMargin: '300px'});
  watch.observe(host);
}
