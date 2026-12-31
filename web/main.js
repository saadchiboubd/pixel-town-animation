import * as THREE from './lib/three.module.js';
const W=1080,H=1920,TOTAL=2278;
const canvas=document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(W,H,false);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(42,W/H,.1,600);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const seg=(f,a,b)=>smooth((f-a)/(b-a));
// keyframe track: [[frame,value],...] smooth between, hold outside
function track(keys,f){if(f<=keys[0][0])return keys[0][1];for(let i=1;i<keys.length;i++){if(f<=keys[i][0]){const[a,va]=keys[i-1],[b,vb]=keys[i];return lerp(va,vb,smooth((f-a)/(b-a)))}}return keys[keys.length-1][1]}
// position track [[frame,x,z],...]
function posTrack(keys,f){if(f<=keys[0][0])return[keys[0][1],keys[0][2]];for(let i=1;i<keys.length;i++){if(f<=keys[i][0]){const a=keys[i-1],b=keys[i],t=smooth((f-a[0])/(b[0]-a[0]));return[lerp(a[1],b[1],t),lerp(a[2],b[2],t)]}}const l=keys[keys.length-1];return[l[1],l[2]]}
const grad=(()=>{const d=new Uint8Array([100,100,100,255,255,255,255,255]);const t=new THREE.DataTexture(d,2,1);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t})();
const mat=c=>new THREE.MeshToonMaterial({color:c,gradientMap:grad});
function box(w,h,d,c,x=0,y=0,z=0,parent=scene){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c==='string'?mat(c):c);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function cyl(rt,rb,h,c,x=0,y=0,z=0,parent=scene,segN=20){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segN),typeof c==='string'?mat(c):c);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function sph(r,c,x=0,y=0,z=0,parent=scene){const m=new THREE.Mesh(new THREE.SphereGeometry(r,20,16),typeof c==='string'?mat(c):c);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
function cone(r,h,c,x=0,y=0,z=0,parent=scene){const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,20),mat(c));m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
function textTex(text,bg,fg='#ffffff',fs=64,w=1024,h=256){const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');g.fillStyle=bg;g.beginPath();g.roundRect(4,4,w-8,h-8,36);g.fill();g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=8;g.stroke();g.fillStyle=fg;g.font=`bold ${fs}px Arial`;g.textAlign='center';g.textBaseline='middle';const lines=text.split('\n');lines.forEach((l,i)=>g.fillText(l,w/2,h/2+(i-(lines.length-1)/2)*(fs*1.25)));const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function sign(text,w,h,bg,x,y,z,parent=scene,fs=72){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:textTex(text,bg,'#fff',fs)}));m.position.set(x,y,z);parent.add(m);return m}
// lights / sky
const sun=new THREE.DirectionalLight(0xffffff,2.6);sun.position.set(30,60,40);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-45;sun.shadow.camera.right=45;sun.shadow.camera.top=45;sun.shadow.camera.bottom=-45;sun.shadow.camera.far=220;scene.add(sun);scene.add(sun.target);
const amb=new THREE.AmbientLight(0xffffff,.85);scene.add(amb);
scene.fog=new THREE.Fog(0xcfe8f5,90,320);
// ground: grass, sidewalk, ONE straight road along X
const ground=box(340,.2,120,'#69a844',110,-.11,-18);ground.castShadow=false;
box(340,.24,5,'#d8c9a8',110,.01,-6.2).castShadow=false; // sidewalk behind
box(340,.24,4,'#d8c9a8',110,.01,6.4).castShadow=false;
const road=box(340,.22,9,'#33383f',110,.0,0);road.castShadow=false;
for(let x=-45;x<275;x+=6)box(3,.06,.35,'#f5f2e8',x,.14,0).castShadow=false;
box(340,.06,.3,'#f2c230',110,.14,-4.2).castShadow=false;
box(340,.06,.3,'#f2c230',110,.14,4.2).castShadow=false;
// hills + trees + lamps along road
for(let i=0;i<9;i++){const h=sph(26+i%3*8,'#7fae56',-40+i*42,-14,-78);h.scale.y=.55;h.castShadow=false}
function tree(x,z,s=1){cyl(.22*s,.3*s,2.2*s,'#6a4a32',x,1.1*s,z);sph(1.5*s,'#3f7d34',x,3.1*s,z);sph(1.05*s,'#4c8f3e',x+.9*s,2.5*s,z+.3)}
const lampLights=[];
function lamp(x){cyl(.09,.09,5,'#3a3f45',x,2.5,-5.4);const b=sph(.32,'#fff3c4',x,5.15,-5.4);b.material=new THREE.MeshBasicMaterial({color:0xfff3c4});lampLights.push(b)}
for(let x=-24;x<270;x+=18){tree(x+7,-11.5,1+((x*7)%3)*.15);lamp(x)}
// ---- landmarks beside road, in story order ----
function building(x,w,h,c,roofC,label,labelBg){const g=new THREE.Group();g.position.set(x,0,-16);scene.add(g);
 box(w,h,7,c,0,h/2,0,g);const r=cone(Math.max(w,7)*.72,2.6,roofC,0,h+1.3,0,g);r.scale.z=.62;r.rotation.y=Math.PI/4;
 box(1.6,3,.3,'#5a3a24',0,1.5,3.6,g);
 for(let i=-1;i<=1;i++){if(i===0&&h<9)continue;box(1.5,1.7,.25,'#ffe9a8',i*w/3.4,h*.62,3.6,g)}
 if(label)sign(label,Math.min(w*.92,11),1.9,labelBg,0,h-1.1,3.75,g,84);
 return g}
// fountain + tower at start x=0
(function(){const g=new THREE.Group();g.position.set(-2,0,-15);scene.add(g);
 cyl(4.6,5,.9,'#b9c4c9',0,.45,0,g,28);cyl(4.1,4.1,.35,'#57b7d9',0,.95,0,g,28);
 cyl(.5,.8,2.6,'#9fb2ba',0,2.2,0,g);sph(.7,'#7fd0ee',0,3.8,0,g);
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2;const d=sph(.22,'#a8dcf2',Math.cos(a)*2.6,2.5,Math.sin(a)*2.6,g);d.scale.y=1.8}
 sign('النافورة',6,1.5,'#16697a',0,5.6,2,g,80);})();
