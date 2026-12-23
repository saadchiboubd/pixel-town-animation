'use strict';
/* مدينة السكان — الحلقة 8 (معاينة) | 1080x1920, 30fps, 40s = 1200 frames
   Standalone canvas scene. renderFrame(f) is deterministic for f in [0,1199].
   Example usernames come from ../teams.json (مثال فقط — not volunteers). */
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const W = 1080, H = 1920, FPS = 30, TOTAL = 1200;
window.TOTAL_FRAMES = TOTAL; window.FPS = FPS; window.DURATION = 40;

const POLICE_NAMES  = ['sousou353804','frdaous_14','sydrh412','hodayfa__33','adam910397','imadbizgane'];
const TEACHER_NAMES = ['maryam163070','elephant.62931961','sm2015309','swi____mo___m9'];
const POLICE_X = 1550, SCHOOL_X = -1550, BASE_Y = 780;
const FONT = 'Arial,"Noto Kufi Arabic","Noto Sans Arabic",sans-serif';
const INK = '#26303d';

/* ---------- helpers ---------- */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const easeOut=t=>1-Math.pow(1-clamp(t,0,1),3);
const pop=t=>{t=clamp(t,0,1);return 1+2.2*Math.pow(t-1,3)+1.2*Math.pow(t-1,2);}; // overshoot
const tri=t=>{t=((t%2)+2)%2;return t<1?t:2-t;};                 // 0..1..0
const triDir=t=>(((t%2)+2)%2)<1?1:-1;
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let z=Math.imul(seed^seed>>>15,1|seed);z=z+Math.imul(z^z>>>7,61|z)^z;return((z^z>>>14)>>>0)/4294967296;};}
const R=rng(8);
function rr(x,y,w,h,r){r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function circ(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,7);if(fill){ctx.fillStyle=fill;ctx.fill();}}
function ell(x,y,rx,ry,fill){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);if(fill){ctx.fillStyle=fill;ctx.fill();}}
function line(x1,y1,x2,y2,w,col){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineWidth=w;ctx.lineCap='round';ctx.strokeStyle=col;ctx.stroke();}
function poly(pts,fill,stroke,lw){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.lineWidth=lw||4;ctx.strokeStyle=stroke;ctx.stroke();}}
function txt(s,x,y,size,col,align,weight,stroke,lw){ctx.font=`${weight||900} ${size}px ${FONT}`;ctx.textAlign=align||'center';ctx.textBaseline='middle';
  if(stroke){ctx.lineWidth=lw||size/6;ctx.strokeStyle=stroke;ctx.lineJoin='round';ctx.strokeText(s,x,y);}
  ctx.fillStyle=col;ctx.fillText(s,x,y);}
function fitSize(text,maxW,base){ctx.font=`900 ${base}px ${FONT}`;
  const w=ctx.measureText(text).width;return w>maxW?Math.floor(base*maxW/w):base;}
function star(x,y,r,col){ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rad=i%2?r*.45:r;const px=x+Math.cos(a)*rad,py=y+Math.sin(a)*rad;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.fillStyle=col;ctx.fill();}
function shield(x,y,w,h,fill,edge){ctx.beginPath();ctx.moveTo(x-w/2,y-h/2);ctx.lineTo(x+w/2,y-h/2);ctx.lineTo(x+w/2,y+h*.08);
  ctx.quadraticCurveTo(x+w/2,y+h*.38,x,y+h/2);ctx.quadraticCurveTo(x-w/2,y+h*.38,x-w/2,y+h*.08);ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();if(edge){ctx.lineWidth=5;ctx.strokeStyle=edge;ctx.stroke();}}
function bookIcon(x,y,s,col){poly([[x,y-s*.42],[x-s*.5,y-s*.58],[x-s*.5,y+s*.42],[x,y+s*.58]],'#fff',INK,3);
  poly([[x,y-s*.42],[x+s*.5,y-s*.58],[x+s*.5,y+s*.42],[x,y+s*.58]],'#fff',INK,3);
  line(x,y-s*.42,x,y+s*.58,3,INK);ctx.strokeStyle=col;ctx.lineWidth=3;
  [-.28,-.05,.18].forEach(d=>{line(x-s*.38,y+s*d,x-s*.1,y+s*(d+.1),3,col);line(x+s*.1,y+s*(d+.1),x+s*.38,y+s*d,3,col);});}

/* name pill: orange «مثال» badge + username (example names only) */
function namePill(name,x,y,size){
  size=size||27;ctx.font=`800 ${size}px ${FONT}`;
  const uw=ctx.measureText(name).width, bw=size*2.05, w=uw+bw+34, h=size*1.55;
  ctx.save();ctx.shadowColor='rgba(20,30,40,.35)';ctx.shadowBlur=8;ctx.shadowOffsetY=4;
  rr(x-w/2,y-h/2,w,h,h/2);ctx.fillStyle='rgba(255,255,255,.95)';ctx.fill();ctx.restore();
  rr(x-w/2,y-h/2,w,h,h/2);ctx.lineWidth=3;ctx.strokeStyle='rgba(38,48,61,.55)';ctx.stroke();
  rr(x-w/2+3,y-h/2+3,bw,h-6,(h-6)/2);ctx.fillStyle='#f28c28';ctx.fill();
  txt('مثال',x-w/2+3+bw/2,y+1,size*.92,'#fff');
  txt(name,x-w/2+bw+17+uw/2,y+1,size,INK);
}

