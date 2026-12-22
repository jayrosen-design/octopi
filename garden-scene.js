// Terrain, ocean, light and camera shared by the full Garden and the research demo.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {clayOcean} from './clay-ocean.js?v=2';
import {clayTexture,clayAlbedo,reflectionEnvironment} from './clay-texture.js';
import {coarse,mergeGroup,adaptiveResolution,whileVisible} from './clay-scene.js';

export async function gardenScene(canvas,{position,target}){
 const scene=new THREE.Scene();scene.background=new THREE.Color('#83bdc9');scene.fog=new THREE.FogExp2('#83bdc9',.007);
 const renderer=new THREE.WebGPURenderer({canvas,antialias:true,alpha:false});
 await renderer.init();scene.environment=reflectionEnvironment();scene.environmentIntensity=.7;
 const adaptResolution=adaptiveResolution(renderer,coarse?2:1.5);renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
 const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,160);camera.position.set(...position);
 const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(...target);controls.enableDamping=true;controls.minDistance=6;controls.maxDistance=65;controls.maxPolarAngle=Math.PI*.48;controls.minPolarAngle=.18;
 scene.add(new THREE.HemisphereLight('#e2fff4','#65848d',1.8));const sun=new THREE.DirectionalLight('#fff5d4',2.2);sun.position.set(-12,24,18);scene.add(sun);renderer.shadowMap.enabled=true;sun.castShadow=true;sun.shadow.mapSize.setScalar(coarse?1024:2048);Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:75});sun.shadow.bias=-.001;sun.shadow.normalBias=.05;const fill=new THREE.DirectionalLight('#81dbee',1.6);fill.position.set(14,10,-25);scene.add(fill);
 const terrainTexture=clayTexture(22),propTexture=clayTexture(2.5),propAlbedo=clayAlbedo(propTexture);const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.9,map:propAlbedo,bumpMap:propTexture,bumpScale:.14});const sand=mat('#d2b590');sand.bumpMap=terrainTexture;sand.map=clayAlbedo(terrainTexture);sand.bumpScale=.5;const ground=new THREE.Mesh(new THREE.PlaneGeometry(140,140,72,72),sand);ground.rotation.x=-Math.PI/2;ground.position.y=-.3;ground.receiveShadow=true;scene.add(ground);const gp=ground.geometry.attributes.position;for(let i=0;i<gp.count;i++){const x=gp.getX(i),y=gp.getY(i),r=Math.hypot(x,y);gp.setZ(i,-Math.max(0,r-39)*1.2);}ground.geometry.computeVertexNormals();
 let seed=7;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const movable=[];
 const ocean=clayOcean(scene);
 const sphereGeo=new THREE.SphereGeometry(1,14,9),pebbleMats=['#a3bfc1','#b3c6bf'].map(mat),coralMats=['#ee6ca8','#ffb347','#2cd5b8','#aa88f4'].map(mat);
 function blob(parent,x,y,z,sx,sy,sz,m){const mesh=new THREE.Mesh(sphereGeo,m);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.receiveShadow=true;parent.add(mesh);if(parent===scene&&sx<3){mesh.name='Clay pebble';movable.push(mesh);}return mesh;}
 for(let i=0;i<(coarse?55:115);i++){const x=(rand()-.5)*72,z=(rand()-.5)*65;blob(scene,x,-.05,z,.4+rand()*1.3,.2+rand()*.6,.4+rand(),pebbleMats[i%2]);}
 function coral(x,z,color){const group=new THREE.Group();group.position.set(x,0,z);scene.add(group);for(let j=0;j<5;j++){const height=.6+rand()*1.7;const branch=blob(group,(rand()-.5)*1.5,height/2,(rand()-.5),.18,height/2,.18,color);branch.rotation.z=(rand()-.5)*.8;blob(group,branch.position.x+.3,height*.65,branch.position.z,.42,.13,.15,color).rotation.z=.7;}group.name='Clay coral';movable.push(mergeGroup(group));return group;}
 for(let j=0;j<20;j++)coral((rand()-.5)*65,(rand()-.5)*55,coralMats[j%4]);
 addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
 // Calls frame(seconds of animation, dt) before each picture, and rests while the page is out of sight.
 function run(frame){let last=performance.now(),time=0;whileVisible(renderer.domElement,now=>{const passed=(now-last)/1000,dt=Math.min(Math.max(passed,0),.04);last=now;adaptResolution(passed);if(!world.paused)time+=dt;ocean.update(time);frame(time,dt);controls.update();renderer.render(scene,camera);});}
 const world={scene,camera,controls,renderer,movable,run,paused:matchMedia('(prefers-reduced-motion: reduce)').matches};
 return world;
}