function tower(x){const g=new THREE.Group();g.position.set(x,0,-17);scene.add(g);
 box(5.5,17,5.5,'#c9b48a',0,8.5,0,g);
 cone(4.6,4.5,'#b03a3a',0,19.2,0,g);
 const clock=cyl(1.7,1.7,.3,'#ffffff',0,14.5,2.85,g,28);clock.rotation.x=Math.PI/2;
 box(.18,1.3,.1,'#222222',0,14.9,3.05,g);const hand=box(.18,1,.1,'#222222',.35,14.5,3.05,g);hand.rotation.z=-1.1;
 for(let i=0;i<3;i++)box(1.1,1.5,.25,'#ffe9a8',0,4+i*3.4,2.85,g);
 sign('برج السكان',7,1.7,'#175263',0,11.2,2.9,g,80);return g}
tower(12);
building(45,15,9,'#f0dfba','#c96f3b','مدرسة مدينة السكان','#16697a');
box(16,.25,4,'#8fbf6a',45,.12,-10.5).castShadow=false; // school yard
// market stalls x=90
for(let i=0;i<3;i++){const x=82+i*8;box(5,2.6,3.4,'#a9744a',x,1.3,-13.5);
 const aw=box(5.8,.25,4.4,['#d94f4f','#2e9e8f','#e8a13a'][i],x,3.6,-13.2);aw.rotation.x=.22;
 for(let j=0;j<5;j++)sph(.42,['#e85a4a','#f2b230','#7ac74f','#e86a92','#f07f3c'][j],x-1.8+j*.9,2.85,-12.2)}