/* ---------- people ---------- */
const SKIN=['#f2c79b','#e0a878','#c68652','#8d5a3b','#f7d7b5'];
const HAIR=['#2b2118','#4a2f1d','#14100c','#6e4525','#20242c'];
function person(o){
  const h=o.h||170, dir=o.dir||1, ph=o.phase||0, walk=o.walk?1:0;
  const bob=walk?Math.abs(Math.sin(ph))*h*.045:Math.sin(ph*.5)*h*.008;
  const x=o.x, y=o.y-bob, hipY=y-h*.48, shY=y-h*.78, headR=h*.155, headY=shY-headR*.92;
  ell(o.x,o.y+4,h*.30,h*.055,'rgba(30,50,35,.28)');
  const sw=walk?Math.sin(ph)*h*.20:0, lw=h*.085;
  // legs
  [[walk?sw:-h*.11,o.pants],[walk?-sw:h*.11,o.pants2||o.pants]].forEach(([s,col],i)=>{
    const fx=x+s*dir, fy=o.y-(walk?Math.max(0,Math.sin(ph+(i?Math.PI:0)))*h*.07:0);
    const kx=(x+fx)/2+dir*h*.03, ky=(hipY+fy)/2;
    line(x+(i?h*.05:-h*.05),hipY,kx,ky,lw,col);line(kx,ky,fx,fy,lw*.82,col);
    ell(fx+dir*h*.045,fy-2,h*.075,h*.032,o.shoes||'#2c3440');});
  // back arm
  const arm=(side,ang,col)=>{const sx=x+side*h*.13,sy=shY+h*.03;
    const ex=sx+Math.sin(ang)*h*.17,ey=sy+Math.cos(ang)*h*.17;
    const hx=ex+Math.sin(ang*.8)*h*.15,hy=ey+Math.cos(ang*.8)*h*.15;
    line(sx,sy,ex,ey,lw*.92,col);line(ex,ey,hx,hy,lw*.72,o.skin);circ(hx,hy,h*.042,o.skin);return[hx,hy];};
  const aSwing=walk?Math.sin(ph)*.75:.12;
  if(o.armBack!==undefined)arm(-dir,o.armBack,o.top);else arm(-dir,-aSwing,o.top);
  // torso
  if(o.dress){poly([[x-h*.16,shY],[x+h*.16,shY],[x+h*.24,hipY+h*.14],[x-h*.24,hipY+h*.14]],o.top,INK,3);}
  else{rr(x-h*.175,shY-h*.02,h*.35,hipY-shY+h*.06,h*.09);ctx.fillStyle=o.top;ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='rgba(38,48,61,.5)';ctx.stroke();}
  if(o.vest){rr(x-h*.13,shY+h*.02,h*.26,hipY-shY-h*.02,h*.05);ctx.fillStyle=o.vest;ctx.fill();}
  if(o.belt){ctx.fillStyle='#1d2735';ctx.fillRect(x-h*.175,hipY-h*.045,h*.35,h*.055);
    rr(x-h*.045,hipY-h*.04,h*.09,h*.045,3);ctx.fillStyle='#f4c542';ctx.fill();}
  if(o.tie)poly([[x,shY+h*.02],[x+h*.04,shY+h*.07],[x+h*.025,hipY-h*.08],[x-h*.025,hipY-h*.08],[x-h*.04,shY+h*.07]],o.tie);
  if(o.badge)star(x+dir*h*.095,shY+h*.13,h*.05,'#ffd94d');
  if(o.pocket){rr(x-h*.14,shY+h*.16,h*.1,h*.09,3);ctx.strokeStyle='rgba(255,255,255,.65)';ctx.lineWidth=2.5;ctx.stroke();}
  // front arm (+ held item)
  let hand;
  if(o.armFront!==undefined)hand=arm(dir,o.armFront,o.top);else hand=arm(dir,aSwing,o.top);
  if(o.hold==='book'){ctx.save();ctx.translate(hand[0]+dir*h*.05,hand[1]);ctx.rotate(dir*.18);
    rr(-h*.11,-h*.14,h*.22,h*.28,4);ctx.fillStyle=o.holdCol||'#c94f4f';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.stroke();
    ctx.fillStyle='#fff';ctx.fillRect(-h*.085,-h*.11,h*.17,h*.22);line(-h*.06,-h*.04,h*.06,-h*.04,2.5,'#8aa');line(-h*.06,h*.03,h*.06,h*.03,2.5,'#8aa');ctx.restore();}
  if(o.hold==='pointer'){const pa=o.pointerAng!==undefined?o.pointerAng:dir*1.0;
    line(hand[0],hand[1],hand[0]+Math.sin(pa)*h*.44,hand[1]+Math.cos(pa)*h*.44,h*.022,'#8a5a33');}
  if(o.hold==='ruler'){ctx.save();ctx.translate(hand[0],hand[1]);ctx.rotate(dir*.5);
    ctx.fillStyle='#f0c75e';ctx.fillRect(0,-h*.025,h*.34,h*.05);ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.strokeRect(0,-h*.025,h*.34,h*.05);ctx.restore();}
  if(o.backpack){rr(x-dir*h*.30,shY+h*.02,h*.17,h*.30,h*.06);ctx.fillStyle=o.backpack;ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.stroke();}
  // head
  circ(x-dir*headR*.95,headY,headR*.22,o.skin);circ(x+dir*headR*.95,headY,headR*.22,o.skin);
  circ(x,headY,headR,o.skin);ctx.lineWidth=3;ctx.strokeStyle='rgba(38,48,61,.45)';
  ctx.beginPath();ctx.arc(x,headY,headR,0,7);ctx.stroke();
  if(o.hijab){ctx.beginPath();ctx.arc(x,headY-headR*.12,headR*1.14,Math.PI*.95,Math.PI*2.05);ctx.lineTo(x+headR*1.05,headY+headR*1.25);
    ctx.quadraticCurveTo(x,headY+headR*1.5,x-headR*1.05,headY+headR*1.25);ctx.closePath();ctx.fillStyle=o.hijab;ctx.fill();
    circ(x,headY,headR*.86,o.skin);}
  else if(o.cap){ctx.beginPath();ctx.arc(x,headY-headR*.18,headR*1.04,Math.PI,0);ctx.closePath();ctx.fillStyle=o.cap;ctx.fill();
    ctx.lineWidth=3;ctx.strokeStyle='rgba(38,48,61,.5)';ctx.stroke();
    ell(x+dir*headR*.95,headY-headR*.28,headR*.62,headR*.17,'#16283f');
    star(x,headY-headR*.72,headR*.30,'#ffd94d');
    if(o.pony){ctx.beginPath();ctx.ellipse(x-dir*headR*1.05,headY+headR*.35,headR*.34,headR*.75,dir*.35,0,7);ctx.fillStyle=o.hair;ctx.fill();}}
  else{ctx.beginPath();ctx.arc(x,headY-headR*.22,headR*1.02,Math.PI*1.02,Math.PI*1.98);
    ctx.quadraticCurveTo(x+headR*.4,headY-headR*.72,x,headY-headR*.6);
    ctx.quadraticCurveTo(x-headR*.55,headY-headR*.78,x-headR*1.02,headY-headR*.22);ctx.closePath();ctx.fillStyle=o.hair;ctx.fill();
    if(o.bun)circ(x-dir*headR*.8,headY-headR*.85,headR*.42,o.hair);
    if(o.longHair){ctx.fillStyle=o.hair;rr(x-headR*1.12,headY-headR*.5,headR*.5,headR*2.1,headR*.25);ctx.fill();
      rr(x+headR*.62,headY-headR*.5,headR*.5,headR*2.1,headR*.25);ctx.fill();}}
  if(o.beard){ctx.beginPath();ctx.arc(x+dir*headR*.15,headY+headR*.42,headR*.72,0,Math.PI);ctx.closePath();ctx.fillStyle=o.hair;ctx.fill();}
  // face
  const ex=dir*headR*.34;
  circ(x+ex-headR*.34,headY+headR*.02,headR*.085,INK);circ(x+ex+headR*.34,headY+headR*.02,headR*.085,INK);
  circ(x+ex-headR*.30,headY-headR*.02,headR*.03,'#fff');circ(x+ex+headR*.38,headY-headR*.02,headR*.03,'#fff');
  ell(x-headR*.58,headY+headR*.38,headR*.20,headR*.12,'rgba(244,130,110,.45)');
  ell(x+headR*.62,headY+headR*.38,headR*.20,headR*.12,'rgba(244,130,110,.45)');
  ctx.beginPath();ctx.arc(x+ex,headY+headR*.30,headR*.34,Math.PI*.15,Math.PI*.85);
  ctx.lineWidth=headR*.09;ctx.strokeStyle='#7c4a35';ctx.stroke();
  if(o.glasses){ctx.lineWidth=3;ctx.strokeStyle=INK;
    circ(x+ex-headR*.34,headY+headR*.02,headR*.30);ctx.stroke();
    circ(x+ex+headR*.34,headY+headR*.02,headR*.30);ctx.stroke();line(x+ex-headR*.04,headY,x+ex+headR*.04,headY,3,INK);}
  if(o.name)namePill(o.name,x,headY-headR-(o.nameGap||34),o.nameSize||27);
  return{x,headY,headR};
}

/* ---------- world furniture ---------- */
function tree(x,y,s,t,seed){s=s||1;ell(x,y+6,44*s,10*s,'rgba(30,60,35,.25)');
  ctx.fillStyle='#7a4a2b';rr(x-7*s,y-58*s,14*s,62*s,6*s);ctx.fill();
  line(x,y-46*s,x-30*s,y-86*s,9*s,'#7a4a2b');line(x,y-52*s,x+32*s,y-92*s,9*s,'#7a4a2b');
  const sway=Math.sin(t*1.3+seed)*3*s, cols=['#2e8b57','#35a065','#27804e','#43b06f'];
  [[0,-118,58],[-44,-92,42],[44,-94,44],[-18,-142,44],[24,-140,40]].forEach((c,i)=>
    circ(x+c[0]*s+sway,y+c[1]*s,c[2]*s,cols[(i+seed)%4]));
  circ(x-16*s+sway,y-128*s,5*s,'#e2543e');circ(x+26*s+sway,y-104*s,5*s,'#e2543e');circ(x+4*s+sway,y-152*s,5*s,'#f4c542');}
function lamp(x,y,s,t){s=s||1;ell(x,y+4,26*s,7*s,'rgba(30,50,35,.25)');
  line(x,y,x,y-150*s,8*s,'#33505e');line(x,y-150*s,x+34*s,y-162*s,7*s,'#33505e');
  const g=ctx.createRadialGradient(x+40*s,y-160*s,2,x+40*s,y-160*s,52*s);
  g.addColorStop(0,'rgba(255,236,170,.75)');g.addColorStop(1,'rgba(255,236,170,0)');
  circ(x+40*s,y-160*s,52*s,g);circ(x+40*s,y-160*s,13*s,'#fff3c4');
  ctx.lineWidth=3*s;ctx.strokeStyle='#33505e';ctx.beginPath();ctx.arc(x+40*s,y-160*s,13*s,0,7);ctx.stroke();}
function flagPole(x,y,hgt,col,emblem,t){line(x,y,x,y-hgt,7,'#8b98a5');circ(x,y-hgt-6,8,'#f4c542');
  const w=118,hh=68,top=y-hgt+8;ctx.beginPath();ctx.moveTo(x,top);
  for(let i=1;i<=6;i++){const px=x+w*i/6,py=top+Math.sin(t*5+i*1.1)*7*(i/6);ctx.lineTo(px,py);}
  for(let i=6;i>=0;i--){const px=x+w*i/6,py=top+hh+Math.sin(t*5+i*1.1)*7*(i/6);ctx.lineTo(px,py);}
  ctx.closePath();ctx.fillStyle=col;ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='rgba(38,48,61,.4)';ctx.stroke();
  if(emblem==='shield'){shield(x+w/2,top+hh/2+Math.sin(t*5+3)*4,34,40,'#fff');star(x+w/2,top+hh/2+Math.sin(t*5+3)*4,11,'#f4c542');}
  if(emblem==='book')bookIcon(x+w/2,top+hh/2+Math.sin(t*5+3)*4,42,'#e07b39');}
function planter(x,y,w){rr(x-w/2,y-26,w,30,8);ctx.fillStyle='#a85f3d';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='rgba(38,48,61,.4)';ctx.stroke();
  for(let i=0;i<Math.floor(w/34);i++){const fx=x-w/2+20+i*34;circ(fx,y-34,13,'#2e8b57');
    circ(fx-6,y-42,6,['#ef6f9c','#f4c542','#ef8354'][i%3]);circ(fx+7,y-38,5,'#fff');}}
function cone(x,y,s){s=s||1;ell(x,y+3,24*s,6*s,'rgba(30,50,35,.3)');
  poly([[x-20*s,y],[x,y-52*s],[x+20*s,y]],'#f2702c',INK,2.5);
  ctx.fillStyle='#fff';ctx.fillRect(x-11*s,y-30*s,22*s,10*s);ctx.fillStyle='#d95d1e';ctx.fillRect(x-26*s,y-4*s,52*s,7*s);}
function roadSign(x,y,label,dir){line(x,y,x,y-118,8,'#5b6b78');
  rr(x-118,y-196,236,86,16);ctx.fillStyle='#1d6fb8';ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='#fff';ctx.stroke();
  txt(label,x,y-168,34,'#fff');
  poly([[x+dir*58,y-138],[x+dir*96,y-124],[x+dir*58,y-110]],'#fff');ctx.fillStyle='#fff';ctx.fillRect(dir>0?x-40:x-58,y-131,98,14);}
