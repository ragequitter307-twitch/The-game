import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const socket = io();
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x78d8ff);
scene.fog = new THREE.Fog(0x78d8ff, 35, 100);
const camera = new THREE.PerspectiveCamera(70, innerWidth/innerHeight, .1, 200);
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x6680a0,2));
const sun = new THREE.DirectionalLight(0xffffff,2.2); sun.position.set(-10,20,10); sun.castShadow=true; scene.add(sun);

const mat = (color, roughness=.8)=>new THREE.MeshStandardMaterial({color,roughness});
const floorMat=mat(0x6dbe75), tileMats=[mat(0x3289ff),mat(0xff5262),mat(0xffd83e),mat(0x3ddd91)];
const floor = new THREE.Mesh(new THREE.BoxGeometry(42,.5,42),floorMat); floor.position.y=-.35; floor.receiveShadow=true; scene.add(floor);
const grid = new THREE.GridHelper(42,42,0xffffff,0xffffff); grid.position.y=-.09; grid.material.opacity=.16; grid.material.transparent=true; scene.add(grid);
const arena=new THREE.Group();scene.add(arena);
const obstacles=[];
function addBox(x,y,z,sx,sy,sz,color,group=arena){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;}
for(let i=0;i<18;i++){addBox(-20+i*2.35,.15,-22,1.7,.3,1.7,0xffd84d);addBox(-20+i*2.35,.15,22,1.7,.3,1.7,0xffd84d)}
for(let i=0;i<18;i++){addBox(-22,.15,-20+i*2.35,1.7,.3,1.7,0xffd84d);addBox(22,.15,-20+i*2.35,1.7,.3,1.7,0xffd84d)}
// Four bold color zones for Color Block.
for(let i=0;i<4;i++){const zone=new THREE.Mesh(new THREE.BoxGeometry(10,.08,42),tileMats[i]);zone.position.set(-15+i*10,-.02,0);zone.receiveShadow=true;arena.add(zone)}
// Obstacles and platforms.
for(let i=0;i<7;i++){const b=addBox((i%2?1:-1)*(5+i*.7),.9,-5+i*4,3,1.8,1.1,0x9b6cff);obstacles.push(b)}
const spinner=addBox(0,1.2,0,14,.35,.5,0xff5262); obstacles.push(spinner);
const platforms=[];
for(let i=0;i<7;i++){const p=addBox((i%2?1:-1)*5,1+i*.75,-8-i*4,6,.45,5,0x4d78df);platforms.push(p)}
// Decorative clouds
for(let i=0;i<18;i++){const c=new THREE.Mesh(new THREE.SphereGeometry(1.3+Math.random(),12,8),mat(0xffffff));c.position.set((Math.random()-.5)*75,12+Math.random()*12,(Math.random()-.5)*75);c.scale.set(1.8,.65,1);scene.add(c)}