sign('السوق',7,1.8,'#1e7a5a',90,6.4,-13,scene,96);
building(140,14,8,'#f6e3c8','#b03a3a','مطعم الأمل','#b8282b');
for(let i=0;i<3;i++){cyl(.12,.12,2.6,'#7a5434',134+i*6,1.3,-9.5);cone(2.1,1,'#d94f4f',134+i*6,3,-9.5);cyl(.9,.9,.18,'#ffffff',134+i*6,1.15,-9.5)}
// houses row evening
const houseCols=['#e86a5a','#f2b230','#5cb8e8','#7ac74f','#e86a92','#9a6fe0','#35c2a0','#f07f3c'];
for(let i=0;i<8;i++)building(168+i*7.5,6.4,6+(i%3),houseCols[i],'#8a4a34',null);
tower(232);
sign('موقف الطاكسي',6.5,1.5,'#175263',0,4.6,-5.6,scene,72);cyl(.09,.09,4.6,'#3a3f45',0,2.3,-5.7);
// ---- people (3D bean, walk swing, never teleport) ----
function person(shirt,pants,skin='#e8b08a',scale=1,dress=false){const g=new THREE.Group();scene.add(g);
 const body=dress?cone(.62,1.5,shirt,0,1.05,0,g):cyl(.42,.5,1.15,shirt,0,1.45,0,g);
 const head=sph(.46,skin,0,2.45,0,g);
 const hair=sph(.47,'#2b2118',0,2.58,-.06,g);hair.scale.set(1,.72,1);
 const eyeL=sph(.055,'#1c1c1c',-.16,2.48,.42,g),eyeR=sph(.055,'#1c1c1c',.16,2.48,.42,g);
 const armL=new THREE.Group(),armR=new THREE.Group();armL.position.set(-.5,1.9,0);armR.position.set(.5,1.9,0);g.add(armL,armR);
 cyl(.13,.11,.95,shirt,0,-.45,0,armL);cyl(.13,.11,.95,shirt,0,-.45,0,armR);
 sph(.14,skin,0,-.95,0,armL);sph(.14,skin,0,-.95,0,armR);
 const legL=new THREE.Group(),legR=new THREE.Group();legL.position.set(-.22,.95,0);legR.position.set(.22,.95,0);g.add(legL,legR);
 if(!dress){cyl(.16,.13,.9,pants,0,-.45,0,legL);cyl(.16,.13,.9,pants,0,-.45,0,legR);box(.3,.16,.55,'#333333',0,-.92,.1,legL);box(.3,.16,.55,'#333333',0,-.92,.1,legR)}
 g.scale.setScalar(scale);
 return{g,armL,armR,legL,legR,head,phase:Math.random()*6}}
function posePerson(p,x,z,f,walking,faceY=Math.PI/2,wave=0){p.g.position.set(x,walking?Math.abs(Math.sin(f*.32+p.phase))*.09:0,z);p.g.rotation.y=faceY;
 const sw=walking?Math.sin(f*.32+p.phase)*.65:Math.sin(f*.05+p.phase)*.06;
 p.legL.rotation.x=sw;p.legR.rotation.x=-sw;
 p.armL.rotation.x=-sw*.8;
 p.armR.rotation.x=wave?2.6+Math.sin(f*.35)*.45:sw*.8;
 if(wave)p.armR.rotation.z=-.4;else p.armR.rotation.z=0}