function windowUnit(x,y,w,h,curtain,lit){rr(x-w/2,y-h/2,w,h,10);ctx.fillStyle='#fff';ctx.fill();ctx.lineWidth=4;ctx.strokeStyle='rgba(38,48,61,.45)';ctx.stroke();
  const g=ctx.createLinearGradient(x,y-h/2,x,y+h/2);g.addColorStop(0,lit?'#ffe9a8':'#bfe6f7');g.addColorStop(1,lit?'#ffc46b':'#6fb6d9');
  rr(x-w/2+8,y-h/2+8,w-16,h-16,7);ctx.fillStyle=g;ctx.fill();
  if(curtain){poly([[x-w/2+8,y-h/2+8],[x-w*.12,y-h/2+8],[x-w/2+8,y+h*.18]],curtain);
    poly([[x+w/2-8,y-h/2+8],[x+w*.12,y-h/2+8],[x+w/2-8,y+h*.18]],curtain);}
  line(x,y-h/2+8,x,y+h/2-8,5,'rgba(255,255,255,.85)');line(x-w/2+8,y,x+w/2-8,y,5,'rgba(255,255,255,.85)');
  poly([[x-w*.28,y+h*.3],[x-w*.02,y-h*.34],[x+w*.16,y-h*.34],[x-w*.08,y+h*.3]],'rgba(255,255,255,.35)');
  ctx.fillStyle='rgba(38,48,61,.25)';ctx.fillRect(x-w/2-4,y+h/2,w+8,8);}

/* ---------- city layout ---------- */
const ROAD_P=[[0,250],[0,690],[680,815],[POLICE_X-60,885]];
const ROAD_S=[[0,250],[0,690],[-680,815],[SCHOOL_X+60,885]];
function distSeg(px,py,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy;
  let u=L?((px-a[0])*dx+(py-a[1])*dy)/L:0;u=clamp(u,0,1);
  return Math.hypot(px-(a[0]+u*dx),py-(a[1]+u*dy));}
const distRoad=(x,y)=>Math.min(...[ROAD_P,ROAD_S].flatMap(r=>r.slice(0,-1).map((a,i)=>distSeg(x,y,a,r[i+1]))));
const TREES=[],FLOWERS=[];
for(let i=0;i<900&&TREES.length<70;i++){const x=-2650+R()*5300,y=-470+R()*1850;
  if(Math.hypot(x,y-40)<1080)continue;                       // houses/fountain core
  if(Math.abs(Math.abs(x)-1550)<620&&y>60&&y<1180)continue; // HQ/school plots
  if(distRoad(x,y)<215)continue;TREES.push([x,y,.75+R()*.6,i]);}
for(let i=0;i<1400&&FLOWERS.length<260;i++){const x=-2600+R()*5200,y=-430+R()*1750;
  if(distRoad(x,y)<125)continue;if(Math.abs(Math.abs(x)-1550)<540&&y>150&&y<1100)continue;
  FLOWERS.push([x,y,['#ef6f9c','#f4c542','#ffffff','#b388eb'][i%4]]);}
const HOUSE_COLS=[['#ffd9a0','#c94f4f'],['#bfe3ff','#38618c'],['#ffd1dc','#a34a6e'],['#d3f2c2','#3e7d4e'],
  ['#fff3b0','#d98e2b'],['#e2d4f7','#6b4fa1'],['#c2f0ee','#2b7a78'],['#ffe0c2','#b85c38']];
const HOUSES=[];
[[470,7],[670,9],[870,11]].forEach(([rad,n],row)=>{
  for(let i=0;i<n;i++){const a=Math.PI+(i/(n-1))*Math.PI;   // arc behind fountain
    HOUSES.push({x:Math.cos(a)*rad,y:60+Math.sin(a)*rad*.82,s:1-row*.06,c:(i+row*3)%8});}});
HOUSES.sort((a,b)=>a.y-b.y);

function house(hx,hy,s,ci,t){const[wall,roof]=HOUSE_COLS[ci],w=168*s,hh=150*s;
  ell(hx,hy+8,w*.58,16*s,'rgba(30,60,35,.25)');
  rr(hx-w/2,hy-hh,w,hh,10*s);ctx.fillStyle=wall;ctx.fill();ctx.lineWidth=4;ctx.strokeStyle='rgba(38,48,61,.45)';ctx.stroke();
  poly([[hx-w*.62,hy-hh+6*s],[hx,hy-hh-78*s],[hx+w*.62,hy-hh+6*s]],roof,'rgba(38,48,61,.5)',4);
  line(hx-w*.62,hy-hh+6*s,hx+w*.62,hy-hh+6*s,7*s,'rgba(0,0,0,.14)');
  ctx.fillStyle='#8a5a33';ctx.fillRect(hx+w*.26,hy-hh-58*s,20*s,42*s); // chimney
  const puff=(t*.25+ci*.37)%1;circ(hx+w*.26+10*s+puff*16*s,hy-hh-66*s-puff*44*s,(7+puff*11)*s,`rgba(255,255,255,${.65*(1-puff)})`);
  rr(hx-24*s,hy-82*s,48*s,82*s,20*s);ctx.fillStyle='#7a4a2b';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.stroke();
  circ(hx+13*s,hy-42*s,4.5*s,'#f4c542');
  windowUnit(hx-w*.30,hy-hh*.62,44*s,50*s,'#ef6f9c',ci%3===0);
  windowUnit(hx+w*.30,hy-hh*.62,44*s,50*s,'#5aa9e6',ci%4===1);
  // striped awning + ground sign (no username above houses)
  for(let i=0;i<5;i++){ctx.fillStyle=i%2?'#fff':roof;ctx.fillRect(hx-42*s+i*17*s,hy-104*s,17*s,15*s);}
  line(hx+w*.42,hy,hx+w*.42,hy-40*s,5*s,'#7a4a2b');
  rr(hx+w*.42-26*s,hy-66*s,52*s,30*s,7*s);ctx.fillStyle='#fff8ea';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#7a4a2b';ctx.stroke();
  star(hx+w*.42,hy-51*s,9*s,'#f4a259');}

function drawRoad(pts){const path=()=>{ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));};
  ctx.lineCap='round';ctx.lineJoin='round';
  path();ctx.lineWidth=238;ctx.strokeStyle='#d8cfc0';ctx.stroke();
  path();ctx.lineWidth=206;ctx.strokeStyle='#c9bda9';ctx.stroke();
  path();ctx.lineWidth=184;ctx.strokeStyle='#46525f';ctx.stroke();
  path();ctx.lineWidth=158;ctx.strokeStyle='#525f6d';ctx.stroke();
  // centre dashes
  for(let s=0;s<pts.length-1;s++){const[a,b]=[pts[s],pts[s+1]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L;
    for(let d=40;d<L-30;d+=104)line(a[0]+ux*d,a[1]+uy*d,a[0]+ux*(d+52),a[1]+uy*(d+52),11,'#ffd94d');}
  // lamps + trees along both sides
  let acc=0,side=1;
  for(let s=0;s<pts.length-1;s++){const[a,b]=[pts[s],pts[s+1]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L;
    for(let d=150;d<L;d+=330){const px=a[0]+ux*d,py=a[1]+uy*d;side=-side;
      if(Math.hypot(px,py-60)<430)continue;
      lamp(px-uy*side*152,py+ux*side*152,.92,0);
      tree(px+uy*side*205,py-ux*side*205,.9,acc,acc|0);acc+=1.7;}}}

function fountain(t,f){ell(0,120,470,150,'#e6d7bd');ell(0,112,470,150,'#f2e4c8');
    ell(0,112,392,118);ctx.lineWidth=5;ctx.strokeStyle='#d9c49c';ctx.stroke();
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;line(Math.cos(a)*120,112+Math.sin(a)*36,Math.cos(a)*452,112+Math.sin(a)*140,4,'rgba(180,155,110,.5)');}
  ell(0,96,300,92,'#9aa7b4');ell(0,84,300,92,'#c7d2dc');ell(0,80,262,76,'#57b7e8');ell(0,74,262,70,'#79cdf2');
  for(let i=0;i<5;i++){const a=t*1.6+i*1.26;ell(Math.cos(a)*150,74+Math.sin(a)*34,44,10,'rgba(255,255,255,.35)');}
  ctx.fillStyle='#aebac6';rr(-26,-118,52,196,14);ctx.fill();ctx.lineWidth=4;ctx.strokeStyle='rgba(38,48,61,.4)';ctx.stroke();
  ell(0,-118,118,34,'#c7d2dc');ell(0,-126,104,28,'#79cdf2');circ(0,-168,26,'#f4c542');star(0,-168,15,'#fff3c4');
  ctx.setLineDash([16,20]);ctx.lineDashOffset=-f*4;ctx.lineWidth=7;ctx.strokeStyle='rgba(190,235,255,.95)';
  [-215,-140,-65,65,140,215].forEach(dx=>{ctx.beginPath();ctx.moveTo(0,-160);
    ctx.quadraticCurveTo(dx*.55,-300,dx,66);ctx.stroke();});
  ctx.beginPath();ctx.moveTo(0,-190);ctx.quadraticCurveTo(6,-330,0,-196);ctx.stroke();ctx.setLineDash([]);
  for(let i=0;i<26;i++){const p=((f*.012)+(i*0.618))%1,dx=[-215,-140,-65,65,140,215][i%6];
    circ(dx*p,-160-190*p+226*p*p,4.5,'rgba(220,245,255,.9)');}
  planter(-390,210,170);planter(390,210,170);lamp(-430,60,1,t);lamp(430,60,1,t);}

