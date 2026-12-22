import * as THREE from 'three';
import {reflectionEnvironment} from './clay-texture.js';
import {mergeGroup} from './clay-scene.js';

// Deterministic microstructure keeps reloads and visual reviews comparable.
let seed = 4817;
function random() { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; }

function surfaceTexture(sand = false) {
  const size = 256, data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const ripple = sand ? Math.sin(y * .31 + Math.sin(x * .045) * 2.4) * 27 : 0;
    const v = 165 + ripple + random() * (sand ? 35 : 70);
    const i = (y * size + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = v; data[i + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true; texture.needsUpdate = true;
  texture.repeat.set(sand ? 18 : 4, sand ? 18 : 4);
  return texture;
}

// WebGPU path: the same caustic tint expressed as TSL nodes, since onBeforeCompile GLSL is ignored there.
async function nodeCaustics(materials,time,swaying){
  try{
    const {Fn,uniform,positionWorld,positionLocal,modelWorldMatrix,sin,cos,abs,float,vec3,vec4,materialColor}=await import('three/tsl');
    const reefTime=uniform(0);time.node=reefTime;
    const caustics=Fn(()=>{
      const q=positionWorld.xz.mul(2.4);
      const a=sin(q.x.add(sin(q.y.add(reefTime.mul(.32))).mul(1.8)).add(reefTime.mul(.4)));
      const b=sin(q.y.mul(1.13).add(sin(q.x.mul(.8).sub(reefTime.mul(.23))).mul(1.6)));
      return float(1).sub(abs(a.add(b)).mul(.65)).max(0).pow(12);
    })();
    const tint=float(.94).add(caustics.mul(.30));
    // Coral bends more the taller it is, each piece on its own beat.
    const beat=modelWorldMatrix.mul(vec4(0,0,0,1)).x.mul(2.3).add(reefTime.mul(1.3)),height=positionLocal.y.max(0).pow(2).mul(.07);
    const sway=positionLocal.add(vec3(sin(beat.add(positionLocal.y)).mul(height),0,cos(beat.mul(.8)).mul(height)));
    for(const material of materials){if(!material.isNodeMaterial)continue;material.colorNode=materialColor.mul(tint);if(swaying.includes(material))material.positionNode=sway;material.needsUpdate=true;}
  }catch(error){console.warn('Reef caustics unavailable on this renderer.',error);}
}

export function enrichScene(scene, renderer, M, decor) {
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  M.sand.bumpMap=surfaceTexture(true); M.sand.bumpScale=.075; M.sand.roughness=.92;
  const time={value:0,node:null};
  const reefMaterials=[M.sand,M.sandDark,M.rock,M.rockLight,M.coralPink,M.coralMint,M.coralLilac,M.coralPeach,M.coralGreen];
  if(renderer.isWebGPURenderer){
    // The node renderer prefilters an equirect environment itself; PMREM from a GLSL scene is not needed.
    scene.environment=reflectionEnvironment(); scene.environmentIntensity=.3;
    nodeCaustics(reefMaterials,time,[M.coralPink,M.coralMint,M.coralLilac,M.coralPeach,M.coralGreen]);
  } else {
  // A soft underwater studio environment adds legible reflections to wet surfaces.
  const env = new THREE.Scene(); env.background = new THREE.Color(0x28617a);
  const top = new THREE.Mesh(new THREE.SphereGeometry(20,24,12),new THREE.MeshBasicMaterial({color:0x91cddb,side:THREE.BackSide}));
  env.add(top);
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(12,7),new THREE.MeshBasicMaterial({color:0xf1fbff}));
  panel.position.set(-3,10,4);panel.lookAt(0,0,0);env.add(panel);
  const pmrem=new THREE.PMREMGenerator(renderer), target=pmrem.fromScene(env,0);
  scene.environment=target.texture; scene.environmentIntensity=.24;
  pmrem.dispose();top.geometry.dispose();top.material.dispose();panel.geometry.dispose();panel.material.dispose();
  }
  const rim=new THREE.DirectionalLight(0x83e5fa,2.1);rim.position.set(-5,5,-6);scene.add(rim);
  scene.fog=new THREE.FogExp2(0x23677d,.025);
  // World-space animated caustics illuminate sand and reef without a moving spotlight.
  if(!renderer.isWebGPURenderer) for(const material of reefMaterials) {
    material.onBeforeCompile=shader=>{
      shader.uniforms.reefTime=time;
      shader.vertexShader='varying vec3 reefPosition;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nreefPosition=(modelMatrix*vec4(position,1.0)).xyz;');
      shader.fragmentShader='uniform float reefTime; varying vec3 reefPosition;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec2 q=reefPosition.xz*2.4;
        float a=sin(q.x+sin(q.y+reefTime*.32)*1.8+reefTime*.4);
        float b=sin(q.y*1.13+sin(q.x*.8-reefTime*.23)*1.6);
        float caustics=pow(max(0.0,1.0-abs(a+b)*.65),12.0);
        diffuseColor.rgb*=.94+caustics*.30;`);
    };
    material.customProgramCacheKey=()=> 'reef-caustic-v1';
  }
  // Faceted, eroded rock silhouettes replace perfectly smooth pebbles.
  decor.traverse(object=>{
    if(object.isMesh && (object.material===M.rock || object.material===M.rockLight)) {
      const p=object.geometry.attributes.position;
      for(let i=0;i<p.count;i++) {
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        const scale=1+.075*Math.sin(x*7+y*3)*Math.cos(z*5-y*4);
        p.setXYZ(i,x*scale,y*scale,z*scale);
      }
      object.geometry.computeVertexNormals();
    }
  });
  const stalks=[];
  const leafMat=new THREE.MeshStandardMaterial({color:0x2b927b,roughness:.5,side:THREE.DoubleSide});
  for(let i=0;i<22;i++) {
    const x=(i<11?-1:1)*(5.7+random()*2.5),z=-3+random()*6;
    const h=.7+random()*1.2;
    const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(),new THREE.Vector3(.12,h*.4,0),new THREE.Vector3(-.13,h*.75,.1),new THREE.Vector3(.1,h,.02)]);
    const stalk=new THREE.Mesh(new THREE.TubeGeometry(curve,12,.028,5,false),leafMat);stalk.position.set(x,.05,z);
    const root=new THREE.Group(); root.position.copy(stalk.position);stalk.position.set(0,0,0);root.add(stalk);
    for(let j=0;j<4;j++) { const u=.25+j*.17,p=curve.getPoint(u);const leaf=new THREE.Mesh(new THREE.SphereGeometry(.2,9,6),leafMat);leaf.scale.set(.35,1.4,.08);leaf.position.copy(p);leaf.rotation.z=(j%2?1:-1)*.65;root.add(leaf); }
    decor.add(root);stalks.push(mergeGroup(root));
  }
  const motesGeometry=new THREE.BufferGeometry(),positions=[];
  for(let i=0;i<300;i++)positions.push((random()-.5)*25,random()*10,(random()-.5)*20);
  motesGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  const motes=new THREE.Points(motesGeometry,new THREE.PointsMaterial({color:0xc4eff3,size:.024,transparent:true,opacity:.35,depthWrite:false}));scene.add(motes);
  return {update(t){time.value=t;if(time.node)time.node.value=t;motes.rotation.y=t*.007;stalks.forEach((s,i)=>{s.rotation.z=Math.sin(t*.75+i)*.075;});}};
}
