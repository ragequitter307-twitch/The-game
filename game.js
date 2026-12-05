import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
const socket=io();
const scene=new THREE.Scene();scene.background=new THREE.Color(0x78d8ff);scene.fog=new THREE.Fog(0x78d8ff,35,100);
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.1,200);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x6680a0,2));const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(-10,20,10);sun.castShadow=true;scene.add(sun);
const mat=(color,roughness=.8)=>new THREE.MeshStandardMaterial({color,roughness});
const arena=new THREE.Group(),lobby=new THREE.Group();scene.add(arena,lobby);
function box(group,x,y,z,sx,sy,sz,color){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;}
// Minigame arena
box(arena,0,-.35,0,42,.5,42,0x6dbe75);const grid=new THREE.GridHelper(42,42,0xffffff,0xffffff);grid.position.y=-.09;grid.material.opacity=.16;grid.material.transparent=true;arena.add(grid);
const tileMats=[mat(0x3289ff),mat(0xff5262),mat(0xffd83e),mat(0x3ddd91)];
for(let i=0;i<18;i++){box(arena,-20+i*2.35,.15,-22,1.7,.3,1.7,0xffd84d);box(arena,-20+i*2.35,.15,22,1.7,.3,1.7,0xffd84d);box(arena,-22,.15,-20+i*2.35,1.7,.3,1.7,0xffd84d);box(arena,22,.15,-20+i*2.35,1.7,.3,1.7,0xffd84d);}
for(let i=0;i<4;i++){const z=new THREE.Mesh(new THREE.BoxGeometry(10,.08,42),tileMats[i]);z.position.set(-15+i*10,-.02,0);arena.add(z);}
const obstacles=[];for(let i=0;i<7;i++)obstacles.push(box(arena,(i%2?1:-1)*(5+i*.7),.9,-5+i*4,3,1.8,1.1,0x9b6cff));const spinner=box(arena,0,1.2,0,14,.35,.5,0xff5262);obstacles.push(spinner);
for(let i=0;i<7;i++)box(arena,(i%2?1:-1)*5,1+i*.75,-8-i*4,6,.45,5,0x4d78df);
// Shared waiting lobby with a visible queue zone
box(lobby,0,-.4,0,34,.8,34,0x435b9b);box(lobby,0,.03,0,31,.12,31,0x7089c9);
for(let i=0;i<4;i++)box(lobby,-14+i*9,2,-14,1,4,1,[0xffd34e,0x54d6ff,0xff6b8a,0x72e6a4][i]);
box(lobby,0,4,-13,12,3,.5,0x202b59);
const signCanvas=document.createElement("canvas");signCanvas.width=1024;signCanvas.height=256;const sctx=signCanvas.getContext("2d");sctx.fillStyle="#202b59";sctx.fillRect(0,0,1024,256);sctx.textAlign="center";sctx.font="bold 100px Arial";sctx.fillStyle="#ffe16a";sctx.fillText("MINI MAYHEM",512,112);sctx.font="bold 46px Arial";sctx.fillStyle="white";sctx.fillText("STEP INTO THE GLOWING ZONE TO QUEUE",512,190);
const sign=new THREE.Mesh(new THREE.PlaneGeometry(11.5,2.8),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(signCanvas)}));sign.position.set(0,4,-12.72);lobby.add(sign);
const queuePad=new THREE.Mesh(new THREE.CylinderGeometry(3.7,3.7,.18,48),new THREE.MeshStandardMaterial({color:0x37e6a1,emissive:0x087b50,emissiveIntensity:1.2}));queuePad.position.set(0,.18,-5);lobby.add(queuePad);
const ring=new THREE.Mesh(new THREE.TorusGeometry(3.9,.16,12,64),new THREE.MeshStandardMaterial({color:0xffe15b,emissive:0x8b6500,emissiveIntensity:1.1}));ring.rotation.x=Math.PI/2;ring.position.set(0,.3,-5);lobby.add(ring);
for(let i=0;i<18;i++){const c=new THREE.Mesh(new THREE.SphereGeometry(1.3+Math.random(),12,8),mat(0xffffff));c.position.set((Math.random()-.5)*75,12+Math.random()*12,(Math.random()-.5)*75);c.scale.set(1.8,.65,1);scene.add(c);}