function clockTower(t){const x=392,y=30;ell(x,y+8,92,18,'rgba(30,60,35,.25)');
  rr(x-62,y-430,124,430,14);ctx.fillStyle='#f3e2c2';ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='rgba(38,48,61,.45)';ctx.stroke();
  ctx.fillStyle='#e8d0a8';for(let i=0;i<5;i++)ctx.fillRect(x-62,y-360+i*76,124,10);
  poly([[x-86,y-424],[x,y-548],[x+86,y-424]],'#b84a4a','rgba(38,48,61,.5)',4);circ(x,y-556,13,'#f4c542');
  circ(x,y-352,48,'#fffdf4');ctx.lineWidth=7;ctx.strokeStyle='#7a4a2b';ctx.beginPath();ctx.arc(x,y-352,48,0,7);ctx.stroke();
  for(let i=0;i<12;i++){const a=i*Math.PI/6;line(x+Math.cos(a)*38,y-352+Math.sin(a)*38,x+Math.cos(a)*45,y-352+Math.sin(a)*45,4,INK);}
  line(x,y-352,x+20,y-374,7,INK);line(x,y-352,x-30,y-340,6,INK);circ(x,y-352,6,'#b84a4a');
  rr(x-26,y-120,52,120,24);ctx.fillStyle='#7a4a2b';ctx.fill();windowUnit(x,y-218,46,62,'#5aa9e6',true);
  flagPole(x+120,y,300,'#2b7a78','book',t);}

/* ---------- police HQ ---------- */
function policeCar(x,y,t){ell(x,y+8,205,26,'rgba(25,40,55,.32)');
  const flash=Math.floor(t*3.2)%2===0;
  [[-1,'#ff4757',flash],[1,'#3b82f6',!flash]].forEach(([s,col,on])=>{
    if(on){const g=ctx.createRadialGradient(x+s*52,y-118,4,x+s*52,y-118,120);
      g.addColorStop(0,col+'cc');g.addColorStop(1,col+'00');circ(x+s*52,y-118,120,g);}});
  rr(x-196,y-78,392,80,26);ctx.fillStyle='#f4f7fa';ctx.fill();ctx.lineWidth=5;ctx.strokeStyle=INK;ctx.stroke();
  poly([[x-128,y-76],[x-84,y-128],[x+92,y-128],[x+140,y-76]],'#e8f2f9',INK,5);
  poly([[x-108,y-80],[x-74,y-118],[x-8,y-118],[x-8,y-80]],'#7fc4e8');
  poly([[x+6,y-118],[x+82,y-118],[x+116,y-80],[x+6,y-80]],'#7fc4e8');
  ctx.fillStyle='#1d4e9e';ctx.fillRect(x-196,y-52,392,34);
  txt('شرطة',x-118,y-35,34,'#fff');txt('POLICE',x+92,y-35,27,'#fff','center',900);
  shield(x-8,y-35,34,40,'#ffd94d','#fff');star(x-8,y-37,10,'#1d4e9e');
  rr(x-78,y-140,66,24,9);ctx.fillStyle=flash?'#ff4757':'#8e2f3a';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.stroke();
  rr(x+12,y-140,66,24,9);ctx.fillStyle=!flash?'#3b82f6':'#274b78';ctx.fill();ctx.stroke();
  circ(x-196+22,y-30,15,'#ffe9a8');circ(x+196-22,y-30,15,'#ff8f8f');
  line(x-150,y-66,x-118,y-66,8,'#9fb2c4');line(x+104,y-66,x+136,y-66,8,'#9fb2c4');
  [-122,122].forEach(dx=>{circ(x+dx,y-2,40,'#222a34');circ(x+dx,y-2,21,'#aebac6');circ(x+dx,y-2,8,'#5b6b78');
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5+t*.4;line(x+dx,y-2,x+dx+Math.cos(a)*18,y-2+Math.sin(a)*18,5,'#7d8b99');}});
  ctx.fillStyle='#fff';rr(x-34,y-16,68,22,5);ctx.fill();txt('10·10',x,y-4,17,INK);}

function policeHQ(t){const x=POLICE_X,y=BASE_Y;
  ell(x,y+300,560,64,'rgba(30,60,35,.20)');
  // yard / parking
  rr(x-540,y+18,1080,300,36);ctx.fillStyle='#b9c4bd';ctx.fill();
  rr(x-540,y+18,1080,300,36);ctx.lineWidth=6;ctx.strokeStyle='#93a89b';ctx.stroke();
  for(let i=0;i<6;i++){ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=6;
    ctx.strokeRect(x+150+i*62,y+196,56,104);}
  // wings + main block
  [[-392,300],[392,300]].forEach(([dx,w])=>{rr(x+dx-w/2,y-330,w,330,16);ctx.fillStyle='#dbe8f5';ctx.fill();
    ctx.lineWidth=5;ctx.strokeStyle='rgba(38,48,61,.45)';ctx.stroke();
    ctx.fillStyle='#274b78';ctx.fillRect(x+dx-w/2-8,y-356,w+16,34);});
  rr(x-300,y-500,600,500,18);ctx.fillStyle='#eef4fb';ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='rgba(38,48,61,.5)';ctx.stroke();
  ctx.fillStyle='#c9d9ec';for(let i=0;i<6;i++)ctx.fillRect(x-300,y-430+i*74,600,9);
  poly([[x-340,y-496],[x,y-640],[x+340,y-496]],'#1d4e9e','rgba(38,48,61,.55)',5);
  poly([[x-268,y-500],[x,y-606],[x+268,y-500]],'#2b66bd');
  shield(x,y-548,92,108,'#ffd94d','#fff');star(x,y-556,30,'#1d4e9e');
  txt('10',x,y-512,30,'#1d4e9e');
  // sign band
  rr(x-330,y-492,660,84,18);ctx.fillStyle='#16365f';ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='#ffd94d';ctx.stroke();
  txt('مركز شرطة المدينة',x,y-448,fitSize('مركز شرطة المدينة',590,54),'#fff');
  // windows
  [-452,-332,332,452].forEach((dx,i)=>{windowUnit(x+dx,y-238,86,118,'#274b78',i%2===0);
    windowUnit(x+dx,y-96,86,104,'#274b78',i%2===1);});
  [-196,196].forEach(dx=>windowUnit(x+dx,y-330,104,116,'#274b78',true));
  // columns + door + steps
  [-252,-128,128,252].forEach(dx=>{rr(x+dx-20,y-392,40,392,12);ctx.fillStyle='#ffffff';ctx.fill();
    ctx.lineWidth=4;ctx.strokeStyle='rgba(38,48,61,.4)';ctx.stroke();
    ctx.fillStyle='#ffd94d';ctx.fillRect(x+dx-24,y-398,48,16);ctx.fillRect(x+dx-24,y-22,48,16);});
  rr(x-92,y-300,184,300,16);ctx.fillStyle='#16365f';ctx.fill();ctx.lineWidth=5;ctx.strokeStyle=INK;ctx.stroke();
  rr(x-76,y-282,66,190,10);ctx.fillStyle='#8fd0f2';ctx.fill();rr(x+10,y-282,66,190,10);ctx.fillStyle='#8fd0f2';ctx.fill();
  shield(x,y-196,58,68,'rgba(255,217,77,.92)');star(x,y-202,18,'#16365f');
  line(x-14,y-120,x-14,y-70,8,'#ffd94d');line(x+14,y-120,x+14,y-70,8,'#ffd94d');
  for(let i=0;i<3;i++){rr(x-170+i*22,y+i*20,340-i*44,22,8);ctx.fillStyle=['#aebac6','#c3cedb','#d7e0ea'][i];ctx.fill();
    ctx.lineWidth=3;ctx.strokeStyle='rgba(38,48,61,.4)';ctx.stroke();}
  // antenna, camera, AC
  line(x+430,y-356,x+430,y-560,7,'#5b6b78');line(x+398,y-520,x+462,y-520,5,'#5b6b78');line(x+408,y-478,x+452,y-478,5,'#5b6b78');
  if(Math.floor(t*1.6)%2===0)circ(x+430,y-568,10,'#ff4757');
  ctx.save();ctx.translate(x-300,y-398);ctx.rotate(.5);rr(-12,-14,64,28,9);ctx.fillStyle='#fff';ctx.fill();
  ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.stroke();circ(44,0,10,'#223');ctx.restore();
  rr(x-512,y-52,74,58,8);ctx.fillStyle='#c3cedb';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.stroke();
  circ(x-475,y-23,20,'#8b98a5');for(let i=0;i<4;i++)line(x-492,y-38+i*10,x-458,y-38+i*10,3,'#5b6b78');
  planter(x-330,y+66,220);planter(x+330,y+66,220);
  flagPole(x-500,y+40,430,'#1d4e9e','shield',t);
  cone(x-430,y+262,1);cone(x+90,y+282,.9);cone(x+520,y+250,1);
  // barrier
  rr(x-560,y+120,34,120,8);ctx.fillStyle='#274b78';ctx.fill();
  ctx.save();ctx.translate(x-543,y+138);ctx.rotate(-.88+Math.sin(t*.7)*.04);
  for(let i=0;i<6;i++){ctx.fillStyle=i%2?'#fff':'#e2543e';ctx.fillRect(i*42,-11,42,22);}
  ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.strokeRect(0,-11,252,22);ctx.restore();
  policeCar(x+330,y+238,t);
}
function policePeople(t,f){
  const skins=[0,2,4,1,3,0],opts=i=>({skin:SKIN[skins[i]],hair:HAIR[i%5],top:'#1d4e9e',pants:'#16365f',
    pants2:'#1a4069',shoes:'#141a22',cap:'#16365f',badge:true,belt:true,pocket:true,
    name:POLICE_NAMES[i],nameSize:24,pony:i===1||i===5});
  // 1 pacing by the steps (behind the formation)
  const pt=t/6.5;person({...opts(4),x:POLICE_X-90+tri(pt)*300,y:BASE_Y+96,h:172,dir:triDir(pt),walk:true,phase:t*6.4,nameGap:124});
  // 4 marching in formation
  const gt=t/8.5,gx=POLICE_X-190+tri(gt)*220,dir=triDir(gt);
  for(let i=0;i<4;i++)person({...opts(i),x:gx+(i-1.5)*158,y:BASE_Y+196,h:192,dir,walk:true,
    phase:t*7.2,nameGap:i%2?106:30});
  // 1 patrolling in front of the car
  const qt=t/7.5+0.4;person({...opts(5),x:POLICE_X+110+tri(qt)*350,y:BASE_Y+318,h:196,dir:triDir(qt),walk:true,phase:t*7.6,nameGap:36});
}

