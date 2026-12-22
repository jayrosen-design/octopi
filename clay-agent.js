import {attachWaterVoice} from './water-audio.js?v=3';
import * as THREE from 'three';
import {PROPS,clayProp} from './clay-props.js';
export {PROPS};
import {ClayBuilder,EXPRESSIONS,FACE,PART,PATTERNS,addCrownDots,addFace,addHat,bendPoint,clayMaterial,clayState,suckerCup,thinGrid} from './clay-rig.js';
export {loadAgents,saveAgent,removeAgent,AGENT_LIMIT} from './agent-store.js';

export function curledArm(i){
 const angle=i*Math.PI/4+.2,points=[];
 for(let j=0;j<=12;j++){
  const u=j/12,r=.10+1.03*u,y=.62-.45*Math.sin(u*Math.PI*.65);
  points.push(new THREE.Vector3(Math.cos(angle)*r,y,Math.sin(angle)*r));
 }
 // Upright spirals keep their silhouette, like hand-rolled ropes of clay.
 for(let j=1;j<=17;j++){
  const u=j/17,theta=-Math.PI/2+u*Math.PI*1.7,radius=.40*(1-u*.62);
  const along=1.13+Math.cos(theta)*radius;
  const y=.60+Math.sin(theta)*radius;
  points.push(new THREE.Vector3(Math.cos(angle)*along,y,Math.sin(angle)*along));
 }
 return new THREE.CatmullRomCurve3(points,false,'centripetal');
}
// Grid sizes are part of the saved-shape format: a sculpted agent stores every one of these vertices.
const ARM={rows:49,columns:15},HEAD={rows:57,columns:49};
function tube(curve){
 const segments=ARM.rows-1,radial=ARM.columns-1,frames=curve.computeFrenetFrames(segments,false),p=[],n=[],uv=[],index=[];
 for(let i=0;i<=segments;i++){
  const u=i/segments,point=curve.getPointAt(u),r=.235*Math.pow(1-u,1.2)+.023;
  for(let j=0;j<=radial;j++){
   const a=j/radial*Math.PI*2;
   const normal=frames.normals[i].clone().multiplyScalar(-Math.cos(a)).addScaledVector(frames.binormals[i],Math.sin(a));
   p.push(point.x+normal.x*r,point.y+normal.y*r,point.z+normal.z*r);n.push(normal.x,normal.y,normal.z);uv.push(j/radial,u);
  }
 }
 for(let i=0;i<segments;i++)for(let j=0;j<radial;j++){const a=i*(radial+1)+j,b=a+radial+1;index.push(a,b,a+1,b,b+1,a+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);return g;
}
function mantle(){
 const P=[[0,.48],[.36,.50],[.46,.64],[.34,.88],[.36,1.06],[.52,1.25],[.70,1.50],[.73,1.78],[.60,2.05],[.33,2.22],[0,2.27]].map(([r,y])=>new THREE.Vector2(r,y));
 const g=new THREE.LatheGeometry(new THREE.SplineCurve(P).getPoints(HEAD.columns-1),HEAD.rows-1),hp=g.attributes.position;
 for(let j=0;j<hp.count;j++){const x=hp.getX(j),y=hp.getY(j),z=hp.getZ(j),angle=Math.atan2(z,x);const dent=1+.015*Math.sin(angle*5+y*9)+.009*Math.sin(angle*11-y*5);hp.setXYZ(j,x*dent,y,z*dent);}
 smoothNormals(g,HEAD);return g;
}
// Both grids wrap around, so the first and last line of vertices sit on each other. Averaging their
// normals removes the crease that otherwise runs down the front of the head.
export function smoothNormals(g,grid){
 g.computeVertexNormals();const n=g.attributes.normal,{rows,columns}=grid,v=new THREE.Vector3(),w=new THREE.Vector3();
 const pairs=grid===HEAD?Array.from({length:columns},(_,c)=>[c,(rows-1)*columns+c]):Array.from({length:rows},(_,r)=>[r*columns,r*columns+columns-1]);
 for(const [a,b] of pairs){v.fromBufferAttribute(n,a).add(w.fromBufferAttribute(n,b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);}
}
let blankClay=null;
function restShapes(){return blankClay||={head:mantle(),arms:Array.from({length:8},(_,i)=>{const curve=curledArm(i);return {curve,geometry:tube(curve),cups:cupPlaces(curve),tip:curve.getPointAt(1)};})};}
// Two staggered rows of suckers under each arm: [position, facing, size].
function cupPlaces(curve){
 const up=new THREE.Vector3(0,1,0),places=[];
 for(let k=0;k<12;k++){
  const u=.17+k*.061,point=curve.getPointAt(u),tangent=curve.getTangentAt(u),side=new THREE.Vector3().crossVectors(tangent,up).normalize(),underside=new THREE.Vector3().crossVectors(tangent,side).normalize(),radius=.235*Math.pow(1-u,1.2)+.023;
  // Slight forward roll exposes the cup rims along the curled tips.
  for(const s of [-.6,.6]){const normal=underside.clone().multiplyScalar(.64).addScaledVector(side,s).normalize();places.push([point.clone().addScaledVector(normal,radius*.94),normal,.084*(1-u*.62)]);}
 }
 return places;
}
// The untouched clay, vertex by vertex, in the same layout as a saved shape.
export function blankShape(){const rest=restShapes();return Object.fromEntries([['mantle',rest.head],...rest.arms.map((arm,i)=>['arm-'+i,arm.geometry])].map(([id,g])=>[id,g.attributes.position.array.slice()]));}
export function refreshNormals(mesh){smoothNormals(mesh.geometry,mesh.userData.sculptId==='mantle'?HEAD:ARM);}
function sculpted(geometry,points,grid){
 const p=geometry.attributes.position;
 if(!Array.isArray(points)||points.length!==p.array.length||!points.every(Number.isFinite))return geometry;
 const g=geometry.clone();g.attributes.position.array.set(points);smoothNormals(g,grid);return g;
}
// How far the clay under a point moved when the arm was sculpted, so suckers and tips stay attached.
function drift(rest,shaped,point){
 if(rest===shaped)return new THREE.Vector3();
 const a=rest.attributes.position.array,b=shaped.attributes.position.array;let best=0,min=Infinity;
 for(let j=0;j<a.length;j+=3){const d=(a[j]-point.x)**2+(a[j+1]-point.y)**2+(a[j+2]-point.z)**2;if(d<min){min=d;best=j;}}
 return new THREE.Vector3(b[best]-a[best],b[best+1]-a[best+1],b[best+2]-a[best+2]);
}
export function headAnchors(head){
 const p=head.attributes.position,n=head.attributes.normal;
 return {crown:new THREE.Vector3().fromBufferAttribute(p,HEAD.columns-1),surfaceAt(u,v){const i=Math.round(u*(HEAD.rows-1))*HEAD.columns+Math.round(v*(HEAD.columns-1));return {point:new THREE.Vector3().fromBufferAttribute(p,i),normal:new THREE.Vector3().fromBufferAttribute(n,i)};}};
}
export function agentLook(a){return {expression:'curious',eyewear:'none',hat:'none',pattern:'plain',dots:true,...a.look};}
const armShade=p=>.66+.34*Math.min(1,Math.max(0,(Math.hypot(p.x,p.z)-.2)/.5)),headShade=p=>.74+.26*Math.min(1,Math.max(0,(p.y-.62)/.45));
export const skinParts={arm:(i,lift)=>({part:PART.arm,side:i,lift,uvScale:[1,3],shade:armShade}),head:{part:PART.body,uvScale:[2,1.8],shade:headShade}};
export function faceGeometry(look,head,fine=false){
 const b=new ClayBuilder(),{crown,surfaceAt}=headAnchors(head);addFace(b,look,fine);addHat(b,look.hat,crown);if(look.dots)addCrownDots(b,surfaceAt);return b.build();
}
const LIFT={tool:.32,free:.17};
const cache=new Map();
function wholeGeometry(a,detail,toolArms){
 const look=agentLook(a),key=a.shape?null:JSON.stringify([detail,toolArms,look.expression,look.eyewear,look.hat,look.dots]);
 if(key&&cache.has(key))return cache.get(key);
 const near=detail==='near',rest=restShapes(),b=new ClayBuilder();
 const head=sculpted(rest.head,a.shape?.mantle,HEAD);
 b.add(thinGrid(head,HEAD.rows,HEAD.columns,near?2:4,near?2:3),skinParts.head);
 const cup=suckerCup(near?8:6),z=new THREE.Vector3(0,0,1),turn=new THREE.Quaternion(),tipBall=new THREE.SphereGeometry(.024,8,6);
 const tips=rest.arms.map((arm,i)=>{
  const shape=sculpted(arm.geometry,a.shape?.['arm-'+i],ARM),part=skinParts.arm(i,toolArms.includes(i)?LIFT.tool:LIFT.free);
  b.add(thinGrid(shape,ARM.rows,ARM.columns,near?2:3,near?1:2),part);
  arm.cups.forEach(([point,normal,size],k)=>{if(!near&&k%4>1)return;const at=point.clone().add(drift(arm.geometry,shape,point)),s=near?size:size*1.25;b.add(cup,{...part,cup:1,matrix:new THREE.Matrix4().compose(at,turn.setFromUnitVectors(z,normal),new THREE.Vector3(s,s,s))});});
  const tip=arm.tip.clone().add(drift(arm.geometry,shape,arm.tip));b.add(tipBall,{...part,matrix:new THREE.Matrix4().setPosition(tip)});return tip;
 });
 const face=new ClayBuilder(),{crown,surfaceAt}=headAnchors(head);addFace(face,look,near);addHat(face,look.hat,crown);if(look.dots)addCrownDots(face,surfaceAt);
 const geometry=mergeBuilt(b,face);geometry.computeBoundingBox();geometry.computeBoundingSphere();geometry.boundingSphere.radius+=.6;geometry.userData={shared:true,tips};
 if(key)cache.set(key,geometry);
 return geometry;
}
function mergeBuilt(a,b){const base=a.position.length/3;for(const k of ['position','normal','uv','tint','surface','rig'])for(const v of b[k])a[k].push(v);for(const i of b.index)a.index.push(i+base);return a.build();}

// Two simple volumes stand in for thousands of triangles when picking, and make a fair target for a thumb.
const VOLUMES=[[new THREE.Vector3(0,1.5,0),new THREE.Vector3(.76,.86,.74)],[new THREE.Vector3(0,.52,0),new THREE.Vector3(1.5,.55,1.5)]];
const inverse=new THREE.Matrix4(),localRay=new THREE.Ray(),unit=new THREE.Sphere(new THREE.Vector3(),1),spot=new THREE.Vector3();
function pickOctopus(raycaster,hits){
 let best=null;
 for(const [centre,radii] of VOLUMES){
  localRay.copy(raycaster.ray).applyMatrix4(inverse.copy(this.matrixWorld).invert());localRay.origin.sub(centre).divide(radii);localRay.direction.divide(radii).normalize();
  if(!localRay.intersectSphere(unit,spot))continue;
  const normal=spot.clone().divide(radii).normalize(),point=spot.clone().multiply(radii).add(centre).applyMatrix4(this.matrixWorld),distance=raycaster.ray.origin.distanceTo(point);
  if(distance>=raycaster.near&&distance<=raycaster.far&&(!best||distance<best.distance))best={distance,point,object:this,face:{normal}};
 }
 if(best)hits.push(best);
}

// detail: 'near' for the crew and portraits, 'far' for the Garden, 'sculpt' for the workshop's editable grids.
export function makeClayAgent(a,{detail='near'}={}){
 const g=new THREE.Group();g.name=a.id;g.position.set(a.x||0,0,a.z||0);g.userData.agent=a;
 const body=new THREE.Group();g.add(body);
 const clay=clayState(a.color??0x2a95b5,a.cupColor??0xe8c5a0);clay.motion.y=Math.random()*10;
 Object.assign(g.userData,{body,clay,detail,mat:{color:clay.skin},suck:{color:clay.cup},tentacles:[],sculptMeshes:[],hover:0,seed:clay.motion.y,home:g.position.clone(),gather:0,talk:0,gaze:new THREE.Vector3(),nextBlink:1+Math.random()*3});
 for(let i=0;i<8;i++){const arm=new THREE.Group(),tip=new THREE.Object3D();arm.userData.armIndex=i;arm.userData.tip=tip;tip.position.copy(restShapes().arms[i].tip);arm.add(tip);body.add(arm);g.userData.tentacles.push(arm);}
 let voiceMesh;
 if(detail==='sculpt'){
  const rest=restShapes(),mesh=(geometry,name)=>{const m=new THREE.Mesh(geometry,clayMaterial());m.castShadow=m.receiveShadow=true;m.userData={clay,root:g,sculptId:name};if(name)g.userData.sculptMeshes.push(m);return m;};
  const paint=(geometry,part)=>{const b=new ClayBuilder().add(geometry,part).build();b.userData={};return b;};
  const head=mesh(paint(sculpted(rest.head,a.shape?.mantle,HEAD),skinParts.head),'mantle');head.name='mantle';body.add(head);voiceMesh=head;
  rest.arms.forEach((arm,i)=>{const m=mesh(paint(sculpted(arm.geometry,a.shape?.['arm-'+i],ARM),skinParts.arm(i,LIFT.free)),'arm-'+i);g.userData.tentacles[i].add(m);});
  const cups=mesh(new THREE.BufferGeometry(),'');delete cups.userData.sculptId;g.userData.cups=cups;body.add(cups);
  const face=mesh(new THREE.BufferGeometry(),'');delete face.userData.sculptId;g.userData.face=face;body.add(face);
 }else{const mesh=new THREE.Mesh(new THREE.BufferGeometry(),clayMaterial());mesh.name='mantle';mesh.userData={clay,root:g};mesh.castShadow=mesh.receiveShadow=true;mesh.raycast=pickOctopus;body.add(mesh);g.userData.mesh=voiceMesh=mesh;}
 dressAgent(g,a);attachWaterVoice(g,voiceMesh);return g;
}
// Give an existing octopus a new identity: colours, pattern, face, hat and tools.
export function dressAgent(g,a){
 const {clay}=g.userData,look=agentLook(a);g.userData.agent=a;
 clay.skin.set(a.color??0x2a95b5);
 if(a.cupColor!=null)clay.cup.set(a.cupColor);else clay.cup.copy(clay.skin).lerp(new THREE.Color(0xffe3c4),.62);
 clay.pattern=Math.max(0,PATTERNS.indexOf(look.pattern));
 if(look.patternColor!=null)clay.ink.set(look.patternColor);else clay.ink.copy(clay.skin).lerp(new THREE.Color(0xffffff),.45);
 g.userData.lid=(EXPRESSIONS[look.expression]||EXPRESSIONS.curious).lid;
 equipAgentTools(g,a);
 if(g.userData.detail==='sculpt')refreshSculptDetails(g,look);
 else{const toolArms=g.userData.tentacles.flatMap((arm,i)=>arm.userData.heldTool?[i]:[]),old=g.userData.mesh.geometry;g.userData.mesh.geometry=wholeGeometry(a,g.userData.detail,toolArms);if(old.userData.shared&&![...cache.values()].includes(old))old.dispose();g.userData.mesh.geometry.userData.tips.forEach((tip,i)=>{g.userData.tentacles[i].userData.rest=tip;});}
}
// The workshop keeps skin grids editable, so suckers and face are rebuilt on top of them after each change.
export function refreshSculptDetails(g,look=agentLook(g.userData.agent)){
 const rest=restShapes(),b=new ClayBuilder(),cup=suckerCup(10),z=new THREE.Vector3(0,0,1),turn=new THREE.Quaternion(),tipBall=new THREE.SphereGeometry(.024,8,6),byId=Object.fromEntries(g.userData.sculptMeshes.map(m=>[m.userData.sculptId,m.geometry]));
 rest.arms.forEach((arm,i)=>{const shape=byId['arm-'+i],part=skinParts.arm(i,LIFT.free);
  for(const [point,normal,s] of arm.cups)b.add(cup,{...part,cup:1,matrix:new THREE.Matrix4().compose(point.clone().add(drift(arm.geometry,shape,point)),turn.setFromUnitVectors(z,normal),new THREE.Vector3(s,s,s))});
  const tip=arm.tip.clone().add(drift(arm.geometry,shape,arm.tip));b.add(tipBall,{...part,matrix:new THREE.Matrix4().setPosition(tip)});g.userData.tentacles[i].userData.rest=tip;});
 for(const [mesh,geometry] of [[g.userData.cups,b.build()],[g.userData.face,faceGeometry(look,byId.mantle,true)]]){mesh.geometry.dispose();mesh.geometry=geometry;geometry.computeBoundingSphere();geometry.boundingSphere.radius+=.6;}
}

// One item, sometimes two, on opposite sides so nothing hides the face. The other arms stay free to swim.
const TOOL_ARMS=[0,4];
let toolGlass=null;const toolShapes=new Map();
// Each prop is merged once and shared by every octopus that holds it.
function toolShape(type){
 if(toolShapes.has(type))return toolShapes.get(type);
 const model=clayProp(type),solid=new ClayBuilder(),glass=new ClayBuilder();let hasGlass=false;model.updateMatrixWorld(true);
 model.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(m.transparent)hasGlass=true;(m.transparent?glass:solid).add(o.geometry,{paint:[m.color.getHex(),m.roughness,m.metalness],matrix:o.matrixWorld});o.geometry.dispose();m.dispose();});
 const shape=[solid.build(),hasGlass?glass.build():null];for(const g of shape)if(g)g.userData.shared=true;toolShapes.set(type,shape);return shape;
}
// a.props lists what to hold (at most two); older saved agents name a single a.prop.
export function equipAgentTools(g,a){
 const types=(a.props||[a.prop||'lens']).filter(type=>PROPS[type]).slice(0,2);
 const leftHanded=[...(a.id||a.name||'')].reduce((n,c)=>n+c.charCodeAt(0),0)%2,arms=leftHanded?[...TOOL_ARMS].reverse():TOOL_ARMS;
 toolGlass||=new THREE.MeshStandardNodeMaterial({color:0xbdeff6,roughness:.08,metalness:.12,transparent:true,opacity:.34,depthWrite:false,side:THREE.DoubleSide});
 g.userData.armTasks=Array(8).fill('Free swimming');
 g.userData.tentacles.forEach((arm,i)=>{
  if(arm.userData.heldTool)arm.remove(arm.userData.heldTool);arm.userData.heldTool=null;
  const type=types[arms.indexOf(i)];
  if(!type)return;
  const tool=new THREE.Group(),model=new THREE.Group(),[solid,glass]=toolShape(type);
  const mesh=new THREE.Mesh(solid,clayMaterial());mesh.castShadow=g.userData.detail!=='far';mesh.receiveShadow=true;mesh.userData.root=g;model.add(mesh);
  if(glass){const lens=new THREE.Mesh(glass,toolGlass);lens.userData.root=g;model.add(lens);}
  tool.add(model);tool.name=PROPS[type][1];tool.userData.toolType=type;tool.userData.toolModel=model;
  holdTool(tool,arm.userData.tip.position);arm.add(tool);arm.userData.heldTool=tool;
  g.userData.armTasks[i]=tool.name;
 });
}
// The grip belongs in the middle of the curl, a little outside and above the very tip of the arm.
function holdTool(tool,tip){const r=Math.hypot(tip.x,tip.z)||1;tool.position.set(tip.x*(1+.11/r),tip.y+.08,tip.z*(1+.11/r));}

