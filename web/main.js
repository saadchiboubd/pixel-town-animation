import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt, CITY, PLAZA, STADIUM, MALL, SCHOOL, POLICE, HOSPITAL, TREES, TEACHERS, OFFICERS, teacherPos, officerPos, EXPAND_A, SCHOOL_A, CLASS_A, TRAVEL_A, POLICE_A, LIFE_A, HOUSES_A, FIN_A, taxiAt } from './story.js';

const W = 1080, H = 1920; // v2 native res (was 900x1600 upscaled = pixelated)
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 2.5, 1400) // v3: near plane raised -> depth precision, no ground z-fight flicker;
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  plank: texM(P.planks(1), 1, 6), beam: texM(P.beam(2), 1, 2), beamDark: texM(P.beam(3, [28, 36, 30]), 1, 2),
  rot: texM(P.rotten(4), 1, 1), rotB: texM(P.rotten(14), 1, 1),
  stone: texM(P.stone(4), 1, 1), stoneMoss: texM(P.mossy(P.stone(4), 5, 1.2), 1, 1),
  grass: texM(P.grass(6), 40, 40), dirt: texM(P.dirt(7), 6, 30), plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1),
  roof: texM(P.roof(9), 2, 2), marble: texM(P.marble(10), 1, 1), marbleTop: toon({ color: '#ece2cf' }),
  trunk: toon({ color: '#6a4a32' }), cypress: toon({ color: '#3f6b36' }), pine: toon({ color: '#5c8a3c' }), bush: toon({ color: '#6c9a42' }),
  hill: toon({ color: '#7aa64c' }), hillFar: toon({ color: '#86ad60' }), mount: toon({ color: '#8fa7b8' }), snow: toon({ color: '#f4f6fa' }),
  iron: toon({ color: '#5c5a57' }), bronze: toon({ color: '#b08a4a' }), wood: toon({ color: '#7a5434' }), door: toon({ color: '#5a3a24' }),
  window: toon({ color: '#2b2430' }), red: toon({ color: '#b8282b' }),
};
M.banner = new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.banner()), alphaTest: 0.5, side: THREE.DoubleSide });
// helmet
const helmetIn = P.tex(P.helmetInside()); helmetIn.wrapS = helmetIn.wrapT = THREE.ClampToEdgeWrapping;
M.helmIn = new THREE.MeshToonMaterial({ gradientMap: grad, map: helmetIn, side: THREE.BackSide });
M.helmOut = toon({ color: '#8f8a7e' });