/* ---------- school exterior ---------- */
function school(t){const x=SCHOOL_X,y=BASE_Y;
  ell(x,y+300,560,64,'rgba(30,60,35,.20)');
  rr(x-540,y+18,1080,300,36);ctx.fillStyle='#f0dfC0';ctx.fillStyle='#f0dfc0';ctx.fill();
  ctx.lineWidth=6;ctx.strokeStyle='#d3ba8d';ctx.stroke();
  // hopscotch
  ctx.strokeStyle='rgba(190,90,60,.75)';ctx.lineWidth=5;
  for(let i=0;i<4;i++)ctx.strokeRect(x-420,y+96+i*46,64,44);
  txt('1',x-388,y+118,26,'#b85c38');txt('2',x-388,y+164,26,'#b85c38');txt('3',x-388,y+210,26,'#b85c38');
  // wings + main
  [[-392,300],[392,300]].forEach(([dx,w])=>{rr(x+dx-w/2,y-320,w,320,16);ctx.fillStyle='#ffe3b3';ctx.fill();
    ctx.lineWidth=5;ctx.strokeStyle='rgba(38,48,61,.45)';ctx.stroke();
    poly([[x+dx-w/2-16,y-316],[x+dx,y-412],[x+dx+w/2+16,y-316]],'#c95f3d','rgba(38,48,61,.5)',4);});
  rr(x-300,y-490,600,490,18);ctx.fillStyle='#fff1d6';ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='rgba(38,48,61,.5)';ctx.stroke();
  poly([[x-348,y-486],[x,y-664],[x+348,y-486]],'#d96f45','rgba(38,48,61,.55)',5);
  ctx.strokeStyle='rgba(140,60,35,.55)';ctx.lineWidth=5;
  for(let i=1;i<5;i++){line(x-348+70*i,y-486-35*i,x+348-70*i,y-486-35*i,5,'rgba(140,60,35,.5)');}
  circ(x,y-552,52,'#fffdf4');ctx.lineWidth=8;ctx.strokeStyle='#8a5a33';ctx.beginPath();ctx.arc(x,y-552,52,0,7);ctx.stroke();
  line(x,y-552,x,y-588,8,INK);line(x,y-552,x+30,y-540,7,INK);circ(x,y-552,7,'#c95f3d');
  rr(x-332,y-484,664,84,18);ctx.fillStyle='#2b7a78';ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='#ffd94d';ctx.stroke();
  txt('مدرسة مدينة السكان',x,y-440,fitSize('مدرسة مدينة السكان',500,52),'#fff');
  bookIcon(x-292,y-442,42,'#e07b39');bookIcon(x+292,y-442,42,'#e07b39');
  // bunting
  for(let s=-1;s<=1;s+=2){ctx.beginPath();ctx.moveTo(x+s*40,y-392);
    ctx.quadraticCurveTo(x+s*300,y-330,x+s*520,y-398);ctx.lineWidth=4;ctx.strokeStyle='#8a5a33';ctx.stroke();
    for(let i=1;i<8;i++){const u=i/8,bx=lerp(lerp(x+s*40,x+s*300,u),lerp(x+s*300,x+s*520,u),u),
      by=lerp(lerp(y-392,y-330,u),lerp(y-330,y-398,u),u);
      poly([[bx-17,by],[bx+17,by],[bx,by+36]],['#ef6f9c','#f4c542','#5aa9e6','#43b06f'][i%4]);}}
  [-452,-332,332,452].forEach((dx,i)=>{windowUnit(x+dx,y-232,88,120,['#ef6f9c','#5aa9e6','#43b06f','#f4a259'][i],i%2===0);
    windowUnit(x+dx,y-92,88,106,['#f4a259','#43b06f','#ef6f9c','#5aa9e6'][i],i%2===1);});
  [-196,196].forEach((dx,i)=>windowUnit(x+dx,y-322,106,118,i?'#5aa9e6':'#ef6f9c',true));
  // arched door + steps + ramp
  ctx.beginPath();ctx.moveTo(x-88,y);ctx.lineTo(x-88,y-218);ctx.arc(x,y-218,88,Math.PI,0);ctx.lineTo(x+88,y);ctx.closePath();
  ctx.fillStyle='#2b7a78';ctx.fill();ctx.lineWidth=5;ctx.strokeStyle=INK;ctx.stroke();
  ctx.beginPath();ctx.moveTo(x-66,y);ctx.lineTo(x-66,y-212);ctx.arc(x,y-212,66,Math.PI,0);ctx.lineTo(x+66,y);ctx.closePath();
  ctx.fillStyle='#a8dcf0';ctx.fill();line(x,y-278,x,y,6,'#2b7a78');
  bookIcon(x,y-196,64,'#e07b39');circ(x-20,y-96,7,'#ffd94d');circ(x+20,y-96,7,'#ffd94d');
  for(let i=0;i<3;i++){rr(x-160+i*20,y+i*19,320-i*40,21,8);ctx.fillStyle=['#c9b48c','#d8c8a8','#e9dcbf'][i];ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='rgba(38,48,61,.4)';ctx.stroke();}
  planter(x-330,y+66,220);planter(x+330,y+66,220);
  flagPole(x+500,y+40,430,'#2b7a78','book',t);
  // bike rack + bikes
  [-470,-392].forEach((dx,i)=>{const bx=x+dx,by=y+236,col=i?'#e2543e':'#38618c';
    circ(bx-42,by-26,26);ctx.lineWidth=6;ctx.strokeStyle=INK;ctx.stroke();
    circ(bx+42,by-26,26);ctx.stroke();
    line(bx-42,by-26,bx-6,by-66,6,col);line(bx-6,by-66,bx+42,by-26,6,col);
    line(bx-6,by-66,bx+30,by-70,6,col);line(bx+30,by-70,bx+42,by-26,6,col);
    line(bx-16,by-72,bx+4,by-72,7,INK);line(bx+30,by-70,bx+38,by-86,6,INK);});
  // slide + swing (playground, far side)
  const px=x+452,py=y+286;
  line(px-90,py,px-90,py-120,9,'#38618c');line(px-30,py,px-30,py-120,9,'#38618c');
  line(px-104,py-120,px+96,py-120,9,'#38618c');
  const sw=Math.sin(t*1.9)*26;
  line(px+16,py-120,px+16+sw,py-44,4,'#5b6b78');line(px+64,py-120,px+64+sw,py-44,4,'#5b6b78');
  ctx.fillStyle='#e2543e';ctx.fillRect(px+8+sw,py-46,64,10);
  poly([[px-96,py-118],[px-160,py-8],[px-116,py-8],[px-66,py-104]],'#f4a259','rgba(38,48,61,.5)',3);
}
function schoolKids(t){
  const cols=[['#ef6f9c','#38618c'],['#43b06f','#7a4a2b'],['#5aa9e6','#c94f4f']];
  for(let i=0;i<3;i++){const u=((t*.07)+i*.34)%1,dir=1;
    const x=SCHOOL_X-430+u*400,y=BASE_Y+252-u*150+Math.sin(u*9+i)*8;
    person({x,y,h:136,dir,walk:true,phase:t*9+i*2,skin:SKIN[i+1],hair:HAIR[i],top:cols[i][0],pants:cols[i][1],
      backpack:['#f4c542','#b388eb','#ef8354'][i],longHair:i===0,bun:i===2});}
}

