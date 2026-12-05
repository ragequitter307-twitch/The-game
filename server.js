const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;
app.use(express.static("public"));

const games = [
  { id: "color", name: "COLOR BLOCK", description: "Stand on the announced color before the other tiles disappear!" },
  { id: "survive", name: "DON'T FALL", description: "Dodge the sweepers and stay on the platform!" },
  { id: "race", name: "OBSTACLE RUSH", description: "Race through the course and reach the finish!" },
  { id: "rise", name: "RISING FLOOR", description: "Climb higher than the rising danger!" }
];
const players = new Map();
let currentGame = null, phase = "lobby", round = 0, targetColor = "BLUE";
let countdown = 0, lobbyCountdown = 0, gameTimer = null, lobbyTimer = null;
const ZONE = { x: 0, z: -5, radius: 3.7 };
const inZone = p => Math.hypot(p.x - ZONE.x, p.z - ZONE.z) <= ZONE.radius;
function publicPlayers() {
  return [...players.values()].map(p => ({ id:p.id, name:p.name, color:p.color, x:p.x, z:p.z, y:p.y, alive:p.alive, finished:p.finished, queued:inZone(p) }));
}
function broadcast() {
  io.emit("world", { players:publicPlayers(), phase, currentGame, round, targetColor, countdown, lobbyCountdown,
    queuedPlayers:[...players.values()].filter(inZone).length, totalPlayers:players.size });
}
function cancelQueueTimer() { clearInterval(lobbyTimer); lobbyTimer=null; lobbyCountdown=0; }
function checkQueue() {
  if (phase !== "lobby") return;
  const queued=[...players.values()].filter(inZone).length;
  if (queued && !lobbyTimer) {
    lobbyCountdown=8; broadcast();
    lobbyTimer=setInterval(() => {
      if (![...players.values()].some(inZone)) { cancelQueueTimer(); broadcast(); return; }
      lobbyCountdown--;
      if (lobbyCountdown<=0) { cancelQueueTimer(); startRound(); } else broadcast();
    },1000);
  } else if (!queued && lobbyTimer) { cancelQueueTimer(); broadcast(); }
  else broadcast();
}
function startRound() {
  if (!players.size || phase==="playing") return;
  cancelQueueTimer(); round++;
  const choices=games.filter(g=>g.id!==currentGame?.id);
  currentGame=choices[Math.floor(Math.random()*choices.length)]||games[0];
  phase="playing"; targetColor=["BLUE","RED","YELLOW","GREEN"][Math.floor(Math.random()*4)]; countdown=45;
  for (const p of players.values()) { p.alive=true; p.finished=false; p.x=(Math.random()-.5)*8; p.z=5+Math.random()*4; p.y=0; }
  broadcast(); clearInterval(gameTimer);
  gameTimer=setInterval(()=>{ if(phase!=="playing")return; countdown--; if(countdown<=0)endRound(); else broadcast(); },1000);
}
function endRound() {
  clearInterval(gameTimer); phase="results"; broadcast();
  setTimeout(()=>{
    phase="lobby"; currentGame=null; countdown=0;
    for(const p of players.values()){p.alive=true;p.finished=false;p.x=(Math.random()-.5)*8;p.z=3+Math.random()*3;p.y=0;}
    broadcast();
  },7000);
}
io.on("connection",socket=>{
  socket.on("join",name=>{
    if(players.has(socket.id))return;
    const safe=String(name||"Player").replace(/[<>]/g,"").trim().slice(0,16)||"Player";
    const colors=["#ff5b68","#55c7ff","#ffd34e","#9b72ff","#50df9b","#ff8be5","#ff914d","#a9e34b"];
    players.set(socket.id,{id:socket.id,name:safe,color:colors[players.size%colors.length],x:(Math.random()-.5)*8,z:3+Math.random()*3,y:0,alive:true,finished:false,lastMove:0});
    socket.emit("joined",{id:socket.id}); broadcast();
  });
  socket.on("move",pos=>{
    const p=players.get(socket.id); if(!p||(phase==="playing"&&!p.alive))return;
    const now=Date.now(); if(now-p.lastMove<35)return; p.lastMove=now;
    const bound=phase==="lobby"?15:20;
    p.x=Math.max(-bound,Math.min(bound,Number(pos.x)||0)); p.z=Math.max(-bound,Math.min(bound,Number(pos.z)||0)); p.y=Math.max(0,Math.min(8,Number(pos.y)||0));
    if(phase==="playing"&&currentGame?.id==="race"&&p.z < -22)p.finished=true;
    if(phase==="playing"&&currentGame?.id==="color"&&countdown<=5){const c=["BLUE","RED","YELLOW","GREEN"][Math.max(0,Math.min(3,Math.floor((p.x+20)/10)))];if(c!==targetColor)p.alive=false;}
    if(phase==="lobby")checkQueue();else broadcast();
  });
  socket.on("disconnect",()=>{
    players.delete(socket.id);
    if(!players.size){clearInterval(gameTimer);cancelQueueTimer();phase="lobby";currentGame=null;round=0;}
    if(phase==="lobby")checkQueue();else broadcast();
  });
});
setInterval(()=>{if(phase==="playing"&&currentGame?.id==="survive"){for(const p of players.values())if(Math.abs(p.x)>16||Math.abs(p.z)>16)p.alive=false;broadcast();}},500);
server.listen(PORT,()=>console.log(`Mini Mayhem running on port ${PORT}`));