const driver=person('#f2c230','#2e4a6b','#c98a5a',1.02);
const kid=person('#3a9ad8','#2e4a6b','#e8b08a',.68);
const woman=person('#e86a92','#e86a92','#e8b08a',.96,true);
const workers=[person('#ffffff','#444444','#c98a5a',1),person('#d94f4f','#333333','#8a5a3a',.97),person('#2e9e8f','#2e4a6b','#e8b08a',1.03)];
const eveningMan=person('#5cb8e8','#333333','#c98a5a',1);
// basket (follows woman hands / market stall)
const basket=new THREE.Group();scene.add(basket);
cyl(.55,.4,.7,'#b07a42',0,.35,0,basket);sph(.3,'#e85a4a',-.25,.8,0,basket);sph(.3,'#f2b230',.25,.8,.1,basket);sph(.28,'#7ac74f',0,.9,-.15,basket);
// bucket + coffee at fountain stop
const bucket=cyl(.45,.36,.7,'#3a9ad8',2.6,.35,-5.2);
const coffee=cyl(.16,.13,.3,'#ffffff',-3.4,1.05,-5.4);box(1.4,.12,1,'#7a5434',-3.4,.9,-5.4);cyl(.08,.08,.9,'#7a5434',-3.4,.45,-5.4);
// ---- taxi: extruded side profile, grounded y=0, heading +X ----
const taxi=new THREE.Group();scene.add(taxi);
(function(){const s=new THREE.Shape();
 s.moveTo(-2.9,.55);s.lineTo(-3,1.25);s.quadraticCurveTo(-3,1.55,-2.6,1.6);s.lineTo(-1.7,1.68);
 s.lineTo(-1,2.75);s.quadraticCurveTo(-.85,3,-.4,3);s.lineTo(1.1,3);s.quadraticCurveTo(1.5,3,1.75,2.7);
 s.lineTo(2.35,1.72);s.lineTo(3.05,1.55);s.quadraticCurveTo(3.35,1.45,3.3,1.1);s.lineTo(3.25,.55);
 s.lineTo(2.45,.55);s.absarc(1.85,.55,.62,0,Math.PI,false);s.lineTo(-1.25,.55);s.absarc(-1.85,.55,.62,0,Math.PI,false);s.lineTo(-2.9,.55);
 const geo=new THREE.ExtrudeGeometry(s,{depth:2.1,bevelEnabled:true,bevelThickness:.12,bevelSize:.1,bevelSegments:2});
 const body=new THREE.Mesh(geo,mat('#f7b500'));body.position.z=-1.05;body.castShadow=true;body.receiveShadow=true;taxi.add(body);
 // windows both sides
 for(const zz of[1.18,-1.18]){const win=box(2.5,.95,.06,'#bfe6f2',.25,2.42,zz,taxi);win.material=new THREE.MeshBasicMaterial({color:0xbfe6f2,transparent:true,opacity:.72});
  box(.14,1,.08,'#222222',.25,2.42,zz,taxi)}
 // checker stripe + name sign on camera side
 for(let i=0;i<9;i++)box(.42,.34,.05,i%2?'#222222':'#ffffff',-2.5+i*.62,1.02,1.2,taxi);
 const name=new THREE.Mesh(new THREE.PlaneGeometry(3.6,.62),new THREE.MeshBasicMaterial({map:textTex('@obsmahdi #172','#175263','#fff',92,1024,180)}));
 name.position.set(-1.55,1.62,1.21);name.scale.x=.72;taxi.add(name);
 // door (camera side, hinged front edge) opens visibly
 const door=new THREE.Group();door.position.set(1.15,0,1.2);taxi.add(door);
 const panel=box(1.5,1.75,.07,'#f7b500',-.75,1.42,0,door);panel.material=mat('#f0a800');
 const dw=box(1.25,.8,.09,'#bfe6f2',-.75,2.05,0,door);dw.material=new THREE.MeshBasicMaterial({color:0xbfe6f2,transparent:true,opacity:.72});
 box(.4,.1,.1,'#222222',-1.35,1.55,.06,door);
 taxi.userData.door=door;
 // lights, bumpers, mirrors, roof sign
 sph(.24,'#fff6c9',3.32,1.15,.75,taxi).material=new THREE.MeshBasicMaterial({color:0xfff6c9});
 sph(.24,'#fff6c9',3.32,1.15,-.75,taxi).material=new THREE.MeshBasicMaterial({color:0xfff6c9});
 box(.25,.3,.5,'#d94f4f',-3.05,1.15,.8,taxi);box(.25,.3,.5,'#d94f4f',-3.05,1.15,-.8,taxi);
 box(.5,.35,2.3,'#3a3f45',3.35,.55,0,taxi);box(.5,.35,2.3,'#3a3f45',-3.1,.55,0,taxi);
 const rs=sign('أجرة',1.7,.75,'#fff3c4',.3,3.55,0,taxi,110);rs.material.color.set('#7a4a00');
 box(1.8,.12,1,'#222222',.3,3.12,0,taxi);
})();
// wheels rotate by distance travelled
const wheels=[];
for(const[x,z]of[[1.85,1.12],[1.85,-1.12],[-1.85,1.12],[-1.85,-1.12]]){
 const w=new THREE.Group();w.position.set(x,.62,z);taxi.add(w);
 const tyre=cyl(.62,.62,.34,'#1c1c1e',0,0,0,w,26);tyre.rotation.x=Math.PI/2;
 const hub=cyl(.3,.3,.38,'#d9dee2',0,0,0,w,18);hub.rotation.x=Math.PI/2;
 box(.1,.5,.4,'#8a9299',0,0,0,w);box(.5,.1,.4,'#8a9299',0,0,0,w);
 wheels.push(w)}