// ---------- ink / normal-depth contract ----------
const NOINK = 'noink'; // userData flag: never outlined (cards, fx, water handled specially)
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});
const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };
/** box with world-scaled UVs per face (texel density 1 tile per `t` metres) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.09; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- world: follower city ----------
const DECK = 0;
const world = new THREE.Group(); scene.add(world);
const PEDESTAL = [STADIUM.x, STADIUM.z + 48];
const C = (h) => new THREE.Color(h);
const lerpCol = (mat, a, b, t) => mat.color.copy(C(a)).lerp(C(b), clamp01(t));
const lerp=(a,b,t)=>a+(b-a)*t;
const clamp01 = (x) => Math.max(0, Math.min(1, x));

// fountain water shader uniforms (applyLight drives these)
const waterU = { t: { value: 0 }, deep: { value: C('#2f6f8f') }, shal: { value: C('#5fa8bf') }, glint: { value: C('#e9f6ff') } };
const waterMat = new THREE.ShaderMaterial({
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...waterU }, fog: true,
  vertexShader: `#include <fog_pars_vertex>
    varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`,
  fragmentShader: `#include <fog_pars_fragment>
    uniform float t; uniform vec3 deep, shal, glint; varying vec3 vW;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    void main(){ vec2 p = vW.xz*1.4 + vec2(t*.22, -t*.3);
      float n = noise(p)*.6 + noise(p*2.6+7.)*.4;
      vec3 c = mix(deep, shal, .3+.55*n);
      float streak = smoothstep(.74,.82, noise(vW.xz*vec2(2.2,1.1)+vec2(0.,-t*.9)));
      c = mix(c, glint, streak*.7);
      gl_FragColor = vec4(c,1.);
      #include <fog_fragment>
    }`,
});

// ground, plaza, street
const grassMat = texM(P.grass(6), 90, 90);
const ground = add(new THREE.CircleGeometry(520, 64), grassMat, 0, -0.3, 20, world, { cast: false }); ground.rotation.x = -Math.PI / 2;
const plazaMat = texM(P.plazaStone(23), 1, 1);
const plaza = add(new THREE.CircleGeometry(19, 48), plazaMat, PLAZA[0], -0.06, PLAZA[1], world, { cast: false }); plaza.rotation.x = -Math.PI / 2;
const streetMat = texM(P.cracked(22), 4, 20);
const street = add(new THREE.PlaneGeometry(7.4, 30), streetMat, 0, -0.08, 24, world, { cast: false }); street.rotation.x = -Math.PI / 2;

// ep4: circular ring streets around the fountain (houses face the centre)
for (const [ri, ro] of [[24.5, 30.5], [40, 44], [54, 58], [19, 20.2]]) {
  const st = add(new THREE.RingGeometry(ri, ro, 96, 1, 0.45, 2.24), streetMat, 0, -0.12, 0, world, { cast: false });
  st.rotation.x = -Math.PI / 2;
  const kerb = add(new THREE.RingGeometry(ro, ro + 0.35, 96, 1, 0.45, 2.24), texM(P.plazaStone(23), 1, 1), 0, -0.08, 0, world, { cast: false });
  kerb.rotation.x = -Math.PI / 2;
}
for (const [ri, ro] of [[20.2, 24.5], [30.5, 40], [44, 54], [58, 62]]) {
  const gnd = add(new THREE.RingGeometry(ri, ro, 96, 1, 0.45, 2.24), texM(P.grass(ri < 44 ? 6 : 16), 30, 30), 0, -0.2, 0, world, { cast: false });
  gnd.rotation.x = -Math.PI / 2;
}
// v3: no wedges — whole ground is green, sectors are a closed fan
// Saad fix: own wide roads from plaza to FAR stadium (SW) and FAR mall (SE)
for (const [tx, tz] of [[STADIUM.x, STADIUM.z + 40], [MALL.x, MALL.z - 16], [POLICE.x, POLICE.z + 22]]) {
  const len = Math.hypot(tx, tz), a = Math.atan2(tz, tx);
  const road = add(new THREE.PlaneGeometry(len, 11), streetMat, tx / 2, -0.1, tz / 2, world, { cast: false });
  road.rotation.x = -Math.PI / 2; road.rotation.z = -a;
  for (let d = 26; d < len - 8; d += 14) {
    const dash = add(new THREE.PlaneGeometry(6, 0.55), new THREE.MeshBasicMaterial({ color: '#f4ead2', fog: true }),
      Math.cos(a) * d, -0.04, Math.sin(a) * d, world, { cast: false });
    dash.rotation.x = -Math.PI / 2; dash.rotation.z = -a;
  }
  for (let d = 34; d < len - 14; d += 30) for (const sgn of [-1, 1]) {
    const lx = Math.cos(a) * d - Math.sin(a) * 7.5 * sgn, lz = Math.sin(a) * d + Math.cos(a) * 7.5 * sgn;
    add(new THREE.CylinderGeometry(0.14, 0.18, 6.4, 7), M.wood, lx, 3.2, lz, world);
    add(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff3c8', fog: true }), lx, 6.6, lz, world, { cast: false });
  }
}
// dunes + far mountains
{ const r = P.rng(61);
  const duneM = toon({ color: '#6f9a4c' }), duneM2 = toon({ color: '#5f8c42' }), mountM = toon({ color: '#9a8aa8' });
  for (let i = 0; i < 12; i++) { const a = r() * Math.PI * 2, d = 250 + r() * 170;
    const h = add(new THREE.SphereGeometry(34 + r() * 42, 18, 10), i % 2 ? duneM : duneM2, Math.cos(a) * d, -14 - r() * 8, Math.sin(a) * d - 30, world, { cast: false }); h.scale.y = 0.42 + r() * 0.25; }
  for (let i = 0; i < 10; i++) { const a = Math.PI + (r() - 0.5) * 2.2, d = 640 + r() * 200, hh = 55 + r() * 55;
    add(new THREE.ConeGeometry(90 + r() * 60, hh, 7), mountM, Math.sin(a) * d, hh / 2 - 6, -Math.cos(a) * d - 60, world, { cast: false }); }
  // rocks + dry bushes
  const rockM = toon({ color: '#8a9484' }), bushM = toon({ color: '#4f7c38' });
  for (let i = 0; i < 20; i++) { const x = (r() - 0.5) * 90, z = 22 - r() * 70; if (Math.hypot(x, z + 4) < 13 || Math.abs(x) < 5) continue;
    const m = add(new THREE.IcosahedronGeometry(0.28 + r() * 0.55, 0), i % 3 ? rockM : bushM, x, 0.18, z, world); m.scale.y = 0.65; m.rotation.set(r() * 3, r() * 3, 0); }
}

// glow billboards (planes, nd-skipped; faced to camera in worldState)
const glowTex = P.tex(P.radial('255,205,120', 0.85));
const glows = [];
const makeGlow = (x, y, z, s) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  m.position.set(x, y, z); m.scale.setScalar(s); m.userData.ndSkip = true; m.renderOrder = 6; scene.add(m); glows.push(m); return m;
};

// ---------- houses ----------
const plasterTex = P.plasterTint(31);
const ROOF_COLS = ['#b8542e', '#12808a', '#8a5a9a'];
const houses3d = CITY.houses.map((h) => {
  const g = new THREE.Group(); g.position.set(h.x, 0.05, h.z); g.rotation.y = h.rot; world.add(g);
  const bodyMat = toon({ map: P.tex(plasterTex, 1.6, 1.6), color: '#b8a88e' });
  add(tbox(h.w, h.h, h.d, 2.2), bodyMat, 0, h.h / 2, 0, g);
  const trimMat = toon({ color: '#8a7a62' });
  add(box(h.w + 0.24, 0.3, h.d + 0.24), trimMat, 0, h.h - 0.12, 0, g); // cornice
  add(box(h.w + 0.16, 0.5, h.d + 0.16), trimMat, 0, 0.25, 0, g); // plinth
  const roofMat = toon({ color: '#8a7a68' });
  if (h.roof === 0) { const dome = add(new THREE.SphereGeometry(h.w * 0.42, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), roofMat, 0, h.h + 0.02, 0, g); dome.scale.set(1, 0.78, 0.92);
    add(new THREE.SphereGeometry(0.17, 10, 8), trimMat, 0, h.h + h.w * 0.34, 0, g); }
  else if (h.roof === 1) { const pyr = add(new THREE.ConeGeometry(Math.hypot(h.w, h.d) / 2 + 0.35, 1.7, 4), roofMat, 0, h.h + 0.85, 0, g); pyr.rotation.y = Math.PI / 4; pyr.scale.set(h.w / Math.hypot(h.w, h.d) * 1.414, 1, h.d / Math.hypot(h.w, h.d) * 1.414); }
  else { for (const [w2, d2, x2, z2] of [[h.w + 0.2, 0.22, 0, h.d / 2], [h.w + 0.2, 0.22, 0, -h.d / 2], [0.22, h.d + 0.2, h.w / 2, 0], [0.22, h.d + 0.2, -h.w / 2, 0]])
      add(box(w2, 0.55, d2), bodyMat, x2, h.h + 0.27, z2, g);
    for (let i = -2; i <= 2; i++) add(box(0.14, 0.14, h.d * 0.7), M.wood, i * h.w * 0.18, h.h + 0.62, 0.4, g); }
  // door + step
  const doorMat = toon({ color: '#6a5a48' });
  add(box(1.06, 2.15, 0.14), trimMat, 0, 1.08, h.d / 2 + 0.03, g, { cast: false });
  add(box(0.92, 2.02, 0.16), doorMat, 0, 1.01, h.d / 2 + 0.05, g, { cast: false });
  const arch = add(new THREE.CylinderGeometry(0.53, 0.53, 0.14, 16, 1, false, 0, Math.PI), trimMat, 0, 2.15, h.d / 2 + 0.03, g, { cast: false });
  arch.rotation.x = Math.PI / 2; arch.rotation.z = Math.PI / 2;
  add(box(1.5, 0.18, 0.8), trimMat, 0, 0.09, h.d / 2 + 0.42, g, { cast: false });
  // windows (basic material: dark dead -> warm lit)
  const winMat = new THREE.MeshBasicMaterial({ color: '#23202c', fog: true });
  const shutters = [];
  for (const [wx, wy] of [[-h.w * 0.32, 1.95], [h.w * 0.32, 1.95], [-h.w * 0.3, h.h - 1.02], [h.w * 0.3, h.h - 1.02]]) {
    add(box(0.86, 1.1, 0.1), trimMat, wx, wy, h.d / 2 + 0.02, g, { cast: false });
    add(box(0.72, 0.96, 0.12), winMat, wx, wy, h.d / 2 + 0.04, g, { cast: false });
  }
  if ([5, 6, 7].includes(h.i)) { // one creaking shutter (shot 2)
    const piv = new THREE.Group(); piv.position.set(h.w * 0.32 - 0.43, 1.95, h.d / 2 + 0.1); g.add(piv);
    add(box(0.42, 1.04, 0.06), M.wood, 0.21, 0, 0, piv, { cast: false }); shutters.push(piv);
  }
  // @username sign above the door — facade plane facing the plaza/camera, text drawn normally
  const signMat = new THREE.MeshBasicMaterial({ map: P.tex(P.signBoard(h.name)), fog: true });
  signMat.map.wrapS = signMat.map.wrapT = THREE.ClampToEdgeWrapping; signMat.map.anisotropy = 16;
  // v3: BIG fixed sign on the front, above the roofline, in FRONT of the house
  // so no house can cover it; 7.8m wide with 3m clear gap to the next sign.
  const signG = new THREE.Group();
  const sw = 7.4, sh = sw / 4;
  signG.position.set(h.x + Math.sin(h.rot) * (h.d / 2 + 0.55), (h.y || 0) + h.h + 1.25 + ((h.col||0) % 2) * 0.95 + ((h.row||0) % 2) * 0.35, h.z + Math.cos(h.rot) * (h.d / 2 + 0.55)); signG.rotation.y = h.rot; scene.add(signG);
  add(box(sw + 0.24, sh + 0.24, 0.12), M.wood, 0, 0, -0.08, signG, { cast: false });
  const sign = add(new THREE.PlaneGeometry(sw, sh), signMat, 0, 0, 0, signG, { cast: false });
  for (const px of [-sw * 0.38, sw * 0.38]) add(box(0.16, 1.5, 0.16), M.wood, px, -sh / 2 - 0.7, -0.1, signG, { cast: false });
  // chimney on smoke houses
  if ([1, 4, 7, 8, 33, 58, 81, 96].includes(h.i)) add(box(0.5, 1.1, 0.5), trimMat, 1.2, h.h + 0.8, -0.6, g);
  const potM = toon({ color: '#b06a42' });
  add(new THREE.CylinderGeometry(0.24, 0.16, 0.46, 10), potM, 0.95, 0.23, h.d / 2 + 0.45, g);
  // ---- role buildings: real shops, not houses (v6) ----
  if (h.role) {
    const FZ = h.d / 2; // facade plane
    const label = (txt, bg, lz = 0.62, ly = 2.4) => { const lm = new THREE.MeshBasicMaterial({ map: P.tex(P.signBoard(txt, bg)), fog: true });
      lm.map.wrapS = lm.map.wrapT = THREE.ClampToEdgeWrapping; lm.map.anisotropy = 16;
      add(box(4.5, 1.18, 0.08), M.wood, 0, ly, FZ + lz, g, { cast: false });
      add(new THREE.PlaneGeometry(4.32, 1.08), lm, 0, ly, FZ + lz + 0.05, g, { cast: false }); };
    const awning = (c1, c2) => { const am = new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.awning(c1, c2), 3, 1), side: THREE.DoubleSide });
      const aw = add(box(h.w * 0.92, 0.07, 1.5), am, 0, 2.78, FZ + 0.72, g); aw.rotation.x = 0.38;
      add(box(h.w * 0.92, 0.3, 0.05), am, 0, 2.52, FZ + 1.42, g, { cast: false }); };
    const shopWindow = (x, w2) => { add(box(w2 + 0.16, 1.72, 0.1), trimMat, x, 1.28, FZ + 0.05, g, { cast: false });
      add(box(w2, 1.56, 0.12), winMat, x, 1.28, FZ + 0.07, g, { cast: false }); };
    if (h.role === 'bakery') {
      awning('#c23b2e', '#f4e3c2'); label('مخبزة 🥖', '#7a3a1e', 1.48, 2.52);
      shopWindow(-1.55, 2.2);
      add(box(2.5, 0.14, 0.85), M.wood, -1.55, 0.62, FZ + 0.55, g); // bread counter
      const breadM = toon({ color: '#e0a458' }), breadD = toon({ color: '#c47f36' });
      for (let i = 0; i < 6; i++) { const loaf = add(new THREE.SphereGeometry(0.3, 10, 8), i % 2 ? breadM : breadD, -2.5 + i * 0.42, 0.86, FZ + 0.55, g); loaf.scale.set(1.25, 0.62, 0.8); }
      for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.34, 0.26, 0.7, 9), toon({ color: '#e8dcc2' }), 1.7 + i * 0.62, 0.35, FZ + 0.6, g); // flour sacks
    } else if (h.role === 'mechanic') {
      label('كراج 🔧', '#2e4450');
      add(box(3.5, 2.5, 0.14), trimMat, -0.7, 1.25, FZ + 0.04, g, { cast: false }); // garage mouth frame
      add(box(3.25, 2.28, 0.16), toon({ color: '#1e222a' }), -0.7, 1.16, FZ + 0.06, g, { cast: false });
      for (let i = 0; i < 4; i++) add(box(3.25, 0.09, 0.05), toon({ color: '#5c6a76' }), -0.7, 2.14 - i * 0.24, FZ + 0.16, g, { cast: false }); // roller shutter slats
      const car = new THREE.Group(); car.position.set(1.55, 0, FZ + 1.15); car.rotation.y = -0.5; g.add(car);
      add(box(2.3, 0.52, 1.05), toon({ color: '#c23b2e' }), 0, 0.52, 0, car);
      add(box(1.25, 0.48, 0.95), toon({ color: '#a82e24' }), -0.12, 0.98, 0, car);
      add(box(1.1, 0.36, 0.98), winMat, -0.12, 0.98, 0, car, { cast: false });
      for (const [wx, wz] of [[-0.78, 0.52], [0.78, 0.52], [-0.78, -0.52], [0.78, -0.52]]) {
        const wheel = add(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14), toon({ color: '#22242a' }), wx, 0.3, wz, car); wheel.rotation.x = Math.PI / 2; }
      for (let i = 0; i < 3; i++) { const tyre = add(new THREE.TorusGeometry(0.34, 0.15, 8, 16), toon({ color: '#2a2c32' }), -2.75, 0.2 + i * 0.34, FZ + 0.75, g); tyre.rotation.x = Math.PI / 2; }
      add(box(0.9, 0.55, 0.5), toon({ color: '#b8282b' }), 2.75, 0.28, FZ + 0.55, g); // toolbox
    } else if (h.role === 'tailor') {
      awning('#7a4fd0', '#f4e3c2'); label('خياطة 🧵', '#4a2e6a', 1.48, 2.52);
      shopWindow(-1.5, 2.3);
      const dress = add(new THREE.ConeGeometry(0.52, 1.35, 12), toon({ color: '#d94f7a' }), -1.5, 1.05, FZ + 0.42, g); // mannequin dress in window
      add(new THREE.SphereGeometry(0.2, 10, 8), toon({ color: '#e8c8a8' }), -1.5, 1.95, FZ + 0.42, g);
      const fabricCols = ['#3a9ad8', '#e86a92', '#3f9a4a', '#f2b230', '#9a6fe0'];
      fabricCols.forEach((c, i) => { const roll = add(new THREE.CylinderGeometry(0.16, 0.16, 1.5, 10), toon({ color: c }), 1.25 + i * 0.38, 0.78, FZ + 0.55, g); roll.rotation.z = 0.16; });
      add(box(2.2, 0.12, 0.7), M.wood, 1.95, 0.5, FZ + 0.55, g);
    } else if (h.role === 'mayor') {
      label('البلدية 👑', '#6a5214', 1.12, 2.4);
      for (let i = 0; i < 3; i++) add(box(4.6 - i * 0.7, 0.18, 1.15 - i * 0.28), trimMat, 0, 0.09 + i * 0.18, FZ + 0.85 - i * 0.14, g, { cast: false }); // steps
      for (const cx of [-2.75, 2.75]) { // portico columns at the sides, never covering the @ sign
        add(new THREE.CylinderGeometry(0.21, 0.25, 3.1, 12), trimMat, cx, 1.85, FZ + 0.95, g);
        add(box(0.58, 0.24, 0.58), trimMat, cx, 3.5, FZ + 0.95, g, { cast: false }); }
      add(box(5.6, 0.42, 1.5), trimMat, 0, 3.82, FZ + 0.7, g); // entablature
      const ped = add(new THREE.ConeGeometry(3.1, 1.15, 4), roofMat, 0, 4.6, FZ + 0.7, g); ped.rotation.y = Math.PI / 4; ped.scale.set(1.28, 1, 0.34);
      add(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), M.wood, 0, 5.9, FZ + 0.7, g); // flag pole
      const mflag = add(new THREE.PlaneGeometry(1.35, 0.75), toon({ color: '#c23b2e', side: THREE.DoubleSide }), 0.7, 6.75, FZ + 0.7, g, { cast: false });
      shopWindow(-2.35, 1.1); shopWindow(2.35, 1.1);
    } else if (h.role === 'school' || h.role === 'teacher') {
      label(h.role === 'school' ? 'مدرسة 🏫' : 'أستاذة 👩‍🏫', '#2e5a3a');
      shopWindow(-1.7, 1.9); shopWindow(1.7, 1.9);
      add(box(2.0, 1.25, 0.12), toon({ color: '#23402e' }), 0, 1.55, FZ + 0.55, g, { cast: false }); // blackboard
      add(box(1.8, 0.95, 0.05), toon({ color: '#3f7a52' }), 0, 1.55, FZ + 0.62, g, { cast: false });
      for (let i = 0; i < 3; i++) add(box(0.62, 0.16, 0.45), toon({ color: ['#c23b2e', '#3a9ad8', '#f2b230'][i] }), -2.2 + i * 0.1, 0.35 + i * 0.17, FZ + 0.75, g); // books
      add(new THREE.SphereGeometry(0.21, 10, 8), toon({ color: '#d94f4f' }), 2.25, 0.72, FZ + 0.75, g); // apple
      add(box(0.9, 0.6, 0.55), M.wood, 2.25, 0.3, FZ + 0.75, g); // desk
      const sflag = add(new THREE.PlaneGeometry(1.1, 0.62), toon({ color: '#3f9a4a', side: THREE.DoubleSide }), 0.58, h.h + 1.15, 0, g, { cast: false });
      add(new THREE.CylinderGeometry(0.045, 0.045, 1.9, 6), M.wood, 0, h.h + 0.85, 0, g);
    } else if (h.role === 'electrician') {
      label('كهربائي ⚡', '#8a6a14');
      shopWindow(-1.6, 2.0);
      const bolt = add(new THREE.ConeGeometry(0.42, 1.5, 4), toon({ color: '#ffd94a' }), 1.85, 1.65, FZ + 0.7, g); bolt.rotation.z = 0.5; bolt.scale.z = 0.35;
      for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(0.17, 10, 8), toon({ color: '#ffe9a8' }), -2.4 + i * 0.55, 2.15, FZ + 0.65, g); // bulbs
      for (let i = 0; i < 3; i++) { const coil = add(new THREE.TorusGeometry(0.34, 0.11, 8, 16), toon({ color: ['#c23b2e', '#2e2e38', '#3a9ad8'][i] }), 1.3 + i * 0.55, 0.42, FZ + 0.7, g); coil.rotation.x = Math.PI / 2; }
      add(box(0.85, 0.5, 0.45), toon({ color: '#f2b230' }), -2.3, 0.28, FZ + 0.65, g); // toolbox
    } else if (h.role === 'cook' || h.role === 'restaurant') {
      awning('#e86a2a', '#f4e3c2'); label(h.role === 'restaurant' ? 'مطعم المدينة 🍽️' : 'طباخة 👩‍🍳', '#7a3a1e', 1.48, 2.52);
      shopWindow(-1.55, 2.2);
      add(box(2.5, 0.14, 0.85), M.wood, -1.55, 0.62, FZ + 0.55, g);
      for (let i = 0; i < 3; i++) { const pot = add(new THREE.CylinderGeometry(0.34, 0.3, 0.36, 12), toon({ color: '#8a929c' }), -2.3 + i * 0.8, 0.88, FZ + 0.55, g);
        add(new THREE.SphereGeometry(0.3, 10, 6), toon({ color: '#c8ccd2' }), -2.3 + i * 0.8, 1.08, FZ + 0.55, g).scale.y = 0.45; }
      const hat = add(new THREE.SphereGeometry(0.42, 12, 8), toon({ color: '#ffffff' }), 1.9, 1.75, FZ + 0.6, g); hat.scale.y = 0.8; // chef hat sign
      add(new THREE.CylinderGeometry(0.3, 0.32, 0.4, 12), toon({ color: '#f0f0f0' }), 1.9, 1.32, FZ + 0.6, g);
      for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.3, 0.24, 0.62, 9), toon({ color: '#e8dcc2' }), 1.35 + i * 0.58, 0.32, FZ + 0.6, g);
    } else if (h.role === 'police' || h.role === 'security') {
      label(h.role === 'police' ? 'شرطي 👮' : 'رئيس الطلبات 🛡️', '#24365e');
      shopWindow(-1.8, 1.5); shopWindow(1.8, 1.5);
      for (let i = 0; i < 4; i++) add(box(0.09, 1.5, 0.06), toon({ color: '#3a3f4a' }), -2.35 + i * 0.37, 1.28, FZ + 0.2, g, { cast: false }); // barred window
      const badge = add(new THREE.CylinderGeometry(0.44, 0.44, 0.1, 6), toon({ color: '#e8b84a' }), 0, 1.7, FZ + 0.55, g); badge.rotation.x = Math.PI / 2;
      add(new THREE.SphereGeometry(0.2, 10, 8), toon({ color: '#d94f4f' }), -1.15, 2.62, FZ + 0.5, g); // red light
      add(new THREE.SphereGeometry(0.2, 10, 8), toon({ color: '#3a6ad8' }), 1.15, 2.62, FZ + 0.5, g); // blue light
      if (h.role === 'security') for (let i = 0; i < 3; i++) { const star = add(new THREE.ConeGeometry(0.17, 0.42, 5), toon({ color: '#ffd94a' }), -0.55 + i * 0.55, 2.62, FZ + 0.55, g); star.scale.z = 0.4; }
    } else if (h.role === 'barber') {
      awning('#2e4450', '#f4e3c2'); label('حلاق 💈', '#2e4450', 1.48, 2.52);
      shopWindow(-1.5, 2.3);
      add(box(1.15, 1.55, 0.1), toon({ color: '#bcd8e8' }), -1.5, 1.45, FZ + 0.35, g, { cast: false }); // mirror
      add(box(0.95, 0.18, 0.8), toon({ color: '#8a2e3a' }), -1.5, 0.68, FZ + 0.75, g); // chair seat
      add(box(0.95, 1.0, 0.16), toon({ color: '#8a2e3a' }), -1.5, 1.25, FZ + 0.42, g);
      const pole = add(new THREE.CylinderGeometry(0.17, 0.17, 1.6, 12), toon({ map: P.tex(P.awning('#c23b2e', '#3a6ad8'), 1, 3) }), 2.35, 1.35, FZ + 0.65, g); // barber pole
      add(new THREE.SphereGeometry(0.21, 10, 8), toon({ color: '#e8b84a' }), 2.35, 2.28, FZ + 0.65, g);
    } else if (h.role === 'beauty') {
      awning('#e86a92', '#fff0f4'); label('صالون تجميل 💄', '#8a2e52', 1.48, 2.52);
      shopWindow(-1.5, 2.3);
      add(box(1.15, 1.55, 0.1), toon({ color: '#f4d8e8' }), -1.5, 1.45, FZ + 0.35, g, { cast: false }); // lit mirror
      for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(0.09, 8, 6), toon({ color: '#ffe9a8' }), -2.18 + i * 0.34, 2.32, FZ + 0.42, g);
      add(box(0.95, 0.18, 0.8), toon({ color: '#d94f8a' }), -1.5, 0.68, FZ + 0.75, g);
      for (let i = 0; i < 4; i++) { add(new THREE.CylinderGeometry(0.11, 0.13, 0.5, 8), toon({ color: ['#d94f8a', '#9a6fe0', '#e8a13a', '#3a9ad8'][i] }), 1.25 + i * 0.42, 0.85, FZ + 0.6, g); }
      add(box(2.0, 0.12, 0.65), M.wood, 1.85, 0.55, FZ + 0.6, g);
      const lip = add(new THREE.CylinderGeometry(0.16, 0.19, 0.62, 10), toon({ color: '#c23b5e' }), 2.45, 1.85, FZ + 0.6, g); lip.rotation.z = 0.35; // lipstick
    } else if (h.role === 'cake' || h.role === 'birthday') {
      awning('#e86a92', '#fff0f4'); label(h.role === 'cake' ? 'بائعة كعك 🍰' : 'حلويات عيد ميلاد 🎂', '#8a2e52', 1.48, 2.52);
      shopWindow(-1.55, 2.2);
      add(box(2.5, 0.14, 0.85), M.wood, -1.55, 0.62, FZ + 0.55, g); // cake counter
      const cakeCols = ['#f4d8e8', '#fff3d6', '#e86a92'];
      for (let i = 0; i < 3; i++) { const cx2 = -2.35 + i * 0.85;
        add(new THREE.CylinderGeometry(0.34, 0.36, 0.3, 12), toon({ color: cakeCols[i] }), cx2, 0.85, FZ + 0.55, g);
        add(new THREE.CylinderGeometry(0.24, 0.26, 0.24, 12), toon({ color: '#ffffff' }), cx2, 1.12, FZ + 0.55, g);
        add(new THREE.SphereGeometry(0.09, 8, 6), toon({ color: '#c23b2e' }), cx2, 1.3, FZ + 0.55, g); }
      // big display cake + candles
      add(new THREE.CylinderGeometry(0.55, 0.6, 0.5, 14), toon({ color: '#f2c8d8' }), 1.9, 0.75, FZ + 0.6, g);
      add(new THREE.CylinderGeometry(0.38, 0.42, 0.42, 14), toon({ color: '#fff3d6' }), 1.9, 1.2, FZ + 0.6, g);
      for (let i = -1; i <= 1; i++) { add(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 6), toon({ color: ['#3a9ad8', '#f2b230', '#3f9a4a'][i + 1] }), 1.9 + i * 0.22, 1.58, FZ + 0.6, g);
        add(new THREE.SphereGeometry(0.06, 8, 6), toon({ color: '#ffd94a' }), 1.9 + i * 0.22, 1.8, FZ + 0.6, g); }
      add(box(1.5, 0.5, 1.1), M.wood, 1.9, 0.25, FZ + 0.6, g);
    } else if (h.role === 'doctor') {
      awning('#2ea88a', '#e8fff6'); label('طبيبة 🩺', '#1e5a4a', 1.48, 2.52);
      shopWindow(-1.7, 1.9); shopWindow(1.7, 1.9);
      // big white cross sign
      add(box(0.34, 1.15, 0.14), toon({ color: '#ffffff' }), 0, 1.75, FZ + 0.5, g, { cast: false });
      add(box(1.15, 0.34, 0.14), toon({ color: '#ffffff' }), 0, 1.75, FZ + 0.5, g, { cast: false });
      add(box(0.26, 0.95, 0.16), toon({ color: '#c23b2e' }), 0, 1.75, FZ + 0.52, g, { cast: false });
      add(box(0.95, 0.26, 0.16), toon({ color: '#c23b2e' }), 0, 1.75, FZ + 0.52, g, { cast: false });
      add(box(1.7, 0.55, 0.6), toon({ color: '#e8f4f0' }), -1.8, 0.55, FZ + 0.7, g); // clinic bed
      add(box(0.55, 0.18, 0.55), toon({ color: '#ffffff' }), -2.35, 0.92, FZ + 0.7, g);
      for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.11, 0.13, 0.46, 8), toon({ color: ['#3a9ad8', '#e86a92', '#f2b230'][i] }), 1.35 + i * 0.45, 0.8, FZ + 0.6, g); // medicine bottles
      add(box(1.7, 0.12, 0.65), M.wood, 1.8, 0.52, FZ + 0.6, g);
    }
  }
  // golden crown (founders)
  let crown = null, crownGlow = null;
  if (h.founder) {
    crown = new THREE.Group(); crown.position.set(0, h.h + 1.55, 0); g.add(crown);
    const goldM = toon({ color: '#e8b84a' }), goldD = toon({ color: '#c9922e' });
    add(new THREE.CylinderGeometry(0.95, 1.05, 0.55, 14, 1, true), goldM, 0, 0, 0, crown);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2;
      add(new THREE.ConeGeometry(0.2, 0.72, 6), goldM, Math.cos(a) * 0.95, 0.6, Math.sin(a) * 0.95, crown);
      add(new THREE.SphereGeometry(0.13, 8, 6), toon({ color: ['#d94f7a', '#3a9ad8', '#3f9a4a'][i % 3] }), Math.cos(a) * 0.95, 1.02, Math.sin(a) * 0.95, crown); }
    add(new THREE.TorusGeometry(1.0, 0.09, 8, 24), goldD, 0, -0.28, 0, crown).rotation.x = Math.PI / 2;
    crown.scale.setScalar(0.001);
    const wp = new THREE.Vector3(); g.updateMatrixWorld(); wp.setFromMatrixPosition(crown.matrixWorld);
    crownGlow = makeGlow(wp.x, wp.y + 0.4, wp.z, 6.5);
  }
  return { h, g, bodyMat, roofMat, trimMat, doorMat, winMat, signMat, sign, signG, shutters, crown, crownGlow };
});

// ---------- clock tower (north landmark) ----------
const tower = new THREE.Group(); tower.position.set(0, 0, -17); tower.scale.setScalar(0.88); world.add(tower); // Saad fix: clock tower in CITY CENTRE by fountain
const towerBodyMat = toon({ map: P.tex(plasterTex, 2, 4), color: '#b0a08a' });
const towerTrimMat = toon({ color: '#7a6a54' });
add(tbox(5.2, 13, 5.2, 2.4), towerBodyMat, 0, 6.5, 0, tower);
add(box(6.0, 0.7, 6.0), towerTrimMat, 0, 13.2, 0, tower);
add(tbox(4.2, 2.6, 4.2, 2), towerBodyMat, 0, 14.8, 0, tower);
const towerRoofMat = toon({ color: '#6a7a72' });
const troof = add(new THREE.ConeGeometry(3.6, 3.4, 4), towerRoofMat, 0, 17.8, 0, tower); troof.rotation.y = Math.PI / 4;
const clockMat = new THREE.MeshBasicMaterial({ map: P.tex(P.clockFace()), fog: true });
clockMat.map.wrapS = clockMat.map.wrapT = THREE.ClampToEdgeWrapping;
add(new THREE.CylinderGeometry(1.95, 1.95, 0.22, 28), towerTrimMat, 0, 10.9, 2.62, tower).rotation.x = Math.PI / 2;
add(new THREE.CircleGeometry(1.78, 28), clockMat, 0, 10.9, 2.75, tower, { cast: false });
const towerWinMat = new THREE.MeshBasicMaterial({ color: '#23202c', fog: true });
for (const wy of [3.4, 6.2, 8.6]) add(box(0.8, 1.3, 0.12), towerWinMat, 0, wy, 2.63, tower, { cast: false });
add(box(1.5, 2.6, 0.16), M.door, 0, 1.3, 2.63, tower, { cast: false });
const towerGlow = makeGlow(0, 15.6, -17, 9);
// tower flag (waving cloth)
add(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 6), M.wood, 0, 20.6, 0, tower);
const flagMat = toon({ color: '#c23b2e', side: THREE.DoubleSide });
const towerFlag = add(new THREE.PlaneGeometry(2.3, 1.25, 10, 4), flagMat, 1.18, 21.6, 0, tower, { cast: false });
towerFlag.userData.base = towerFlag.geometry.attributes.position.array.slice();
towerFlag.scale.setScalar(0.001);

// ---------- fountain ----------
const fountain = new THREE.Group(); fountain.position.set(PLAZA[0], 0, PLAZA[1]); world.add(fountain);
const stoneMat = texM(P.stone(4, 36, 16, 64), 7, 1);
add(new THREE.CylinderGeometry(2.3, 2.55, 0.8, 24), stoneMat, 0, 0.4, 0, fountain);
add(new THREE.TorusGeometry(2.3, 0.16, 10, 32), stoneMat, 0, 0.83, 0, fountain).rotation.x = Math.PI / 2;
const basinWater = new THREE.Mesh(new THREE.CircleGeometry(2.12, 28), waterMat);
basinWater.rotation.x = -Math.PI / 2; basinWater.position.y = 0.62; basinWater.userData.nd = waterNd; fountain.add(basinWater);
add(new THREE.CylinderGeometry(0.34, 0.5, 1.9, 12), stoneMat, 0, 1.35, 0, fountain);
add(new THREE.CylinderGeometry(0.98, 0.48, 0.4, 18), stoneMat, 0, 2.42, 0, fountain);
add(new THREE.CylinderGeometry(0.14, 0.2, 0.85, 10), stoneMat, 0, 3.0, 0, fountain);
add(new THREE.SphereGeometry(0.3, 12, 10), toon({ color: '#b08a4a' }), 0, 3.62, 0, fountain);
for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; // lion-ish spout blocks
  add(box(0.24, 0.3, 0.24), stoneMat, Math.cos(a) * 0.88, 2.18, Math.sin(a) * 0.88, fountain); }
// jets: arc tubes + centre cone + instanced droplets + splash rings
const jetMat = new THREE.MeshBasicMaterial({ color: '#bfe8ff', transparent: true, opacity: 0, fog: true, depthWrite: false });
const jets = new THREE.Group(); fountain.add(jets);
const jetCurves = [];
for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.39;
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(Math.cos(a) * 0.25, 3.35, Math.sin(a) * 0.25),
    new THREE.Vector3(Math.cos(a) * 1.45, 4.1, Math.sin(a) * 1.45), new THREE.Vector3(Math.cos(a) * 1.95, 0.7, Math.sin(a) * 1.95));
  jetCurves.push(curve);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.05, 6), jetMat); tube.userData.ndSkip = true; tube.renderOrder = 4; jets.add(tube); }
const centreJet = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.2, 1.7, 10), jetMat);
centreJet.position.y = 4.35; centreJet.userData.ndSkip = true; centreJet.renderOrder = 4; jets.add(centreJet);
const dropMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#d8f2ff', transparent: true, opacity: 0.95, fog: true }), 72);
dropMesh.userData.ndSkip = true; dropMesh.renderOrder = 4; dropMesh.frustumCulled = false; fountain.add(dropMesh);
const rings = [];
for (let i = 0; i < 3; i++) { const rm = new THREE.MeshBasicMaterial({ color: '#eaf8ff', transparent: true, opacity: 0, fog: true, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 6, 36), rm); ring.rotation.x = Math.PI / 2; ring.position.y = 0.66;
  ring.userData.ndSkip = true; ring.renderOrder = 4; fountain.add(ring); rings.push(ring); }
const fountainGlow = makeGlow(PLAZA[0], 3.1, PLAZA[1], 7.5);

// ---------- market stalls ----------
const FRUIT = ['#e86a2a', '#d94f3a', '#f2c230', '#7ac74f', '#9a4fd0'];
const stalls3d = CITY.stalls.map((st) => {
  const g = new THREE.Group(); g.position.set(st.x, 0, st.z); g.rotation.y = st.rot; g.scale.setScalar(1.55); world.add(g);
  const woodMat = texM(P.planks(40 + st.i), 1.4, 1);
  add(tbox(2.7, 1.02, 1.25, 1.2), woodMat, 0, 0.51, 0.25, g);
  add(box(2.85, 0.12, 1.4), M.wood, 0, 1.08, 0.25, g);
  for (const [px, pz] of [[-1.3, 0.85], [1.3, 0.85], [-1.3, -0.6], [1.3, -0.6]])
    add(new THREE.CylinderGeometry(0.06, 0.07, 2.55, 7), M.wood, px, 1.27, pz, g);
  const awnMat = new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.awning(st.awn[0], st.awn[1]), 2, 1), side: THREE.DoubleSide });
  const awnPiv = new THREE.Group(); awnPiv.position.set(0, 2.52, -0.62); g.add(awnPiv);
  const awn = add(box(3.05, 0.07, 1.95), awnMat, 0, 0, 0.92, awnPiv);
  add(box(3.05, 0.34, 0.05), awnMat, 0, -0.16, 1.88, awnPiv, { cast: false }); // valance
  // goods: crates + fruit piles (scale in when open)
  const goods = new THREE.Group(); goods.position.set(0, 1.14, 0.25); g.add(goods);
  const r = P.rng(80 + st.i);
  for (let cxI = -1; cxI <= 1; cxI++) {
    add(box(0.78, 0.3, 0.78), woodMat, cxI * 0.88, 0.15, 0, goods);
    const fm = toon({ color: FRUIT[(st.i + cxI + 5) % FRUIT.length] });
    const mound = add(new THREE.SphereGeometry(0.34, 10, 8), fm, cxI * 0.88, 0.36, 0, goods); mound.scale.y = 0.62;
    for (let k = 0; k < 3; k++) add(new THREE.SphereGeometry(0.12, 8, 6), fm, cxI * 0.88 + (r() - 0.5) * 0.4, 0.52, (r() - 0.5) * 0.4, goods);
  }
  for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.3, 0.24, 0.62, 10), toon({ color: '#b06a42' }), s * 1.55, 0.31, 0.7, g);
    add(new THREE.SphereGeometry(0.26, 9, 7), toon({ color: FRUIT[(st.i + 2) % FRUIT.length] }), s * 1.55, 0.68, 0.7, g).scale.y = 0.55; }
  const lampMat = new THREE.MeshBasicMaterial({ color: '#3a3444', fog: true });
  add(new THREE.SphereGeometry(0.16, 10, 8), lampMat, 0, 2.18, 0.85, g, { cast: false });
  goods.scale.setScalar(0.001);
  return { st, g, awnPiv, awnMat, goods, lampMat };
});

// ---------- street lamps ----------
const lamps3d = CITY.lamps.map(([x, z]) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
  add(new THREE.CylinderGeometry(0.055, 0.085, 2.7, 8), toon({ color: '#3c4450' }), 0, 1.35, 0, g);
  add(new THREE.CylinderGeometry(0.3, 0.36, 0.22, 8), toon({ color: '#3c4450' }), 0, 0.11, 0, g);
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#2c2836', fog: true });
  add(box(0.4, 0.52, 0.4), toon({ color: '#2e3440' }), 0, 2.95, 0, g, { cast: false });
  add(new THREE.SphereGeometry(0.18, 12, 10), bulbMat, 0, 2.95, 0, g, { cast: false });
  add(new THREE.ConeGeometry(0.4, 0.32, 4), toon({ color: '#12808a' }), 0, 3.36, 0, g).rotation.y = Math.PI / 4;
  return { bulbMat, glow: makeGlow(x, 2.95, z, 3.2) };
});

// ---------- palms + dead trees ----------
const palms3d = CITY.palms.map(([x, z], i) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
  const lean = (i % 2 ? 1 : -1) * 0.16;
  let px = 0, py = 0;
  for (let k = 0; k < 3; k++) { const seg = add(new THREE.CylinderGeometry(0.16 - k * 0.02, 0.21 - k * 0.02, 1.85, 8), M.trunk, px, py + 0.9, 0, g);
    seg.rotation.z = lean; px += Math.sin(lean) * 1.8; py += 1.72; }
  const fronds = new THREE.Group(); fronds.position.set(px, py + 0.25, 0); g.add(fronds);
  const frondMat = toon({ color: '#9a8a5c' });
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2;
    const fr = add(new THREE.SphereGeometry(1, 10, 6), frondMat, Math.cos(a) * 1.35, 0.28, Math.sin(a) * 1.35, fronds);
    fr.scale.set(1.55, 0.2, 0.58); fr.rotation.y = -a; fr.rotation.z = Math.cos(a) * -0.42; fr.rotation.x = Math.sin(a) * 0.42; }
  add(new THREE.SphereGeometry(0.2, 8, 6), toon({ color: '#e8a13a' }), 0, -0.24, 0, fronds);
  fronds.scale.setScalar(0.5);
  return { fronds, frondMat };
});

// ---------- bunting across the street / plaza ----------
const buntFlags = [], buntStrings = [];
{
  const anchors = [[[-6.4, 6.8, -9.0], [6.4, 6.8, -9.0]],
    [[-7.6, 6.4, 3.6], [-6.4, 6.8, 9.0]], [[7.6, 6.4, 3.6], [6.4, 6.8, 9.0]],
    [[-9.5, 6.8, 2.0], [9.5, 6.8, 2.0]]];
  const cols = ['#c23b2e', '#f2c230', '#12808a', '#e86a92', '#3f9a4a', '#e8a13a'];
  const triGeo = new THREE.BufferGeometry();
  triGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.21, 0, 0, 0.21, 0, 0, 0, -0.52, 0]), 3));
  triGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 1, 1, 1, 0.5, 0]), 2));
  triGeo.computeVertexNormals();
  anchors.forEach(([A, B], si) => {
    const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B);
    const mid = a.clone().lerp(b, 0.5); mid.y -= 0.65;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const sm = new THREE.MeshBasicMaterial({ color: '#4a3a2a', transparent: true, opacity: 0, fog: true });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.022, 5), sm); tube.userData.ndSkip = true; world.add(tube); buntStrings.push(sm);
    for (let i = 1; i <= 8; i++) { const t = i / 9, p = curve.getPoint(t);
      const fm = new THREE.Mesh(triGeo, toon({ color: cols[(si + i) % cols.length], side: THREE.DoubleSide }));
      fm.position.copy(p); fm.scale.setScalar(0.001); fm.castShadow = false; world.add(fm);
      buntFlags.push({ m: fm, ph: si * 1.7 + i * 0.9 }); }
  });
}

// crates / barrels street props
{ const r = P.rng(55);
  for (const [x, z] of [[-8.6, 1], [8.8, 1], [-9.5, 6.5], [9.5, 6.0], [-7.5, 16.5], [8.2, 16.0], [-11, 11]]) {
    add(box(0.85, 0.85, 0.85), texM(P.planks(50 + ((x * 7) | 0)), 1, 1), x, 0.42, z, world).rotation.y = r() * 0.8;
    add(new THREE.CylinderGeometry(0.34, 0.38, 0.9, 11), M.wood, x + 0.85, 0.45, z + 0.3, world);
  }
}

// tumbleweed
const tumble = new THREE.Group(); scene.add(tumble);
{ const wm = new THREE.MeshBasicMaterial({ color: '#a8845a', wireframe: true, fog: true });
  tumble.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 1), wm));
  const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), wm); inner.rotation.set(1, 2, 0); tumble.add(inner); }

// clouds: painted billboards far away (no fog, no ink)
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 12; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false, transparent: true, opacity: 0.55 }));
    const a = r() * Math.PI * 2, d = 620 + r() * 240; m.position.set(Math.cos(a) * d, 130 + r() * 150, Math.sin(a) * d - 60); m.scale.setScalar(140 + r() * 100);
    m.userData.ndSkip = true; m.renderOrder = -1; m.userData.x0 = m.position.x; scene.add(m); clouds.push(m);
  } }


// ---------- ep4 landmarks: planted trees, stadium (just started), mall ----------
const saplings = TREES.map((tr, i) => {
  const g = new THREE.Group(); g.position.set(tr.x, 0, tr.z); world.add(g);
  add(new THREE.CylinderGeometry(0.5, 0.65, 0.35, 10), toon({ color: '#6a4a32' }), 0, 0.17, 0, g); // soil mound
  add(new THREE.CylinderGeometry(0.07, 0.11, 1.6, 7), M.trunk, 0, 0.8, 0, g);
  const crown = new THREE.Group(); crown.position.y = 1.6; g.add(crown);
  const leafM = toon({ color: i % 2 ? '#4a9a3c' : '#3f8a34' });
  const b1 = add(new THREE.SphereGeometry(0.95, 12, 9), leafM, 0, 0.75, 0, crown); b1.scale.y = 1.15;
  add(new THREE.SphereGeometry(0.62, 10, 8), leafM, 0.55, 0.35, 0.2, crown);
  add(new THREE.SphereGeometry(0.55, 10, 8), leafM, -0.5, 0.45, -0.15, crown);
  g.scale.setScalar(0.25);
  return { g, crown, s: tr.s };
});
function bigSign(txt, bg, w = 16) {
  const lm = new THREE.MeshBasicMaterial({ map: P.tex(P.signBoard(txt, bg)), fog: true });
  lm.map.wrapS = lm.map.wrapT = THREE.ClampToEdgeWrapping; lm.map.anisotropy = 16;
  const grp = new THREE.Group();
  add(box(w + 0.4, w / 4 + 0.4, 0.25), M.wood, 0, 0, -0.15, grp, { cast: false });
  add(new THREE.PlaneGeometry(w, w / 4), lm, 0, 0, 0, grp, { cast: false });
  return grp;
}
function crane(x, z, rot, hgt = 22) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; world.add(g);
  const ym = toon({ color: '#ffc63a' }), dm = toon({ color: '#3a3f47' });
  add(box(2.6, 1, 2.6), toon({ color: '#9aa3ad' }), 0, 0.5, 0, g);                 // concrete base
  // lattice mast: 4 corner posts + ring frames (reads as a crane, not a pole)
  for (const px of [-0.45, 0.45]) for (const pz of [-0.45, 0.45])
    add(box(0.23, hgt, 0.23), ym, px, 1 + hgt / 2, pz, g);
  for (let i = 0; i <= 6; i++) { const y = 1 + i * hgt / 6;
    for (const pz of [-0.45, 0.45]) add(box(1.07, 0.14, 0.14), ym, 0, y, pz, g, { cast: false });
    for (const px of [-0.45, 0.45]) add(box(0.14, 0.14, 1.07), ym, px, y, 0, g, { cast: false }); }
  const jib = new THREE.Group(); jib.position.y = hgt + 1; g.add(jib);
  add(box(19, 0.42, 0.42), ym, 5.5, 0.25, 0, jib);                               // jib arm
  add(box(19, 0.16, 0.16), ym, 5.5, -0.35, 0, jib, { cast: false });             // lower chord
  for (let i = 0; i < 9; i++) add(box(0.13, 0.75, 0.13), ym, -3.5 + i * 2.2, -0.05, 0, jib, { cast: false }); // truss uprights
  add(box(0.55, 3.4, 0.55), ym, 0, 1.7, 0, jib);                                 // apex tower
  const tie = (x2, y2) => { const len = Math.hypot(x2, y2 - 3.3);
    const t = add(new THREE.CylinderGeometry(0.055, 0.055, len, 5), dm, x2 / 2, (3.3 + y2) / 2, 0, jib, { cast: false });
    t.rotation.z = Math.atan2(y2 - 3.3, x2) - Math.PI / 2; };
  tie(14.6, 0.3); tie(-6.8, 0.3);                                                 // tie bars apex -> jib tip / counter-jib
  // counterweight: light segmented concrete slabs in a yellow frame (never a black box)
  for (let i = 0; i < 3; i++) add(box(1.05, 1.7, 1.05), toon({ color: '#b8c2cc' }), -6.4 + i * 1.18, -1.0, 0, jib);
  add(box(3.9, 0.22, 1.25), ym, -5.2, -0.05, 0, jib, { cast: false });
  add(box(1.15, 1.25, 1.15), toon({ color: '#f4ead2' }), 1.05, -1.0, 0, jib);     // operator cab
  add(box(0.9, 0.62, 1.18), toon({ color: '#3a6a8c' }), 1.05, -0.82, 0, jib, { cast: false }); // cab window
  const cable = add(new THREE.CylinderGeometry(0.07, 0.07, 9, 6), dm, 13.5, -4.5, 0, jib, { cast: false });
  const load = new THREE.Group(); load.position.set(13.5, -9.6, 0); jib.add(load);
  add(box(0.38, 0.55, 0.38), ym, 0, 0.82, 0, load, { cast: false });              // hook block
  add(box(2.7, 1.15, 1.45), texM(P.planks(7), 1, 1), 0, 0, 0, load);              // plank load
  for (const px of [-0.85, 0.85]) add(box(0.16, 1.22, 1.52), dm, px, 0, 0, load, { cast: false }); // straps
  return { g, jib, load, cable };
}
// stadium: green pitch, white lines, goals, partial stands rising (just started)
const ballG = new THREE.Group(); world.add(ballG); // ep.7 animated match ball (world coords from story.matchAt)
{ const bm = add(new THREE.SphereGeometry(0.58, 16, 12), toon({ color: '#ffffff' }), 0, 0, 0, ballG);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, b = (i % 3 - 1) * 0.8;
    add(new THREE.SphereGeometry(0.2, 8, 6), toon({ color: '#22242a' }),
      Math.cos(a) * Math.cos(b) * 0.52, Math.sin(b) * 0.52, Math.sin(a) * Math.cos(b) * 0.52, ballG, { cast: false }); } }
const stadium = new THREE.Group(); stadium.position.set(STADIUM.x, 0, STADIUM.z); stadium.rotation.y = STADIUM.rot; world.add(stadium);
{
  const pitch = add(new THREE.CircleGeometry(26, 40), texM(P.grass(6), 18, 18), 0, 0.04, 0, stadium, { cast: false });
  pitch.rotation.x = -Math.PI / 2; pitch.scale.set(1.35, 0.85, 1);
  for (let i = -4; i <= 4; i++) { const stripe = add(new THREE.PlaneGeometry(7.5, 44), toon({ color: i % 2 ? '#4a9a3c' : '#3f8a34' }), i * 7.5, 0.055, 0, stadium, { cast: false });
    stripe.rotation.x = -Math.PI / 2; }
  const lineM = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: true });
  const ring = add(new THREE.RingGeometry(6.6, 7.1, 40), lineM, 0, 0.07, 0, stadium, { cast: false }); ring.rotation.x = -Math.PI / 2;
  add(box(0.35, 0.03, 30), lineM, 0, 0.07, 0, stadium, { cast: false });
  for (const s of [-1, 1]) { add(box(0.35, 0.03, 18), lineM, s * 20, 0.07, 0, stadium, { cast: false });
    add(box(14, 0.03, 0.35), lineM, s * 27, 0.07, -9, stadium, { cast: false });
    add(box(14, 0.03, 0.35), lineM, s * 27, 0.07, 9, stadium, { cast: false }); }
  // ep.7 professional markings: boundary, penalty + six-yard boxes, spots
  for (const s of [-1, 1]) {
    add(box(54.4, 0.03, 0.35), lineM, 0, 0.07, s * 15, stadium, { cast: false });       // touchlines
    add(box(0.35, 0.03, 30.4), lineM, s * 27, 0.07, 0, stadium, { cast: false });       // goal lines
    add(box(0.35, 0.03, 19), lineM, s * 18.5, 0.07, 0, stadium, { cast: false });       // penalty box front
    for (const zz of [-9.5, 9.5]) add(box(8.5, 0.03, 0.35), lineM, s * 22.75, 0.07, zz, stadium, { cast: false });
    add(box(0.35, 0.03, 11), lineM, s * 23.8, 0.07, 0, stadium, { cast: false });       // six-yard front
    for (const zz of [-5.5, 5.5]) add(box(3.2, 0.03, 0.35), lineM, s * 25.4, 0.07, zz, stadium, { cast: false });
    const spot = add(new THREE.CircleGeometry(0.42, 14), lineM, s * 21, 0.075, 0, stadium, { cast: false });
    spot.rotation.x = -Math.PI / 2;                                                      // penalty spot
    for (const zz of [-15, 15]) { const arc = add(new THREE.RingGeometry(1.5, 1.85, 12, 1, 0, Math.PI / 2), lineM, s * 27, 0.07, zz, stadium, { cast: false });
      arc.rotation.x = -Math.PI / 2; arc.rotation.z = s > 0 ? (zz > 0 ? Math.PI : Math.PI / 2) : (zz > 0 ? -Math.PI / 2 : 0); } // corner arcs
    // corner flags
    for (const zz of [-15, 15]) { add(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 6), toon({ color: '#f2c230' }), s * 27, 0.85, zz, stadium, { cast: false });
      add(new THREE.PlaneGeometry(0.85, 0.55), toon({ color: '#c23b2e', side: THREE.DoubleSide }), s * 27 - s * 0.42, 1.45, zz, stadium, { cast: false }); }
  }
  const cspot = add(new THREE.CircleGeometry(0.45, 14), lineM, 0, 0.075, 0, stadium, { cast: false });
  cspot.rotation.x = -Math.PI / 2;
  const netM = new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: 0.4, fog: true });
  for (const s of [-1, 1]) { // goals with nets
    add(box(0.24, 2.7, 0.24), lineM, s * 27, 1.35, -3.4, stadium); add(box(0.24, 2.7, 0.24), lineM, s * 27, 1.35, 3.4, stadium);
    add(box(0.24, 0.24, 7.05), lineM, s * 27, 2.7, 0, stadium);
    const back = add(new THREE.PlaneGeometry(6.8, 2.6, 10, 4), netM, s * 28.7, 1.3, 0, stadium, { cast: false });
    back.rotation.y = Math.PI / 2; back.userData.ndSkip = true;
    for (const zz of [-3.4, 3.4]) { const side = add(new THREE.PlaneGeometry(1.7, 2.6, 3, 4), netM, s * 27.85, 1.3, zz, stadium, { cast: false });
      side.userData.ndSkip = true; }
    const top = add(new THREE.PlaneGeometry(1.7, 6.8, 3, 10), netM, s * 27.85, 2.62, 0, stadium, { cast: false });
    top.rotation.x = Math.PI / 2; top.rotation.z = Math.PI / 2; top.userData.ndSkip = true;
  }
}
const standSegs = []; const crowdParts = []; // ep.7 crowd bounce
for (let i = 0; i < 28; i++) {
  const a = i / 28 * Math.PI * 2;
  const seg = new THREE.Group();
  seg.position.set(STADIUM.x + Math.cos(a) * 38, 0, STADIUM.z + Math.sin(a) * 26);
  seg.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)) + STADIUM.rot * 0; world.add(seg);
  const rows = 5; // FINISHED: complete stands all around
  for (let r2 = 0; r2 < rows; r2++)
    add(box(8.2, 1.1, 1.6), toon({ color: ['#c23b2e', '#3a6ad8', '#e8a13a', '#3f9a4a'][(i + r2) % 4] }), 0, 0.55 + r2 * 1.1, -r2 * 1.5, seg);
  add(box(8.4, 0.5, 1.2), toon({ color: '#9aa3ad' }), 0, 0.25, 1.2, seg); // foundation slab
  { const r3 = P.rng(900 + i); // crowd heads filling the finished stands
    for (let r2 = 0; r2 < rows; r2++) for (let k = 0; k < 10; k++) {
      const head = add(new THREE.SphereGeometry(0.34, 8, 6), toon({ color: ['#e8c8a8','#c89878','#8a5c3c','#f2d8b8'][(i+k+r2)%4] }),
        -3.6 + k * 0.8 + (r3()-0.5)*0.25, 1.55 + r2 * 1.1, -r2 * 1.5, seg, { cast: false });
      const body = add(box(0.62, 0.62, 0.4), toon({ color: ['#c23b2e','#3a6ad8','#f2b230','#3f9a4a','#e86a92','#ffffff'][(i*3+k+r2)%6] }),
        head.position.x, 0.95 + r2 * 1.1, -r2 * 1.5, seg, { cast: false });
      crowdParts.push({ m: head, y0: head.position.y, ph: (i * 7 + k * 3 + r2 * 5) % 6.28 });
      crowdParts.push({ m: body, y0: body.position.y, ph: (i * 7 + k * 3 + r2 * 5) % 6.28 }); } }
  add(box(8.4, 0.45, 0.5), toon({ color: '#f4ead2' }), 0, 5.9, -6.2, seg); // finished top rim
  standSegs.push({ seg, i });
}
// ep.7 chant banners on the far stand, facing the broadcast camera
for (const [txt, bg, bx] of [['الدراري! الدراري! 💙', '#1e3a6a', -17], ['مدينة السكان 🏙️', '#1e5a34', 0], ['البنات! البنات! 🩷', '#8a2e52', 17]]) {
  const bn = bigSign(txt, bg, 15); bn.position.set(STADIUM.x + bx, 8.8, STADIUM.z - 31.5); world.add(bn); }
const fgSigns = []; // ep.7 foreground signs hidden during the match (they block the pitch)
const stadSign = bigSign('ملعب المدينة ⚽', '#1e5a34', 15); fgSigns.push(stadSign);
stadSign.position.set(STADIUM.x, 9, STADIUM.z + 33); world.add(stadSign); // faces the south camera
for (const px of [-6, 6]) fgSigns.push(add(new THREE.CylinderGeometry(0.18, 0.22, 9, 8), M.wood, STADIUM.x + px, 4.5, STADIUM.z + 33.3, world));
// ep.5 fix: stadium crane on the FAR (SE) side, smaller — was in the camera's
// foreground at f200 (huge pole + dark counterweight); NE spot fell out of frame.
// From the f200 camera this reads background-left of the sign, jib over the stands.
// floodlights: 4 finished towers with lit lamp banks
for (const [fx, fz] of [[-42,-30],[42,-30],[-42,30],[42,30]]) {
  const fg = new THREE.Group(); fg.position.set(STADIUM.x + fx, 0, STADIUM.z + fz); world.add(fg);
  add(new THREE.CylinderGeometry(0.32, 0.45, 21, 8), toon({ color: '#5c6a76' }), 0, 10.5, 0, fg);
  const bank = add(box(4.6, 2.2, 0.4), toon({ color: '#2e3440' }), 0, 21.6, 0, fg);
  bank.rotation.y = Math.atan2(-fx, -fz);
  for (let lx = -1; lx <= 1; lx++) for (let ly = 0; ly < 2; ly++) {
    const lamp = add(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff3c8', fog: true }),
      Math.sin(bank.rotation.y) * 0.35 + Math.cos(bank.rotation.y) * lx * 1.45, 21.1 + ly * 1.05,
      Math.cos(bank.rotation.y) * 0.35 - Math.sin(bank.rotation.y) * lx * 1.45, fg, { cast: false }); }
  makeGlow(STADIUM.x + fx, 21.6, STADIUM.z + fz, 13).material.opacity = 0.5;
}
// EMPTY statue pedestal in front of the stadium (winner statue comes ep.7)
const pedestalG = new THREE.Group(); pedestalG.position.set(PEDESTAL[0], 0, PEDESTAL[1]); world.add(pedestalG);
add(new THREE.CylinderGeometry(4.6, 5.0, 0.4, 28), toon({ color: '#8a2e3a' }), 0, 0.2, 0, pedestalG);
add(new THREE.TorusGeometry(4.65, 0.14, 8, 36), toon({ color: '#e8b84a' }), 0, 0.42, 0, pedestalG).rotation.x = Math.PI / 2;
add(box(3.4, 0.7, 3.4), texM(P.stone(4), 1, 1), 0, 0.75, 0, pedestalG);
add(box(2.5, 2.6, 2.5), texM(P.marble(10), 1, 1), 0, 2.4, 0, pedestalG);
add(box(3.1, 0.45, 3.1), toon({ color: '#e8b84a' }), 0, 3.92, 0, pedestalG); // empty top plate: NO statue yet
{ const plaque = bigSign('تمثال الفائز 🏆', '#6a5214', 5.2); plaque.position.set(0, 2.4, 1.32); pedestalG.add(plaque); }
for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2;
  add(new THREE.CylinderGeometry(0.07, 0.09, 0.95, 8), toon({ color: '#e8b84a' }), Math.cos(a) * 5.8, 0.47, Math.sin(a) * 5.8, pedestalG);
  add(new THREE.SphereGeometry(0.13, 8, 6), toon({ color: '#ffd94a' }), Math.cos(a) * 5.8, 1.0, Math.sin(a) * 5.8, pedestalG); }
makeGlow(PEDESTAL[0], 4.6, PEDESTAL[1], 8).material.opacity = 0.45;
// boys vs girls banners + join sign (face the south camera)
for (const [txt, bg, bx] of [['الدراري ⚽', '#1e3a6a', -13.5], ['البنات ⚽', '#8a2e52', 13.5]]) {
  const bn = bigSign(txt, bg, 10); bn.position.set(PEDESTAL[0] + bx, 8.6, PEDESTAL[1] - 3); world.add(bn); fgSigns.push(bn);
  for (const px of [-4, 4]) fgSigns.push(add(new THREE.CylinderGeometry(0.16, 0.2, 8.6, 8), M.wood, PEDESTAL[0] + bx + px, 4.3, PEDESTAL[1] - 3.3, world)); }
{ const js = bigSign('النهائي الكبير ⚽', '#1e5a34', 11); js.position.set(PEDESTAL[0], 10.8, PEDESTAL[1] - 4); world.add(js); fgSigns.push(js);
  for (const px of [-4.4, 4.4]) fgSigns.push(add(new THREE.CylinderGeometry(0.16, 0.2, 10.8, 8), M.wood, PEDESTAL[0] + px, 5.4, PEDESTAL[1] - 4.3, world)); }
{ const cols = ['#c23b2e','#f2c230','#12808a','#e86a92','#3f9a4a','#3a6ad8'];
  for (let i = 0; i <= 16; i++) { const t = i / 16, bx = PEDESTAL[0] - 18 + t * 36, by = 12.6 - Math.sin(t * Math.PI) * 1.6;
    const tri = add(new THREE.ConeGeometry(0.55, 1.25, 3), toon({ color: cols[i % 6], side: THREE.DoubleSide }), bx, by, PEDESTAL[1] - 3.6, world, { cast: false });
    tri.rotation.x = Math.PI; tri.scale.z = 0.18; fgSigns.push(tri); } }
const crane1 = crane(STADIUM.x + 38, STADIUM.z + 10, 2.88, 20); crane1.g.visible = false; // stadium finished: crane gone
const crane2 = crane(MALL.x + 26, MALL.z - 4, -0.7, 23);
// mall: frame + partial walls + shop fronts (makeup / clothes for the girls)
const mall = new THREE.Group(); mall.position.set(MALL.x, 0, MALL.z); mall.rotation.y = MALL.rot; world.add(mall);
const mallParts = [];
{
  add(box(38, 0.6, 20), toon({ color: '#9aa3ad' }), 0, 0.3, 0, mall); // slab
  const colM = toon({ color: '#e8dcc2' });
  for (let i = 0; i <= 6; i++) for (const zz of [-9, 9]) {
    const c = add(box(0.9, 11, 0.9), colM, -18 + i * 6, 5.5, zz, mall); mallParts.push(c);
  }
  for (const yy of [5.6, 11]) { const slab = add(box(38, 0.55, 20), colM, 0, yy, 0, mall); mallParts.push(slab); }
  const wallM = toon({ map: P.tex(plasterTex, 3, 1.4), color: '#f2c8d8' });
  const back = add(tbox(38, 11, 0.6, 2.4), wallM, 0, 5.5, 9.4, mall); mallParts.push(back);
  const sideL = add(tbox(0.6, 7, 20, 2.4), wallM, -18.4, 3.5, 0, mall); mallParts.push(sideL);
  const sideR = add(tbox(0.6, 6.4, 20, 2.4), wallM, 18.4, 3.2, 0, mall); // progressed since ep.5 mallParts.push(sideR); // still rising
  // shop fronts on the ground floor
  const shops = [['مكياج 💄', '#8a2e52', '#e86a92'], ['ملابس 👗', '#4a2e6a', '#9a6fe0'], ['عطور ✨', '#7a5214', '#e8a13a'], ['أحذية 👠', '#2e4450', '#35c2a0']];
  shops.forEach(([txt, bg, awn], i) => {
    const x = -13.5 + i * 9;
    const lm = new THREE.MeshBasicMaterial({ map: P.tex(P.signBoard(txt, bg)), fog: true });
    lm.map.wrapS = lm.map.wrapT = THREE.ClampToEdgeWrapping;
    add(box(7.6, 2.0, 0.15), M.wood, x, 4.4, -9.55, mall, { cast: false });
    add(new THREE.PlaneGeometry(7.4, 1.85), lm, x, 4.4, -9.66, mall, { cast: false }).rotation.y = Math.PI;
    const win = add(box(6.8, 3.1, 0.14), new THREE.MeshBasicMaterial({ color: '#ffd98a', fog: true }), x, 1.85, -9.5, mall, { cast: false });
    const am = new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.awning(awn, '#fff0f4'), 3, 1), side: THREE.DoubleSide });
    const aw = add(box(7.6, 0.08, 1.7), am, x, 3.55, -10.3, mall); aw.rotation.x = -0.38;
  });
  const mallSign = bigSign('مول المدينة 🛍️', '#8a2e52', 20);
  mallSign.position.set(0, 14.6, -9.8); mallSign.rotation.y = Math.PI; mall.add(mallSign);
  for (const px of [-8, 8]) add(new THREE.CylinderGeometry(0.18, 0.22, 4.5, 8), M.wood, px, 12.4, -9.6, mall);
}



// ---------- ep8 v2: SCHOOL (west) + POLICE HQ (east), far, own roads ----------
const ep8dyn = { carLights: [], schoolFlag: null, patrolCar: null };
function roadSign(txt, bg, x, z, rotY) {
  const sg = bigSign(txt, bg, 11); sg.position.set(x, 6.4, z); sg.rotation.y = rotY; world.add(sg);
  for (const px of [-4.4, 4.4]) add(new THREE.CylinderGeometry(0.16, 0.2, 6.4, 8), M.wood,
    x + Math.cos(rotY) * px, 3.2, z - Math.sin(rotY) * px, world);
  return sg;
}
function roadTrees(tx, tz) {
  const len = Math.hypot(tx, tz), a = Math.atan2(tz, tx);
  for (let d = 44; d < len - 16; d += 26) for (const sgn of [-1, 1]) {
    const x = Math.cos(a) * d - Math.sin(a) * 9.5 * sgn, z = Math.sin(a) * d + Math.cos(a) * 9.5 * sgn;
    add(new THREE.CylinderGeometry(0.22, 0.32, 3.4, 7), M.trunk, x, 1.7, z, world);
    const leafM = toon({ color: (d / 26 + (sgn > 0 ? 1 : 0)) % 2 ? '#4a9a3c' : '#3f8a34' });
    const b1 = add(new THREE.SphereGeometry(2.1, 12, 9), leafM, x, 5.2, z, world); b1.scale.y = 1.15;
    add(new THREE.SphereGeometry(1.35, 10, 8), leafM, x + 1.2, 4.2, z + 0.4, world);
    add(new THREE.SphereGeometry(1.2, 10, 8), leafM, x - 1.1, 4.4, z - 0.3, world);
  }
}
roadTrees(SCHOOL.x, SCHOOL.z + 22); roadTrees(POLICE.x, POLICE.z + 22);
roadSign('المدرسة 🏫', '#12808a', SCHOOL.x + 34, SCHOOL.z + 38, 0);
roadSign('مركز الشرطة 👮', '#1e3a8a', POLICE.x - 34, POLICE.z + 30, -0.5);
{ // ---- SCHOOL: colourful facade, open dollhouse classroom inside ----
  const g = new THREE.Group(); g.position.set(SCHOOL.x, 0, SCHOOL.z); world.add(g);
  const wallM = toon({ map: P.tex(plasterTex, 4, 1.6), color: '#ffe3a8' });
  const trimM = toon({ color: '#12808a' }), roofM = toon({ color: '#b8542e' });
  add(box(48, 0.7, 34), toon({ color: '#9aa3ad' }), 0, 0.35, 0, g); // slab
  add(tbox(48, 15, 1.2, 2.4), wallM, 0, 7.5, -16.4, g);              // back wall
  add(tbox(1.2, 15, 34, 2.4), wallM, -23.4, 7.5, 0, g);              // side walls
  add(tbox(1.2, 15, 34, 2.4), wallM, 23.4, 7.5, 0, g);
  // facade: two wings + top band, wide open arch into the classroom
  add(tbox(10, 15, 1.2, 2.4), wallM, -19, 7.5, 16.4, g);
  add(tbox(10, 15, 1.2, 2.4), wallM, 19, 7.5, 16.4, g);
  add(tbox(48, 4.6, 1.2, 2.4), wallM, 0, 12.7, 16.4, g);
  add(box(48.6, 0.7, 35), trimM, 0, 15.2, 0, g);                     // cornice
  const roof = add(new THREE.ConeGeometry(30, 6.5, 4), roofM, 0, 18.6, 0, g);
  roof.rotation.y = Math.PI / 4; roof.scale.set(1.18, 1, 0.82);
  add(new THREE.SphereGeometry(0.8, 12, 9), toon({ color: '#f2c230' }), 0, 22.3, 0, g);
  // sign + flag
  const sg = bigSign('مدرسة مدينة السكان 🏫', '#12808a', 24); sg.position.set(0, 12.7, 17.3); g.add(sg);
  add(new THREE.CylinderGeometry(0.14, 0.18, 9, 8), M.wood, 0, 19.5, 14, g);
  const flag = add(new THREE.PlaneGeometry(4.4, 2.4, 10, 4), toon({ color: '#12808a', side: THREE.DoubleSide }), 2.25, 22.6, 14, g, { cast: false });
  flag.userData.base = flag.geometry.attributes.position.array.slice(); ep8dyn.schoolFlag = flag;
  // wing windows (warm) + doors
  for (const sx of [-19, 19]) for (const wy of [4.5, 9.5]) {
    add(box(4.6, 3.4, 0.3), new THREE.MeshBasicMaterial({ color: '#ffd98a', fog: true }), sx, wy, 17.05, g, { cast: false });
    add(box(5.0, 0.35, 0.4), trimM, sx, wy + 1.85, 17.05, g, { cast: false });
  }
  // classroom floor + blackboard with chalk Arabic (canvas, not mirrored)
  const floor = add(new THREE.PlaneGeometry(45, 31), texM(P.planks(3), 8, 6), 0, 0.72, 0, g, { cast: false });
  floor.rotation.x = -Math.PI / 2;
  const bc = document.createElement('canvas'); bc.width = 1400; bc.height = 520;
  const bg2 = bc.getContext('2d');
  bg2.fillStyle = '#1e4d3a'; bg2.fillRect(0, 0, 1400, 520);
  bg2.strokeStyle = 'rgba(255,255,255,.25)'; bg2.lineWidth = 6; bg2.strokeRect(24, 24, 1352, 472);
  bg2.fillStyle = '#ffffff'; bg2.textAlign = 'center';
  bg2.font = '900 120px Arial, sans-serif'; bg2.fillText('أهلاً بكم في المدرسة', 700, 190);
  bg2.font = '900 96px Arial, sans-serif'; bg2.fillStyle = '#ffe98a';
  bg2.fillText('أ ب ت ث  •  ١ ٢ ٣', 700, 350);
  bg2.font = '700 64px Arial, sans-serif'; bg2.fillStyle = '#cfe8ff';
  bg2.fillText('العلم نور', 700, 455);
  const boardTex = new THREE.CanvasTexture(bc); boardTex.colorSpace = THREE.SRGBColorSpace;
  boardTex.wrapS = boardTex.wrapT = THREE.ClampToEdgeWrapping; boardTex.anisotropy = 16;
  add(box(21, 9, 0.5), M.wood, 0, 7.6, -15.6, g, { cast: false });
  add(new THREE.PlaneGeometry(19.5, 8.2), new THREE.MeshBasicMaterial({ map: boardTex, fog: true }), 0, 7.6, -15.3, g, { cast: false });
  // side posters
  for (const [txt, bg, px] of [['اقرأ 📚', '#e86a92', -22.6], ['احسب 🔢', '#e8a13a', 22.6]]) {
    const ps = bigSign(txt, bg, 8); ps.position.set(px, 8.5, -4); ps.rotation.y = px < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(ps);
  }
  // desks + chairs for 8 kids (2 rows of 4), books on desks
  const deskM = texM(P.planks(5), 1, 1), legM = toon({ color: '#5c5a57' });
  for (let i = 0; i < 8; i++) {
    const dx = [-7.5, -2.5, 2.5, 7.5][i % 4], dz = -6.5 + Math.floor(i / 4) * 5.2;
    add(box(3.6, 0.28, 1.9), deskM, dx, 1.75, dz - 1.7, g);
    for (const lx of [-1.55, 1.55]) for (const lz of [-0.7, 0.7])
      add(box(0.22, 1.75, 0.22), legM, dx + lx, 0.9, dz - 1.7 + lz, g, { cast: false });
    add(box(1.15, 0.16, 0.85), toon({ color: ['#c23b2e', '#3a6ad8', '#f2b230', '#3f9a4a'][i % 4] }), dx - 0.7, 1.98, dz - 1.7, g, { cast: false });
    add(box(2.2, 0.22, 1.1), deskM, dx, 1.05, dz + 0.55, g);        // bench
    add(box(2.2, 0.9, 0.2), deskM, dx, 1.5, dz + 1.15, g);         // bench back
  }
  // teacher platform + desk aside + globe + bookshelf
  add(box(19, 0.95, 4.6), texM(P.planks(5), 4, 1), 0, 0.48, -9.2, g);
  add(box(19.4, 0.3, 5.0), trimM, 0, 0.98, -9.2, g, { cast: false });
  add(box(5.5, 0.35, 2.4), deskM, -14.5, 2.0, -11.5, g);
  add(box(5.0, 1.9, 2.0), toon({ color: '#7a5434' }), -14.5, 1.0, -11.5, g);
  const globe = add(new THREE.SphereGeometry(1.05, 18, 13), toon({ color: '#3a9ad8' }), -19.5, 3.4, -12, g);
  add(new THREE.SphereGeometry(0.62, 12, 9), toon({ color: '#3f9a4a' }), -19.9, 3.7, -11.25, g, { cast: false });
  add(new THREE.CylinderGeometry(0.16, 0.5, 1.6, 9), M.wood, -19.5, 1.5, -12, g);
  add(box(1.2, 8.5, 9), M.wood, 21.8, 4.6, -10, g);
  for (let r2 = 0; r2 < 4; r2++) for (let k = 0; k < 6; k++)
    add(box(0.5, 1.5, 0.85), toon({ color: ['#c23b2e','#3a6ad8','#f2b230','#3f9a4a','#e86a92','#7a4fd0'][(r2*6+k)%6] }),
      21.1, 2.2 + r2 * 2.0, -13.4 + k * 1.35, g, { cast: false });
  // schoolyard: fence, trees, hopscotch-ish coloured slabs
  for (let i = -5; i <= 5; i++) if (Math.abs(i) > 1)
    add(box(0.28, 2.2, 0.28), trimM, i * 4.6, 1.1, 25, g, { cast: false });
  add(box(20, 0.3, 0.3), trimM, -14, 2.05, 25, g, { cast: false }); add(box(20, 0.3, 0.3), trimM, 14, 2.05, 25, g, { cast: false });
  for (const tx of [-27, 27]) {
    add(new THREE.CylinderGeometry(0.3, 0.45, 4.2, 8), M.trunk, tx, 2.1, 20, g);
    const c1 = add(new THREE.SphereGeometry(3.1, 14, 10), toon({ color: '#4a9a3c' }), tx, 6.6, 20, g); c1.scale.y = 1.12;
    add(new THREE.SphereGeometry(2.0, 12, 9), toon({ color: '#3f8a34' }), tx + 1.8, 5.2, 20.6, g);
  }
}
{ // ---- POLICE HQ: blue facade, columns, yard, patrol car ----
  const g = new THREE.Group(); g.position.set(POLICE.x, 0, POLICE.z); world.add(g);
  const wallM = toon({ map: P.tex(plasterTex, 4, 1.6), color: '#d8e4f4' });
  const blueM = toon({ color: '#1e3a8a' }), goldM = toon({ color: '#e8b84a' });
  add(box(48, 0.7, 34), toon({ color: '#9aa3ad' }), 0, 0.35, 0, g);
  add(tbox(46, 15, 30, 2.4), wallM, 0, 7.5, -1, g);
  add(box(48.6, 0.8, 35), blueM, 0, 15.3, 0, g);
  const roof = add(new THREE.ConeGeometry(29, 6, 4), blueM, 0, 18.6, 0, g);
  roof.rotation.y = Math.PI / 4; roof.scale.set(1.18, 1, 0.85);
  // portico: columns + steps + pediment sign
  for (const cx of [-15, -9, -3, 3, 9, 15]) {
    add(new THREE.CylinderGeometry(0.85, 0.95, 11.5, 12), toon({ color: '#f4ead2' }), cx, 6.4, 16.5, g);
    add(box(2.2, 0.7, 2.2), goldM, cx, 12.4, 16.5, g, { cast: false });
    add(box(2.2, 0.7, 2.2), goldM, cx, 0.9, 16.5, g, { cast: false });
  }
  add(box(38, 1.6, 5.5), blueM, 0, 13.4, 16.5, g);
  const sg = bigSign('مقر شرطة مدينة السكان 👮', '#1e3a8a', 26); sg.position.set(0, 13.4, 19.6); g.add(sg);
  for (let i = 0; i < 3; i++) add(box(30 - i * 3, 0.45, 2.2), toon({ color: '#b8c2cc' }), 0, 0.25 + i * 0.45, 20.5 - i * 1.6, g);
  add(box(7.5, 9.5, 0.5), toon({ color: '#13265e' }), 0, 5.4, 14.2, g, { cast: false }); // door
  add(new THREE.SphereGeometry(0.42, 10, 8), goldM, 2.6, 5.2, 14.6, g, { cast: false });
  // badge emblem over door
  const badge = add(new THREE.CylinderGeometry(2.3, 2.3, 0.45, 24), goldM, 0, 11.2, 14.4, g, { cast: false });
  badge.rotation.x = Math.PI / 2;
  const badgeIn = add(new THREE.CylinderGeometry(1.45, 1.45, 0.55, 5), blueM, 0, 11.2, 14.45, g, { cast: false });
  badgeIn.rotation.x = Math.PI / 2;
  // windows with blue shutters
  for (const wx of [-18, -11.5, 11.5, 18]) for (const wy of [5, 10]) {
    add(box(3.8, 3.6, 0.3), new THREE.MeshBasicMaterial({ color: '#bfe0ff', fog: true }), wx, wy, 14.15, g, { cast: false });
    add(box(0.9, 3.6, 0.35), blueM, wx - 2.4, wy, 14.15, g, { cast: false });
    add(box(0.9, 3.6, 0.35), blueM, wx + 2.4, wy, 14.15, g, { cast: false });
  }
  // yard: parade ground slab + flag poles
  const yard = add(new THREE.PlaneGeometry(52, 26), texM(P.plazaStone(23), 6, 3), 0, 0.06, 31, g, { cast: false });
  yard.rotation.x = -Math.PI / 2;
  for (const fx of [-22, 22]) {
    add(new THREE.CylinderGeometry(0.15, 0.2, 13, 8), toon({ color: '#5c6a76' }), fx, 6.5, 24, g);
    const fl = add(new THREE.PlaneGeometry(4.6, 2.5), toon({ color: fx < 0 ? '#1e3a8a' : '#f2c230', side: THREE.DoubleSide }), fx + 2.35, 11.6, 24, g, { cast: false });
    fl.userData.ndSkip = true;
  }
  // patrol car with flashing light bar (animated in worldState)
  const car = new THREE.Group(); car.position.set(-16, 0, 38); car.rotation.y = 0.35; g.add(car);
  const carM = toon({ color: '#f4f6fa' }), carBlue = toon({ color: '#1e3a8a' });
  add(box(8.6, 1.7, 3.6), carM, 0, 1.45, 0, car);
  add(box(8.7, 0.85, 3.65), carBlue, 0, 1.15, 0, car, { cast: false });
  add(box(4.6, 1.6, 3.3), carM, -0.3, 3.0, 0, car);
  add(box(4.7, 1.05, 3.35), new THREE.MeshBasicMaterial({ color: '#2b3a4a', fog: true }), -0.3, 3.25, 0, car, { cast: false });
  for (const wx of [-2.9, 2.9]) for (const wz of [-1.85, 1.85]) {
    const wh = add(new THREE.CylinderGeometry(0.85, 0.85, 0.5, 16), toon({ color: '#1c1e24' }), wx, 0.85, wz, car);
    wh.rotation.x = Math.PI / 2;
    const hub = add(new THREE.CylinderGeometry(0.38, 0.38, 0.56, 12), goldM, wx, 0.85, wz, car, { cast: false });
    hub.rotation.x = Math.PI / 2;
  }
  add(box(0.5, 0.7, 3.2), goldM, 4.45, 1.35, 0, car, { cast: false }); // grille
  for (const hz of [-1.25, 1.25])
    add(new THREE.SphereGeometry(0.34, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff3c8', fog: true }), 4.35, 1.75, hz, car, { cast: false });
  const barM1 = new THREE.MeshBasicMaterial({ color: '#ff3b30', fog: true });
  const barM2 = new THREE.MeshBasicMaterial({ color: '#2e7bff', fog: true });
  add(box(1.7, 0.55, 1.1), barM1, -0.3, 4.1, -0.75, car, { cast: false });
  add(box(1.7, 0.55, 1.1), barM2, -0.3, 4.1, 0.75, car, { cast: false });
  ep8dyn.carLights = [barM1, barM2]; ep8dyn.patrolCar = car;
  const carSign = bigSign('شرطة 🚓', '#1e3a8a', 5.4); carSign.position.set(0, 1.6, 1.95); car.add(carSign);
  // cones + barrier
  for (let i = 0; i < 5; i++) {
    add(new THREE.ConeGeometry(0.55, 1.5, 12), toon({ color: '#e86a2a' }), -20 + i * 10, 0.75, 45, g, { cast: false });
    add(new THREE.CylinderGeometry(0.42, 0.5, 0.4, 12), toon({ color: '#ffffff' }), -20 + i * 10, 0.85, 45, g, { cast: false });
  }
}


// ---------- ep11: PROFESSIONAL FAST-FOOD RESTAURANT (original design) ----------
// Distinct from hospital: low wide glass restaurant, sloped mansard roof,
// burger medallion logo (NO cross), terrace, drive-thru lane, parking,
// counter + menu boards + kitchen + booths inside. Blank contest name sign.

{ const g = new THREE.Group(); g.position.set(HOSPITAL.x, 0, HOSPITAL.z); world.add(g);
  const creamM = toon({ map: P.tex(plasterTex, 5, 1.4), color: '#fff1dc' });
  const brownM = toon({ color: '#4a2417' }), darkM = toon({ color: '#2b1a12' });
  const orangeM = toon({ color: '#e86a13' }), redM = toon({ color: '#c1272d' });
  const yellowM = toon({ color: '#ffc72c' }), whiteM = toon({ color: '#ffffff' });
  const steelM = toon({ color: '#9aa7b1' }), woodM = toon({ color: '#8a5a34' });
  const glassM = new THREE.MeshBasicMaterial({ color: '#bfe6f5', transparent: true, opacity: 0.16, fog: true, depthWrite: false });
  const litM = new THREE.MeshBasicMaterial({ color: '#ffe9b0', fog: true });
  const winM = new THREE.MeshBasicMaterial({ color: '#a8dcf5', fog: true });
  const B = (w, h, d, m, x, y, z, o = {}) => { const q = add(box(w, h, d), m, x, y, z, g, { cast: o.cast ?? false }); if (o.ry) q.rotation.y = o.ry; if (o.rz) q.rotation.z = o.rz; if (o.rx) q.rotation.x = o.rx; if (o.noink) q.userData.ndSkip = true; return q; };
  const SG = (txt, bg, w, x, y, z, ry = Math.PI) => { const s = bigSign(txt, bg, w); s.position.set(x, y, z); s.rotation.y = ry; g.add(s); return s; };
  const CY = (r1, r2, h, m, x, y, z, seg = 18) => add(new THREE.CylinderGeometry(r1, r2, h, seg), m, x, y, z, g, { cast: false });
  // burger medallion logo: bun / lettuce / patty / bun inside orange disc
  function burgerLogo(x, y, z, s = 1, ry = 0) {
    const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.y = ry; g.add(c);
    const disc = add(new THREE.CylinderGeometry(2.6 * s, 2.6 * s, 0.4, 28), orangeM, 0, 0, 0, c, { cast: false }); disc.rotation.x = Math.PI / 2;
    const ring = add(new THREE.TorusGeometry(2.6 * s, 0.22 * s, 8, 32), yellowM, 0, 0, -0.25, c, { cast: false });
    const bun = add(new THREE.SphereGeometry(1.55 * s, 18, 12), toon({ color: '#f2b25c' }), 0, 0.55 * s, -0.35, c, { cast: false }); bun.scale.set(1.15, 0.62, 0.35);
    add(box(3.5 * s, 0.42 * s, 0.3), toon({ color: '#5cab48' }), 0, 0.05 * s, -0.4, c, { cast: false });
    add(box(3.3 * s, 0.55 * s, 0.3), toon({ color: '#6e3b1e' }), 0, -0.45 * s, -0.4, c, { cast: false });
    const bun2 = add(new THREE.SphereGeometry(1.5 * s, 18, 12), toon({ color: '#e89a3c' }), 0, -0.95 * s, -0.35, c, { cast: false }); bun2.scale.set(1.15, 0.45, 0.35);
    for (const [sx, sy] of [[-0.8, 1.0], [0, 1.25], [0.8, 1.0]]) add(new THREE.SphereGeometry(0.16 * s, 8, 6), whiteM, sx * s, sy * s, -0.75, c, { cast: false });
    return c;
  }

  // ===== grounds: single painted plane (anti-flicker) =====
  { const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 896;
    const x2 = cv.getContext('2d'); const X = v => (v + 48) / 96 * 2048, Z = v => (v + 59) / 42 * 896, Wd = v => v / 96 * 2048, Hd = v => v / 42 * 896;
    const rect = (x, z, w, d, c) => { x2.fillStyle = c; x2.fillRect(X(x - w / 2), Z(z - d / 2), Wd(w), Hd(d)); };
    rect(0, -38, 96, 42, '#cbb99a');                       // warm plaza pave
    x2.strokeStyle = 'rgba(120,90,60,.35)'; x2.lineWidth = 2;
    for (let i = -48; i <= 48; i += 6) { x2.beginPath(); x2.moveTo(X(i), Math.PI); x2.lineTo(X(i), 896); x2.stroke(); }
    for (let i = -59; i <= -17; i += 6) { x2.beginPath(); x2.moveTo(0, Z(i)); x2.lineTo(2048, Z(i)); x2.stroke(); }
    rect(-34, -38, 17, 42, '#454c54');                     // drive-thru lane (west)
    rect(-34, -38, 0.6, 42, '#ffc72c');
    for (let i = 0; i < 5; i++) { rect(-34, -24 - i * 7, 3.2, 0.7, '#ffffff'); rect(-34, -25.4 - i * 7, 0.8, 2.2, '#ffffff'); } // lane arrows
    rect(0, -38, 15, 40, '#505862');                       // entrance driveway
    for (let i = 0; i < 6; i++) rect(0, -24 - i * 6, 0.55, 3.2, '#f8fafc');
    for (let i = 0; i < 7; i++) rect(-6.3 + i * 2.1, -27, 1.6, 5.5, '#f8fafc'); // zebra
    rect(33, -38, 26, 30, '#505862');                      // parking (east)
    for (let i = 0; i < 6; i++) { rect(22 + i * 4.4, -30, 0.4, 11, '#f8fafc'); rect(22 + i * 4.4, -47, 0.4, 11, '#f8fafc'); }
    rect(33, -38.5, 26, 0.5, '#f8fafc');
    rect(0, -19.2, 62, 2.6, '#e86a13');                    // orange apron stripe
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 16;
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(96, 42), new THREE.MeshBasicMaterial({ map: tx, fog: true }));
    gp.rotation.x = -Math.PI / 2; gp.position.set(0, 0.5, -38); gp.receiveShadow = false; gp.castShadow = false; g.add(gp); }
  SG('مواقف السيارات 🅿️', '#34495e', 10, 33, 5.2, -52.5);
  for (const px of [21, 45]) B(0.35, 5.2, 0.35, steelM, px, 2.6, -52.5);
  SG('درايف ثرو 🚗', '#c1272d', 10, -34, 5.6, -55);
  for (const px of [-40, -28]) B(0.35, 5.6, 0.35, steelM, px, 2.8, -55);

  // ===== low hedge + entrance totem (no hospital fence/gate) =====
  for (const hx of [-20, -13, 13, 20]) { const h = add(new THREE.SphereGeometry(2.6, 12, 9), toon({ color: '#4a9a3c' }), hx, 1.6, -52, g); h.scale.set(1.5, 0.75, 0.8); }
  B(1.3, 13, 1.3, brownM, -14, 6.5, -50);
  B(9.5, 6.2, 0.8, creamM, -14, 13.5, -50);
  burgerLogo(-14, 15.6, -50.6, 0.85);
  SG('مطعم الأمل', '#c1272d', 9.5, -14, 11.4, -50.6);
  SG('مطعم الأمل 🍔', '#7a1f16', 17, 14, 8.6, -52.5);
  B(0.4, 8, 0.4, steelM, 8, 4, -52.5); B(0.4, 8, 0.4, steelM, 20, 4, -52.5);

  // ===== building: low wide glass restaurant, mansard roof =====
  B(62, 1.0, 38, toon({ color: '#8a6a52' }), 0, 0.5, Math.PI);                    // plinth
  B(60, 12.5, 1.4, creamM, 0, 6.75, 17.6);                                  // back wall
  B(1.4, 12.5, 37, creamM, -29.6, 6.75, Math.PI); B(1.4, 12.5, 37, creamM, 29.6, 6.75, Math.PI); // sides
  // front: solid piers + full glass storefront between
  for (const px of [-28, -19.5, 19.5, 28]) B(3.2, 12.5, 1.6, brownM, px, 6.75, -17.6);
  B(60, 2.2, 1.6, brownM, 0, 12.1, -17.6);                                  // front header
  B(60, 1.4, 1.6, brownM, 0, 1.4, -17.6);                                   // front sill
  for (const gx of [-23.7, -14.5, -9.8, 9.8, 14.5, 23.7]) {
    B(4.4, 8.6, 0.22, glassM, gx, 6.4, -17.7, { noink: true });
    B(0.35, 8.8, 0.45, brownM, gx - 2.3, 6.4, -17.7); B(0.35, 8.8, 0.45, brownM, gx + 2.3, 6.4, -17.7);
    B(4.7, 0.35, 0.45, brownM, gx, 10.75, -17.7); B(4.7, 0.35, 0.45, brownM, gx, 6.4, -17.7); }
  // striped awnings over storefront
  for (const ax of [-19.5, 19.5]) for (let i = 0; i < 7; i++) { const aw = B(2.7, 0.28, 4.2, i % 2 ? creamM : orangeM, ax - 8.1 + i * 2.7, 11.3, -19.9); aw.rotation.x = 0.45; }
  // mansard roof: sloped panels + ridge + orange band
  const roofF = B(63, 0.7, 9.5, redM, 0, 15.6, -15.4); roofF.rotation.x = 0.62;
  const roofB = B(63, 0.7, 9.5, redM, 0, 15.6, 15.4); roofB.rotation.x = -0.62;
  const roofL = B(9.5, 0.7, 38, redM, -29.2, 15.6, Math.PI); roofL.rotation.z = -0.62;
  const roofR = B(9.5, 0.7, 38, redM, 29.2, 15.6, Math.PI); roofR.rotation.z = 0.62;
  B(52, 1.1, 27, brownM, 0, 18.1, Math.PI);                                       // flat top
  B(62.5, 1.5, 1.2, orangeM, 0, 13.6, -18.4);                               // orange fascia band
  B(62.5, 0.55, 1.3, yellowM, 0, 12.65, -18.4);
  // rooftop: kitchen vents (restaurant, not helipad/HVAC hospital)
  for (const [vx, vz] of [[-16, 8], [0, 10], [16, 8]]) { CY(1.5, 1.8, 3.2, steelM, vx, 20.2, vz); CY(2.1, 2.1, 0.5, darkM, vx, 21.9, vz); }
  // main sign: blank contest name + burger logos both sides
  B(34, 4.8, 1.0, creamM, 0, 17.6, -19.6);
  SG('🍔 مطعم الأمل 🍔', '#c1272d', 30, 0, 17.6, -20.25);
  burgerLogo(-21.5, 17.6, -19.8, 1.05); burgerLogo(21.5, 17.6, -19.8, 1.05);
  SG('برغر • بيتزا • عصير 🍔🍕🥤', '#7a1f16', 20, 0, 13.6, -19.35);
  // side windows + drive-thru pickup window (west side)
  for (const wz of [-10, 0, 10]) { B(0.35, 5.5, 6, whiteM, 30.4, 7, wz); B(0.4, 5.1, 5.6, winM, 30.45, 7, wz); }
  B(0.5, 4.6, 8.5, brownM, -30.4, 6.2, -8);
  B(0.4, 3.6, 7.5, winM, -30.55, 6.6, -8);
  const pk = SG('استلم طلبك 🚗', '#c1272d', 9, -31.2, 10.2, -8, -Math.PI / 2);
  B(2.6, 0.4, 9, orangeM, -31.2, 4.1, -8);                                  // pickup shelf

  // ===== entrance: glass sliding doors, orange frame, burger decals =====
  B(15, 0.8, 5.5, orangeM, 0, 11.15, -20.2);                                // entrance canopy
  for (const cx of [-6.8, 6.8]) CY(0.42, 0.42, 10.6, brownM, cx, 5.3, -22.4, 10);
  SG('أهلاً بكم 🍽️', '#c1272d', 11, 0, 12.6, -18.6);
  for (const sx of [-5.6, 5.6]) { B(3.4, 8.6, 0.22, glassM, sx, 6.4, -17.7, { noink: true });
    B(0.35, 8.8, 0.45, brownM, sx + (sx < 0 ? -1.8 : 1.8), 6.4, -17.7); }
  B(15.5, 0.5, 0.5, brownM, 0, 10.85, -17.7); B(15.5, 0.45, 0.5, brownM, 0, 2.0, -17.7);
  B(8.4, 0.35, 2.0, steelM, 0, 1.15, -18.4);                                // threshold
  window.__doorL = B(3.6, 8.2, 0.24, glassM, -1.8, 6.2, -17.55, { noink: true });
  window.__doorR = B(3.6, 8.2, 0.24, glassM, 1.8, 6.2, -17.55, { noink: true });
  for (const [dm, hs] of [[window.__doorL, 1], [window.__doorR, -1]]) {
    for (const fz of [-0.1, 0.1]) {
      const fr = (w, h, x, y, mat = orangeM) => { const q = new THREE.Mesh(box(w, h, 0.3), mat); q.position.set(x, y, fz); dm.add(q); };
      fr(3.6, 0.6, 0, 3.85); fr(3.6, 0.6, 0, -3.85); fr(0.6, 8.2, -1.55, Math.PI); fr(0.6, 8.2, 1.55, Math.PI); fr(3.6, 0.45, 0, -1.2);
      const hd = new THREE.Mesh(box(0.34, 3.6, 0.4), yellowM); hd.position.set(hs * 1.2, -0.4, fz * 2.4); dm.add(hd);
      // burger decal on glass
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 10), toon({ color: '#f2b25c' })); bun.scale.set(1.15, 0.6, 0.3); bun.position.set(0, 1.9, fz * 1.8); dm.add(bun);
      const let1 = new THREE.Mesh(box(1.9, 0.28, 0.25), toon({ color: '#5cab48' })); let1.position.set(0, 1.45, fz * 1.8); dm.add(let1);
      const pat = new THREE.Mesh(box(1.8, 0.4, 0.25), toon({ color: '#6e3b1e' })); pat.position.set(0, 1.05, fz * 1.8); dm.add(pat);
    }
  }
  window.__doorGlow = B(7.2, 8.4, 0.15, new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0, fog: true, depthWrite: false }), 0, 6.2, -16.2, { noink: true });
  // planters + bollards + flag
  for (const px of [-12, 12]) { B(6.5, 1.1, 2.2, woodM, px, 1.05, -24.5);
    for (let i = 0; i < 4; i++) { const s = add(new THREE.SphereGeometry(0.95, 10, 8), toon({ color: i % 2 ? '#4a9a3c' : '#e86a92' }), px - 2.3 + i * 1.55, 2.05, -24.5, g); s.scale.y = 0.8; } }
  for (const bx of [-16, -12, 12, 16]) { CY(0.32, 0.36, 1.7, steelM, bx, 1.35, -30.5, 10); B(0.7, 0.3, 0.7, orangeM, bx, 1.95, -30.5); }
  CY(0.16, 0.22, 16, steelM, 24, 8, -46, 8);
  B(5.6, 3.2, 0.18, orangeM, 26.9, 14.2, -46); burgerLogo(26.9, 14.2, -46.35, 0.55);
  // yard trees + lamps
  for (const [tx, tz] of [[-42, -24], [44, -20], [-40, 8], [40, 10]]) {
    CY(0.35, 0.5, 4.6, M.trunk, tx, 2.3, tz, 8);
    const c1 = add(new THREE.SphereGeometry(3.4, 14, 10), toon({ color: '#4a9a3c' }), tx, 7.2, tz, g); c1.scale.y = 1.12;
    add(new THREE.SphereGeometry(2.2, 12, 9), toon({ color: '#5cab48' }), tx + 1.8, 5.9, tz + 0.8, g); }
  for (const [lx, lz] of [[-11, -40], [11, -40], [-26, -24], [26, -24]]) {
    CY(0.16, 0.2, 7.5, darkM, lx, 3.75, lz, 8);
    add(new THREE.SphereGeometry(0.55, 10, 8), litM, lx, 7.8, lz, g, { cast: false }); }

  // ===== terrace: umbrella tables =====
  function tableSet(x, z, outside, y0 = 1.0) {
    CY(1.7, 1.7, 0.28, creamM, x, y0 + 1.55, z, 18);
    CY(0.22, 0.3, 1.55, steelM, x, y0 + 0.78, z, 8);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4, cx = x + Math.cos(a) * 2.7, cz = z + Math.sin(a) * 2.7;
      B(1.15, 0.25, 1.15, orangeM, cx, y0 + 0.85, cz);
      const bk = B(1.15, 1.5, 0.25, redM, cx + Math.cos(a) * 0.55, y0 + 1.6, cz + Math.sin(a) * 0.55); bk.rotation.y = -a + Math.PI / 2;
      B(0.18, 0.85, 0.18, darkM, cx, y0 + 0.42, cz); }
    if (outside) { CY(0.14, 0.14, 5.8, steelM, x, y0 + 3.4, z, 8);
      add(new THREE.ConeGeometry(4.3, 1.9, 14), redM, x, y0 + 6.6, z, g);
      add(new THREE.ConeGeometry(4.35, 0.5, 14), yellowM, x, y0 + 5.85, z, g, { cast: false }); }
  }
  for (const [tx, tz] of [[-20, -32], [20, -32], [-27, -25], [27, -25], [-14, -40], [14, -40]]) tableSet(tx, tz, true, 0.5);

  // ===== drive-thru: menu totem, order speaker, delivery vehicles =====
  B(1.2, 9, 1.2, brownM, -40, 4.5, -30);
  B(8.5, 5.6, 0.7, darkM, -40, 9.2, -30);
  SG('القائمة 🍔🍕', '#c1272d', 7.5, -40, 10.8, -30.5);
  SG('برغر • بيتزا • عصير', '#2e1a12', 7, -40, 8.4, -30.5);
  B(1.4, 3.4, 1.0, darkM, -27.5, 2.2, -34); SG('اطلب هنا 🎤', '#e86a13', 3.6, -27.5, 4.6, -34.6);
  function car(x, z, col, ry = 0, gy = 0.5, label = null) { const c = new THREE.Group(); c.position.set(x, gy, z); c.rotation.y = ry; g.add(c);
    add(box(6.8, 1.6, 3.1), toon({ color: col }), 0, 1.3, 0, c);
    add(box(3.6, 1.4, 2.9), new THREE.MeshBasicMaterial({ color: '#2b3a4a', fog: true }), -0.2, 2.65, 0, c, { cast: false });
    for (const wx of [-2.3, 2.3]) for (const wz of [-1.6, 1.6]) {
      const wh = add(new THREE.CylinderGeometry(0.72, 0.72, 0.45, 14), toon({ color: '#1c1e24' }), wx, 0.72, wz, c); wh.rotation.x = Math.PI / 2; }
    if (label) { const s = bigSign(label, '#c1272d', 4.6); s.position.set(0, 1.35, 1.62); c.add(s);
      const s2 = bigSign(label, '#c1272d', 4.6); s2.position.set(0, 1.35, -1.62); s2.rotation.y = Math.PI; c.add(s2); } }
  car(-34, -28, '#e86a13', Math.PI / 2); car(-34, -44, '#3a9ad8', Math.PI / 2);
  car(26, -30.5, '#e8a13a'); car(38, -30.5, '#d94f7a'); car(27, -47, '#7ac74f', Math.PI); car(39, -47, '#9a6fe0', Math.PI);
  // delivery van with burger sign (NOT ambulance: orange, food label, no cross/lights)
  { const v = new THREE.Group(); v.position.set(-40, 0.5, -12); v.rotation.y = Math.PI / 2; g.add(v);
    add(box(9.5, 4.6, 4.4), orangeM, -1.4, 3.4, 0, v);
    add(box(3.4, 3.0, 4.2), creamM, 5.2, 2.6, 0, v);
    add(box(3.5, 1.4, 4.25), new THREE.MeshBasicMaterial({ color: '#2b3a4a', fog: true }), 5.2, 3.5, 0, v, { cast: false });
    for (const wx of [-4.4, 5.0]) for (const wz of [-2.25, 2.25]) {
      const wh = add(new THREE.CylinderGeometry(1.05, 1.05, 0.55, 16), toon({ color: '#1c1e24' }), wx, 1.05, wz, v); wh.rotation.x = Math.PI / 2; }
    for (const sz of [2.28, -2.28]) { const s = bigSign('توصيل 🍔', '#c1272d', 6.2); s.position.set(-1.4, 3.6, sz); if (sz < 0) s.rotation.y = Math.PI; v.add(s); } }

  // ===== interior: warm floor, counter, menu, kitchen, booths =====
  { const cv = document.createElement('canvas'); cv.width = 1536; cv.height = 1024;
    const x2 = cv.getContext('2d'); const X = v => (v + 29) / 58 * 1536, Z = v => (v + 17.5) / 35 * 1024, Wd = v => v / 58 * 1536, Hd = v => v / 35 * 1024;
    const rect = (x, z, w, d, c) => { x2.fillStyle = c; x2.fillRect(X(x - w / 2), Z(z - d / 2), Wd(w), Hd(d)); };
    rect(0, 0, 58, 35, '#e8c9a0');
    x2.strokeStyle = 'rgba(140,95,55,.4)'; x2.lineWidth = 5;
    for (let i = -28; i <= 28; i += 4) { x2.beginPath(); x2.moveTo(X(i), Math.PI); x2.lineTo(X(i), 1024); x2.stroke(); }
    for (let i = -16; i <= 16; i += 4) { x2.beginPath(); x2.moveTo(0, Z(i)); x2.lineTo(1536, Z(i)); x2.stroke(); }
    rect(0, -8, 5, 19, '#c1272d'); rect(0, -8, 3.4, 19, '#e86a13');       // entrance carpet
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 16;
    const fp = new THREE.Mesh(new THREE.PlaneGeometry(58, 35), new THREE.MeshBasicMaterial({ map: tx, fog: true }));
    fp.rotation.x = -Math.PI / 2; fp.position.set(0, 1.01, Math.PI); fp.receiveShadow = false; fp.castShadow = false; g.add(fp); }
  B(58, 2.4, 0.5, woodM, 0, 2.2, 16.8); B(58, 0.7, 0.5, orangeM, 0, 9.6, 16.8);
  for (const sx of [-28.8, 28.8]) { B(0.5, 2.4, 35, woodM, sx, 2.2, Math.PI); B(0.5, 0.7, 35, orangeM, sx, 9.6, Math.PI); }
  for (let i = 0; i < 4; i++) { B(58, 0.55, 1.1, brownM, 0, 12.2, -13 + i * 8.5);
    for (const lx of [-16, 0, 16]) B(6.5, 0.3, 2.2, litM, lx, 11.85, -13 + i * 8.5); }
  for (const cx of [-14, 14]) for (const cz of [-10, 2]) { CY(0.8, 0.9, 11, creamM, cx, 6.5, cz, 12); CY(0.95, 0.95, 1.8, orangeM, cx, 1.9, cz, 12); }
  // menu boards + counter + order screens
  const MENU = [['برغر 🍔', '25'], ['بيتزا 🍕', '40'], ['سلطة 🥗', '20'], ['حلويات 🍰', '15'], ['عصير 🥤', '12']];
  MENU.forEach(([name, price], i) => { const mx = -16 + i * 8;
    B(7.2, 4.4, 0.35, darkM, mx, 9.3, 16.55);
    SG(name, '#c1272d', 6.6, mx, 10.2, 16.25, Math.PI);
    SG(price + ' درهم', '#ffc72c', 4.6, mx, 8.1, 16.25, Math.PI); });
  B(34, 2.6, 3.0, woodM, 0, 2.3, 11.5); B(34.8, 0.45, 3.7, creamM, 0, 3.8, 11.5);
  B(34, 1.2, 0.3, orangeM, 0, 2.0, 9.92);
  burgerLogo(0, 2.1, 9.65, 0.62, 0);
  for (let i = 0; i < 5; i++) { const mx = -13.6 + i * 6.8;
    B(2.2, 1.7, 0.25, darkM, mx, 5.2, 11.9); SG('اطلب', '#e86a13', 1.9, mx, 5.2, 11.72, Math.PI);
    B(0.3, 1.1, 0.3, darkM, mx, 4.2, 11.9); }
  SG('الكاونتر 🍽️', '#c1272d', 12, 0, 12.3, 16.7, Math.PI);
  // kitchen behind counter: ovens, grill, fryer, shelves, lamps
  for (let i = 0; i < 3; i++) { B(6, 4.2, 2.4, steelM, -14 + i * 14, 3.1, 15.2); B(4.8, 2.4, 0.25, darkM, -14 + i * 14, 3.4, 13.92);
    for (let k = 0; k < 4; k++) CY(0.32, 0.32, 0.25, darkM, -15.8 + i * 14 + k * 1.2, 5.45, 14.6, 10); }
  B(10, 1.2, 3, steelM, -20, 2.2, 8); SG('شواية 🔥', '#c1272d', 5, -20, 4.2, 6.4, Math.PI);
  B(10, 1.2, 3, steelM, 20, 2.2, 8); SG('فرن البيتزا 🍕', '#c1272d', 6, 20, 4.2, 6.4, Math.PI);
  for (let i = 0; i < 6; i++) { CY(0.08, 0.08, 2.6, darkM, -17.5 + i * 7, 10.8, 2, 6);
    add(new THREE.ConeGeometry(1.25, 1.3, 12), orangeM, -17.5 + i * 7, 9.1, 2, g, { cast: false });
    add(new THREE.SphereGeometry(0.42, 10, 8), litM, -17.5 + i * 7, 8.55, 2, g, { cast: false }); }
  // dining: booths along sides + tables centre
  function booth(x, z, ry) { const bgrp = new THREE.Group(); bgrp.position.set(x, 1, z); bgrp.rotation.y = ry; g.add(bgrp);
    add(box(6.4, 0.35, 3.2), creamM, 0, 1.9, 0, bgrp, { cast: false });
    add(box(0.5, 1.9, 2.6), woodM, 0, 0.95, 0, bgrp, { cast: false });
    for (const sz of [-2.6, 2.6]) { add(box(6.4, 0.5, 1.7), redM, 0, 1.25, sz, bgrp, { cast: false });
      add(box(6.4, 2.6, 0.5), redM, 0, 2.6, sz + Math.sign(sz) * 0.85, bgrp, { cast: false }); } }
  booth(-23, -8, Math.PI / 2); booth(-23, 2, Math.PI / 2); booth(23, -8, Math.PI / 2); booth(23, 2, Math.PI / 2);
  for (const [tx, tz] of [[-13, -10], [-6.5, -5], [0, -10], [6.5, -5], [13, -10], [-10, 3], [10, 3]]) tableSet(tx, tz, false, 1.0);
  // self-order kiosks + play corner + drinks fridge
  for (const kx of [-9, 9]) { B(2.0, 5.2, 1.0, darkM, kx, 3.6, -13.5); B(1.7, 2.6, 0.2, winM, kx, 4.9, -14.05); SG('اطلب بنفسك', '#e86a13', 3.4, kx, 7.0, -14.1); }
  B(10, 0.5, 7, orangeM, 22, 1.25, 12); SG('ركن الأطفال 🎈', '#e86a13', 7, 22, 5.2, 8.2, Math.PI);
  for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(0.85, 12, 9), toon({ color: ['#e86a92', '#3a9ad8', '#f2b230', '#7ac74f', '#9a6fe0'][i] }), 19 + (i % 3) * 2.6, 2.2 + Math.floor(i / 3) * 1.5, 12 + (i % 2), g, { cast: false });
  B(4.2, 7.2, 2.2, redM, -24, 4.6, 13.5); B(3.2, 5.2, 0.25, winM, -24, 5.2, 12.32);
  SG('مشروبات 🥤', '#c1272d', 4.6, -24, 9.2, 12.3, Math.PI);
  SG('قاعة الطعام 🍽️', '#7a1f16', 13, 0, 11.0, -14.5);
  burgerLogo(-18, 8.8, 16.55, 0.8, 0); burgerLogo(18, 8.8, 16.55, 0.8, 0);
}


// ---------- ep13 v2: برج السكان (open welcoming tower, new names plaque) ----------
// Restaurant group from ep12 sits at HOSPITAL plot; hide it, tower takes plot.
const __restGroups=[...world.children].filter(o=>o.isGroup&&o.position.x===HOSPITAL.x&&o.position.z===HOSPITAL.z);
const ep13 = { fireworks: [], plaqueGlow: null, star: null };
{
  const g = new THREE.Group(); g.position.set(HOSPITAL.x, 0, HOSPITAL.z); world.add(g);
  const creamM = toon({ map: P.tex(plasterTex, 4, 3), color: '#fff3d0' });
  const tealM = toon({ color: '#12808a' }), goldM = toon({ color: '#e8b84a' });
  const darkM = toon({ color: '#2b2430' }), stoneM = texM(P.stone(4), 3, 1);
  const litM = new THREE.MeshBasicMaterial({ color: '#ffd98a', fog: true });
  const B=(w,h,d,m,x,y,z,o={})=>{const q=add(box(w,h,d),m,x,y,z,g,{cast:o.cast??false}); if(o.ry)q.rotation.y=o.ry; if(o.rz)q.rotation.z=o.rz; if(o.rx)q.rotation.x=o.rx; return q;};
  // plaza disc + approach
  const plaza2=add(new THREE.CircleGeometry(38,48), texM(P.plazaStone(23),8,8),0,0.06,-14,g,{cast:false}); plaza2.rotation.x=-Math.PI/2;
  B(14,0.18,52,texM(P.plazaStone(23),2,8),0,0.09,-34);
  // flower gardens, two wings (celebration, no empty-plot pressure)
  const plotM=toon({color:'#7ac74f'}), edgeM=toon({color:'#8a6a42'});
  const flagCols=['#e86a92','#f2b230','#3a9ad8','#e85a4a','#9a6fe0','#2ea88a'];
  let plotI=0;
  for(const sgn of [-1,1]) for(let row=0;row<6;row++) for(let col=0;col<3;col++,plotI++){
    const x=sgn*(17+col*7.5), z=-46+row*6.4;
    B(6,0.16,5,plotM,x,0.14,z);
    B(6.2,0.3,0.35,edgeM,x,0.28,z-2.5); B(6.2,0.3,0.35,edgeM,x,0.28,z+2.5);
    B(0.35,0.3,5.2,edgeM,x-3.1,0.28,z); B(0.35,0.3,5.2,edgeM,x+3.1,0.28,z);
    add(new THREE.CylinderGeometry(0.07,0.09,2.6,6),M.wood,x+2.2,1.3,z-1.8,g,{cast:false});
    B(1.15,0.7,0.08,toon({color:flagCols[plotI%6]}),x+2.85,2.25,z-1.8);
    for(let fl=0;fl<5;fl++) add(new THREE.SphereGeometry(0.32,8,6),toon({color:flagCols[(plotI+fl)%6]}),x-2+fl*1.05,0.55,z+((fl%2)?1.1:-1.1),g,{cast:false});
  }
  // tower body: tapered square shaft, tallest building in city
  B(24,1.2,24,stoneM,0,0.6,0); B(20,1.2,20,stoneM,0,1.7,0);
  const shaft=add(new THREE.CylinderGeometry(7.4,10.6,38,4,1),creamM,0,21.2,0,g);
  shaft.rotation.y=Math.PI/4;
  for(const yy of [12,22,32]){ const r=10.6-(yy-2.2)/38*3.2; const band=add(new THREE.CylinderGeometry(r+0.35,r+0.35,1.1,4,1),tealM,0,yy,0,g,{cast:false}); band.rotation.y=Math.PI/4; }
  // lit windows front face
  for(let row=0;row<6;row++){ const y=8+row*5.2, half=(10.6-(y-2.2)/38*3.2)*0.707;
    for(const wx of [-3.4,0,3.4]){ if(row===0&&wx===0) continue;
      B(1.7,2.5,0.22,goldM,wx,y,-half-0.12); B(1.35,2.15,0.26,litM,wx,y,-half-0.16); } }
  // crown balcony + spire + star + flag
  const crown=add(new THREE.CylinderGeometry(8.6,7.8,3.2,4,1),tealM,0,41.8,0,g); crown.rotation.y=Math.PI/4;
  const spire=add(new THREE.ConeGeometry(6.4,11,4),toon({color:'#c23b2e'}),0,48.8,0,g); spire.rotation.y=Math.PI/4;
  ep13.star=add(new THREE.SphereGeometry(1.35,14,10),new THREE.MeshBasicMaterial({color:'#ffd94a',fog:true}),0,55.2,0,g,{cast:false});
  add(new THREE.CylinderGeometry(0.12,0.16,6,6),darkM,0,53,0,g,{cast:false});
  B(3.6,2.0,0.14,toon({color:'#3f9a4a',side:THREE.DoubleSide}),1.9,54.6,0);
  // main sign, readable front
  const sign=bigSign('برج السكان 🏙️','#0e5a64',19); sign.position.set(0,35.5,-6.4); sign.rotation.y=Math.PI; g.add(sign);
  // door OPEN and welcoming: warm lit doorway, two leaves swung open
  B(7.4,11,0.6,goldM,0,5.5,-7.35);
  B(6.2,10,0.7,new THREE.MeshBasicMaterial({color:'#ffe9b0',fog:true}),0,5.0,-7.5);
  const arch=add(new THREE.CylinderGeometry(3.1,3.1,0.7,20,1,false,0,Math.PI),goldM,0,10,-7.55,g,{cast:false});
  arch.rotation.x=Math.PI/2; arch.rotation.z=Math.PI/2;
  const leafL=B(2.9,9.6,0.35,tealM,-4.1,4.9,-8.6); leafL.rotation.y=0.85;
  const leafR=B(2.9,9.6,0.35,tealM,4.1,4.9,-8.6); leafR.rotation.y=-0.85;
  B(9,0.7,3,stoneM,0,0.35,-8.6);
  B(5.4,0.22,4.6,toon({color:'#c23b2e'}),0,0.78,-9.6); // welcome carpet
  // celebration bunting across the tower front
  const buntCols=['#e86a92','#f2b230','#3a9ad8','#7ac74f','#e85a4a','#9a6fe0'];
  for(let i=0;i<13;i++){ const bx=-9+i*1.5, by=17.5-Math.sin(i/12*Math.PI)*1.6;
    const tri=add(new THREE.ConeGeometry(0.62,1.5,3),toon({color:buntCols[i%6],side:THREE.DoubleSide}),bx,by,-8.7,g,{cast:false});
    tri.rotation.x=Math.PI; tri.rotation.y=Math.PI; }
  // names plaque (prominent): title + blank lines for new residents, no invented names
  { const cv=document.createElement('canvas'); cv.width=768; cv.height=1024; const x2=cv.getContext('2d');
    x2.fillStyle='#fff6dc'; x2.fillRect(0,0,768,1024);
    x2.strokeStyle='#b8860b'; x2.lineWidth=22; x2.strokeRect(14,14,740,996);
    x2.fillStyle='#0e5a64'; x2.textAlign='center'; x2.font='900 64px Arial';
    x2.fillText('أسماء على لوحة البرج',384,96);
    x2.font='900 46px Arial'; x2.fillStyle='#c23b2e'; x2.fillText('✦ ذكرى جميلة ✦',384,162); x2.fillStyle='#14343c'; x2.font='900 58px Arial'; x2.fillText('zemouriatef',384,268); x2.font='900 40px Arial'; x2.fillStyle='#b8860b'; x2.fillText('#198',384,322); x2.fillStyle='#14343c'; x2.font='900 52px Arial'; x2.fillText('yassir.ait.messaad',384,420); x2.font='900 40px Arial'; x2.fillStyle='#b8860b'; x2.fillText('#222',384,474);
    x2.strokeStyle='rgba(90,70,40,.55)'; x2.lineWidth=5;
    for(let c=0;c<3;c++) for(let r2=0;r2<7;r2++){ const y=560+r2*62;
      x2.beginPath(); x2.moveTo(60+c*240,y); x2.lineTo(250+c*240,y); x2.stroke(); }
    const tx=new THREE.CanvasTexture(cv); tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=16;
    const plaque=new THREE.Mesh(new THREE.PlaneGeometry(10.5,14),new THREE.MeshBasicMaterial({map:tx,fog:true}));
    plaque.position.set(14.5,7.6,-8.2); plaque.rotation.y=Math.PI; g.add(plaque);
    B(11.3,14.8,0.5,M.wood,14.5,7.6,-7.85);
    ep13.plaqueGlow=makeGlow(HOSPITAL.x+14.5,7.6,HOSPITAL.z-10,17);
  }
  // celebration fireworks (names-plaque celebration through finale)
  const fwCols=['#ffd94a','#ff5a7a','#3affc8','#5ab8ff','#c89aff'];
  for(let b=0;b<5;b++){
    const fg=new THREE.Group();
    fg.position.set([-22,-11,0,12,23][b],[46,53,56,52,45][b],-6-(b%2)*7);
    const mat=new THREE.MeshBasicMaterial({color:fwCols[b],transparent:true,opacity:0,fog:false});
    for(let i=0;i<26;i++){ const a=i/26*Math.PI*2, r2=4.6+(i%3)*1.5;
      const spark=new THREE.Mesh(new THREE.SphereGeometry(0.34,8,6),mat);
      spark.position.set(Math.cos(a)*r2,Math.sin(a)*r2,0); spark.userData.ndSkip=true; fg.add(spark);
      const trail=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,r2,4),mat);
      trail.position.set(Math.cos(a)*r2/2,Math.sin(a)*r2/2,0); trail.rotation.z=a-Math.PI/2; trail.userData.ndSkip=true; fg.add(trail);
    }
    fg.visible=false; g.add(fg); ep13.fireworks.push({g:fg,mat,ph:b*0.9});
  }
  // lamps + trees around plaza
  for(const [lx,lz] of [[-13,-30],[13,-30],[-13,-48],[13,-48]]){
    add(new THREE.CylinderGeometry(0.16,0.2,7.5,8),darkM,lx,3.75,lz,g,{cast:false});
    add(new THREE.SphereGeometry(0.55,10,8),litM,lx,7.8,lz,g,{cast:false}); }
  for(const [tx,tz] of [[-34,-12],[34,-12],[-30,10],[30,10]]){
    add(new THREE.CylinderGeometry(0.35,0.5,4.6,8),M.trunk,tx,2.3,tz,g,{cast:false});
    const c1=add(new THREE.SphereGeometry(3.6,14,10),toon({color:'#4a9a3c'}),tx,7.4,tz,g); c1.scale.y=1.12; }
}
for(const o of world.children) if(o.isGroup&&o.position.x===HOSPITAL.x&&o.position.z===HOSPITAL.z&&!__restGroups.includes(o)) o.visible=false;
window.__ep13Update=(f)=>{ const celeb0=false; if(false){}
  const celeb=f>=1220;
  for(const fw of ep13.fireworks){
    fw.g.visible=celeb;
    if(celeb){ const pulse=0.75+0.35*Math.sin(f*0.16+fw.ph);
      fw.g.scale.setScalar(pulse); fw.mat.opacity=Math.min(1,(f-1220)/60);
      fw.g.rotation.z=f*0.004+fw.ph; }
  }
  if(ep13.plaqueGlow) ep13.plaqueGlow.material.opacity=f>=1020?0.55:0.3;
  if(ep13.star) ep13.star.scale.setScalar(1+0.12*Math.sin(f*0.12));
};


// ---------- ep14 props: house #1 sign, house #280, empty plot #281 ----------
{
  const s1=bigSign('الدار رقم 1 🏠','#0e5a64',12); s1.position.set(-36,11.5,-42); s1.rotation.y=0.72; world.add(s1);
  const g=new THREE.Group(); g.position.set(25,0,-51); g.rotation.y=Math.atan2(-25,51); world.add(g);
  const B=(w,h,d,mat,x,y,z)=>add(box(w,h,d),mat,x,y,z,g,{cast:false});
  B(6,6.4,5.7,toon({color:'#ffe9b0'}),0,3.2,0);
  const roof=add(new THREE.ConeGeometry(4.6,2.6,4),toon({color:'#c23b2e'}),0,7.7,0,g); roof.rotation.y=Math.PI/4;
  B(1.1,2.3,0.2,toon({color:'#6a5a48'}),0,1.15,2.95);
  for(const wx of [-1.8,1.8]) B(1,1.2,0.15,new THREE.MeshBasicMaterial({color:'#ffd98a',fog:true}),wx,3.6,2.92);
  const s280=bigSign('@mr.reven__001','#b8860b',11); s280.position.set(0,10.6,3.4); g.add(s280);
  const s280b=bigSign('الدار رقم 280 🏠','#0e5a64',11); s280b.position.set(0,12.6,3.4); g.add(s280b);
  const ring=add(new THREE.TorusGeometry(5.4,0.28,10,40),new THREE.MeshBasicMaterial({color:'#ffd94a',fog:true}),0,0.35,0,g,{cast:false});
  ring.rotation.x=Math.PI/2;
  makeGlow(25,5,-45,16);
  // empty plot 281 beside it
  const p=new THREE.Group(); p.position.set(34,0,-44); p.rotation.y=Math.atan2(-34,44); world.add(p);
  const PB=(w,h,d,mat,x,y,z)=>add(box(w,h,d),mat,x,y,z,p,{cast:false});
  PB(6,0.18,5.7,toon({color:'#8fd45f'}),0,0.12,0);
  const edge=toon({color:'#fff3d0'});
  PB(6.2,0.35,0.35,edge,0,0.3,2.85); PB(6.2,0.35,0.35,edge,0,0.3,-2.85);
  PB(0.35,0.35,5.9,edge,-3.1,0.3,0); PB(0.35,0.35,5.9,edge,3.1,0.3,0);
  for(let i=0;i<7;i++) add(new THREE.SphereGeometry(0.34,8,6),toon({color:['#e86a92','#f2b230','#ffffff'][i%3]}),-2.2+i*0.75,0.55,(i%2?1.4:-1.4),p,{cast:false});
  const s281=bigSign('الدار رقم 281 ؟','#2e7a3a',11); s281.position.set(0,5.6,3.2); p.add(s281);
  add(new THREE.CylinderGeometry(0.14,0.18,3.6,8),M.wood,-2.6,1.8,3.1,p,{cast:false});
  add(new THREE.CylinderGeometry(0.14,0.18,3.6,8),M.wood,2.6,1.8,3.1,p,{cast:false});
}



// ---------- life1 v8: real road network (taxi never leaves asphalt) ----------
{
  const asphalt = toon({ color: '#3d434b' });
  const walkM = toon({ color: '#d8cbb2' });
  const lineM = new THREE.MeshBasicMaterial({ color: '#f4ead2', fog: true });
  const yellowM = new THREE.MeshBasicMaterial({ color: '#ffc72c', fog: true });
  const flat = (geo, mat, x, y, z, rz = 0) => { const q = add(geo, mat, x, y, z, world, { cast: false });
    q.rotation.x = -Math.PI / 2; q.rotation.z = rz; return q; };
  // straight avenue segment with sidewalks, kerb lines and centre dashes
  const avenue = (x1, z1, x2, z2, w = 12) => {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
    const px = -Math.sin(a), pz = Math.cos(a); // perpendicular
    flat(new THREE.PlaneGeometry(len, w), asphalt, (x1+x2)/2, 0.02, (z1+z2)/2, -a);
    for (const sgn of [-1, 1]) {
      flat(new THREE.PlaneGeometry(len, 3.6), walkM, (x1+x2)/2 + px*(w/2+1.8)*sgn, 0.07, (z1+z2)/2 + pz*(w/2+1.8)*sgn, -a);
      flat(new THREE.PlaneGeometry(len, 0.45), lineM, (x1+x2)/2 + px*(w/2-0.3)*sgn, 0.05, (z1+z2)/2 + pz*(w/2-0.3)*sgn, -a);
    }
    for (let d = 7; d < len - 4; d += 11)
      flat(new THREE.PlaneGeometry(5, 0.55), lineM, x1 + Math.cos(a)*d, 0.05, z1 + Math.sin(a)*d, -a);
  };
  avenue(0, 24, 0, 114);                 // south avenue: rank/market -> restaurant driveway
  avenue(-166, 58, 2, 58);               // school avenue
  avenue(-19, -19, -47, -47, 11);        // NW houses avenue
  flat(new THREE.PlaneGeometry(17, 17), asphalt, 0, 0.025, 58); // junction
  // fountain roundabout: asphalt ring + inner/outer sidewalks + lane dashes
  flat(new THREE.RingGeometry(23, 33, 72), asphalt, 0, 0.02, 0);
  flat(new THREE.RingGeometry(19.6, 23, 72), walkM, 0, 0.07, 0);
  flat(new THREE.RingGeometry(33, 36.6, 72), walkM, 0, 0.07, 0);
  flat(new THREE.RingGeometry(32.4, 32.85, 72), lineM, 0, 0.05, 0);
  flat(new THREE.RingGeometry(23.15, 23.6, 72), lineM, 0, 0.05, 0);
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2;
    flat(new THREE.PlaneGeometry(4.2, 0.55), lineM, Math.cos(a)*28, 0.05, Math.sin(a)*28, -a + Math.PI/2); }
  // turning circles: school end + houses avenue end
  flat(new THREE.CircleGeometry(9.5, 36), asphalt, -162, 0.02, 58);
  flat(new THREE.RingGeometry(9.5, 12.6, 36), walkM, -162, 0.07, 58);
  flat(new THREE.CircleGeometry(10, 36), asphalt, -47, 0.02, -47);
  flat(new THREE.RingGeometry(10, 13.2, 36), walkM, -47, 0.07, -47);
  // zebra crossings: market crossing on south avenue + school gate crossing
  for (let i = 0; i < 6; i++) flat(new THREE.PlaneGeometry(1.5, 4.6), lineM, -5 + i*2, 0.06, 66);
  for (let i = 0; i < 6; i++) flat(new THREE.PlaneGeometry(4.6, 1.5), lineM, -148, 0.06, 53.5 + i*1.9);
  // school gate footpath (sidewalk -> gate -> facade)
  flat(new THREE.PlaneGeometry(5.5, 10), walkM, -148, 0.08, 47);
  // taxi rank bay marking (west lane) + market stop bay (east lane)
  for (const [bx, bz] of [[-3, 38], [3, 42]]) {
    flat(new THREE.PlaneGeometry(5.6, 0.6), yellowM, bx, 0.06, bz - 7);
    flat(new THREE.PlaneGeometry(5.6, 0.6), yellowM, bx, 0.06, bz + 7);
    flat(new THREE.PlaneGeometry(0.6, 14), yellowM, bx - 2.8, 0.06, bz);
    flat(new THREE.PlaneGeometry(0.6, 14), yellowM, bx + 2.8, 0.06, bz);
  }
  // stop signs on posts at every kerb stop
  const stopSign = (x, z, ry) => { add(new THREE.CylinderGeometry(0.09, 0.12, 4.6, 8), M.wood, x, 2.3, z, world);
    const sg = bigSign('موقف الطاكسي 🚕', '#0e5a64', 3.8); sg.position.set(x, 4.3, z); sg.rotation.y = ry; world.add(sg); };
  stopSign(-8.2, 29, 0); stopSign(8.2, 35, 0);
  stopSign(-141, 50.5, 0); stopSign(-36, -52, Math.PI/4); stopSign(-35, -8, Math.PI/2);
  // street lamps along avenues (on sidewalks, clear of stops)
  for (const [lx, lz] of [[-8,72],[8,84],[-8,96],[8,106],[-40,50.5],[-80,65.5],[-118,50.5],[-30,-38],[-38,-30]]) {
    add(new THREE.CylinderGeometry(0.12, 0.16, 6.2, 8), M.wood, lx, 3.1, lz, world);
    add(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff3c8', fog: true }), lx, 6.4, lz, world, { cast: false });
  }
}

// ---------- life1: yellow taxi hero ----------
const taxiG=new THREE.Group(); world.add(taxiG);
const taxiDoor=new THREE.Group(); const taxiWheels=[]; let taxiHead=null, taxiSignSpr=null;
{
  const yel=toon({color:'#ffc72c'}), yelD=toon({color:'#e8a13a'}), dark=toon({color:'#22242a'});
  const win=new THREE.MeshBasicMaterial({color:'#9fd4e8',fog:true});
  const winD=new THREE.MeshBasicMaterial({color:'#2b4a5a',fog:true});
  // car side-profile extrusion: sloped hood + trunk, not a box truck
  const prof=(pts,depth,mat)=>{ const sh=new THREE.Shape(); sh.moveTo(pts[0][0],pts[0][1]); for(const q of pts.slice(1)) sh.lineTo(q[0],q[1]); sh.closePath();
    const g=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelThickness:.18,bevelSize:.18,bevelSegments:2}); g.translate(0,0,-depth/2); return add(g,mat,0,0,0,taxiG); };
  prof([[-4.7,.7],[-4.75,1.55],[-4.1,1.95],[-2.0,2.3],[1.8,2.3],[3.7,1.95],[4.7,1.45],[4.75,.75],[3.9,.58],[-3.9,.58]],3.55,yel);
  // narrower glass cabin with sloped windshield/rear window + yellow roof + pillars
  prof([[-2.15,2.25],[-1.45,3.8],[1.15,3.8],[2.15,2.25]],2.85,win);
  prof([[-1.65,3.82],[-1.25,4.12],[1.0,4.12],[1.35,3.82]],3.25,yel);
  for(const px of [-1.55,-.15,1.25]) for(const pz of [-1.58,1.58]) add(box(.28,1.45,.14),yel,px,3.12,pz,taxiG,{cast:false});
  for(const pz of [-1.6,1.6]){ add(box(1.15,.95,.08),win,-.85,3.15,pz,taxiG,{cast:false}); add(box(1.05,.95,.08),win,.55,3.15,pz,taxiG,{cast:false}); }
  // bumpers, grille, mirrors
  add(box(.45,.55,3.7),dark,4.62,1.0,0,taxiG,{cast:false}); add(box(.45,.55,3.7),dark,-4.62,1.0,0,taxiG,{cast:false});
  add(box(.18,.7,1.7),dark,4.68,1.65,0,taxiG,{cast:false});
  for(const mz of [-2.05,2.05]){ add(box(.18,.18,.55),dark,1.85,3.0,mz*.88,taxiG,{cast:false}); add(box(.5,.65,.16),dark,1.9,3.05,mz,taxiG,{cast:false}); }
  // checker stripe low on doors
  for(let i=0;i<8;i++) for(const sz of [-1.92,1.92]) add(box(.92,.42,.08),i%2?dark:toon({color:'#ffffff'}),-3.45+i*.98,1.12,sz,taxiG,{cast:false});
  // wheel arches + big visible wheels/hubs
  for(const wx of [-3.0,3.0]) for(const wz of [-1.88,1.88]){
    const arch=add(new THREE.CylinderGeometry(1.18,1.18,.22,20),dark,wx,1.02,wz,taxiG,{cast:false}); arch.rotation.x=Math.PI/2;
    const wh=add(new THREE.CylinderGeometry(1.0,1.0,.62,22),dark,wx,1.0,wz*1.03,taxiG); wh.rotation.x=Math.PI/2; taxiWheels.push(wh);
    const hub=add(new THREE.CylinderGeometry(.48,.48,.68,14),toon({color:'#f4f6fa'}),wx,1.0,wz*1.03,taxiG,{cast:false}); hub.rotation.x=Math.PI/2; taxiWheels.push(hub);
    const cap=add(new THREE.CylinderGeometry(.18,.18,.72,10),yelD,wx,1.0,wz*1.03,taxiG,{cast:false}); cap.rotation.x=Math.PI/2;
  }
  for(const hz of [-1.25,1.25]) add(new THREE.SphereGeometry(.4,10,8),new THREE.MeshBasicMaterial({color:'#fff3c8',fog:true}),4.62,1.78,hz,taxiG,{cast:false});
  for(const hz of [-1.25,1.25]) add(box(.22,.42,.75),toon({color:'#c1272d'}),-4.62,1.78,hz,taxiG,{cast:false});
  // small lit roof taxi sign on posts (not a billboard)
  add(box(2.3,.88,1.25),new THREE.MeshBasicMaterial({color:'#fff3c8',fog:true}),-.15,4.62,0,taxiG,{cast:false});
  for(const px of [-.75,.45]) add(box(.16,.42,.16),dark,px,4.22,0,taxiG,{cast:false});
  const roof=bigSign('أجرة 🚕','#22242a',2.15); roof.position.set(-.15,4.62,.62); taxiG.add(roof);
  const roof2=bigSign('أجرة 🚕','#22242a',2.15); roof2.position.set(-.15,4.62,-.62); roof2.rotation.y=Math.PI; taxiG.add(roof2);
  for(const sz of [1.96,-1.96]){ const sd=bigSign('@obsmahdi #172','#0e5a64',4.9); sd.position.set(-.15,1.72,sz); if(sz<0)sd.rotation.y=Math.PI; taxiG.add(sd); }
  // rear passenger door on +z side, hinged at front edge
  taxiDoor.position.set(1.05,0,1.94); taxiG.add(taxiDoor);
  add(box(2.05,2.35,.16),yelD,-1.02,2.05,.05,taxiDoor,{cast:false});
  add(box(1.65,.9,.18),win,-1.02,2.82,.07,taxiDoor,{cast:false});
  add(box(.62,.16,.2),dark,-1.72,1.95,.1,taxiDoor,{cast:false});
  taxiHead=makeGlow(7,1.8,0,9); taxiHead.material.opacity=0;
}

// life1 props: wash bucket, coffee, market basket
const lifeProps={};
{
  const bucket=new THREE.Group(); bucket.position.set(-8.2,0.08,40); bucket.scale.setScalar(0.5); world.add(bucket);
  add(new THREE.CylinderGeometry(0.85,0.65,1.1,14),toon({color:'#3a9ad8'}),0,0.55,0,bucket);
  add(new THREE.CylinderGeometry(0.8,0.8,0.15,14),new THREE.MeshBasicMaterial({color:'#a8dcf5',fog:true}),0,1.12,0,bucket,{cast:false});
  const coffee=new THREE.Group(); coffee.position.set(-8.4,0.08,29); coffee.scale.setScalar(0.72); world.add(coffee);
  add(new THREE.CylinderGeometry(1.5,1.5,0.22,18),toon({color:'#fff3d0'}),0,1.65,0,coffee);
  add(new THREE.CylinderGeometry(0.18,0.3,1.65,8),M.wood,0,0.82,0,coffee);
  add(new THREE.CylinderGeometry(0.42,0.32,0.55,12),toon({color:'#c1272d'}),0.4,2.05,0,coffee,{cast:false});
  const cs=bigSign('قهوة ☕','#5a3a24',2.6); cs.position.set(0,3.1,0); cs.rotation.y=-Math.PI/4; coffee.add(cs); add(new THREE.CylinderGeometry(0.07,0.09,3.1,7),M.wood,0,1.55,-0.25,coffee,{cast:false});
  const basket=new THREE.Group(); basket.position.set(8.4,0.08,46.5); basket.scale.setScalar(0.78); world.add(basket);
  add(new THREE.CylinderGeometry(1.15,0.85,1.25,12),toon({color:'#c89a5a'}),0,0.62,0,basket);
  for(let i=0;i<6;i++) add(new THREE.SphereGeometry(0.42,9,7),toon({color:['#e86a13','#c1272d','#3f9a4a'][i%3]}),-0.6+(i%3)*0.6,1.35,(i>2?0.4:-0.4),basket,{cast:false});
  const bs=bigSign('سلة السوق 🧺','#7a4a1e',3.2); bs.position.set(0,2.9,0); bs.rotation.y=Math.PI/4; basket.add(bs); add(new THREE.CylinderGeometry(0.07,0.09,2.9,7),M.wood,0,1.45,0.25,basket,{cast:false});
  lifeProps.bucket=bucket; lifeProps.coffee=coffee; lifeProps.basket=basket;
}
window.__taxiUpdate=(f)=>{
  if(lifeProps.bucket) lifeProps.bucket.visible=f<330;
  if(lifeProps.coffee) lifeProps.coffee.visible=f<330;
  if(lifeProps.basket) lifeProps.basket.visible=f>=700&&f<900;
  const t=taxiAt(f); taxiG.scale.setScalar(0.82); taxiG.position.set(t.x,t.y,t.z); taxiG.rotation.y=-t.rot+Math.PI/2;
  taxiDoor.rotation.y=t.door?-1.15:0;
  if(t.moving) for(const w of taxiWheels) w.rotation.y=f*0.35;
  if(taxiHead){ taxiHead.position.set(t.x+Math.cos(t.rot)*7,1.8,t.z+Math.sin(t.rot)*7); taxiHead.material.opacity=f>1400?0.75:0; }
};

// life1: hide ep14 props (house280/plot281/sign1) - they are last world children before confetti; hide by position
for(const o of world.children){ if(o.position&&(Math.abs(o.position.x-25)<0.1&&Math.abs(o.position.z+51)<0.1||Math.abs(o.position.x-34)<0.1&&Math.abs(o.position.z+44)<0.1||Math.abs(o.position.x+36)<0.1&&Math.abs(o.position.z+42)<0.1)) o.visible=false; }
// ---------- ep.6 contest props: confetti over pedestal/stadium ----------
// confetti: instanced coloured bits falling over the plaza
const CONF_N = 260;
const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.24, 0.36),
  new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: true }), CONF_N);
confetti.userData.ndSkip = true; confetti.frustumCulled = false; confetti.renderOrder = 5; world.add(confetti);
const confSeeds = Array.from({ length: CONF_N }, (_, i) => {
  const r = P.rng(500 + i); return i % 2 ? { x: STADIUM.x + (r() - 0.5) * 62, z: STADIUM.z + (r() - 0.5) * 38, ph: r() * 14, sp: 0.75 + r() * 0.6, rot: r() * 6.28 }
    : { x: PEDESTAL[0] + (r() - 0.5) * 44, z: PEDESTAL[1] + (r() - 0.5) * 26, ph: r() * 14, sp: 0.75 + r() * 0.6, rot: r() * 6.28 };
});
{ const cols = ['#e86a2a', '#d94f7a', '#f2c230', '#3f9a4a', '#3a9ad8', '#9a6fe0', '#ffd94a'];
  confSeeds.forEach((c, i) => confetti.setColorAt(i, C(cols[i % cols.length])));
  confetti.instanceColor.needsUpdate = true; }

// ---------- per-frame world state ----------
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
function worldState(S, f) {
  houses3d.forEach((H, i) => {
    const a = S.houses[i], gold = S.gold[i];
    H.bodyMat.color.copy(C('#c6b696')).lerp(C(H.h.color), a).lerp(C('#eec25e'), gold);
    H.roofMat.color.copy(C('#8a7a68')).lerp(C(ROOF_COLS[H.h.roof]), a).lerp(C('#c9922e'), gold);
    H.trimMat.color.copy(C('#8a7a62')).lerp(C('#fff0d4'), a * 0.85).lerp(C('#a8761e'), gold);
    H.doorMat.color.copy(C('#6a5a48')).lerp(C(['#c23b2e', '#12808a', '#7a4fd0'][i % 3]), a).lerp(C('#8a5c14'), gold);
    H.winMat.color.copy(C('#23202c')).lerp(C('#ffd98a'), a);
    const sv = 0.22 + 0.88 * a; H.signMat.color.setScalar(sv);
    const pop = 1 + 0.08 * Math.sin(Math.min(1, a) * Math.PI) * (a > 0 && a < 1 ? 1 : 0);
    // ep14 v6: hide non-hero username signs (clutter covering houses); only @doha_6819 house #1 sign stays, enlarged
    H.signG.visible = false; // life1 no sign clutter
    H.signG.scale.setScalar(H.h.n === 1 ? 1.35 : pop);
    for (const sh of H.shutters) sh.rotation.y = -0.25 + S.shutter;
    if (H.crown) { const cs = Math.max(0.001, S.crowns[i]); H.crown.scale.setScalar(cs); H.crown.visible = S.crowns[i] > 0.02;
      H.crown.rotation.y = f * 0.012; H.crownGlow.material.opacity = 0.55 * gold; }
  });
  towerBodyMat.color.copy(C('#b0a08a')).lerp(C('#f2e2c2'), S.tower);
  towerTrimMat.color.copy(C('#7a6a54')).lerp(C('#12808a'), S.tower);
  towerRoofMat.color.copy(C('#6a7a72')).lerp(C('#12808a'), S.tower);
  clockMat.color.setScalar(0.42 + 0.63 * S.tower);
  towerWinMat.color.copy(C('#23202c')).lerp(C('#ffd98a'), S.tower);
  towerGlow.material.opacity = 0.4 * S.tower;
  towerFlag.scale.setScalar(Math.max(0.001, S.flags)); towerFlag.visible = S.flags > 0.02;
  { const pa = towerFlag.geometry.attributes.position, base = towerFlag.userData.base;
    for (let i = 0; i < pa.count; i++) { const x = base[i * 3]; pa.setZ(i, Math.sin(f * 0.22 + x * 2.6) * 0.14 * (x + 1.15) / 2.3); }
    pa.needsUpdate = true; }
  stalls3d.forEach((ST, i) => {
    const o = S.stalls[i];
    ST.awnPiv.rotation.x = lerp(1.28, 0.34, o) + Math.sin(f * 0.14 + i * 2) * 0.02 * o;
    ST.goods.scale.setScalar(Math.max(0.001, o)); ST.goods.visible = o > 0.02;
    ST.lampMat.color.copy(C('#3a3444')).lerp(C('#ffce7a'), o);
    const av = 0.45 + 0.55 * o; ST.awnMat.color.setScalar(av);
  });
  lamps3d.forEach((L, i) => { const a = S.lamps[i];
    L.bulbMat.color.copy(C('#2c2836')).lerp(C('#ffe2a0'), a);
    L.glow.material.opacity = 0.75 * a * (0.92 + 0.08 * Math.sin(f * 0.3 + i * 2.4)); });
  // fountain
  const fo = S.fountain;
  jetMat.opacity = 0.82 * fo; jets.scale.y = 0.25 + 0.75 * fo; jets.visible = fo > 0.01;
  basinWater.position.y = 0.34 + 0.3 * fo;
  fountainGlow.material.opacity = 0.34 * fo;
  dropMesh.visible = fo > 0.03;
  if (dropMesh.visible) for (let i = 0; i < 72; i++) {
    const curve = jetCurves[i % 8], t = (f * 0.021 + (i / 72) * 1.7) % 1;
    curve.getPoint(t, _v); _v.y *= jets.scale.y;
    const sc = fo * (0.55 + t * 0.8);
    _m4.compose(_v, _q, _s.set(sc, sc * 1.5, sc)); dropMesh.setMatrixAt(i, _m4);
  }
  if (dropMesh.visible) dropMesh.instanceMatrix.needsUpdate = true;
  rings.forEach((ring, i) => { const t = (f * 0.012 + i / 3) % 1;
    ring.scale.setScalar(0.5 + t * 1.9); ring.material.opacity = 0.5 * fo * (1 - t); });
  waterU.t.value = f / 30;
  // bunting + palms
  for (const sm of buntStrings) sm.opacity = S.flags;
  for (const bf of buntFlags) { bf.m.scale.setScalar(Math.max(0.001, S.flags)); bf.m.visible = S.flags > 0.02;
    bf.m.rotation.x = Math.sin(f * 0.16 + bf.ph) * 0.38 * S.flags; bf.m.rotation.y = Math.sin(f * 0.11 + bf.ph * 1.3) * 0.5; }
  for (const P3 of palms3d) { P3.fronds.scale.setScalar(0.5 + 0.55 * S.palms);
    P3.frondMat.color.copy(C('#9a8a5c')).lerp(C('#3f9a4a'), S.palms);
    P3.fronds.rotation.y = Math.sin(f * 0.03) * 0.05; }
  // ep4: saplings grow, stands + mall rise little by little, cranes swing
  saplings.forEach((sp, i) => { const g = Math.max(0.55, S.trees * sp.s * (0.7 + 0.3 * Math.sin(i))); sp.g.scale.setScalar(g); });
  standSegs.forEach(({ seg }) => { seg.scale.y = S.stadBuild; }); // finished stands, full height
  mall.scale.y = 0.55 + 0.45 * S.mallBuild;
  crane1.jib.rotation.y = Math.sin(f * 0.008) * 0.7;
  crane2.jib.rotation.y = Math.sin(f * 0.006 + 2) * 0.7;
  crane1.load.position.y = -9.6 + Math.sin(f * 0.02) * 1.6;
  crane2.load.position.y = -9.6 + Math.cos(f * 0.017) * 1.6;
  for (const cr of [crane1, crane2]) { // cable stays attached jib -> hook as load rises/falls
    const len = 9 - (cr.load.position.y + 9.6);
    cr.cable.scale.y = len / 9; cr.cable.position.y = -len / 2; }

  // ep.6 contest: confetti rain over the pedestal (pedestal stays EMPTY)
  { const cer = S.contest;
    confetti.visible = cer.confetti > 0.02;
    if (confetti.visible) for (let i = 0; i < CONF_N; i++) { const c = confSeeds[i];
      const yy = 15 - ((f * 0.085 * c.sp + c.ph) % 15.5);
      _m4.compose(_v.set(c.x + Math.sin(f * 0.06 + c.rot) * 0.8, yy, c.z),
        _q.setFromEuler(new THREE.Euler(f * 0.11 * c.sp + c.rot, c.rot, f * 0.07 + c.rot)),
        _s.setScalar(cer.confetti));
      confetti.setMatrixAt(i, _m4); }
    if (confetti.visible) confetti.instanceMatrix.needsUpdate = true;
  }
  // ep8: hide match props, crowd bounce, car light flash, school flag wave
  {
    ballG.visible = false;
    for (const fg of flagGs) fg.visible = false;
    trophyG.visible = false;
    for (const o of fgSigns) o.visible = false;
    stadSign.visible = true;
    const amp = 0.05 + 0.2 * S.contest.excitement;
    for (const cp of crowdParts) cp.m.position.y = cp.y0 + Math.abs(Math.sin(f * 0.34 + cp.ph)) * amp;
    const ph = Math.floor(f / 9) % 2;
    if (ep8dyn.carLights.length === 2) {
      ep8dyn.carLights[0].color.set(ph ? '#ff3b30' : '#7a1712');
      ep8dyn.carLights[1].color.set(ph ? '#173a7a' : '#2e7bff');
    }
    if (ep8dyn.patrolCar) { // patrol car drives the HQ road during police phase
      const car = ep8dyn.patrolCar;
      if (true) { car.position.set(-30, 0, 38); car.rotation.y = 0; }
      else if (f < LIFE_A) { const u = (f - POLICE_A) / (LIFE_A - POLICE_A);
        car.position.set(-30 + 60 * u, 0, 38); car.rotation.y = 0; }
      else { car.position.set(30, 0, 38); car.rotation.y = 0; }
    }
    if (ep8dyn.schoolFlag) {
      const pa = ep8dyn.schoolFlag.geometry.attributes.position, base = ep8dyn.schoolFlag.userData.base;
      for (let i = 0; i < pa.count; i++) { const x = base[i * 3]; pa.setZ(i, Math.sin(f * 0.22 + x * 1.8) * 0.22 * (x + 2.2) / 4.4); }
      pa.needsUpdate = true;
    }
  }
  // tumbleweed
  if (S.tumble) { tumble.visible = true;
    tumble.position.set(S.tumble.x, 0.52 + Math.abs(Math.sin(f * 0.16)) * 0.24, S.tumble.z); tumble.scale.setScalar(1.18);
    tumble.rotation.z = -S.tumble.rot; tumble.rotation.x = Math.sin(f * 0.05) * 0.4;
  } else tumble.visible = false;
  for (const c of clouds) c.position.x = c.userData.x0 + Math.sin(f * 0.0016 + c.userData.x0) * 14;
  for (const gl of glows) gl.quaternion.copy(camera.quaternion);
}

// ---------- ep.7 linesmen flags, trophy, player name sprites ----------
const flagGs = [0, 1].map(() => {
  const g = new THREE.Group(); world.add(g);
  add(new THREE.CylinderGeometry(0.045, 0.045, 1.9, 6), toon({ color: '#f4ead2' }), 0, 1.55, 0, g, { cast: false });
  const fc = document.createElement('canvas'); fc.width = fc.height = 96; const fg2 = fc.getContext('2d');
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { fg2.fillStyle = (x + y) % 2 ? '#f2c230' : '#c23b2e'; fg2.fillRect(x * 24, y * 24, 24, 24); }
  const flag = add(new THREE.PlaneGeometry(1.05, 0.8), new THREE.MeshBasicMaterial({ map: P.tex(fc), side: THREE.DoubleSide, fog: true }), 0.55, 2.15, 0, g, { cast: false });
  flag.userData.ndSkip = true; return g;
});
const trophyG = new THREE.Group(); trophyG.position.set(PEDESTAL[0] + 2.35, 4.15, PEDESTAL[1] + 0.9); world.add(trophyG);
{ const gold = toon({ color: '#e8b84a' }), goldD = toon({ color: '#c9922e' });
  add(new THREE.CylinderGeometry(0.85, 0.45, 1.15, 18), gold, 0, 1.15, 0, trophyG);
  add(new THREE.TorusGeometry(0.85, 0.09, 8, 22), goldD, 0, 1.72, 0, trophyG).rotation.x = Math.PI / 2;
  for (const sx of [-1, 1]) { const h = add(new THREE.TorusGeometry(0.42, 0.09, 8, 16, Math.PI), gold, sx * 0.88, 1.25, 0, trophyG);
    h.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2; }
  add(new THREE.CylinderGeometry(0.16, 0.22, 0.55, 10), goldD, 0, 0.35, 0, trophyG);
  add(box(0.95, 0.22, 0.95), goldD, 0, 0.1, 0, trophyG); }
// small clear name pill above every player's (and referee's) head
function nameSprite(name, bg, k = 1) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 176; const g = c.getContext('2d');
  g.fillStyle = bg; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 10;
  g.beginPath(); g.roundRect(10, 16, 748, 144, 72); g.fill(); g.stroke();
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines=name.split('\n');
  let size = lines.length>1?70:112; g.font = `900 ${size}px Arial, sans-serif`;
  while (Math.max(...lines.map(l=>g.measureText(l).width)) > 716 && size > 34) { size -= 4; g.font = `900 ${size}px Arial, sans-serif`; }
  g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 7; g.shadowOffsetY = 4;
  lines.forEach((l,i)=>g.fillText(l,384, lines.length>1?52+i*72:94));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: true, fog: false }));
  const w = Math.min(7.4, Math.max(4.8, 3.2 + name.length * 0.27)) * k;
  sp.scale.set(w, w * 176 / 768, 1); sp.renderOrder = 8; sp.userData.ndSkip = true; scene.add(sp); return sp;
}
const teacherSprites = TEACHERS.map((n) => nameSprite(n, 'rgba(14,110,120,.9)', 0.72));
const STAFF_NAMES=[]; // ep13: no name pills
const staffSprites=STAFF_NAMES.map((n,i)=>{ const sp=nameSprite(n, i<7?'rgba(20,70,160,.97)':i===7?'rgba(20,60,140,.97)':i===16?'rgba(10,110,80,.97)':'rgba(10,90,100,.97)', 1); const w=Math.min(6.0,Math.max(4.6,3.6+n.length*0.24)); sp.scale.set(w,w*176/768,1); sp.material.depthTest=false; sp.renderOrder=20; sp.userData.baseW=w; return sp; });
const officerSprites = OFFICERS.map((n) => nameSprite(n, 'rgba(20,44,110,.9)', 0.78));

// ---------- cards ----------
const CW = 900, CH = 1500, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor(scale = 1) {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 16;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 8 }); // v2 MSAA
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, {});
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<8;i++){ float a = float(i)*.785398; float k = 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;            // character cards: never outlined by the world ink
      if (card) ds = 1e4;                        // sky
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));                           // depth jump, near side only
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9); // crease
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<18;i++){ float fi = float(i); float r = sqrt((fi+.5)/18.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
// final copy with sRGB handled by the renderer output (we render to screen with linear->sRGB in the shader chunk)
dofScene.children[0].material.toneMapped = false;

// ---------- ep.7 broadcast HUD (scorebug/clock, lineup cards, goal banner, new-resident list) ----------
const hudCanvas = document.createElement('canvas'); hudCanvas.width = W; hudCanvas.height = H;
const hudG = hudCanvas.getContext('2d');
const hudTex = new THREE.CanvasTexture(hudCanvas); hudTex.colorSpace = THREE.SRGBColorSpace;
const hudScene = fs(new THREE.MeshBasicMaterial({ map: hudTex, transparent: true, depthTest: false, depthWrite: false }));
hudScene.children[0].material.toneMapped = false;
let hudKey = '';
function rr(g, x, y, w, h, r, fill, stroke) { g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 4; g.stroke(); } }
function txt(g, t, x, y, size, col = '#fff', align = 'center', weight = 900) {
  g.font = `${weight} ${size}px Arial, sans-serif`; g.textAlign = align; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 8; g.shadowOffsetY = 3; g.fillStyle = col; g.fillText(t, x, y);
  g.shadowBlur = 0; g.shadowOffsetY = 0; }
function drawHUD(f) {
  const phase = f<140?1 : f<320?2 : f<620?3 : f<920?4 : f<1240?5 : f<1560?6 : 7;
  hudScene.visible = true;
  const key = phase+'';
  if (key === hudKey) return; hudKey = key;
  const g = hudG; g.clearRect(0, 0, W, H);
  if (phase===1){ rr(g,60,96,960,220,44,'rgba(10,50,60,.94)','#ffd94a');
    txt(g,'ليس له دار في مدينتنا 🚕',540,168,62,'#ffd94a');
    txt(g,'لكن المدينة كلها داره',540,250,58,'#ffffff'); }
  if (phase===2){ rr(g,90,110,900,190,44,'rgba(10,50,60,.92)','#ffd94a'); txt(g,'قبل طلوع الشمس ☀️',540,175,62,'#ffd94a'); txt(g,'يغسل سيارته ويشرب قهوته ☕',540,248,52,'#ffffff'); }
  if (phase===3){ rr(g,90,110,900,190,44,'rgba(10,50,60,.92)','#3affc8');
    txt(g,'أول راكب: طفل إلى المدرسة 🏫',540,175,58,'#a8ffe8');
    txt(g,'ضحك معه حتى نسي خوفه',540,248,54,'#ffffff'); }
  if (phase===4){ rr(g,90,110,900,190,44,'rgba(10,50,60,.92)','#3affc8');
    txt(g,'من السوق مع سلة كبيرة 🧺',540,175,58,'#a8ffe8');
    txt(g,'ساعدها وحمل عنها السلة',540,248,54,'#ffffff'); }
  if (phase===5){ rr(g,90,110,900,190,44,'rgba(10,50,60,.92)','#ffd94a');
    txt(g,'وقت الغداء في المطعم 🍽️',540,175,60,'#ffd94a');
    txt(g,'صديق الجميع',540,248,56,'#ffffff'); }
  if (phase===6){ rr(g,70,104,940,210,44,'rgba(20,30,70,.90)','#ffd94a');
    txt(g,'وفي المساء يعيدهم إلى ديارهم',540,175,56,'#ffd94a');
    txt(g,'ويبقى آخر من ينام 🌙',540,252,56,'#ffffff'); }
  if (phase===7){ rr(g,70,1380,940,340,44,'rgba(10,50,60,.94)','#3affc8');
    txt(g,'تريد أن نحكي قصة يومك؟',540,1465,60,'#a8ffe8');
    txt(g,'تابعنا واكتب اسمك ✍️',540,1555,60,'#ffffff');
    txt(g,'مرحباً بك في مدينة السكان ❤️',540,1640,52,'#ffd94a'); }
  hudTex.needsUpdate = true;
}
const tmpV = new THREE.Vector3();
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
  waterU.deep.value.set(L.waterDeep); waterU.shal.value.set(L.waterShal); waterU.glint.value.set(L.glint);
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false && a.y < DECK + 0.5) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? DECK) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
  });
}

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh && !o.isSprite) return; // ep.7: sprites too, else ink blackens their white text
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};


// ep3: NO name panel/card overlay — usernames live only on the house signs.

window.renderFrame = (f0) => { const f = Math.round(f0*1800/2278); // ep14 provisional, internal 1800
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); worldState(W_, f); if(window.__taxiUpdate) window.__taxiUpdate(f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  { const acts=actorsAt(f,T); drawActors([...acts, ...fxAt(f, T)], camera);
    staffSprites.forEach((sp,i)=>{ const a=acts.filter(a=>a.name&&a.name.startsWith('staff:'))[i];
      const row=Math.floor(i/4), col=i%4;
      // v9: ONE name row dwells at a time in frontal formation (700-1020),
      // 3-level stagger, row-depth scale compensation, outer pills nudged
      // inward — large, no overlap, no crop. Off during crossing/exam.
      // readable presentation: front 4 split 2+2 (camera pan/dwell),
      // then back 3; only focused pills show, OFF before door opens
      const win=i<2?[1220,1440]:i<4?[1400,1620]:[1580,1760];
      const fade=(t0,t1)=>{const u=Math.max(0,Math.min(1,(f-t0)/(t1-t0)));return u*u*(3-2*u);};
      sp.visible=f>=win[0]&&f<win[1];
      sp.material.opacity=fade(win[0],win[0]+40)*(1-fade(win[1]-40,win[1]));
      if(a){ const w=3.4; // ~380-420px at pair cameras, spacing 2.7 + stagger = no overlap/crop
        sp.scale.set(w,w*176/768,1);
        sp.position.set(a.x-Math.sign(a.x)*0.1,5.35+row*0.55+(col%2)*0.95,a.z); } }); // above 2.2-scale heads
    const du=Math.max(0,Math.min(1,(f-1760)/90)), ds=du*du*(3-2*du);
    if(window.__doorL){ window.__doorL.position.x=-1.8-ds*3.6; window.__doorR.position.x=1.8+ds*3.6;
      window.__doorGlow.material.opacity=0.14*ds*(f<2150?1:Math.max(0,1-(f-2150)/200)); } }
  { // real volunteer name sprites above heads, placed BEFORE the colour pass
    teacherSprites.forEach((sp, i) => { const p = teacherPos(i);
      sp.visible = false && f >= CLASS_A - 15 && f < TRAVEL_A + 15; sp.position.set(p[0], 5.45, p[2]); });
    officerSprites.forEach((sp, i) => { const p = officerPos(f, i);
      sp.visible = false && f >= POLICE_A - 20 && f < LIFE_A + 15; sp.position.set(p[0], 4.45, p[2]); }); }
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  // pass A: colour
  renderer.shadowMap.needsUpdate = true; // every frame: no shadow stepping flicker
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // pass B: normal + depth
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = false;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  // ink + grade
  const D = dofAt(f);
  inkU.px.value = 1.5; // v2 thinner ink at native res inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  // lens
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  // ep.7 broadcast HUD composite (sprites were placed before pass A)
  { drawHUD(f);
    renderer.autoClear = false; renderer.render(hudScene, fsCam); renderer.autoClear = true; }
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
