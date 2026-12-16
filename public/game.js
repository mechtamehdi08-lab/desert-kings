const socket=io();
const $=id=>document.getElementById(id);
let roomCode=null,mySlot=null,lastState=null;
socket.on("connect",()=>{$("connection").textContent="متصل بالخادم";$("connection").style.color="#9be0a4"});
socket.on("disconnect",()=>{$("connection").textContent="انقطع الاتصال"});
function name(){return $("playerName").value.trim()||"حاكم جديد"}
function showRoom(data){roomCode=data.code;mySlot=data.state.players.find(p=>p.name===name())?.slot||data.state.players.length;$("lobby").querySelector("#roomInfo").hidden=false;$("code").textContent=roomCode;render(data.state)}
$("createBtn").onclick=()=>socket.emit("createRoom",{name:name()},res=>{if(!res.ok)return $("message").textContent=res.error;showRoom(res);$("message").textContent="أرسل الرمز لصديقك لينضم إلى الغرفة."});
$("joinBtn").onclick=()=>socket.emit("joinRoom",{name:name(),code:$("roomCode").value},res=>{if(!res.ok)return $("message").textContent=res.error;roomCode=res.code;mySlot=2;$("roomInfo").hidden=false;$("code").textContent=roomCode;$("message").textContent="انضممت إلى الغرفة. انتظر بدء المباراة.";render(res.state)});
$("copyBtn").onclick=()=>navigator.clipboard?.writeText(roomCode);
$("readyBtn").onclick=()=>socket.emit("ready");
socket.on("state",render);socket.on("notice",m=>$("message").textContent=m);
socket.on("finished",({winner})=>{$("gameMessage").textContent=winner===mySlot?"🏆 انتصرت!":"هُزمت هذه المرة. حاول مجدداً."});
function render(s){lastState=s;const me=s.players.find(p=>p.slot===mySlot),enemy=s.players.find(p=>p.slot!==mySlot);$("players").textContent=s.players.map(p=>p.name+" "+(p.ready?"✓ جاهز":"… ينتظر")).join(" — ");if(!me)return;
if(s.started){$("game").hidden=false;$("readyBtn").disabled=true}else{$("game").hidden=true;$("readyBtn").disabled=me.ready}
$("resources").innerHTML=[["🪙 الذهب",me.gold],["🪵 الخشب",me.wood],["🪨 الحجر",me.stone],["🍞 الطعام",me.food],["🛡 الحراس",me.troops]].map(([a,b])=>"<span>"+a+": <b>"+b+"</b></span>").join("");
$("myHp").textContent=me.castleHp;$("enemyHp").textContent=enemy?enemy.castleHp:"—";
$("myBuilds").innerHTML=me.buildings.map(b=>"<span class='building'>"+({house:"🏠",farm:"🌾",tower:"🗼",wall:"🧱"}[b.kind])+"</span>").join("");
$("enemyBuilds").innerHTML=enemy?enemy.buildings.map(b=>"<span class='building'>"+({house:"🏠",farm:"🌾",tower:"🗼",wall:"🧱"}[b.kind])+"</span>").join(""):"";
$("myCastle").querySelector("small").textContent=me.name;$("enemyCastle").querySelector("small").textContent=enemy?.name||"بانتظار الخصم";
$("gameMessage").textContent=s.started?"المباراة جارية! كل 5 ثوانٍ تحصل على موارد إضافية.":"يجب أن يصبح اللاعبان جاهزين.";
}
document.querySelectorAll("[data-build]").forEach(b=>b.onclick=()=>socket.emit("build",{kind:b.dataset.build,x:50,y:50}));
$("trainBtn").onclick=()=>socket.emit("train");$("attackBtn").onclick=()=>socket.emit("attack");