// seated figures visible through window (driver/passenger heads in cabin, appear only via boarding walk reaching door then seat)
function seatedHead(shirt,skin){const g=new THREE.Group();cyl(.4,.48,.9,shirt,0,.45,0,g);sph(.44,skin,0,1.25,0,g);const h=sph(.45,'#2b2118',0,1.38,-.05,g);h.scale.set(1,.7,1);g.position.set(0,1.15,.35);taxi.add(g);return g}
const seatDriver=seatedHead('#f2c230','#c98a5a');seatDriver.position.x=1.15;
const seatKid=seatedHead('#3a9ad8','#e8b08a');seatKid.position.x=-.55;seatKid.scale.setScalar(.75);
const seatWoman=seatedHead('#e86a92','#e8b08a');seatWoman.position.x=-.55;
const seatWorkers=[seatedHead('#ffffff','#c98a5a'),seatedHead('#d94f4f','#8a5a3a'),seatedHead('#2e9e8f','#e8b08a')];
seatWorkers[0].position.x=-1.05;seatWorkers[1].position.x=-.35;seatWorkers[2].position.x=.35;
const seatEvening=seatedHead('#5cb8e8','#c98a5a');seatEvening.position.x=-.55;
// ---- timeline (frames @30fps, voice cues) ----
// taxi x: parked fountain -> school -> woman stop -> market -> workers -> restaurant -> houses -> tower
const taxiKeys=[[0,0],[760,0],[900,45],[985,45],[1050,70],[1120,70],[1160,90],[1210,90],[1260,115],[1330,115],[1380,140],[1520,140],[1560,152],[1605,152],[1680,185],[1780,185],[1920,225],[2278,225]];
const taxiX=f=>track(taxiKeys,f);
// door open amount
const doorKeys=[[0,0],[690,0],[720,1],[770,1],[800,0],[895,0],[920,1],[965,1],[990,0],[1045,0],[1070,1],[1115,1],[1140,0],[1155,0],[1175,1],[1215,1],[1240,0],[1255,0],[1280,1],[1340,1],[1365,0],[1375,0],[1400,1],[1470,1],[1500,0],[1755,0],[1780,1],[1830,1],[1860,0],[2278,0]];
// people position tracks [frame,x,z]; z: sidewalk -5.6, door side z=2.2 wait... camera side is +z; door faces camera (+z), sidewalk far side.
 // NOTE: boarding from camera-side pavement strip z=5.6 crossing to door z=1.6 (short walk, visible, no clipping through taxi)