/* ---------- exterior scene ---------- */
let CAM={x:0,y:0,s:1};
const inView=(x,y,m)=>Math.abs(x-CAM.x)<(W/2)/CAM.s+(m||260)&&Math.abs(y-CAM.y)<(H/2)/CAM.s+(m||260);
function drawExterior(cam,t,f){
  CAM=cam;ctx.setTransform(1,0,0,1,0,0);
  const sky=ctx.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,'#7ec8f2');sky.addColorStop(.45,'#bde7fb');sky.addColorStop(.75,'#e8f7e9');sky.addColorStop(1,'#cdeec9');
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  // sun + parallax clouds (screen space)
  const sx=880-((cam.x*.02)%60),sy=210;
  const sg=ctx.createRadialGradient(sx,sy,10,sx,sy,190);sg.addColorStop(0,'rgba(255,240,180,.95)');sg.addColorStop(1,'rgba(255,240,180,0)');
  circ(sx,sy,190,sg);circ(sx,sy,64,'#ffe98a');circ(sx,sy,52,'#fff3b0');
  for(let i=0;i<7;i++){const cx=(((i*331+t*14-cam.x*.06)%1350)+1350)%1350-140,cy=110+((i*173)%430),s=.7+(i%3)*.28;
    ctx.fillStyle='rgba(255,255,255,.92)';
    ell(cx,cy,86*s,34*s,'rgba(255,255,255,.92)');ell(cx-52*s,cy+12*s,56*s,26*s,'rgba(255,255,255,.92)');
    ell(cx+56*s,cy+12*s,60*s,27*s,'rgba(255,255,255,.92)');ell(cx+4*s,cy-24*s,54*s,30*s,'rgba(255,255,255,.95)');}
  ctx.setTransform(cam.s,0,0,cam.s,W/2-cam.x*cam.s,H/2-cam.y*cam.s);
  // distant hills
  ctx.fillStyle='#8fd0a0';ctx.beginPath();ctx.moveTo(-3000,-430);
  for(let x=-3000;x<=3000;x+=300)ctx.quadraticCurveTo(x+150,-620-((x/300)%3)*46,x+300,-430);
  ctx.lineTo(3000,-380);ctx.lineTo(-3000,-380);ctx.closePath();ctx.fill();
  ctx.fillStyle='#6fbf86';ctx.beginPath();ctx.moveTo(-3000,-400);
  for(let x=-3000;x<=3000;x+=380)ctx.quadraticCurveTo(x+190,-540-((x/380)%2)*40,x+380,-400);
  ctx.lineTo(3000,-340);ctx.lineTo(-3000,-340);ctx.closePath();ctx.fill();
  // ground
  const gg=ctx.createLinearGradient(0,-460,0,1700);gg.addColorStop(0,'#69c46a');gg.addColorStop(.55,'#4fae57');gg.addColorStop(1,'#3d9a4c');
  ctx.fillStyle=gg;ctx.fillRect(-3000,-460,6000,2200);
  for(let i=0;i<26;i++){const gx=-2600+((i*397)%5200),gy=-380+((i*613)%1750);
    ell(gx,gy,190+(i%4)*60,42+(i%3)*14,i%2?'rgba(255,255,255,.06)':'rgba(20,90,40,.08)');}
  FLOWERS.forEach(([x,y,c])=>{if(!inView(x,y,60))return;
    line(x,y,x,y-13,3,'#2e7d43');circ(x,y-17,6,c);circ(x,y-17,2.6,'#f4a259');});
  // roads first (each building far away, own road)
  drawRoad(ROAD_S);drawRoad(ROAD_P);
  roadSign(300,760,'مركز الشرطة',1);roadSign(-300,760,'المدرسة',-1);
  // far mall + stadium silhouettes (continuity, tiny in wide shots)
  if(inView(2380,-330,420)){rr(2380-230,-330-150,460,150,18);ctx.fillStyle='#f6d8e8';ctx.fill();
    ctx.lineWidth=4;ctx.strokeStyle='rgba(38,48,61,.4)';ctx.stroke();
    ctx.fillStyle='#a34a6e';ctx.fillRect(2380-244,-330-178,488,34);txt('المول',2380,-330-72,52,'#a34a6e');}
  if(inView(-2380,-330,460)){ell(-2380,-330,300,96,'#dfe8ee');ell(-2380,-348,300,96,'#f4f8fb');
    ell(-2380,-348,214,62,'#57b368');ctx.lineWidth=5;ctx.strokeStyle='rgba(38,48,61,.4)';
    ctx.beginPath();ctx.ellipse(-2380,-348,300,96,0,0,7);ctx.stroke();txt('الملعب',-2380,-252,44,'#38618c');}
  // houses arc + tower + fountain
  HOUSES.forEach(h=>{if(inView(h.x,h.y,300))house(h.x,h.y,h.s,h.c,t);});
  clockTower(t);fountain(t,f);
  // residents strolling the plaza
  for(let i=0;i<6;i++){const a=t*.14*(i%2?1:-1)+i*1.05,rad=520+(i%3)*70;
    const x=Math.cos(a)*rad,y=130+Math.sin(a)*rad*.34;
    person({x,y,h:132,dir:Math.cos(a)*(i%2?-1:1)>=0?1:-1,walk:true,phase:t*6+i*1.7,
      skin:SKIN[i%5],hair:HAIR[(i+2)%5],top:HOUSE_COLS[i%8][1],pants:'#3c4a5a',longHair:i%3===0});}
  TREES.forEach(([x,y,s,i])=>{if(inView(x,y,320))tree(x,y,s,t,i);});
  school(t);schoolKids(t);
  policeHQ(t);policePeople(t,f);
  [SCHOOL_X,POLICE_X].forEach(cx=>{planter(cx-430,1160,300);planter(cx+430,1160,300);
    tree(cx-640,1170,1.35,t,cx>0?5:9);tree(cx+640,1170,1.35,t,cx>0?11:13);});
  tree(-2320,1300,2.0,t,21);tree(2320,1300,2.0,t,23);
  ctx.setTransform(1,0,0,1,0,0);
}