const local=new THREE.Vector3(),probeX=new THREE.Vector3(),probeZ=new THREE.Vector3(),nudge=new THREE.Vector3();
// One call per octopus per frame: swimming arms, held tools, blinking, gaze and speech.
// lookAt is a world position (or null for straight ahead); talking opens and closes the mouth.
export function animateAgent(g,time,dt,{activity=.6,sway=.08,lookAt=null,talking=false}={}){
 const u=g.userData,{clay}=u;clay.motion.set(time,u.seed,activity,sway);
 for(const arm of u.tentacles){
  const i=arm.userData.armIndex,held=arm.userData.heldTool;if(!held&&i)continue; // arm 0 also drives the swish sound
  const rest=arm.userData.rest||arm.userData.tip.position,tip=arm.userData.tip.position,lift=held?LIFT.tool:LIFT.free;
  bendPoint(rest,i,lift,clay,tip);if(!held)continue;
  bendPoint(nudge.copy(rest).setX(rest.x+.025),i,lift,clay,probeX);bendPoint(nudge.copy(rest).setZ(rest.z+.025),i,lift,clay,probeZ);
  holdTool(held,tip);
  held.rotation.set(Math.atan2(probeZ.y-tip.y,.025)*.6,-(Math.atan2(tip.z,tip.x)-Math.atan2(rest.z,rest.x)),-Math.atan2(probeX.y-tip.y,.025)*.6);
 }
 const ease=1-Math.exp(-7*dt);let yaw=0,pitch=0;
 if(lookAt){u.body.worldToLocal(local.copy(lookAt));local.sub(FACE);yaw=THREE.MathUtils.clamp(Math.atan2(local.x,Math.max(.4,local.z)),-.62,.62);pitch=THREE.MathUtils.clamp(-Math.atan2(local.y,Math.hypot(local.x,local.z)),-.45,.4);}
 clay.look.x+=(yaw-clay.look.x)*ease;clay.look.y+=(pitch-clay.look.y)*ease;
 u.nextBlink-=dt;const blink=u.nextBlink<.16?Math.sin(Math.max(0,.16-u.nextBlink)/.16*Math.PI):0;if(u.nextBlink<0)u.nextBlink=2.2+Math.random()*4;
 clay.look.z=Math.max(u.lid,blink);
 const mouth=talking?.35+.65*Math.abs(Math.sin(time*9.5+u.seed)*Math.sin(time*5.3)):0;clay.look.w+=(mouth-clay.look.w)*(1-Math.exp(-16*dt));
}
