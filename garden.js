// Standalone Garden page: the garden world, full size, with piloting and grabbing.
import {navigatorVoice} from './navigator-voice.js';
import {clayGrab} from './clay-grab.js?v=attached5';
import {mountMusic} from './music.js?v=claypods1';
import {gardenScene} from './garden-scene.js';
import {gardenWorld,overviewFor} from './garden-world.js?v=5';
const $=id=>document.getElementById(id);
mountMusic($('musicToggle'),'reef');const voice=navigatorVoice({after:$('musicToggle')});
const overview=overviewFor(innerWidth/innerHeight),world=await gardenScene($('world'),overview),{scene,camera,controls,renderer,movable}=world;
$('renderMode').textContent=renderer.backend.isWebGPUBackend?'WebGPU · reflective lighting':'WebGL 2 · reflective lighting';

const garden=gardenWorld({scene,camera,controls,canvas:renderer.domElement,host:document.body,voice,freeRoam:true,metrics:{overview},collapsed:innerWidth<=800,status:text=>{$('worldStatus').textContent=text;}});
const motion=document.createElement('button');motion.type='button';motion.textContent=world.paused?'Resume swimming':'Pause swimming';motion.onclick=()=>{world.paused=!world.paused;motion.textContent=world.paused?'Resume swimming':'Pause swimming';};garden.elements.actions.append(motion);
const grab=clayGrab({scene,camera,controls,canvas:renderer.domElement,objects:[...movable,...garden.grabObjects],bounds:34,floor:0,onDrop:garden.onDrop,onTap:garden.onTap,status:garden.report,onPickup:garden.onPickup});
garden.setGrab(grab);
world.run((time,dt)=>{grab.update(dt);garden.update(time,dt);});