const players=new Map();let myId=null,worldState={phase:"lobby",players:[]};
function nameTag(name){const canvas=document.createElement("canvas");canvas.width=512;canvas.height=128;const c=canvas.getContext("2d");c.fillStyle="rgba(18,27,58,.84)";c.beginPath();c.roundRect(8,8,496,112,28);c.fill();c.font="bold 52px Arial";c.textAlign="center";c.textBaseline="middle";c.lineWidth=7;c.strokeStyle="rgba(0,0,0,.5)";c.strokeText(name,256,65);c.fillStyle="#fff";c.fillText(name,256,65);const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthTest:false}));sprite.scale.set(3.2,.8,1);sprite.position.y=2.55;return sprite;}
function avatar(color,name){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.8,5,10),mat(color));body.position.y=1.05;body.castShadow=true;g.add(body);for(const x of [-.16,.16]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),mat(0x20243a));eye.position.set(x,1.35,-.43);g.add(eye);}for(const x of [-.25,.25]){const foot=new THREE.Mesh(new THREE.BoxGeometry(.28,.25,.42),mat(0x30334c));foot.position.set(x,.2,-.04);g.add(foot);}g.add(nameTag(name));scene.add(g);return g;}
socket.on("joined",d=>myId=d.id);
socket.on("world",state=>{
 worldState=state;const lobbyPhase=state.phase==="lobby";lobby.visible=lobbyPhase;arena.visible=!lobbyPhase;
 document.getElementById("roundLabel").textContent=lobbyPhase?"LOBBY":`ROUND ${state.round}`;document.getElementById("playersLabel").textContent=`${state.totalPlayers} PLAYERS`;
 document.getElementById("gameName").textContent=lobbyPhase?"LOBBY — MINI MAYHEM":(state.currentGame?.name||"MINIGAME");
 document.getElementById("gameDesc").textContent=lobbyPhase?`${state.queuedPlayers} player(s) in the start zone • Walk into the glowing circle to queue`:(state.currentGame?.description||"Good luck!");
 document.getElementById("timer").textContent=lobbyPhase?(state.lobbyCountdown>0?`STARTING IN ${state.lobbyCountdown}`:""):(state.phase==="playing"?state.countdown:"");
 document.getElementById("target").textContent=state.currentGame?.id==="color"&&state.phase==="playing"?`GET TO ${state.targetColor}!`:"";
 document.getElementById("target").style.color=state.targetColor==="BLUE"?"#8ecaff":state.targetColor==="RED"?"#ff8790":state.targetColor==="YELLOW"?"#ffe778":"#8effc1";
 document.getElementById("status").textContent=state.phase==="results"?"ROUND OVER! RETURNING TO LOBBY...":(lobbyPhase&&state.lobbyCountdown===0?"WALK INTO THE GLOWING CIRCLE TO START":"");
 const ids=new Set();for(const p of state.players){ids.add(p.id);let obj=players.get(p.id);if(!obj){obj={mesh:avatar(p.color,p.name),data:p};players.set(p.id,obj);}obj.data=p;obj.mesh.visible=lobbyPhase||p.alive;obj.mesh.position.set(p.x,p.y,p.z);}
 for(const [id,obj] of players)if(!ids.has(id)){scene.remove(obj.mesh);players.delete(id);}
});
document.getElementById("joinBtn").onclick=()=>{const name=document.getElementById("nameInput").value.trim()||"Player";socket.emit("join",name);document.getElementById("joinScreen").style.display="none";};
const keys={};addEventListener("keydown",e=>{keys[e.code]=true;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();});addEventListener("keyup",e=>keys[e.code]=false);
let yaw=0,pitch=.28,locked=false,velY=0,onGround=true,lastSend=0;
renderer.domElement.addEventListener("click",()=>{if(myId)renderer.domElement.requestPointerLock();});document.addEventListener("pointerlockchange",()=>{locked=document.pointerLockElement===renderer.domElement;document.getElementById("crosshair").style.display=locked?"block":"none";});
document.addEventListener("mousemove",e=>{if(locked){yaw-=e.movementX*.0025;pitch=Math.max(-.1,Math.min(.8,pitch+e.movementY*.0018));}});
function animate(){requestAnimationFrame(animate);const me=players.get(myId);const canMove=me&&(worldState.phase==="lobby"||(worldState.phase==="playing"&&me.data.alive));
 if(canMove){const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);const s=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);const speed=(keys.ShiftLeft||keys.ShiftRight)?.24:.14;const dx=(Math.sin(yaw)*f+Math.cos(yaw)*s)*speed;const dz=(-Math.cos(yaw)*f+Math.sin(yaw)*s)*speed;me.mesh.position.x=THREE.MathUtils.clamp(me.mesh.position.x+dx,-15,15);me.mesh.position.z=THREE.MathUtils.clamp(me.mesh.position.z+dz,-15,15);
  if(keys.Space&&onGround&&worldState.phase==="playing"){velY=.24;onGround=false;}if(worldState.phase==="playing"){velY-=.012;me.mesh.position.y+=velY;if(me.mesh.position.y<=0){me.mesh.position.y=0;velY=0;onGround=true;}}else{me.mesh.position.y=0;velY=0;onGround=true;}
  if(f||s)me.mesh.rotation.y=Math.atan2(dx,-dz);const now=performance.now();if(now-lastSend>45){socket.emit("move",{x:me.mesh.position.x,y:me.mesh.position.y,z:me.mesh.position.z});lastSend=now;}}
 if(me){const p=me.mesh.position,d=10;const desired=new THREE.Vector3(p.x+Math.sin(yaw)*d*Math.cos(pitch),p.y+4+Math.sin(pitch)*d,p.z+Math.cos(yaw)*d*Math.cos(pitch));camera.position.lerp(desired,.14);camera.lookAt(p.x,p.y+1,p.z);}else{camera.position.lerp(new THREE.Vector3(0,10,20),.025);camera.lookAt(0,0,0);}
 const t=performance.now()*.001;spinner.rotation.y=t*1.6;obstacles.forEach((o,i)=>{if(o!==spinner)o.rotation.y=Math.sin(t+i)*.25;});queuePad.material.emissiveIntensity=1+Math.sin(t*3)*.35;ring.rotation.z=t*.35;renderer.render(scene,camera);}
animate();addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
