import * as THREE from 'three';
import {collections,resumeResearch} from './research-store.js?v=home3';
import {bubbleShell,noteBead,linkThreads} from './clay-graph.js';
// Research bubbles float above the crew. Sources live inside each bubble as chips (favicon or number),
// mirrored by small beads on the sphere, so nothing drifts loose in the scene.
export function researchReef(scene,camera,octos,embedded=false){
 const layer=document.createElement('div');layer.id='research-bubbles';(document.getElementById('homeScene')||document.body).append(layer);
 const list=collections(),groups=[],projected=new THREE.Vector3(),size=new THREE.Vector3(),centre=new THREE.Vector3(),canvas=document.getElementById('stage');
 const show=(el,on)=>{if(el.hidden===on)el.hidden=!on;},put=(el,w,h)=>{el.style.translate=((projected.x*.5+.5)*w).toFixed(1)+'px '+((-projected.y*.5+.5)*h).toFixed(1)+'px';};
 const count=Math.min(6,Math.max(4,octos.length));
 function chip(source,index){
  const label=document.createElement('a');label.className='source-chip';label.title=source.title||'Source';label.textContent=String(index+1);
  try{const url=new URL(source.url);if(['http:','https:'].includes(url.protocol)){label.href=url.href;label.target='_blank';label.rel='noopener noreferrer';const img=document.createElement('img');img.src=url.origin+'/favicon.ico';img.alt='';img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();label.append(img);label.onclick=e=>e.stopPropagation();}}catch{}
  return label;
 }
 function anchor(item,source,index){
  const angle=index*2.4,position=new THREE.Vector3(Math.cos(angle)*.34,Math.sin(angle)*.3,Math.sin(angle*1.7)*.25);
  const mesh=noteBead(.05,'#ffdf9a');mesh.position.copy(position).multiplyScalar(1.6);item.root.add(mesh);
  const line=linkThreads([[new THREE.Vector3(),position]],.01);item.root.add(line);
  const label=chip(source,index);item.chips.append(label);
  item.nodes.push({label,position,mesh,line,title:source.title});
 }
 for(let i=0;i<count;i++){
   const record=embedded?{title:'Collecting evidence',kind:'Research',sources:[]}:list[i%list.length],owner=octos[i%octos.length],root=new THREE.Group();scene.add(root);
   const orb=bubbleShell(.53,'#abedf3');root.add(orb);
   const button=document.createElement('button');button.className='research-orb';button.title='Resume '+record.title;button.type='button';
   const badge=document.createElement('span');badge.className='orb-kind';badge.textContent=record.kind||'Saved research';
   const title=document.createElement('strong');title.textContent=record.title;
   const chips=document.createElement('span');chips.className='orb-sources';
   const meta=document.createElement('small');meta.textContent=`${record.sources?.length||0} sources · ${owner.userData.agent.name}`;
   const hint=document.createElement('span');hint.className='orb-resume';hint.textContent='Resume research ↗';button.append(badge,title,chips,meta,hint);
   // Orbs rest as a small count. Touch has no hover, so the first tap opens the card and the second resumes.
   button.onclick=()=>{if(matchMedia('(hover: none)').matches&&!button.classList.contains('open')){groups.forEach(g=>g.button.classList.toggle('open',g.button===button));return;}resumeResearch(record);};layer.append(button);
   const item={root,owner,button,chips,nodes:[],phase:i*1.7,orb,record,amount:0,targetScale:.53,merged:false};
   for(const [j,source] of (record.sources||[]).slice(0,4).entries())anchor(item,source,j);
   item.targetScale=.45+Math.cbrt(item.nodes.length||1)*.08;
   if(embedded){root.visible=false;button.hidden=true;}
   groups.push(item);
 }
 const speeches=groups.map(()=>{const el=document.createElement('details');el.className='agent-speech';el.hidden=true;const heading=document.createElement('summary');const body=document.createElement('p');el.append(heading,body);layer.append(el);return el;});
 const groupChat=document.createElement('details');groupChat.className='group-clay-chat';groupChat.hidden=true;groupChat.innerHTML='<summary>Shared clay chat</summary><div></div>';layer.append(groupChat);
 let visible=true;
 return {feed(message){
   if(message.action==='chat'){const i=(message.agent||0)%groups.length;const speech=speeches[i];groups[i].owner.userData.waterSound?.('appear');groups[i].owner.userData.talkUntil=performance.now()+Math.min(9000,1800+message.text.length*28);speech.hidden=false;speech.dataset.active='yes';speech.querySelector('summary').textContent=message.name+' · '+message.text.slice(0,90)+(message.text.length>90?'…':'');speech.querySelector('p').textContent=message.text;groupChat.hidden=false;groupChat.querySelector('summary').textContent='Shared clay chat · '+message.name;const row=document.createElement('p');row.textContent=message.name+': '+message.text;groupChat.querySelector('div').prepend(row);while(groupChat.querySelector('div').children.length>20)groupChat.querySelector('div').lastChild.remove();return;}
   if(message.action==='reset'){speeches.forEach(s=>{s.hidden=true;delete s.dataset.active;});groupChat.hidden=true;groupChat.querySelector('div').replaceChildren();for(const item of groups){item.amount=0;item.merged=false;item.root.visible=false;item.button.hidden=true;item.nodes.forEach(n=>{n.label.remove();item.root.remove(n.mesh,n.line);});item.nodes=[];item.chips.replaceChildren();item.targetScale=.53;}return;}
   const selected=Number.isInteger(message.agent)?[groups[message.agent%groups.length]]:groups;
   for(const item of selected){
     item.owner.userData.waterSound?.(message.action==='merge'?'pop':'appear');item.root.visible=true;item.amount++;item.button.querySelector('strong').textContent=message.title||item.owner.userData.agent.name+' evidence';item.button.querySelector('small').textContent=message.demo?'Demo data':`${(message.sources||[]).length} sources`;
     if(message.action==='merge'){item.merged=true;item.targetScale=.85;item.button.classList.add('merged');continue;}
     for(const source of (message.sources||[]).slice(0,6)){if(item.nodes.some(n=>n.title===source.title))continue;anchor(item,source,item.nodes.length);}
     item.targetScale=.45+Math.cbrt(item.nodes.length||1)*.08;
   }
 },setVisible(value){visible=value;layer.hidden=!value;groups.forEach(x=>x.root.visible=value);},update(t){if(!visible)return;const width=canvas.clientWidth,height=canvas.clientHeight;
  for(let i=0;i<speeches.length;i++){const speech=speeches[i];if(!speech.dataset.active)continue;projected.copy(groups[i].owner.position);projected.y+=2.7;projected.z+=.7;projected.project(camera);show(speech,projected.z<=1&&Math.abs(projected.x)<=1);put(speech,width,height);}
  for(const item of groups){
   if(embedded&&!item.root.visible){show(item.button,false);continue;}
   item.root.position.copy(item.owner.position);item.root.position.x+=Math.sin(t*.25+item.phase)*.25;item.root.position.y+=3.35+Math.sin(t*.7+item.phase)*.15;item.root.position.z-=.2;
   item.root.updateMatrixWorld();
   projected.copy(item.root.position).project(camera);show(item.button,projected.z>-1&&projected.z<1&&Math.abs(projected.x)<1.2&&item.root.visible);put(item.button,width,height);
   item.orb.scale.lerp(size.setScalar(item.targetScale),.045);
   for(const node of item.nodes){node.mesh.position.lerp(item.merged?centre:node.position,.055);node.mesh.scale.lerp(size.setScalar(item.merged?.005:.1),.055);node.line.visible=!item.merged;}
  }}};
}