const driverKeys=[[0,-3.6,-5.2],[430,-3.6,-5.2],[500,1.8,-5.0],[640,2.8,-4.6],[690,2.2,2.4],[730,1.15,1.7],[760,1.15,1.7],[1330,1.15,1.7],[1400,1.15,1.7],[1440,2.4,3.2],[1520,140-140+2.4,3.2]];
// driver handled specially below (relative to taxi when seated/out at stops)
const kidKeys=[[0,-6.5,5.8],[675,-6.5,5.8],[720,-1.2,2.6],[760,-.55,1.7],[900,-.55,1.7],[930,44.45,3.4],[969,45,-9.5],[2278,45,-9.5]];
const womanKeys=[[0,66,5.8],[1040,66,5.8],[1085,69.2,2.6],[1120,69.45,1.7],[1160,89.45,1.7],[1190,87.5,3.6],[1240,88,-10.5],[2278,88,-10.5]];
const workerKeys=i=>[[0,111+i*2.2,5.8],[1250,111+i*2.2,5.8],[1290+i*18,114.2+i*.7,2.8],[1330,114.2+i*.7,1.7],[1380,139.2+i*.7,1.7],[1420+i*16,137+i*3,3.8],[1500,134+i*6,-8.6],[2278,134+i*6,-8.6]];
const eveningKeys=[[0,150,5.8],[1500,150,5.8],[1540,152,2.8],[1605,151.45,1.7],[1680,184.45,1.7],[1720,182,4.2],[1760,180,-6],[2278,180,-6]];
// NOTE evening passenger boards as taxi passes x~152 (drive-by stop inserted via taxiKeys? taxi passes 140->185 during 1520-1660; boarding walk synced approx)
// HUD cards
const hudCards=[
 [0,430,'ليس له دار في مدينتنا\nلكن المدينة كلها داره 🚕'],
 [430,675,'قبل طلوع الشمس ☀️\nيغسل سيارته ويشرب قهوته'],
 [675,969,'أول راكب: طفل إلى المدرسة 🏫\nضحك معه حتى نسي خوفه'],
 [969,1176,'من السوق مع سلة كبيرة 🧺\nساعدها وحمل عنها السلة'],
 [1176,1404,'وقت الغداء في المطعم 🍽️\nصديق الجميع'],
 [1404,1711,'وفي المساء يعيدهم إلى ديارهم 🌙\nويبقى آخر من ينام'],
 [1711,2010,'هذه مدينتي\nوكل دار فيها داري ❤️'],
 [2010,2278,'تريد أن نحكي قصة يومك؟\nتابعنا واكتب اسمك ✍️']];
