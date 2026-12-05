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
  { id: "race", name: "OBSTACLE RUSH", description: "Reach the finish line before everyone else!" },
  { id: "rise", name: "RISING FLOOR", description: "Climb higher than the rising danger!" }
];

const players = new Map();
let currentGame = null;
let phase = "lobby";
let round = 0;
let targetColor = "BLUE";
let countdown = 0;
let gameTimer = null;

function publicPlayers() {
  return [...players.values()].map(p => ({
    id: p.id, name: p.name, color: p.color, x: p.x, z: p.z,
    y: p.y, alive: p.alive, finished: p.finished
  }));
}
function broadcast() {
  io.emit("world", { players: publicPlayers(), phase, currentGame, round, targetColor, countdown });
}
function startRound() {
  if (players.size < 1) return;
  round++;
  const available = games.filter(g => g.id !== currentGame?.id);
  currentGame = available[Math.floor(Math.random() * available.length)] || games[0];
  phase = "playing";
  targetColor = ["BLUE", "RED", "YELLOW", "GREEN"][Math.floor(Math.random() * 4)];
  countdown = 35;
  for (const p of players.values()) {
    p.alive = true; p.finished = false; p.x = (Math.random() - .5) * 8; p.z = 5 + Math.random() * 4; p.y = 0;
  }
  broadcast();
  clearInterval(gameTimer);
  gameTimer = setInterval(() => {
    if (phase !== "playing") return;
    countdown--;
    if (countdown <= 0) endRound();
    else broadcast();
  }, 1000);
}
function endRound() {
  clearInterval(gameTimer);
  phase = "results";
  broadcast();
  setTimeout(() => {
    if (players.size) startRound();
    else { phase = "lobby"; currentGame = null; round = 0; broadcast(); }
  }, 7000);
}
io.on("connection", socket => {
  socket.on("join", name => {
    const safeName = String(name || "Player").replace(/[<>]/g, "").slice(0, 16) || "Player";
    const colors = ["#ff5b68", "#55c7ff", "#ffd34e", "#9b72ff", "#50df9b", "#ff8be5"];
    players.set(socket.id, {
      id: socket.id, name: safeName, color: colors[players.size % colors.length],
      x: (Math.random() - .5) * 8, z: 5 + Math.random() * 4, y: 0,
      alive: true, finished: false, lastMove: 0
    });
    socket.emit("joined", { id: socket.id });
    if (players.size === 1 && phase === "lobby") {
      phase = "lobby";
    }
    broadcast();
  });
  socket.on("move", pos => {
    const p = players.get(socket.id);
    if (!p || phase !== "playing" || !p.alive) return;
    const now = Date.now();
    if (now - p.lastMove < 25) return;
    p.lastMove = now;
    p.x = Math.max(-18, Math.min(18, Number(pos.x) || 0));
    p.z = Math.max(-28, Math.min(24, Number(pos.z) || 0));
    p.y = Math.max(0, Math.min(8, Number(pos.y) || 0));
    if (currentGame?.id === "race" && p.z < -22) p.finished = true;
    if (currentGame?.id === "color" && phase === "playing" && countdown <= 5) {
      const color = tileColor(p.x, p.z);
      if (color !== targetColor) p.alive = false;
    }
    broadcast();
  });
  socket.on("start", () => {
    if (phase === "lobby" || phase === "results") startRound();
  });
  socket.on("disconnect", () => {
    players.delete(socket.id);
    if (!players.size) { clearInterval(gameTimer); phase = "lobby"; currentGame = null; round = 0; }
    broadcast();
  });
});
function tileColor(x, z) {
  const colors = ["BLUE", "RED", "YELLOW", "GREEN"];
  const col = Math.max(0, Math.min(3, Math.floor((x + 20) / 10)));
  return colors[col];
}
setInterval(() => {
  if (phase === "playing" && currentGame?.id === "survive") {
    // A simple server-side survival check: players who leave the arena are eliminated.
    for (const p of players.values()) if (Math.abs(p.x) > 16 || Math.abs(p.z) > 16) p.alive = false;
    broadcast();
  }
}, 500);
server.listen(PORT, () => console.log(`Mini Mayhem running on port ${PORT}`));
