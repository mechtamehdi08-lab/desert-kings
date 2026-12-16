const express=require("express");const http=require("http");const {Server}=require("socket.io");const crypto=require("crypto");const path=require("path");
const app=express(),server=http.createServer(app),io=new Server(server,{cors:{origin:"*"}});
app.use(express.static(path.join(__dirname,"public")));app.get("/health",(_req,res)=>res.json({ok:true,game:"Desert Kings"}));
const rooms=new Map(),makeCode=()=>crypto.randomBytes(3).toString("hex").toUpperCase();
const freshPlayer=(id,slot)=>({id,slot,name:slot===1?"حاكم الصحراء":"سلطان الواحة",gold:500,wood:300,stone:250,food:300,castleHp:100,buildings:[],troops:0,ready:false});
function publicRoom(r){return{code:r.code,started:r.started,players:r.players.map(p=>({id:p.id,slot:p.slot,name:p.name,gold:p.gold,wood:p.wood,stone:p.stone,food:p.food,castleHp:p.castleHp,buildings:p.buildings,troops:p.troops,ready:p.ready}))}}
function emitRoom(r){io.to(r.code).emit("state",publicRoom(r))}
function getPlayer(s){const r=rooms.get(s.data.room);return r?{room:r,player:r.players.find(p=>p.id===s.id)}:{}}
io.on("connection",s=>{
s.on("createRoom",({name}={},cb=()=>{})=>{let code;do{code=makeCode()}while(rooms.has(code));const r={code,started:false,players:[freshPlayer(s.id,1)]};if(name)r.players[0].name=String(name).slice(0,20);rooms.set(code,r);s.join(code);s.data.room=code;cb({ok:true,code,state:publicRoom(r)})});
s.on("joinRoom",({code,name}={},cb=()=>{})=>{code=String(code||"").trim().toUpperCase();const r=rooms.get(code);if(!r)return cb({ok:false,error:"الغرفة غير موجودة."});if(r.players.length>=2)return cb({ok:false,error:"الغرفة ممتلئة."});if(r.started)return cb({ok:false,error:"المباراة بدأت بالفعل."});const p=freshPlayer(s.id,2);if(name)p.name=String(name).slice(0,20);r.players.push(p);s.join(code);s.data.room=code;cb({ok:true,code,state:publicRoom(r)});emitRoom(r)});
s.on("ready",()=>{const{room:r,player:p}=getPlayer(s);if(!r||!p)return;p.ready=true;if(r.players.length===2&&r.players.every(x=>x.ready))r.started=true;emitRoom(r)});
s.on("build",({kind,x,y}={})=>{const{room:r,player:p}=getPlayer(s);if(!r||!p||!r.started)return;const costs={house:{gold:50,wood:40,stone:0},farm:{gold:35,wood:25,stone:0},tower:{gold:100,wood:40,stone:80},wall:{gold:10,wood:0,stone:15}};if(!costs[kind]||p.buildings.length>=30)return;const c=costs[kind];if(p.gold<c.gold||p.wood<c.wood||p.stone<c.stone)return;p.gold-=c.gold;p.wood-=c.wood;p.stone-=c.stone;p.buildings.push({kind,x:Math.max(0,Math.min(24,Number(x)||0)),y:Math.max(0,Math.min(14,Number(y)||0))});emitRoom(r)});
s.on("train",()=>{const{room:r,player:p}=getPlayer(s);if(!r||!p||!r.started)return;if(p.gold<60||p.food<20||p.troops>=20)return;p.gold-=60;p.food-=20;p.troops++;emitRoom(r)});
s.on("attack",()=>{const{room:r,player:p}=getPlayer(s);if(!r||!p||!r.started||p.troops<1)return;const enemy=r.players.find(x=>x.id!==s.id);if(!enemy)return;p.troops--;enemy.castleHp=Math.max(0,enemy.castleHp-8);if(enemy.castleHp===0)r.winner=p.slot;emitRoom(r);if(r.winner)io.to(r.code).emit("finished",{winner:r.winner})});
s.on("disconnect",()=>{const{room:r,player:p}=getPlayer(s);if(!r||!p)return;io.to(r.code).emit("notice","انقطع اتصال أحد اللاعبين.");r.players=r.players.filter(x=>x.id!==s.id);if(!r.players.length)rooms.delete(r.code);else{r.started=false;r.players[0].ready=false;emitRoom(r)}});
});
setInterval(()=>{for(const r of rooms.values())if(r.started&&!r.winner){for(const p of r.players){p.gold+=5;p.wood+=3;p.food+=4}emitRoom(r)}},5000);
const PORT=process.env.PORT||3000;server.listen(PORT,()=>console.log("Desert Kings server listening on "+PORT));