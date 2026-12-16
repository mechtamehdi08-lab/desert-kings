const socket=io();const $=id=>document.getElementById(id);let roomCode=null,mySlot=null,lastState=null,pendingBuild=null;
const canvas=$("world"),ctx=canvas.getContext("2d");let cam={x:0,y:0,zoom:1},drag=null,hover=null;
const TILE=48,MAP_W=25,MAP_H=15;
function name(){return $("playerName").value.trim()||"حاكم جديد"}
socket.on("connect",()=>{$("connection").textContent="متصل بالخادم";$("connection").style.color="#9be0a4"});socket.on("disconnect",()=>{$("connection").textContent="انقطع الاتصال"});
function showRoom(d){roomCode=d.code;mySlot=d.state.players.find(p=>p.id===socket.id)?.slot||1;$("roomInfo").hidden=false;$("code").textContent=roomCode;render(d.state)}
$("createBtn").onclick=()=>socket.emit("createRoom",{name:name()},r=>{if(!r.ok)return $("message").textContent=r.error;showRoom(r);$("message").textContent="أرسل الرمز لصديقك."});
$("joinBtn").onclick=()=>socket.emit("joinRoom",{name:name(),code:$("roomCode").value},r=>{if(!r.ok)return $("message").textContent=r.error;roomCode=r.code;mySlot=2;$("roomInfo").hidden=false;$("code").textContent=roomCode;$("message").textContent="انضممت إلى الغرفة.";render(r.state)});
$("copyBtn").onclick=()=>navigator.clipboard?.writeText(roomCode);$("readyBtn").onclick=()=>socket.emit("ready");socket.on("state",render);socket.on("notice",m=>$("message").textContent=m);
socket.on("finished",({winner})=>$("gameMessage").textContent=winner===mySlot?"🏆 انتصرت!":"انتهت المباراة.");
function render(s){lastState=s;const me=s.players.find(p=>p.slot===mySlot),enemy=s.players.find(p=>p.slot!==mySlot);$("players").textContent=s.players.map(p=>p.name+" "+(p.ready?"✓ جاهز":"… ينتظر")).join(" — ");if(!me)return;
$("game").hidden=!s.started;$("readyBtn").disabled=me.ready;
$("resources").innerHTML=[["🪙 الذهب",me.gold],["🪵 الخشب",me.wood],["🪨 الحجر",me.stone],["🍞 الطعام",me.food],["🛡 الحراس",me.troops]].map(([a,b])=>"<span>"+a+": <b>"+b+"</b></span>").join("");
$("myHp").textContent=me.castleHp;$("enemyHp").textContent=enemy?enemy.castleHp:"—";$("gameMessage").textContent=s.started?"المملكة جاهزة. اختر مبنى ثم انقر على الخريطة لوضعه.":"يجب أن يصبح اللاعبان جاهزين.";drawMap();}
function iso(x,y){return{x:(x-y)*TILE/2,y:(x+y)*TILE/4}}
function screen(x,y){const p=iso(x,y);return{x:canvas.width/2+p.x*cam.zoom+cam.x,y:70+p.y*cam.zoom+cam.y}}
function drawMap(){if(!ctx)return;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#c6a16b";ctx.fillRect(0,0,canvas.width,canvas.height);
for(let y=0;y<MAP_H;y++)for(let x=0;x<MAP_W;x++){const p=screen(x,y);const w=TILE*cam.zoom/2,h=TILE*cam.zoom/4;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+w,p.y+h);ctx.lineTo(p.x,p.y+h*2);ctx.lineTo(p.x-w,p.y+h);ctx.closePath();let n=(x*17+y*31)%13;ctx.fillStyle=n<2?"#b88e58":n<4?"#cda873":"#d3b17b";ctx.fill();ctx.strokeStyle="#9e7d50";ctx.lineWidth=.7;ctx.stroke();}
for(let i=0;i<MAP_W;i++){const p=screen(i,7);ctx.fillStyle="#b78b53";ctx.fillRect(p.x-3,p.y-1,6,4)}
const oasis=screen(12,7);ctx.font=(30*cam.zoom)+"px serif";ctx.fillText("🌴",oasis.x-14,oasis.y);
const castle1=screen(4,7),castle2=screen(20,7);ctx.font=(42*cam.zoom)+"px serif";ctx.fillText("🏰",castle1.x-22,castle1.y);ctx.fillText("🏰",castle2.x-22,castle2.y);
const me=lastState?.players.find(p=>p.slot===mySlot),enemy=lastState?.players.find(p=>p.slot!==mySlot);
function buildings(player){for(const b of player?.buildings||[]){const p=screen(b.x,b.y);ctx.font=(26*cam.zoom)+"px serif";ctx.fillText(({house:"🏠",farm:"🌾",tower:"🗼",wall:"🧱"})[b.kind]||"🏚",p.x-13,p.y)}}
buildings(me);buildings(enemy);if(hover){const p=screen(hover.x,hover.y);ctx.strokeStyle="#fff4a8";ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,10,0,Math.PI*2);ctx.stroke();}}
function pointer(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height}}
canvas.addEventListener("pointerdown",e=>{drag={...pointer(e),cx:cam.x,cy:cam.y,moved:false};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener("pointermove",e=>{if(!drag)return;const p=pointer(e);if(Math.abs(p.x-drag.x)+Math.abs(p.y-drag.y)>4)drag.moved=true;cam.x=drag.cx+p.x-drag.x;cam.y=drag.cy+p.y-drag.y;drawMap()});
canvas.addEventListener("pointerup",e=>{if(!drag)return;const p=pointer(e),moved=drag.moved;drag=null;if(moved)return;const sx=(p.x-canvas.width/2-cam.x)/cam.zoom,sy=(p.y-70-cam.y)/cam.zoom;const gx=Math.round(sx/TILE+2*sy/TILE),gy=Math.round(2*sy/TILE-sx/TILE);if(gx>=0&&gx<MAP_W&&gy>=0&&gy<MAP_H){$("selectedTile").textContent="الموقع: "+gx+"، "+gy;if(pendingBuild){socket.emit("build",{kind:pendingBuild,x:gx,y:gy});pendingBuild=null;document.querySelectorAll("[data-build]").forEach(b=>b.classList.remove("chosen"));}else hover={x:gx,y:gy};drawMap()}});
canvas.addEventListener("wheel",e=>{e.preventDefault();cam.zoom=Math.max(.55,Math.min(1.8,cam.zoom*(e.deltaY<0?1.1:.9)));drawMap()},{passive:false});
document.querySelectorAll("[data-build]").forEach(b=>b.onclick=()=>{pendingBuild=b.dataset.build;$("gameMessage").textContent="انقر على موقع في الخريطة لوضع المبنى.";document.querySelectorAll("[data-build]").forEach(x=>x.classList.toggle("chosen",x===b))});
$("trainBtn").onclick=()=>socket.emit("train");$("attackBtn").onclick=()=>socket.emit("attack");window.addEventListener("resize",drawMap);