const hud=new THREE.Mesh(new THREE.PlaneGeometry(5.3,1.45),new THREE.MeshBasicMaterial({transparent:true,depthTest:false}));
hud.renderOrder=99;scene.add(hud);let hudIdx=-1;
function setHud(f){const i=hudCards.findIndex(c=>f>=c[0]&&f<c[1]);if(i!==hudIdx){hudIdx=i;if(i>=0)hud.material.map=textTex(hudCards[i][2],'rgba(10,52,64,0.92)','#ffffff',58,1200,320);hud.material.needsUpdate=true}}
// sky phases
const skyKeys=[[0,'#f6c98f'],[430,'#ffd9a0'],[800,'#bfe3f5'],[1404,'#bfe3f5'],[1650,'#f7b46a'],[1900,'#2c3a63'],[2278,'#232f52']];
function skyAt(f){for(let i=1;i<skyKeys.length;i++)if(f<=skyKeys[i][0]){const a=skyKeys[i-1],b=skyKeys[i];return new THREE.Color(a[1]).lerp(new THREE.Color(b[1]),(f-a[0])/(b[0]-a[0]))}return new THREE.Color(skyKeys.at(-1)[1])}
let prevX=0,dist=0;
window.renderFrame=function(f){
 const tx=taxiX(f);dist+=Math.abs(tx-prevX);prevX=tx;
 taxi.position.set(tx,0,0); // grounded, straight road, heading +X always
 taxi.rotation.set(0,0,0);
 wheels.forEach(w=>w.rotation.z=-dist/.62);
 taxi.userData.door.rotation.y=-track(doorKeys,f)*1.15;
 // camera: constant side-tracking offset, smooth by construction
 camera.position.set(tx-2,10.5,27);
 camera.lookAt(tx+2,4.2,-6);
 sun.position.set(tx+25,55,35);sun.target.position.set(tx,0,0);
 const sky=skyAt(f);scene.background=sky;scene.fog.color.copy(sky);
 const night=seg(f,1750,2000);
 sun.intensity=lerp(2.6,.55,night);amb.intensity=lerp(.85,.5,night);
 lampLights.forEach(l=>l.material.color.set(night>.4?0xffe28a:0xfff3c4));
 // driver: outside washing -> walks to door -> seated -> out at restaurant lunch -> seated -> out at tower night
 let dPos,dWalk=false,dFace=Math.PI/2,dWave=0;
 if(f<690){const p=posTrack([[0,-3.6,-5.2],[430,-3.6,-5.2],[520,4.3,2.9],[640,4.3,2.9],[690,2.4,2.6]],f);dPos=p;dWalk=f>430&&f<690;dFace=f<430?Math.PI/2:.6;
   if(f>=430&&f<640){/* washing arm */}}
 else if(f<760){dPos=[lerp(2.4,tx+1.15,seg(f,690,750)),lerp(2.6,1.7,seg(f,690,750))];dWalk=true}
 else if(f<1400){dPos=[tx+1.15,1.7]}
 else if(f<1520){const t=seg(f,1400,1470);dPos=[lerp(tx+1.15,140, t),lerp(1.7,-8.6,t)];dWalk=f<1470;dFace=Math.PI}
 else if(f<1570){const t=seg(f,1520,1565);dPos=[lerp(140,tx+1.15,t),lerp(-8.6,1.7,t)];dWalk=true}
 else if(f<2010){dPos=[tx+1.15,1.7]}
 else{const t=seg(f,2010,2080);dPos=[lerp(tx+1.15,228.5,t),lerp(1.7,3.4,t)];dWalk=f<2080;dWave=f>=2080?1:0;dFace=.3}
 const driverSeated=(f>=750&&f<1400)||(f>=1565&&f<2010);
 driver.g.visible=!driverSeated;seatDriver.visible=driverSeated;
 if(driver.g.visible)posePerson(driver,dPos[0],dPos[1],f,dWalk,dFace,dWave);
 if(f>=430&&f<640&&driver.g.visible){driver.armR.rotation.x=-1.6+Math.sin(f*.4)*.5;driver.armL.rotation.x=-1.2+Math.cos(f*.4)*.4}
 // passengers: walk tracks; seated copy only while inside (walk ends at door, seat begins same frame/place)
 function passenger(p,keys,seat,insideA,insideB,waveAfter=-1){
   const[x,z]=posTrack(keys,f);
   const inside=f>=insideA&&f<insideB;
   p.g.visible=!inside;seat.visible=inside;
   if(p.g.visible){const[x2]=posTrack(keys,Math.min(f+6,TOTAL-1));const walking=Math.abs(x2-x)>.02||Math.abs(posTrack(keys,Math.min(f+6,TOTAL-1))[1]-z)>.02;
     posePerson(p,x,z,f,walking,Math.PI/2,waveAfter>0&&f>=waveAfter?1:0)}}
 passenger(kid,kidKeys,seatKid,760,900,940);
 passenger(woman,womanKeys,seatWoman,1120,1160);
 workers.forEach((w,i)=>passenger(w,workerKeys(i),seatWorkers[i],1330,1380));
 passenger(eveningMan,eveningKeys,seatEvening,1605,1680,1730);
 // basket: with woman until market, then at stall
 if(f<1120){const[x,z]=posTrack(womanKeys,f);basket.position.set(x+.7,0,z+.3)}
 else if(f<1160)basket.position.set(tx-.55,.9,1.2);
 else if(f<1240){const[x,z]=posTrack(womanKeys,f);basket.position.set(x+.7,0,z+.3)}
 else basket.position.set(88.7,0,-10.2);
 setHud(f);
 hud.position.set(tx+.5,11.6,13);hud.lookAt(camera.position);
 renderer.render(scene,camera);
};
window.ready=true;
window.renderFrame(0);
