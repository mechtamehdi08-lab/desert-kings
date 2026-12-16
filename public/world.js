(() => {
  const W=32,H=24,T=42,seed=73191;
  const rand=(x,y)=>{let n=Math.sin((x+seed)*127.1+(y+seed)*311.7)*43758.5453;return n-Math.floor(n)};
  const smooth=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t)};
  const tiles=[];
  for(let y=0;y<H;y++){tiles[y]=[];for(let x=0;x<W;x++){
    const n=rand(x,y),b=rand(Math.floor(x/4),Math.floor(y/4)),ridge=Math.abs(Math.sin(x*.19+y*.11)+Math.cos(y*.17-x*.08));
    let type="grass";
    if((x-16)**2+(y-11)**2<15 && n>.18) type="water";
    else if(ridge>1.62 && b>.34) type="mountain";
    else if((x<7&&y<9)||(x>24&&y>15)||(b<.19&&n>.25)) type="desert";
    else if(b>.66&&n>.35) type="forest";
    else if(b<.27&&n<.38) type="swamp";
    else if(n>.82) type="field";
    tiles[y][x]=type;
  }}
  // A connected river and a broad central grassland make the map readable.
  for(let y=0;y<H;y++){const x=Math.round(7+Math.sin(y*.31)*2);if(x>=0&&x<W&&rand(x,y)>.08)tiles[y][x]="water";}
  for(let y=8;y<16;y++)for(let x=11;x<22;x++)if(tiles[y][x]!=="water"&&tiles[y][x]!=="mountain")tiles[y][x]="grass";
  const colors={grass:"#78924d",field:"#b6a45b",forest:"#315b35",desert:"#c6a064",water:"#477f91",mountain:"#77766d",swamp:"#647b58"};
  const blocked=new Set(["water","mountain","swamp"]);
  function iso(x,y){return{x:(x-y)*T/2,y:(x+y)*T/4};}
  function screen(x,y,cam,c){const p=iso(x,y);return{x:c.width/2+p.x*cam.zoom+cam.x,y:70+p.y*cam.zoom+cam.y};}
  function poly(c,p,w,h,fill,stroke){c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x+w,p.y+h);c.lineTo(p.x,p.y+h*2);c.lineTo(p.x-w,p.y+h);c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=.65;c.stroke();}}
  function tree(c,x,y,z,variant){const s=z*(variant?1.12:.9);c.fillStyle="#4b3826";c.fillRect(x-2*s,y-2*s,4*s,12*s);c.fillStyle=variant?"#416b38":"#285b36";c.beginPath();c.arc(x,y-8*s,9*s,0,Math.PI*2);c.fill();c.fillStyle="#63894a";c.beginPath();c.arc(x-4*s,y-12*s,5*s,0,Math.PI*2);c.fill();}
  function draw(c,cam,players,slot,hover,pending){
    c.clearRect(0,0,c.width,c.height);const sky=c.createLinearGradient(0,0,0,c.height);sky.addColorStop(0,"#a8c0a1");sky.addColorStop(1,"#d5c18e");c.fillStyle=sky;c.fillRect(0,0,c.width,c.height);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=screen(x,y,cam,c),z=cam.zoom,w=T*z/2,h=T*z/4,type=tiles[y][x];poly(c,p,w,h,colors[type],"#344b36");
      const r=rand(x+8,y+3);
      if(type==="forest"&&z>.52){tree(c,p.x,p.y+h*.55,z*.83,r>.5);if(r>.55)tree(c,p.x+8*z,p.y+h*.2,z*.65,r<.7);}
      if(type==="mountain"&&z>.48){c.fillStyle="#8c8b80";c.beginPath();c.moveTo(p.x-w*.55,p.y+h*.65);c.lineTo(p.x,p.y-h*.45);c.lineTo(p.x+w*.55,p.y+h*.65);c.closePath();c.fill();c.fillStyle="#d2d0c1";c.beginPath();c.moveTo(p.x,p.y-h*.45);c.lineTo(p.x+w*.18,p.y+h*.05);c.lineTo(p.x-w*.12,p.y-.1);c.closePath();c.fill();}
      if(type==="water"){c.strokeStyle="#9bc6c4";c.lineWidth=1; c.beginPath();c.moveTo(p.x-w*.45,p.y+h);c.lineTo(p.x+w*.2,p.y+h*1.4);c.stroke();}
      if(type==="field"&&z>.55){c.strokeStyle="#d2bd70";c.lineWidth=1;for(let k=-1;k<=1;k++){c.beginPath();c.moveTo(p.x+k*6*z,p.y+h*.5);c.lineTo(p.x+k*6*z+4*z,p.y+h*1.35);c.stroke();}}
    }
    const drawCastle=(p,side)=>{const q=screen(p.slot===1?3:28, p.slot===1?12:11,cam,c),z=cam.zoom;c.fillStyle=side?"#8e4938":"#b6a17a";c.fillRect(q.x-15*z,q.y-23*z,30*z,24*z);c.fillStyle="#d0c5a4";c.fillRect(q.x-19*z,q.y-31*z,9*z,32*z);c.fillRect(q.x+10*z,q.y-31*z,9*z,32*z);c.fillRect(q.x-6*z,q.y-42*z,12*z,43*z);c.fillStyle="#553b2b";c.fillRect(q.x-5*z,q.y-12*z,10*z,13*z);c.fillStyle=side?"#d8a45d":"#e8d6a6";c.fillRect(q.x-16*z,q.y-34*z,5*z,8*z);};
    players.forEach(p=>drawCastle(p,p.slot===2));
    for(const pl of players)for(const b of pl.buildings||[]){const q=screen(b.x,b.y,cam,c),z=cam.zoom;c.fillStyle=pl.slot===slot?"#b98a48":"#985446";if(b.kind==="wall"){c.fillRect(q.x-12*z,q.y-8*z,24*z,8*z);}else if(b.kind==="tower"){c.fillRect(q.x-8*z,q.y-24*z,16*z,24*z);c.fillRect(q.x-11*z,q.y-27*z,22*z,6*z);}else if(b.kind==="house"){c.fillRect(q.x-10*z,q.y-13*z,20*z,14*z);c.fillStyle="#67412d";c.beginPath();c.moveTo(q.x-13*z,q.y-13*z);c.lineTo(q.x,q.y-25*z);c.lineTo(q.x+13*z,q.y-13*z);c.fill();}else{c.fillStyle="#9b9b52";c.fillRect(q.x-13*z,q.y-5*z,26*z,7*z);}}
    if(hover){const q=screen(hover.x,hover.y,cam,c),type=tiles[hover.y]?.[hover.x];poly(c,q,T*cam.zoom/2,T*cam.zoom/4,pending?"#f4d36b88":"#fff2a455",blocked.has(type)?"#f44":"#fff");}
  }
  function screenToTile(px,py,cam,c){const sx=(px-c.width/2-cam.x)/cam.zoom,sy=(py-70-cam.y)/cam.zoom;const gx=Math.round(sx/T+2*sy/T),gy=Math.round(2*sy/T-sx/T);return{x:gx,y:gy};}
  window.DKWorld={W,H,tiles,draw,screenToTile,isBuildable:(x,y)=>x>=0&&x<W&&y>=0&&y<H&&!blocked.has(tiles[y][x])};
})();