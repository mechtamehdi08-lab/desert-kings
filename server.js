const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
app.use(express.static(path.join(__dirname, "public")));
app.get("/health", (_req, res) => res.json({ ok: true, game: "Desert Kings" }));

const rooms = new Map();
const makeCode = () => crypto.randomBytes(3).toString("hex").toUpperCase();
const freshPlayer = (id, slot) => ({
  id, slot, name: slot === 1 ? "حاكم الصحراء" : "سلطان الواحة",
  gold: 500, wood: 300, stone: 250, food: 300, castleHp: 100,
  buildings: [], troops: 0, ready: false
});
function publicRoom(room) {
  return { code: room.code, started: room.started, players: room.players.map(p => ({
    slot:p.slot, name:p.name, gold:p.gold, wood:p.wood, stone:p.stone,
    food:p.food, castleHp:p.castleHp, buildings:p.buildings, troops:p.troops, ready:p.ready
  })) };
}
function emitRoom(room) { io.to(room.code).emit("state", publicRoom(room)); }
function getPlayer(socket) {
  const code = socket.data.room;
  const room = rooms.get(code);
  if (!room) return {};
  return { room, player: room.players.find(p => p.id === socket.id) };
}
io.on("connection", socket => {
  socket.on("createRoom", ({name} = {}, cb = () => {}) => {
    let code; do { code = makeCode(); } while (rooms.has(code));
    const room = { code, started:false, players:[freshPlayer(socket.id,1)] };
    if (name) room.players[0].name = String(name).slice(0,20);
    rooms.set(code, room); socket.join(code); socket.data.room = code;
    cb({ok:true, code, state:publicRoom(room)});
  });
  socket.on("joinRoom", ({code,name} = {}, cb = () => {}) => {
    code = String(code || "").trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) return cb({ok:false,error:"الغرفة غير موجودة."});
    if (room.players.length >= 2) return cb({ok:false,error:"الغرفة ممتلئة."});
    if (room.started) return cb({ok:false,error:"المباراة بدأت بالفعل."});
    const player = freshPlayer(socket.id,2);
    if (name) player.name = String(name).slice(0,20);
    room.players.push(player); socket.join(code); socket.data.room = code;
    cb({ok:true,code,state:publicRoom(room)}); emitRoom(room);
  });
  socket.on("ready", () => {
    const {room,player}=getPlayer(socket); if (!room || !player) return;
    player.ready=true;
    if (room.players.length===2 && room.players.every(p=>p.ready)) room.started=true;
    emitRoom(room);
  });
  socket.on("build", ({kind,x,y} = {}) => {
    const {room,player}=getPlayer(socket); if (!room || !player || !room.started) return;
    const costs={house:{gold:50,wood:40,stone:0}, farm:{gold:35,wood:25,stone:0}, tower:{gold:100,wood:40,stone:80}, wall:{gold:10,wood:0,stone:15}};
    if (!costs[kind] || player.buildings.length>=30) return;
    const c=costs[kind]; if(player.gold<c.gold||player.wood<c.wood||player.stone<c.stone)return;
    player.gold-=c.gold; player.wood-=c.wood; player.stone-=c.stone;
    player.buildings.push({kind,x:Math.max(0,Math.min(100,Number(x)||50)),y:Math.max(0,Math.min(100,Number(y)||50))});
    emitRoom(room);
  });
  socket.on("train", () => {
    const {room,player}=getPlayer(socket); if(!room||!player||!room.started)return;
    if(player.gold<60||player.food<20||player.troops>=20)return;
    player.gold-=60; player.food-=20; player.troops++; emitRoom(room);
  });
  socket.on("attack", () => {
    const {room,player}=getPlayer(socket); if(!room||!player||!room.started||player.troops<1)return;
    const enemy=room.players.find(p=>p.id!==socket.id); if(!enemy)return;
    player.troops--; enemy.castleHp=Math.max(0,enemy.castleHp-8);
    if(enemy.castleHp===0) room.winner=player.slot;
    emitRoom(room);
    if(room.winner) io.to(room.code).emit("finished",{winner:room.winner});
  });
  const income=setInterval(()=>{
    for(const room of rooms.values()) if(room.started&&!room.winner){
      for(const p of room.players){p.gold+=5;p.wood+=3;p.food+=4;}
      emitRoom(room);
    }
  },5000);
  socket.on("disconnect",()=>{
    const {room,player}=getPlayer(socket); if(!room||!player)return;
    io.to(room.code).emit("notice","انقطع اتصال أحد اللاعبين.");
    room.players=room.players.filter(p=>p.id!==socket.id);
    if(room.players.length===0) rooms.delete(room.code); else {room.started=false;room.players[0].ready=false;emitRoom(room);}
  });
  socket.on("disconnecting",()=>{});
});
const PORT=process.env.PORT||3000;
server.listen(PORT,()=>console.log("Desert Kings server listening on "+PORT));