/* ---------- classroom interior ---------- */
function kidAtDesk(x,y,i,t){
  const raise=i%2===0,skin=SKIN[i%5],hair=HAIR[(i+1)%5];
  const top=['#ef6f9c','#5aa9e6','#43b06f','#f4a259','#b388eb','#e2543e','#2b7a78','#f4c542'][i%8];
  // seated body behind desk
  rr(x-44,y-118,88,86,26);ctx.fillStyle=top;ctx.fill();ctx.lineWidth=3.5;ctx.strokeStyle='rgba(38,48,61,.5)';ctx.stroke();
  if(raise){const wob=Math.sin(t*6+i)*10;
    line(x+40,y-104,x+74+wob,y-196,17,top);line(x+74+wob,y-196,x+82+wob,y-226,14,skin);circ(x+84+wob,y-232,13,skin);}
  else{line(x+40,y-100,x+66,y-58,17,top);circ(x+68,y-54,12,skin);}
  line(x-40,y-100,x-64,y-58,17,top);circ(x-66,y-54,12,skin);
  circ(x,y-152,42,skin);ctx.lineWidth=3;ctx.strokeStyle='rgba(38,48,61,.45)';
  ctx.beginPath();ctx.arc(x,y-152,42,0,7);ctx.stroke();
  ctx.beginPath();ctx.arc(x,y-162,43,Math.PI*1.02,Math.PI*1.98);
  ctx.quadraticCurveTo(x,y-196,x-43,y-162);ctx.closePath();ctx.fillStyle=hair;ctx.fill();
  if(i%3===0){circ(x-44,y-186,17,hair);circ(x+44,y-186,17,hair);}
  circ(x-15,y-148,5,INK);circ(x+15,y-148,5,INK);
  ell(x-26,y-132,10,6,'rgba(244,130,110,.5)');ell(x+26,y-132,10,6,'rgba(244,130,110,.5)');
  ctx.beginPath();ctx.arc(x,y-136,15,Math.PI*.15,Math.PI*.85);ctx.lineWidth=4;ctx.strokeStyle='#7c4a35';ctx.stroke();
  // desk
  poly([[x-104,y-46],[x+104,y-46],[x+92,y+16],[x-92,y+16]],'#c98d54','rgba(38,48,61,.55)',4);
  ctx.fillStyle='#a8743e';ctx.fillRect(x-92,y+16,184,20);
  line(x-78,y+36,x-78,y+86,10,'#7a4a2b');line(x+78,y+36,x+78,y+86,10,'#7a4a2b');
  // open book + pencil + backpack on floor
  poly([[x-46,y-52],[x,y-62],[x,y-30],[x-46,y-20]],'#fff',INK,2.5);
  poly([[x+46,y-52],[x,y-62],[x,y-30],[x+46,y-20]],'#fff',INK,2.5);
  line(x-34,y-44,x-10,y-50,2.5,'#8aa');line(x+10,y-50,x+34,y-44,2.5,'#8aa');
  line(x+56,y-34,x+84,y-48,6,'#f4c542');
  rr(x+96,y+22,52,66,16);ctx.fillStyle=top;ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.stroke();
  rr(x+108,y+42,28,30,9);ctx.fillStyle='rgba(255,255,255,.55)';ctx.fill();
}
function drawClassroom(cam,t,f){
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#f7ead2';ctx.fillRect(0,0,W,H);
  ctx.setTransform(cam.s,0,0,cam.s,W/2-cam.x*cam.s,H/2-cam.y*cam.s);
  const Y=3400; // room centre
  // wall + wainscot + floor
  ctx.fillStyle='#fdf3dd';ctx.fillRect(-980,Y-1250,1960,1450);
  ctx.fillStyle='#bfe3dd';ctx.fillRect(-980,Y+60,1960,150);
  ctx.fillStyle='#2b7a78';ctx.fillRect(-980,Y+52,1960,12);
  const fg=ctx.createLinearGradient(0,Y+210,0,Y+1250);fg.addColorStop(0,'#d9a05f');fg.addColorStop(1,'#b57e42');
  ctx.fillStyle=fg;ctx.fillRect(-980,Y+210,1960,1040);
  ctx.strokeStyle='rgba(120,72,32,.4)';ctx.lineWidth=4;
  for(let i=0;i<9;i++)line(-980,Y+300+i*112,980,Y+300+i*112,4,'rgba(120,72,32,.35)');
  for(let i=-4;i<=4;i++)line(i*230,Y+210,i*330,Y+1250,4,'rgba(120,72,32,.28)');
  ell(0,Y+560,560,120,'rgba(201,79,79,.32)');ell(0,Y+560,470,94,'rgba(244,197,66,.30)');
  // ceiling lamps
  [-420,0,420].forEach(dx=>{line(dx,Y-1250,dx,Y-1030,7,'#8b98a5');
    poly([[dx-74,Y-962],[dx+74,Y-962],[dx+34,Y-1032],[dx-34,Y-1032]],'#f4a259',INK,3.5);
    const g=ctx.createRadialGradient(dx,Y-950,4,dx,Y-950,150);
    g.addColorStop(0,'rgba(255,236,170,.65)');g.addColorStop(1,'rgba(255,236,170,0)');circ(dx,Y-950,150,g);});
  // bunting
  ctx.beginPath();ctx.moveTo(-700,Y-880);ctx.quadraticCurveTo(0,Y-760,700,Y-880);
  ctx.lineWidth=4;ctx.strokeStyle='#8a5a33';ctx.stroke();
  for(let i=1;i<14;i++){const u=i/14,bx=lerp(lerp(-700,0,u),lerp(0,700,u),u),
    by=lerp(lerp(Y-880,Y-760,u),lerp(Y-760,Y-880,u),u);
    poly([[bx-24,by],[bx+24,by],[bx,by+52]],['#ef6f9c','#f4c542','#5aa9e6','#43b06f'][i%4]);}
  // windows right with sun + trees outside
  [330,560].forEach((dx,i)=>{const wy=Y-560;
    rr(dx-96,wy-190,192,380,16);ctx.fillStyle='#fff';ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='rgba(38,48,61,.5)';ctx.stroke();
    const g=ctx.createLinearGradient(0,wy-180,0,wy+180);g.addColorStop(0,'#aee3fb');g.addColorStop(1,'#d9f5d2');
    rr(dx-82,wy-176,164,352,12);ctx.fillStyle=g;ctx.fill();
    circ(dx+38,wy-118,30,'#ffe98a');tree(dx-42,wy+150,.72,t,i+3);tree(dx+52,wy+168,.55,t,i+7);
    line(dx,wy-176,dx,wy+176,7,'#fff');line(dx-82,wy,dx+82,wy,7,'#fff');
    poly([[dx-82,wy-176],[dx-26,wy-176],[dx-82,wy-30]],i?'#5aa9e6':'#ef6f9c');
    poly([[dx+82,wy-176],[dx+26,wy-176],[dx+82,wy-30]],i?'#5aa9e6':'#ef6f9c');});
  // posters + clock
  rr(-742,Y-806,150,196,12);ctx.fillStyle='#fff';ctx.fill();ctx.lineWidth=4;ctx.strokeStyle='#e07b39';ctx.stroke();
  txt('أ ب ت',-667,Y-748,52,'#c94f4f');txt('ث ج ح',-667,Y-682,52,'#38618c');
  rr(196,Y-806,132,196,12);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#2b7a78';ctx.stroke();
  txt('1 2 3',262,Y-748,46,'#2b7a78');txt('4 5 6',262,Y-682,46,'#e07b39');
  circ(-667,Y-470,54,'#fffdf4');ctx.lineWidth=7;ctx.strokeStyle='#8a5a33';
  ctx.beginPath();ctx.arc(-667,Y-470,54,0,7);ctx.stroke();
  line(-667,Y-470,-667,Y-506,7,INK);line(-667,Y-470,-640,Y-458,6,INK);circ(-667,Y-470,6,'#c94f4f');
  // bookshelf left
  rr(-786,Y-330,168,470,12);ctx.fillStyle='#8a5a33';ctx.fill();ctx.lineWidth=4;ctx.strokeStyle=INK;ctx.stroke();
  for(let rI=0;rI<3;rI++){ctx.fillStyle='#6e4525';ctx.fillRect(-772,Y-196+rI*150,140,12);
    for(let b=0;b<5;b++){ctx.fillStyle=['#c94f4f','#38618c','#43b06f','#f4a259','#6b4fa1'][(b+rI)%5];
      ctx.fillRect(-764+b*27,Y-316+rI*150+((b*13)%9),21,120-((b*13)%9));}}
  // globe + plant
  circ(688,Y+96,52,'#7fc4e8');ctx.lineWidth=4;ctx.strokeStyle=INK;ctx.beginPath();ctx.arc(688,Y+96,52,0,7);ctx.stroke();
  ell(664,Y+78,26,17,'#43b06f');ell(712,Y+116,22,15,'#43b06f');ell(690,Y+62,15,10,'#69c46a');
  line(688,Y+148,688,Y+196,9,'#8a5a33');ell(688,Y+202,46,11,'#8a5a33');
  planter(-700,Y+196,150);
  // blackboard
  rr(-560,Y-690,700,470,20);ctx.fillStyle='#8a5a33';ctx.fill();ctx.lineWidth=5;ctx.strokeStyle=INK;ctx.stroke();
  rr(-536,Y-666,652,398,14);ctx.fillStyle='#24584c';ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.07)';for(let i=0;i<7;i++)ell(-470+i*92,Y-590+((i*67)%240),70,26,'rgba(255,255,255,.06)');
  txt('أهلًا بكم في المدرسة',-210,Y-594,58,'#ffffff');
  txt('أ   ب   ت   ث',-210,Y-496,64,'#ffe9a8');
  txt('1 + 1 = 2',-368,Y-382,54,'#bfe9ff');
  // chalk house + sun drawing
  ctx.strokeStyle='#fff';ctx.lineWidth=6;ctx.strokeRect(-96,Y-442,118,96);
  poly([[-110,Y-442],[-37,Y-514],[36,Y-442]],null,'#fff',6);
  ctx.strokeRect(-58,Y-396,40,50);circ(58,Y-504,30);ctx.stroke();
  for(let i=0;i<8;i++){const a=i*Math.PI/4;line(58+Math.cos(a)*40,Y-504+Math.sin(a)*40,58+Math.cos(a)*54,Y-504+Math.sin(a)*54,5,'#fff');}
  ctx.fillStyle='#6e4525';ctx.fillRect(-536,Y-268,652,16);
  ctx.fillStyle='#fff';ctx.fillRect(-470,Y-278,44,10);ctx.fillStyle='#ef6f9c';ctx.fillRect(-408,Y-278,44,10);
  rr(-160,Y-286,92,26,6);ctx.fillStyle='#5b6b78';ctx.fill();
  // teachers (4, example names) — behind/front rows around desks
  const write=Math.sin(t*3.4)*.16;
  person({x:-190,y:Y+252,h:288,dir:-1,phase:t*2,skin:SKIN[0],hair:HAIR[1],top:'#c94f4f',dress:true,pants:'#8e3a3a',
    armFront:-2.38+write,armBack:.25,hold:'pointer',pointerAng:-2.38+write,name:TEACHER_NAMES[0],nameSize:24,nameGap:40,bun:true,glasses:true});
  person({x:408,y:Y+262,h:282,dir:-1,phase:t*2+2,skin:SKIN[2],hair:HAIR[0],top:'#38618c',pants:'#2c3e50',tie:'#f4a259',
    armFront:-1.15,armBack:-.5,hold:'book',holdCol:'#2b7a78',name:TEACHER_NAMES[1],nameSize:24,nameGap:40,beard:true});
  // kids: two rows of desks
  [-396,-132,132,396].forEach((dx,i)=>kidAtDesk(dx,Y+442,i,t));
  person({x:-452,y:Y+612,h:244,dir:1,phase:t*2+4,skin:SKIN[4],hair:HAIR[2],top:'#2b7a78',dress:true,pants:'#1f5c5a',
    hijab:'#f2d5e0',armFront:-.95+Math.sin(t*2.6)*.14,armBack:.2,name:TEACHER_NAMES[2],nameSize:24,nameGap:40});
  person({x:452,y:Y+612,h:244,dir:-1,phase:t*2+6,skin:SKIN[1],hair:HAIR[3],top:'#e07b39',pants:'#5b4632',
    armFront:-1.3,armBack:.3,hold:'ruler',name:TEACHER_NAMES[3],nameSize:24,nameGap:40,glasses:true});
  [-396,-132,132,396].forEach((dx,i)=>kidAtDesk(dx+22,Y+682,i+4,t));
  ctx.setTransform(1,0,0,1,0,0);
  // warm interior vignette
  const v=ctx.createRadialGradient(W/2,H/2,420,W/2,H/2,1250);
  v.addColorStop(0,'rgba(90,50,10,0)');v.addColorStop(1,'rgba(90,50,10,.20)');
  ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
}

/* ---------- camera ---------- */
function camAt(keys,f){
  if(f<=keys[0][0])return{x:keys[0][1],y:keys[0][2],s:keys[0][3]};
  for(let i=0;i<keys.length-1;i++){const[a,b]=[keys[i],keys[i+1]];
    if(f<=b[0]){const u=ease((f-a[0])/(b[0]-a[0]));
      return{x:lerp(a[1],b[1],u),y:lerp(a[2],b[2],u),s:lerp(a[3],b[3],u)};}}
  const l=keys[keys.length-1];return{x:l[1],y:l[2],s:l[3]};
}
/* fountain -> road -> police -> road -> school exterior (then classroom) */
const CAM_EXT=[[0,0,-70,.60],[30,0,-20,.69],[90,90,70,.60],[150,760,440,.56],
  [215,1490,630,.86],[310,1500,680,1.02],[430,1560,670,.99],[515,1520,630,.76],
  [575,640,540,.50],[635,-470,520,.50],[695,-1300,600,.74],[755,-1550,640,.98],[800,-1550,540,1.22]];
