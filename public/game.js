const socket=io();const $=id=>document.getElementById(id);let roomCode=null,mySlot=null,lastState=null,pendingBuild=null;
const canvas=$("world"),ctx=canvas.getContext("2d");let cam={x:0,y:0,zoom:1},drag=null,hover=null;
const TILE=42,MAP_W=32,MAP_H=24;\n// Draw a world preview immediately; the multiplayer state will replace it after room start.\nif(window.DKWorld){lastState={players:[]};drawMap();}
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
function drawMap(){if(!ctx||!window.DKWorld)return;DKWorld.draw(ctx,cam,lastState?.players||[],mySlot,hover,pendingBuild);}
function pointer(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height}}
canvas.addEventListener("pointerdown",e=>{drag={...pointer(e),cx:cam.x,cy:cam.y,moved:false};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener("pointermove",e=>{if(!drag)return;const p=pointer(e);if(Math.abs(p.x-drag.x)+Math.abs(p.y-drag.y)>4)drag.moved=true;cam.x=drag.cx+p.x-drag.x;cam.y=drag.cy+p.y-drag.y;drawMap()});
canvas.addEventListener("pointerup",e=>{if(!drag)return;const p=pointer(e),moved=drag.moved;drag=null;if(moved)return;const tile=DKWorld.screenToTile(p.x,p.y,cam,canvas),gx=tile.x,gy=tile.y;if(gx>=0&&gx<MAP_W&&gy>=0&&gy<MAP_H){$("selectedTile").textContent="الموقع: "+gx+"، "+gy;if(pendingBuild){if(!DKWorld.isBuildable(gx,gy)){$("gameMessage").textContent="لا يمكن البناء فوق الماء أو الجبال أو المستنقعات.";return;}socket.emit("build",{kind:pendingBuild,x:gx,y:gy});pendingBuild=null;document.querySelectorAll("[data-build]").forEach(b=>b.classList.remove("chosen"));}else hover={x:gx,y:gy};drawMap()}});
canvas.addEventListener("wheel",e=>{e.preventDefault();cam.zoom=Math.max(.55,Math.min(1.8,cam.zoom*(e.deltaY<0?1.1:.9)));drawMap()},{passive:false});
document.querySelectorAll("[data-build]").forEach(b=>b.onclick=()=>{pendingBuild=b.dataset.build;$("gameMessage").textContent="انقر على موقع في الخريطة لوضع المبنى.";document.querySelectorAll("[data-build]").forEach(x=>x.classList.toggle("chosen",x===b))});
$("trainBtn").onclick=()=>socket.emit("train");$("attackBtn").onclick=()=>socket.emit("attack");window.addEventListener("resize",drawMap);