const players=new Map();let myId=null,myPlayer=null,worldState={phase:"lobby"};
function makeAvatar(color){
 const g=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.8,5,10),mat(color));body.position.y=1.05;body.castShadow=true;g.add(body);
 const face=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),mat(0x20243a));face.position.set(0,1.35,-.43);g.add(face);
 const eye2=face.clone();eye2.position.x=.2;g.add(eye2);
 const footMat=mat(0x30334c);for(const x of [-.25,.25]){const foot=new THREE.Mesh(new THREE.BoxGeometry(.28,.25,.42),footMat);foot.position.set(x,.2,-.04);g.add(foot)}
 scene.add(g);return g;
}
socket.on("joined",d=>myId=d.id);
socket.on("world",state=>{
 worldState=state;
 document.getElementById("roundLabel").textContent=state.phase==="lobby"?"LOBBY":`ROUND ${state.round}`;
 document.getElementById("playersLabel").textContent=`${state.players.length} PLAYERS`;
 document.getElementById("gameName").textContent=state.currentGame?.name||"WAITING FOR PLAYERS";
 document.getElementById("gameDesc").textContent=state.currentGame?.description||"Press START ROUND when everyone is ready.";
 document.getElementById("timer").textContent=state.phase==="playing"?state.countdown:"";
 document.getElementById("target").textContent=state.currentGame?.id==="color"&&state.phase==="playing"?`GET TO ${state.targetColor}!`:"";
 document.getElementById("target").style.color=state.targetColor==="BLUE"?"#8ecaff":state.targetColor==="RED"?"#ff8790":state.targetColor==="YELLOW"?"#ffe778":"#8effc1";
 document.getElementById("startBtn").style.display=state.phase==="lobby"||state.phase==="results"?"block":"none";
 document.getElementById("status").textContent=state.phase==="results"?"ROUND OVER! NEXT ROUND SOON":state.phase==="lobby"?"Waiting for the host to start...":"";
 const ids=new Set();
 for(const p of state.players){ids.add(p.id);let obj=players.get(p.id);if(!obj){obj={mesh:makeAvatar(p.color),data:p};players.set(p.id,obj)}obj.data=p;obj.mesh.visible=p.alive;obj.mesh.position.set(p.x,p.y,p.z);obj.mesh.rotation.y=0;}
 for(const [id,obj] of players)if(!ids.has(id)){scene.remove(obj.mesh);players.delete(id)}
});
document.getElementById("joinBtn").onclick=()=>{const name=document.getElementById("nameInput").value.trim()||"Player";socket.emit("join",name);document.getElementById("joinScreen").style.display="none";document.getElementById("startBtn").style.display="block"};
document.getElementById("startBtn").onclick=()=>socket.emit("start");

const keys={};addEventListener("keydown",e=>{keys[e.code]=true;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault()});
addEventListener("keyup",e=>keys[e.code]=false);
let yaw=0,pitch=.28,locked=false,velY=0,onGround=true,lastSend=0;
renderer.domElement.addEventListener("click",()=>{if(myId)renderer.domElement.requestPointerLock()});
document.addEventListener("pointerlockchange",()=>{locked=document.pointerLockElement===renderer.domElement;document.getElementById("crosshair").style.display=locked?"block":"none"});
document.addEventListener("mousemove",e=>{if(locked){yaw-=e.movementX*.0025;pitch=Math.max(-.1,Math.min(.8,pitch+e.movementY*.0018))}});
function animate(){
 requestAnimationFrame(animate);
 const me=players.get(myId);
 if(me&&worldState.phase==="playing"&&me.data.alive){
  const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);
  const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
  const speed=keys.ShiftLeft||keys.ShiftRight?0.22:.14;
  const dx=(Math.sin(yaw)*forward+Math.cos(yaw)*side)*speed;
  const dz=(-Math.cos(yaw)*forward+Math.sin(yaw)*side)*speed;
  me.mesh.position.x+=dx;me.mesh.position.z+=dz;
  me.mesh.position.x=THREE.MathUtils.clamp(me.mesh.position.x,-20,20);
  me.mesh.position.z=THREE.MathUtils.clamp(me.mesh.position.z,-20,20);
  if((keys.Space)&&onGround){velY=.24;onGround=false}
  velY-=.012;me.mesh.position.y+=velY;
  if(me.mesh.position.y<=0){me.mesh.position.y=0;velY=0;onGround=true}
  if(forward||side)me.mesh.rotation.y=Math.atan2(dx,-dz);
  const now=performance.now();if(now-lastSend>45){socket.emit("move",{x:me.mesh.position.x,y:me.mesh.position.y,z:me.mesh.position.z});lastSend=now}
 }
 if(me){const pos=me.mesh.position;const dist=10;const desired=new THREE.Vector3(pos.x+Math.sin(yaw)*dist*Math.cos(pitch),pos.y+4+Math.sin(pitch)*dist,pos.z+Math.cos(yaw)*dist*Math.cos(pitch));camera.position.lerp(desired,.14);camera.lookAt(pos.x,pos.y+1,pos.z)}
 const t=performance.now()*.001;
 spinner.rotation.y=t*1.6;
 obstacles.forEach((o,i)=>{if(o!==spinner)o.rotation.y=Math.sin(t+i)*.25});
 renderer.render(scene,camera);
}
animate();
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