const CAM_INT=[[765,-120,3460,.76],[880,30,3470,.87],[985,100,3480,.84],[1050,0,3470,.66]];
const CAM_FIN=[[1005,-860,470,.44],[1085,0,235,.30],[1199,0,215,.27]];

/* ---------- screen-space overlays ---------- */
function fadeWin(f,a,b,fin,fout){return clamp(Math.min((f-a)/(fin||18),(b-f)/(fout||18),1),0,1);}
function caption(f,a,b,text,sub,yBase){
  const al=fadeWin(f,a,b);if(al<=0)return;ctx.save();ctx.globalAlpha=al;
  const y=(yBase||1718)+(1-al)*36,fs=fitSize(text,896,47);
  ctx.font=`900 ${fs}px ${FONT}`;const w=Math.min(988,ctx.measureText(text).width+92);
  ctx.shadowColor='rgba(10,25,40,.4)';ctx.shadowBlur=18;ctx.shadowOffsetY=6;
  rr(W/2-w/2,y-52,w,sub?132:104,34);ctx.fillStyle='rgba(22,38,56,.88)';ctx.fill();
  ctx.shadowBlur=0;ctx.lineWidth=3;ctx.strokeStyle='rgba(255,255,255,.5)';ctx.stroke();
  txt(text,W/2,sub?y-14:y+2,fs,'#fff');
  if(sub)txt(sub,W/2,y+42,36,'#ffd94d');
  ctx.restore();}
function creditPill(f,a,b,text){
  const al=fadeWin(f,a,b);if(al<=0)return;ctx.save();ctx.globalAlpha=al;
  const fs=fitSize(text,900,38);ctx.font=`800 ${fs}px ${FONT}`;const w=ctx.measureText(text).width+76;
  ctx.shadowColor='rgba(10,25,40,.35)';ctx.shadowBlur=14;ctx.shadowOffsetY=5;
  rr(W/2-w/2,86,w,78,39);ctx.fillStyle='rgba(255,248,234,.96)';ctx.fill();
  ctx.shadowBlur=0;ctx.lineWidth=3.5;ctx.strokeStyle='#e8a33d';ctx.stroke();
  txt(text,W/2,126,fs,'#7a4a12');ctx.restore();}
function exampleBanner(f,a,b){
  const al=fadeWin(f,a,b);if(al<=0)return;ctx.save();ctx.globalAlpha=al;
  ctx.translate(214,208);ctx.rotate(-.06);
  rr(-172,-40,344,80,22);ctx.fillStyle='#f28c28';ctx.fill();ctx.lineWidth=4;ctx.strokeStyle='#fff';ctx.stroke();
  txt('الأسماء مثال فقط',0,2,fitSize('الأسماء مثال فقط',310,37),'#fff');ctx.restore();}
function hook(f,t){
  if(f>104)return;const al=f<78?1:1-(f-78)/26,p=.66+.34*pop(f/16);
  ctx.save();ctx.globalAlpha=clamp(al,0,1);ctx.translate(W/2,430-(1-clamp(al,0,1))*70);ctx.scale(p,p);
  ctx.shadowColor='rgba(10,35,60,.45)';ctx.shadowBlur=26;ctx.shadowOffsetY=10;
  rr(-472,-252,944,504,56);ctx.fillStyle='rgba(22,38,56,.90)';ctx.fill();
  ctx.shadowBlur=0;ctx.lineWidth=6;ctx.strokeStyle='#ffd94d';ctx.stroke();
  circ(-356,-148,62,'#2b7a78');bookIcon(-356,-148,76,'#e07b39');
  circ(356,-148,62,'#1d4e9e');shield(356,-148,58,68,'#ffd94d','#fff');star(356,-156,19,'#1d4e9e');
  txt('خصنا',0,-158,74,'#ffd94d');
  txt('10 أساتذة',0,-34,138,'#ffffff','center',900,'#16365f',16);
  txt('و10 ضباط!',0,112,138,'#ffffff','center',900,'#16365f',16);
  txt('المدرسة ومركز الشرطة كيتسناو الفريق ديالهم',0,208,fitSize('المدرسة ومركز الشرطة كيتسناو الفريق ديالهم',850,40),'#bfe9ff');
  ctx.restore();}
function finaleCTA(f,t){
  if(f<1042)return;const al=easeOut((f-1042)/26),p=.66+.34*pop((f-1042)/20);
  ctx.save();ctx.globalAlpha=al;ctx.translate(W/2,356);ctx.scale(p,p);
  ctx.shadowColor='rgba(10,35,60,.45)';ctx.shadowBlur=26;ctx.shadowOffsetY=10;
  rr(-486,-238,972,476,56);ctx.fillStyle='rgba(22,38,56,.92)';ctx.fill();
  ctx.shadowBlur=0;ctx.lineWidth=6;ctx.strokeStyle='#ffd94d';ctx.stroke();
  txt('اكتب اسمك في التعليقات',0,-150,72,'#ffffff');
  txt('+ أستاذ / ضابط',0,-28,116,'#ffd94d','center',900,'#16365f',14);
  txt('خصنا 10 أساتذة و10 ضباط — شكون غادي ينضم؟',0,76,fitSize('خصنا 10 أساتذة و10 ضباط — شكون غادي ينضم؟',860,44),'#bfe9ff');
  txt('سنختار 10 + 10 في الحلقة القادمة',0,142,44,'#ffffff');
  ctx.restore();
  // credits card (both ideas) + follow line
  const al2=easeOut((f-1085)/24);if(al2<=0)return;ctx.save();ctx.globalAlpha=al2;
  ctx.shadowColor='rgba(10,35,60,.4)';ctx.shadowBlur=20;ctx.shadowOffsetY=8;
  rr(90,1468,900,252,44);ctx.fillStyle='rgba(255,248,234,.96)';ctx.fill();
  ctx.shadowBlur=0;ctx.lineWidth=4;ctx.strokeStyle='#e8a33d';ctx.stroke();
  txt('شكرًا لأصحاب الفكرة',W/2,1522,42,'#7a4a12');
  bookIcon(918,1604,48,'#e07b39');txt('المدرسة: @__mar__yam69',W/2-16,1604,fitSize('المدرسة: @__mar__yam69',760,44),'#26303d');
  shield(918,1678,42,50,'#1d4e9e','#ffd94d');star(918,1674,13,'#ffd94d');
  txt('مركز الشرطة: @nihalll_elf',W/2-16,1678,fitSize('مركز الشرطة: @nihalll_elf',760,44),'#26303d');
  ctx.restore();
  caption(f,1120,1400,'ما عندكش دار؟ تابعنا… وغادي تكون ساكن معانا',null,1812);}

/* ---------- main ---------- */
function renderFrame(f){
  f=clamp(Math.round(f),0,TOTAL-1);const t=f/FPS;
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
  if(f<765){drawExterior(camAt(CAM_EXT,f),t,f);}
  else if(f<810){ // zoom through the school door -> classroom (parallax crossfade)
    drawExterior(camAt(CAM_EXT,f),t,f);
    ctx.save();ctx.globalAlpha=ease((f-765)/45);drawClassroom(camAt(CAM_INT,f),t,f);ctx.restore();
    ctx.fillStyle=`rgba(255,236,190,${Math.sin((f-765)/45*Math.PI)*.38})`;ctx.fillRect(0,0,W,H);}
  else if(f<1005){drawClassroom(camAt(CAM_INT,f),t,f);}
  else if(f<1050){ // pull back out -> wide city finale
    drawClassroom(camAt(CAM_INT,f),t,f);
    ctx.save();ctx.globalAlpha=ease((f-1005)/45);drawExterior(camAt(CAM_FIN,f),t,f);ctx.restore();
    ctx.fillStyle=`rgba(255,236,190,${Math.sin((f-1005)/45*Math.PI)*.34})`;ctx.fillRect(0,0,W,H);}
  else{drawExterior(camAt(CAM_FIN,f),t,f);}
  // gentle vignette
  const v=ctx.createRadialGradient(W/2,H/2,560,W/2,H/2,1320);
  v.addColorStop(0,'rgba(10,25,45,0)');v.addColorStop(1,'rgba(10,25,45,.18)');
  ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
  // overlays / captions / credits
  hook(f,t);
  caption(f,118,212,'مركز الشرطة بعيد عن البيوت… وله طريقه الخاص');
  creditPill(f,228,508,'فكرة مركز الشرطة: @nihalll_elf · ساكن #70');
  exampleBanner(f,228,508);
  caption(f,228,508,'مركز الشرطة يحتاج إلى 10 ضباط','6 ضباط كمثال فقط');
  caption(f,528,652,'والآن إلى المدرسة… بعيدة أيضًا، ولها طريقها الخاص');
  creditPill(f,668,792,'فكرة المدرسة: @__mar__yam69 · ساكن #5');
  caption(f,668,792,'المدرسة تحتاج إلى 10 أساتذة');
  exampleBanner(f,820,1002);
  caption(f,820,1002,'داخل القسم: 4 أساتذة كمثال فقط','الأطفال ينتظرون أول درس');
  finaleCTA(f,t);
}
window.renderFrame=renderFrame;
renderFrame(0);window.ready=true;
if(location.hash==='#play'){let f=0;const step=()=>{renderFrame(f);f=(f+1)%TOTAL;requestAnimationFrame(step);};requestAnimationFrame(step);}
