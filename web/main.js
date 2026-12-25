import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt, CITY, PLAZA, STADIUM, MALL, SCHOOL, POLICE, HOSPITAL, TREES, TEACHERS, OFFICERS, teacherPos, officerPos, EXPAND_A, SCHOOL_A, CLASS_A, TRAVEL_A, POLICE_A, LIFE_A, HOUSES_A, FIN_A } from './story.js';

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
// side alleys to the arc
for (const s of [-1, 1]) { const al = add(new THREE.PlaneGeometry(16, 3.4), streetMat, s * 8.5, -0.1, -6.5, world, { cast: false }); al.rotation.x = -Math.PI / 2; al.rotation.z = s * 0.5; }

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
// radial paths fountain -> rings
for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.24;
  const path = add(new THREE.PlaneGeometry(3, 62), texM(P.plazaStone(23), 1, 10), Math.cos(a) * 31, -0.16, Math.sin(a) * 92, world, { cast: false });
  path.rotation.x = -Math.PI / 2; path.rotation.z = -a + Math.PI / 2; }
// v3: no wedges — whole ground is green, sectors are a closed fan
// Saad fix: own wide roads from plaza to FAR stadium (SW) and FAR mall (SE)
for (const [tx, tz] of [[STADIUM.x, STADIUM.z + 40], [MALL.x, MALL.z - 16], [SCHOOL.x, SCHOOL.z + 22], [POLICE.x, POLICE.z + 22], [HOSPITAL.x, HOSPITAL.z - 22]]) {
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
      label(h.role === 'police' ? 'شرطي 👮' : 'رئيس الأمن 🛡️', '#24365e');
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
  const g = new THREE.Group(); g.position.set(st.x, 0, st.z); g.rotation.y = st.rot; world.add(g);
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
{ const r = P.rng(97); // dead trees (stay dead: desert)
  for (const [x, z] of [[-11, 8], [11.5, 5], [-13, -13], [13, -14], [8, 14]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
    add(new THREE.CylinderGeometry(0.14, 0.3, 2.6, 7), toon({ color: '#6a5a48' }), 0, 1.3, 0, g).rotation.z = (r() - 0.5) * 0.24;
    for (let k = 0; k < 5; k++) { const br = add(new THREE.CylinderGeometry(0.035, 0.09, 1.7, 6), toon({ color: '#6a5a48' }), 0, 2.9, 0, g);
      br.rotation.set((r() - 0.5) * 1.7, r() * 3, 0.7 + r() * 0.8); br.position.y = 2.5 + r() * 0.7; }
  }
}

// ---------- bunting across the street / plaza ----------
const buntFlags = [], buntStrings = [];
{
  const anchors = [[[-6.4, 3.3, -9.0], [6.4, 3.3, -9.0]],
    [[-7.6, 2.9, 3.6], [-6.4, 3.3, 9.0]], [[7.6, 2.9, 3.6], [6.4, 3.3, 9.0]],
    [[-9.5, 3.3, 2.0], [9.5, 3.3, 2.0]]];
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
roadSign('المدرسة 🏫', '#12808a', SCHOOL.x + 34, SCHOOL.z + 30, 0.5);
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
  add(box(48, 0.3, 0.3), trimM, 0, 2.05, 25, g, { cast: false });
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


// ---------- ep9: BIG PROFESSIONAL HOSPITAL (south, far, own road) ----------
// Saad redesign: multi-storey facade, ER قسم المستعجلات + ambulance bay,
// glass entrance, reception, proper waiting chairs, corridor room doors,
// ER beds w/ curtains+monitors+IV, child room, perimeter fence+gate,
// parking, ambulances, markings, trees/lamps. Open dollhouse front (glass
// curtain + open sliding doors) so interior reads on camera.
roadTrees(HOSPITAL.x + 34, HOSPITAL.z - 46);
{ const g = new THREE.Group(); g.position.set(HOSPITAL.x, 0, HOSPITAL.z); world.add(g);
  const wallM = toon({ map: P.tex(plasterTex, 5, 2.2), color: '#f4f8f7' });
  const wallInM = toon({ map: P.tex(plasterTex, 5, 1.6), color: '#eef6f4' });
  const tealM = toon({ color: '#0f7a86' }), tealD = toon({ color: '#0a5a66' });
  const redM = toon({ color: '#d7263d' }), whiteM = toon({ color: '#f8fafc' });
  const steelM = toon({ color: '#8a9aa8' }), darkM = toon({ color: '#2e3a46' });
  const glassM = new THREE.MeshBasicMaterial({ color: '#bfe6f5', transparent: true, opacity: 0.02, fog: true, depthWrite: false });
  const litM = new THREE.MeshBasicMaterial({ color: '#ffe9b0', fog: true });
  const winM = new THREE.MeshBasicMaterial({ color: '#9fd4ec', fog: true });
  const B = (w, h, d, m, x, y, z, o = {}) => { const q = add(box(w, h, d), m, x, y, z, g, { cast: o.cast ?? false }); if (o.ry) q.rotation.y = o.ry; if (o.rz) q.rotation.z = o.rz; if (o.rx) q.rotation.x = o.rx; if (o.noink) q.userData.ndSkip = true; return q; };
  const SG = (txt, bg, w, x, y, z, ry = Math.PI) => { const s = bigSign(txt, bg, w); s.position.set(x, y, z); s.rotation.y = ry; g.add(s); return s; };
  const cross = (x, y, z, s = 1, ry = 0) => { const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.y = ry; g.add(c);
    add(box(1.3 * s, 3.9 * s, 0.35), redM, 0, 0, 0, c, { cast: false });
    add(box(3.9 * s, 1.3 * s, 0.35), redM, 0, 0, 0, c, { cast: false }); return c; };

  // ===== grounds: SINGLE painted surface (anti-flicker: no overlapping
  // planes, no shadow receive, basic material = constant brightness) =====
  { const cv=document.createElement('canvas'); cv.width=2048; cv.height=896;
    const x2=cv.getContext('2d'); const X=v=>(v+48)/96*2048, Z=v=>(v+59)/42*896, Wd=v=>v/96*2048, Hd=v=>v/42*896;
    const rect=(x,z,w,d,c)=>{x2.fillStyle=c;x2.fillRect(X(x-w/2),Z(z-d/2),Wd(w),Hd(d));};
    rect(0,-38,96,42,'#aeb8c0');                       // forecourt pave
    x2.strokeStyle='rgba(90,105,115,.35)'; x2.lineWidth=2;
    for(let i=-48;i<=48;i+=6){x2.beginPath();x2.moveTo(X(i),0);x2.lineTo(X(i),896);x2.stroke();}
    for(let i=-59;i<=-17;i+=6){x2.beginPath();x2.moveTo(0,Z(i));x2.lineTo(2048,Z(i));x2.stroke();}
    rect(0,-18.6,96,3,'#0a5a66');                     // apron stripe
    rect(0,-38,15,40,'#454c54');                      // driveway
    rect(-19,-36,13,34,'#55444a');                    // ER lane
    rect(31,-38,30,30,'#505862');                     // parking
    for(let i=0;i<6;i++) rect(0,-24-i*6,0.55,3.2,'#f8fafc');
    for(let i=0;i<5;i++) rect(-19,-26-i*6,0.55,3.2,'#d7263d');
    for(let i=0;i<7;i++) rect(-6.3+i*2.1,-27,1.6,5.5,'#f8fafc');
    for(let i=0;i<6;i++){rect(18.5+i*5,-30,0.4,11,'#f8fafc');rect(18.5+i*5,-47,0.4,11,'#f8fafc');}
    rect(31,-38.5,30,0.5,'#f8fafc');
    rect(-18.5,-27.6,14,0.7,'#d7263d');rect(-25.5,-23.2,0.7,9,'#d7263d');rect(-11.5,-23.2,0.7,9,'#d7263d');
    const tx=new THREE.CanvasTexture(cv); tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=16;
    const gp=new THREE.Mesh(new THREE.PlaneGeometry(96,42),new THREE.MeshBasicMaterial({map:tx,fog:true}));
    gp.rotation.x=-Math.PI/2; gp.position.set(0,0.5,-38); gp.receiveShadow=false; gp.castShadow=false; g.add(gp); }
  SG('مواقف السيارات 🅿️', '#34495e', 10, 31, 5.2, -52.5);
  for (const px of [17, 45]) B(0.35, 5.2, 0.35, steelM, px, 2.6, -52.5);
  // wheelchair ramp + rails at main entrance
  const ramp = B(7, 0.35, 9, toon({ color: '#cfd8de' }), 10.5, 0.55, -23); ramp.rotation.x = 0.11;
  for (const sx of [7.2, 13.8]) { const rl = B(0.18, 0.18, 9, steelM, sx, 1.7, -23); rl.rotation.x = 0.11;
    for (const rz of [-26.5, -23, -19.5]) B(0.16, 1.5, 0.16, steelM, sx, 1.1, rz); }
  SG('♿', '#1e6ab8', 2.6, 10.5, 3.4, -27.5);

  // ===== perimeter fence (كرياج) + gate =====
  const fenceM = toon({ color: '#2e4a52' });
  function fenceRun(x1, z1, x2, z2) {
    const len = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(z2 - z1, x2 - x1);
    const fg = new THREE.Group(); fg.position.set(x1, 0, z1); fg.rotation.y = -a; g.add(fg);
    add(box(len, 0.28, 0.28), fenceM, len / 2, 3.35, 0, fg, { cast: false });
    add(box(len, 0.22, 0.22), fenceM, len / 2, 1.8, 0, fg, { cast: false });
    add(box(len, 0.5, 0.55), toon({ color: '#9aa3ad' }), len / 2, 0.25, 0, fg, { cast: false }); // low stone base
    for (let d = 0; d <= len; d += 2.4) add(box(0.17, 3.4, 0.17), fenceM, d, 1.95, 0, fg, { cast: false });
    for (let d = 0; d <= len; d += 12) { add(box(0.85, 4.1, 0.85), toon({ color: '#c8d2d8' }), d, 2.05, 0, fg);
      add(new THREE.SphereGeometry(0.55, 10, 8), tealM, d, 4.45, 0, fg, { cast: false }); }
  }
  fenceRun(-47, -54, -9, -54); fenceRun(9, -54, 47, -54);              // front, gate gap centre
  fenceRun(-47, -54, -47, 20); fenceRun(47, -54, 47, 20);              // sides
  fenceRun(-47, 20, 47, 20);                                           // back
  // gate: stone pillars + arch sign + open iron gates
  for (const sx of [-9.5, 9.5]) { B(2.2, 7.6, 2.2, toon({ map: P.tex(plasterTex, 1, 2), color: '#e8f0ee' }), sx, 3.8, -54);
    B(2.7, 0.7, 2.7, tealM, sx, 7.9, -54); cross(sx, 6.2, -55.3, 0.55); }
  B(21.5, 1.1, 1.4, tealD, 0, 8.6, -54);
  SG('مستشفى مدينة السكان 🏥', '#0a5a66', 17, 0, 10.6, -54.6);
  for (const sgn of [-1, 1]) { const gate = new THREE.Group(); gate.position.set(sgn * 8.4, 0, -54);
    gate.rotation.y = sgn * -0.85; g.add(gate);                          // swung open inward
    add(box(8.2, 0.3, 0.3), fenceM, -sgn * 4.1, 3.6, 0, gate, { cast: false });
    add(box(8.2, 0.24, 0.24), fenceM, -sgn * 4.1, 1.1, 0, gate, { cast: false });
    for (let i = 0; i < 7; i++) add(box(0.17, 3.7, 0.17), fenceM, -sgn * (0.7 + i * 1.15), 2.0, 0, gate, { cast: false });
    add(box(0.65, 1.95, 0.2), redM, -sgn * 4.1, 2.4, -0.3, gate, { cast: false });
    add(box(1.95, 0.65, 0.2), redM, -sgn * 4.1, 2.4, -0.3, gate, { cast: false }); }
  // guard booth by gate
  B(4.6, 4.4, 4.6, wallM, 14.5, 2.2, -50); B(5.4, 0.5, 5.4, tealM, 14.5, 4.65, -50);
  B(3.6, 1.8, 0.25, winM, 14.5, 2.9, -52.35); B(0.25, 1.8, 3.6, winM, 12.15, 2.9, -50);
  SG('الأمن', '#34495e', 3.4, 14.5, 5.6, -52.6);

  // ===== main building shell: 3 storeys =====
  B(56, 1.0, 38, toon({ color: '#8a949e' }), 0, 0.5, 0);               // plinth
  B(54, 26, 1.4, wallM, 0, 13, 17.6);                                  // back wall
  B(1.4, 26, 37, wallM, -26.6, 13, 0); B(1.4, 26, 37, wallM, 26.6, 13, 0); // side walls
  B(17, 26, 1.4, wallM, -18.5, 13, -17.6); B(17, 26, 1.4, wallM, 18.5, 13, -17.6); // facade wings
  B(20, 9.5, 1.4, wallM, 0, 21.25, -17.6);                             // centre upper floors
  for (const fy of [8.7, 17.2, 25.7]) { B(54.6, 0.85, 1.8, tealM, 0, fy, -17.6); B(54.6, 0.85, 1.8, tealM, 0, fy, 17.6);
    B(1.8, 0.85, 38.4, tealM, -26.6, fy, 0); B(1.8, 0.85, 38.4, tealM, 26.6, fy, 0); }  // floor bands (perimeter)
  B(55.4, 1.3, 39.2, tealD, 0, 26.6, 0);                               // parapet
  B(52, 0.5, 36, toon({ color: '#7a8894' }), 0, 26.15, 0);             // flat roof
  // rooftop: HVAC units, water tank, helipad
  for (const [hx, hz] of [[-18, 8], [-10, -6], [4, 10]]) { B(6, 2.6, 5, steelM, hx, 27.7, hz);
    B(4.6, 0.35, 3.6, darkM, hx, 29.15, hz); }
  const tank = add(new THREE.CylinderGeometry(3.2, 3.2, 5.5, 16), tealM, -21, 29.2, -10, g);
  add(new THREE.ConeGeometry(3.7, 2.0, 16), tealD, -21, 33, -10, g);
  const heli = add(new THREE.CylinderGeometry(8.5, 8.5, 0.4, 28), darkM, 15, 26.6, 2, g);
  const heliRing = add(new THREE.RingGeometry(7.3, 8.1, 28), new THREE.MeshBasicMaterial({ color: '#ffd94a', fog: true, side: THREE.DoubleSide }), 15, 26.85, 2, g, { cast: false });
  heliRing.rotation.x = -Math.PI / 2;
  B(0.9, 0.25, 5.4, whiteM, 13.4, 26.9, 2); B(0.9, 0.25, 5.4, whiteM, 16.6, 26.9, 2); B(3.2, 0.25, 0.9, whiteM, 15, 26.9, 2);
  // sign band + cross tower
  B(30, 4.6, 1.0, tealD, 0, 23.6, -18.6);
  SG('مستشفى مدينة السكان', '#0a5a66', 24, 0, 23.6, -19.25);
  B(5.4, 7.5, 1.6, whiteM, 0, 29.5, -17.8); cross(0, 30.2, -18.85, 1.25);
  SG('HOSPITAL', '#0a5a66', 6.5, 0, 26.6, -18.85);

  // facade windows: framed, mullioned, some lit (wings 3 floors + centre upper)
  function facadeWin(x, y, lit) {
    B(3.5, 4.3, 0.35, whiteM, x, y, -18.42);
    B(3.05, 3.85, 0.4, lit ? litM : winM, x, y, -18.45);
    B(0.22, 3.85, 0.45, whiteM, x, y, -18.48); B(3.05, 0.22, 0.45, whiteM, x, y, -18.48);
    B(3.9, 0.4, 0.7, tealM, x, y - 2.35, -18.5);
  }
  for (const wx of [-23.5, -18.5, -13.5, 13.5, 18.5, 23.5])
    [13.2, 21.4].forEach((wy, fi) => facadeWin(wx, wy, (wx + fi) % 3 === 0));
  for (const wx of [-6.5, 0, 6.5]) facadeWin(wx, 19.6, wx === 0);
  for (const wx of [13.5, 18.5, 23.5]) facadeWin(wx, 4.9, wx === 18.5);   // east ground (waiting)
  // side-wall windows
  for (const sx of [-27.4, 27.4]) for (const wz of [-10, 0, 10]) for (const wy of [13.2, 21.4]) {
    B(0.35, 4.0, 3.2, whiteM, sx, wy, wz); B(0.4, 3.6, 2.8, (wz + wy) % 2 ? winM : litM, sx, wy, wz); }

  // ===== ER entrance (west ground): red canopy + sign + glass doors =====
  B(15.5, 0.7, 9.5, redM, -18.5, 8.1, -22.2);
  B(15.5, 1.5, 0.6, whiteM, -18.5, 7.2, -26.8);
  SG('قسم المستعجلات 🚑', '#b81f34', 13.5, -18.5, 9.9, -26.9);
  cross(-25.2, 9.9, -27.0, 0.8);
  for (const cx of [-25.5, -11.5]) add(new THREE.CylinderGeometry(0.42, 0.42, 7.8, 10), steelM, cx, 3.9, -26.2, g);
  for (let i = 0; i < 4; i++) B(1.5, 0.3, 1.5, litM, -24 + i * 3.7, 7.65, -22.2);  // canopy lights
  // ER glass doors (open) + sidelights
  for (const dx of [-22.6, -14.4]) { const p = B(3.6, 6.8, 0.22, glassM, dx, 3.9, -18.35, { noink: true }); B(3.8, 0.4, 0.4, steelM, dx, 7.45, -18.35); B(3.8, 0.4, 0.4, steelM, dx, 0.55, -18.35); }
  B(4.4, 6.8, 0.3, darkM, -18.5, 3.9, -18.2);                          // dark open ER doorway
  SG('مستعجلات 24/24', '#b81f34', 7.5, -18.5, 6.9, -18.6);
  // ambulance bay marking under canopy

  // ===== main entrance (centre): glass curtain, canopy, open sliding doors =====
  B(21, 0.7, 8.5, tealM, 0, 8.5, -21.8);
  B(21, 1.3, 0.6, tealD, 0, 7.7, -25.9);
  SG('المدخل الرئيسي', '#0a5a66', 11, 0, 9.9, -26.0);
  for (const cx of [-9.6, 9.6]) add(new THREE.CylinderGeometry(0.45, 0.45, 8.2, 10), steelM, cx, 4.1, -25.2, g);
  for (let i = 0; i < 5; i++) B(1.6, 0.3, 1.6, litM, -8 + i * 4, 8.05, -21.8);
  for (const gx of [-7.6, -4.9, 4.9, 7.6]) { B(2.5, 7.6, 0.22, glassM, gx, 4.3, -18.35, { noink: true });
    B(0.3, 7.8, 0.4, steelM, gx + (gx < 0 ? -1.35 : 1.35), 4.3, -18.35); }
  B(19.5, 0.5, 0.5, steelM, 0, 8.25, -18.35); B(19.5, 0.45, 0.5, steelM, 0, 0.6, -18.35);
  window.__doorL=B(2.7, 7.6, 0.22, glassM, -1.4, 4.3, -17.9, { noink: true });
  window.__doorR=B(2.7, 7.6, 0.22, glassM, 1.4, 4.3, -17.9, { noink: true });
  B(0.22, 3.4, 0.35, steelM, -0.3, 4.0, -18.1); B(0.22, 3.4, 0.35, steelM, 0.3, 4.0, -18.1);
  window.__doorGlow=B(9,8.2,0.15,new THREE.MeshBasicMaterial({color:'#fff3b0',transparent:true,opacity:0,fog:true,depthWrite:false}),0,4.3,-19.2,{noink:true});
  cross(0, 12.6, -18.6, 1.0);
  // planters + benches + bollards + flag + totem sign
  for (const px of [-12, 12]) { B(6.5, 1.1, 2.2, toon({ color: '#c8d2d8' }), px, 0.55, -24.5);
    for (let i = 0; i < 4; i++) { const s = add(new THREE.SphereGeometry(0.95, 10, 8), toon({ color: i % 2 ? '#4a9a3c' : '#e86a92' }), px - 2.3 + i * 1.55, 1.55, -24.5, g); s.scale.y = 0.8; } }
  for (const bx of [-13, 13]) { B(5.2, 0.35, 1.7, M.wood, bx, 1.25, -29.5); B(5.2, 1.1, 0.3, M.wood, bx, 2.0, -28.75);
    for (const lx of [-2.2, 2.2]) B(0.3, 1.25, 1.5, darkM, bx + lx, 0.62, -29.5); }
  for (let i = 0; i < 6; i++) { add(new THREE.CylinderGeometry(0.32, 0.36, 1.7, 10), steelM, -10 + i * 4, 0.85, -30.5, g);
    B(0.7, 0.3, 0.7, redM, -10 + i * 4, 1.45, -30.5); }
  add(new THREE.CylinderGeometry(0.16, 0.22, 17, 8), steelM, -31, 8.5, -34, g);
  B(5.6, 3.4, 0.18, whiteM, -28.1, 15.2, -34); cross(-28.1, 15.2, -34.25, 0.62);
  B(1.1, 9.5, 1.1, tealD, 13.5, 4.75, -33); SG('مستشفى 🏥', '#0a5a66', 6.8, 13.5, 8.2, -33.7);
  SG('مستعجلات ←', '#b81f34', 6.8, 13.5, 6.2, -33.7); SG('مواقف →', '#34495e', 6.8, 13.5, 4.2, -33.7);
  // yard trees + lamps inside fence
  for (const [tx, tz] of [[-38, -30], [-38, -46], [42, -20], [-34, 8], [34, 10], [40, -48]]) {
    add(new THREE.CylinderGeometry(0.35, 0.5, 4.6, 8), M.trunk, tx, 2.3, tz, g);
    const c1 = add(new THREE.SphereGeometry(3.4, 14, 10), toon({ color: '#4a9a3c' }), tx, 7.2, tz, g); c1.scale.y = 1.12;
    const c2 = add(new THREE.SphereGeometry(2.2, 12, 9), toon({ color: '#5cab48' }), tx + 1.8, 5.9, tz + 0.8, g); }
  for (const [lx, lz] of [[-11, -40], [11, -40], [-30, -24], [24, -24]]) {
    add(new THREE.CylinderGeometry(0.16, 0.2, 7.5, 8), darkM, lx, 3.75, lz, g);
    add(new THREE.SphereGeometry(0.55, 10, 8), litM, lx, 7.8, lz, g, { cast: false }); }

  // ===== ambulances (detailed) + parked cars =====
  function ambulance(x, z, ry, lightOn, gy = 0.55) {
    const a = new THREE.Group(); a.position.set(x, gy, z); a.rotation.y = ry; g.add(a);
    const A = (w, h, d, m, px, py, pz) => add(box(w, h, d), m, px, py, pz, a, { cast: false });
    A(10.5, 4.3, 4.4, whiteM, -1.2, 3.35, 0);                          // patient box
    A(10.6, 0.9, 4.5, redM, -1.2, 2.2, 0);                             // red stripe
    A(3.6, 2.9, 4.2, whiteM, 5.6, 2.55, 0);                            // cab
    A(3.7, 1.35, 4.25, new THREE.MeshBasicMaterial({ color: '#2b3a4a', fog: true }), 5.6, 3.35, 0);
    A(0.5, 1.1, 4.3, darkM, 7.55, 1.55, 0);                            // bumper/grille
    for (const hz of [-1.5, 1.5]) add(new THREE.SphereGeometry(0.42, 10, 8), litM, 7.7, 2.2, hz, a, { cast: false });
    for (const sz of [-2.26, 2.26]) {                                  // side cross + windows + door outline
      add(box(1.05, 3.1, 0.18), redM, -2.6, 3.9, sz, a, { cast: false });
      add(box(3.1, 1.05, 0.18), redM, -2.6, 3.9, sz, a, { cast: false });
      A(2.4, 1.5, 0.18, winM, 1.6, 4.4, sz); A(0.22, 3.6, 0.2, steelM, 0.1, 3.3, sz); A(0.22, 3.6, 0.2, steelM, -5.4, 3.3, sz); }
    A(0.25, 3.4, 1.9, winM, -6.55, 3.9, -1.05); A(0.25, 3.4, 1.9, winM, -6.55, 3.9, 1.05); // rear doors glass
    A(0.3, 0.5, 4.4, darkM, -6.6, 1.15, 0);
    const bar = lightOn ? new THREE.MeshBasicMaterial({ color: '#ff3b30', fog: true }) : redM;
    A(2.6, 0.55, 1.15, bar, 5.4, 4.35, -1.05); A(2.6, 0.55, 1.15, new THREE.MeshBasicMaterial({ color: '#2e7bff', fog: true }), 5.4, 4.35, 1.05);
    A(1.6, 0.5, 3.6, bar, -5.6, 5.75, 0);
    for (const wx of [-4.2, 5.4]) for (const wz of [-2.25, 2.25]) {
      const wh = add(new THREE.CylinderGeometry(1.05, 1.05, 0.55, 16), toon({ color: '#1c1e24' }), wx, 1.05, wz, a);
      wh.rotation.x = Math.PI / 2;
      const hub = add(new THREE.CylinderGeometry(0.45, 0.45, 0.6, 12), steelM, wx, 1.05, wz, a, { cast: false });
      hub.rotation.x = Math.PI / 2; }
    const as = bigSign('إسعاف 🚑', '#b81f34', 5.6); as.position.set(-0.6, 3.35, 2.42); a.add(as);
    const as2 = bigSign('إسعاف 🚑', '#b81f34', 5.6); as2.position.set(-0.6, 3.35, -2.42); as2.rotation.y = Math.PI; a.add(as2);
    return a;
  }
  ambulance(-18.5, -23.5, Math.PI / 2, true);                          // in ER bay, nose out
  ambulance(31, -30.5, 0, false);                                      // parked east
  ambulance(-33, -44, 0.35, false, 0.5);                                    // spare by fence
  function car(x, z, col, ry = 0, gy = 0.55) { const c = new THREE.Group(); c.position.set(x, gy, z); c.rotation.y = ry; g.add(c);
    add(box(6.8, 1.5, 3.1), toon({ color: col }), 0, 1.25, 0, c);
    add(box(3.6, 1.35, 2.9), new THREE.MeshBasicMaterial({ color: '#2b3a4a', fog: true }), -0.2, 2.55, 0, c, { cast: false });
    for (const wx of [-2.3, 2.3]) for (const wz of [-1.6, 1.6]) {
      const wh = add(new THREE.CylinderGeometry(0.72, 0.72, 0.45, 14), toon({ color: '#1c1e24' }), wx, 0.72, wz, c);
      wh.rotation.x = Math.PI / 2; } }
  car(21, -30.5, '#3a9ad8'); car(41, -30.5, '#e8a13a'); car(23.5, -47, '#d94f7a', Math.PI);
  car(36, -47, '#7ac74f', Math.PI); car(-38, -36, '#9a6fe0', Math.PI / 2, 0.5);

  // ===== interior: floor tiles, corridor, ceiling lights, wall panels =====
  { const cv=document.createElement('canvas'); cv.width=1536; cv.height=1024;
    const x2=cv.getContext('2d'); const X=v=>(v+26)/52*1536, Z=v=>(v+17.5)/35*1024, Wd=v=>v/52*1536, Hd=v=>v/35*1024;
    const rect=(x,z,w,d,c)=>{x2.fillStyle=c;x2.fillRect(X(x-w/2),Z(z-d/2),Wd(w),Hd(d));};
    rect(0,0,52,35,'#e8f2f4');
    x2.strokeStyle='#bcd8de'; x2.lineWidth=5;
    for(let i=-24;i<=24;i+=4){x2.beginPath();x2.moveTo(X(i),0);x2.lineTo(X(i),1024);x2.stroke();}
    for(let i=-16;i<=16;i+=4){x2.beginPath();x2.moveTo(0,Z(i));x2.lineTo(1536,Z(i));x2.stroke();}
    rect(0,0,3.2,34,'#5aa8b8'); rect(-8.2,0,0.5,34,'#d7263d');
    const tx=new THREE.CanvasTexture(cv); tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=16;
    const fp=new THREE.Mesh(new THREE.PlaneGeometry(52,35),new THREE.MeshBasicMaterial({map:tx,fog:true}));
    fp.rotation.x=-Math.PI/2; fp.position.set(0,1.01,0); fp.receiveShadow=false; fp.castShadow=false; g.add(fp); }
  B(52, 2.2, 0.5, tealM, 0, 2.0, 16.8);                                // back wall wainscot
  B(52, 0.7, 0.5, tealD, 0, 8.6, 16.8);
  for (const sx of [-25.8, 25.8]) { B(0.5, 2.2, 35, tealM, sx, 2.0, 0); B(0.5, 0.7, 35, tealD, sx, 8.6, 0); }
  for (let i = 0; i < 4; i++) { B(52, 0.55, 1.1, whiteM, 0, 15.6, -13 + i * 8.5);   // ceiling beams
    for (const lx of [-16, 0, 16]) B(6.5, 0.3, 2.2, litM, lx, 15.25, -13 + i * 8.5); } // light panels
  for (const cx of [-8.5, 8.5]) for (const cz of [-12, 0, 12]) {       // columns
    add(new THREE.CylinderGeometry(0.85, 0.95, 15, 12), whiteM, cx, 8.4, cz, g);
    add(new THREE.CylinderGeometry(1.0, 1.0, 1.6, 12), tealM, cx, 1.7, cz, g, { cast: false }); }
  // hanging wayfinding signs
  SG('المستعجلات ←', '#b81f34', 9, -13, 11.8, -6);
  SG('الاستقبال والانتظار →', '#0a5a66', 11, 14, 11.8, -6);
  SG('غرف المرضى', '#0a5a66', 9, 0, 11.8, 6);
  for (const hx of [-13, 14, 0]) B(0.18, 3.2, 0.18, steelM, hx, 13.8, hx === 0 ? 6 : -6);
  cross(0, 12.8, 16.7, 1.1);
  SG('ننتظر الأطباء… 💔', '#5a6a7a', 13, -16.5, 12.6, 16.7);

  // room doors along back + side walls (frames, window, handle, number sign)
  function roomDoor(x, z, ry, label) {
    const d = new THREE.Group(); d.position.set(x, 0, z); d.rotation.y = ry; g.add(d);
    add(box(4.0, 7.6, 0.45), whiteM, 0, 4.7, 0, d, { cast: false });
    add(box(3.4, 7.0, 0.5), tealM, 0, 4.4, 0.05, d, { cast: false });
    add(box(1.5, 2.6, 0.55), winM, 0, 6.0, 0.08, d, { cast: false });
    add(new THREE.SphereGeometry(0.3, 10, 8), steelM, 1.25, 4.2, 0.45, d, { cast: false });
    const s = bigSign(label, '#0a5a66', 4.6); s.position.set(0, 9.3, 0.4); d.add(s);
  }
  roomDoor(-21, 16.75, Math.PI, 'غرفة العمليات');
  roomDoor(-14.5, 16.75, Math.PI, 'غرفة 1');
  roomDoor(14.5, 16.75, Math.PI, 'غرفة 2');
  roomDoor(21, 16.75, Math.PI, 'غرفة 3');
  roomDoor(-25.75, -9, Math.PI / 2, 'الأشعة');
  roomDoor(25.75, 13, -Math.PI / 2, 'الصيدلية');

  // ===== ER zone (west): beds, curtains, monitors, IV, oxygen =====
  SG('قسم المستعجلات 🚑', '#b81f34', 13, -17, 10.4, 16.7);
  function monitor(x, y, z, ry = Math.PI) {
    B(2.7, 2.1, 0.4, darkM, x, y, z, { ry });
    const mon = document.createElement('canvas'); mon.width = 512; mon.height = 384;
    const mg = mon.getContext('2d'); mg.fillStyle = '#0a1a14'; mg.fillRect(0, 0, 512, 384);
    mg.strokeStyle = '#3aff8a'; mg.lineWidth = 7; mg.beginPath();
    mg.moveTo(10, 210); mg.lineTo(140, 210); mg.lineTo(185, 110); mg.lineTo(230, 300); mg.lineTo(275, 210); mg.lineTo(502, 210); mg.stroke();
    mg.fillStyle = '#ff5a5a'; mg.font = '900 58px Arial'; mg.textAlign = 'center'; mg.fillText('♥ 72', 256, 88);
    const t = new THREE.CanvasTexture(mon); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    const p = add(new THREE.PlaneGeometry(2.4, 1.8), new THREE.MeshBasicMaterial({ map: t, fog: true }), x, y, z, g, { cast: false });
    p.rotation.y = ry; p.position.x += Math.sin(ry) * 0.24; p.position.z += Math.cos(ry) * 0.24;
  }
  function ivStand(x, z) {
    add(new THREE.CylinderGeometry(0.09, 0.09, 5.8, 8), steelM, x, 3.8, z, g, { cast: false });
    B(1.7, 0.16, 0.16, steelM, x, 6.7, z);
    B(1.05, 1.65, 0.32, new THREE.MeshBasicMaterial({ color: '#dff2ff', fog: true }), x - 0.65, 5.75, z);
    for (let i = 0; i < 3; i++) { const l = B(0.16, 0.16, 1.5, steelM, x, 1.05, z); l.rotation.y = i * Math.PI / 3; }
  }
  function erBed(x, z, blanket) {
    B(4.8, 0.55, 9.2, whiteM, x, 1.85, z);                              // mattress
    B(4.55, 0.5, 6.0, toon({ color: blanket }), x, 2.3, z + 1.3);
    B(3.7, 0.55, 1.9, whiteM, x, 2.35, z - 3.3);                       // pillow
    B(4.8, 2.6, 0.4, tealM, x, 2.9, z - 4.75);                         // headboard
    B(4.8, 1.7, 0.4, tealM, x, 2.3, z + 4.75);
    for (const sx of [-2.55, 2.55]) B(0.22, 1.1, 5.6, steelM, x + sx, 3.0, z + 0.6);  // side rails
    B(4.2, 0.9, 8.2, steelM, x, 1.15, z);                              // under-frame
    for (const lx of [-2.0, 2.0]) for (const lz of [-3.9, 3.9]) {
      add(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12), darkM, x + lx, 0.55, z + lz, g, { cast: false }).rotation.z = Math.PI / 2; }
    // curtain on ceiling rail around bed (open front)
    B(0.18, 0.18, 10.5, steelM, x - 3.6, 8.6, z); B(7.4, 0.18, 0.18, steelM, x, 8.6, z - 5.2);
    const curtM = toon({ color: '#a8d8e8' });
    for (let i = 0; i < 7; i++) B(0.34, 6.4, 1.35, curtM, x - 3.6, 5.3, z - 4.4 + i * 1.45);
    for (let i = 0; i < 5; i++) B(1.35, 6.4, 0.34, curtM, x - 2.9 + i * 1.45, 5.3, z - 5.2);
    monitor(x + 3.4, 5.6, z - 3.6, Math.PI * 0.82);
    add(new THREE.CylinderGeometry(0.13, 0.13, 4.6, 8), steelM, x + 3.4, 3.1, z - 3.6, g, { cast: false });
    ivStand(x - 3.1, z - 4.2);
  }
  erBed(-19.5, -2.5, '#cfe3ee'); erBed(-19.5, 10, '#f2d8e2');
  // oxygen tanks + crash cart + wheelchair (empty, waiting)
  for (let i = 0; i < 3; i++) { add(new THREE.CylinderGeometry(0.62, 0.62, 3.6, 12), toon({ color: '#2e9e8f' }), -24.3, 2.7, 13.5 + i * 1.5, g, { cast: false });
    add(new THREE.SphereGeometry(0.62, 12, 8), toon({ color: '#2e9e8f' }), -24.3, 4.5, 13.5 + i * 1.5, g, { cast: false }); }
  B(3.4, 2.6, 2.2, redM, -12.5, 2.2, 13.8); B(3.5, 0.3, 2.3, whiteM, -12.5, 3.65, 13.8);
  for (let i = 0; i < 3; i++) B(2.9, 0.18, 0.2, whiteM, -12.5, 1.6 + i * 0.75, 12.62);
  { const wc = new THREE.Group(); wc.position.set(-10.5, 0, -13.5); wc.rotation.y = 0.5; g.add(wc);
    add(box(2.3, 0.3, 2.3), darkM, 0, 1.9, 0, wc, { cast: false });
    add(box(2.3, 2.6, 0.3), darkM, 0, 3.3, 1.1, wc, { cast: false });
    for (const sx of [-1.3, 1.3]) { const w = add(new THREE.TorusGeometry(1.25, 0.14, 8, 20), steelM, sx, 1.3, 0.5, wc, { cast: false }); w.rotation.y = Math.PI / 2;
      add(new THREE.SphereGeometry(0.4, 10, 8), darkM, sx * 0.8, 0.4, -1.3, wc, { cast: false }); } }

  // ===== reception (east-back) + waiting (east-front) =====
  SG('الاستقبال', '#0a5a66', 10, 16.5, 10.4, 16.7);
  B(13, 2.5, 3.0, whiteM, 16.5, 2.15, 11.5);                           // desk body
  B(13.6, 0.45, 3.6, tealM, 16.5, 3.6, 11.5);                         // counter top
  B(13, 1.1, 0.3, tealD, 16.5, 1.9, 9.92);                            // front panel
  cross(16.5, 2.0, 9.7, 0.42);
  for (const mx of [12.5, 16.5, 20.5]) { B(2.5, 1.8, 0.25, darkM, mx, 5.0, 12.2);   // monitors (empty desks)
    B(2.2, 1.5, 0.3, winM, mx, 5.0, 12.05); B(0.3, 1.1, 0.3, darkM, mx, 3.95, 12.2);
    B(2.2, 0.22, 0.9, darkM, mx, 3.95, 10.9); }                       // keyboards
  for (const cx of [12.5, 16.5, 20.5]) { B(2.0, 0.3, 2.0, darkM, cx, 2.0, 14.3);   // empty office chairs
    B(2.0, 2.6, 0.3, darkM, cx, 3.4, 15.25);
    add(new THREE.CylinderGeometry(0.16, 0.16, 1.9, 8), steelM, cx, 1.0, 14.3, g, { cast: false }); }
  B(9, 5.5, 0.8, toon({ color: '#d8e8ec' }), 16.5, 6.6, 16.4);        // file shelves behind
  for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++)
    B(0.75, 1.35, 0.5, toon({ color: ['#e86a92', '#3a9ad8', '#f2b230', '#7ac74f'][i % 4] }), 13 + i * 1.0, 5.0 + r * 1.65, 15.9);
  // queue ticket machine + wall clock + info board
  B(1.7, 4.6, 1.2, tealM, 9.8, 3.2, 8.5); B(1.3, 1.5, 0.2, winM, 9.8, 4.6, 7.85);
  SG('خذ رقمك', '#0a5a66', 3.6, 9.8, 6.3, 7.8);
  { const ck = add(new THREE.CylinderGeometry(1.7, 1.7, 0.35, 24), whiteM, 16.5, 13.6, 16.7, g, { cast: false }); ck.rotation.x = Math.PI / 2;
    B(0.22, 1.25, 0.2, darkM, 16.5, 14.05, 16.45); const mh = B(0.18, 1.0, 0.2, redM, 16.95, 13.35, 16.45); mh.rotation.z = -0.9; }
  SG('أوقات الزيارة 14:00 - 18:00', '#34495e', 11, 16.5, 12.9, 16.7);
  // proper beam waiting chairs: 2 rows x 3 seats + armrests, actors sit here
  function chairBeam(cx, cz) {
    B(11.5, 0.35, 0.5, steelM, cx, 0.95, cz + 0.9);                    // beam
    for (const lx of [-5.2, 5.2]) { B(0.4, 1.5, 2.4, darkM, cx + lx, 0.85, cz); B(1.6, 0.3, 2.8, darkM, cx + lx, 0.2, cz); }
    for (let i = 0; i < 3; i++) { const x = cx - 4.5 + i * 4.5;
      B(3.0, 0.42, 2.7, toon({ color: '#1e7ab8' }), x, 1.32, cz);      // seat cushion
      const bk = B(3.0, 2.1, 0.42, toon({ color: '#2e9ad8' }), x, 2.45, cz + 1.4); bk.rotation.x = 0.1; // backrest
      B(3.0, 0.45, 0.5, toon({ color: '#155a8a' }), x, 3.55, cz + 1.55); }
    for (let i = 0; i < 4; i++) B(0.35, 0.3, 2.6, steelM, cx - 6.6 + i * 4.4, 2.3, cz); // armrests
    for (let i = 0; i < 4; i++) B(0.3, 1.0, 0.3, steelM, cx - 6.6 + i * 4.4, 1.8, cz + 1.1);
  }
  chairBeam(14.5, -7); chairBeam(14.5, -1);
  B(4.5, 0.3, 2.2, M.wood, 14.5, 1.5, -4);                             // side table between rows
  for (const lx of [12.7, 16.3]) B(0.3, 1.5, 1.8, darkM, lx, 0.75, -4);
  const plant = (x, z, s = 1) => { add(new THREE.CylinderGeometry(0.95 * s, 0.75 * s, 1.5 * s, 12), toon({ color: '#b85c38' }), x, 1.6 * s, z, g, { cast: false });
    add(new THREE.CylinderGeometry(0.14 * s, 0.18 * s, 2.2 * s, 8), M.trunk, x, 3.2 * s, z, g, { cast: false });
    const c = add(new THREE.SphereGeometry(1.7 * s, 12, 9), toon({ color: '#4a9a3c' }), x, 5.1 * s, z, g, { cast: false }); c.scale.y = 1.15; };
  plant(24.3, -13); plant(24.3, 5.5, 0.85); plant(-24.3, -15.5, 0.9);
  // water cooler + vending machine
  B(1.5, 3.4, 1.5, whiteM, 23.8, 2.6, -11); add(new THREE.CylinderGeometry(0.62, 0.62, 1.5, 12), winM, 23.8, 5.1, -11, g, { cast: false });
  B(3.2, 6.4, 2.0, redM, 6.2, 4.1, 14.8); B(2.2, 4.2, 0.25, winM, 6.2, 4.9, 13.72);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++)
    B(0.5, 0.8, 0.3, toon({ color: ['#f2b230', '#3a9ad8', '#7ac74f'][(r + i) % 3] }), 5.55 + i * 0.68, 3.6 + r * 1.35, 13.6);

  // ===== child room (centre-back): glass partition, bed, monitor, IV, mother chair =====
  SG('غرفة الأطفال 🧸', '#7a4fd0', 10.5, 0, 10.4, 16.7);
  for (const px of [-7.8, 7.8]) { B(0.5, 9.5, 12.5, whiteM, px, 5.6, 11);   // partition sides
    B(0.3, 5.5, 10.5, glassM, px, 6.2, 11, { noink: true });
    B(0.6, 0.6, 12.5, tealM, px, 10.5, 11); }
  B(16.1, 0.6, 0.6, tealM, 0, 10.5, 4.9);                              // partition header (open front)
  for (const px of [-7.8, -3.9, 3.9, 7.8]) B(0.45, 9.5, 0.45, whiteM, px, 5.6, 4.9);
  B(3.6, 5.5, 0.25, glassM, -5.85, 6.2, 4.9, { noink: true }); B(3.6, 5.5, 0.25, glassM, 5.85, 6.2, 4.9, { noink: true });
  // child bed horizontal (head left pillow, blanket right) — actors unchanged
  B(9.2, 0.55, 4.9, whiteM, 0.2, 1.45, 9);
  B(5.9, 0.45, 4.7, toon({ color: '#7ec8e8' }), 1.6, 1.82, 9);
  B(5.9, 0.3, 4.75, toon({ color: '#a8dcf5' }), 1.6, 2.08, 9);
  B(2.0, 0.6, 3.9, whiteM, -3.0, 1.95, 9);
  B(0.4, 3.0, 4.9, tealM, -4.55, 2.6, 9); B(0.4, 1.9, 4.9, tealM, 4.95, 2.05, 9);
  B(8.6, 0.9, 4.2, steelM, 0.2, 1.15, 9);
  B(6.4, 0.16, 0.16, steelM, 0.6, -5, 9 + 2.62);
  for (const lx of [-3.8, 4.2]) for (const lz of [7.1, 10.9])
    add(new THREE.CylinderGeometry(0.44, 0.44, 0.3, 12), darkM, lx, 0.55, lz, g, { cast: false }).rotation.z = Math.PI / 2;
  // mother armchair beside bed head
  B(2.4, 0.55, 2.6, toon({ color: '#7a4fd0' }), 3.6, -5, 8.2);
  const mb = B(2.4, 2.5, 0.5, toon({ color: '#5a3aa8' }), 3.6, -5, 9.4); mb.rotation.x = 0.08;
  for (const sx of [2.15, 5.05]) B(0.55, 1.5, 2.9, toon({ color: '#6a42c0' }), sx, 2.1, 8.0);
  for (const lx of [2.7, 4.5]) B(0.3, 1.6, 0.3, darkM, lx, 0.85, 8.0);
  monitor(6.3, 5.9, 13.8, Math.PI * 0.88);
  add(new THREE.CylinderGeometry(0.13, 0.13, 5.0, 8), steelM, 6.3, 3.4, 13.8, g, { cast: false });
  ivStand(-5.6, 12.8);
  // bedside cabinet + flowers + teddy + wall art
  B(2.4, 2.6, 2.0, toon({ color: '#d8e8ec' }), 6.4, 2.2, 7.2); B(2.5, 0.3, 2.1, tealM, 6.4, 3.65, 7.2);
  add(new THREE.CylinderGeometry(0.42, 0.55, 1.1, 10), toon({ color: '#3a9ad8' }), 6.0, 4.35, 7.2, g, { cast: false });
  for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(0.42, 10, 8), toon({ color: ['#e86a92', '#f2b230', '#d94f7a', '#ffffff'][i] }), 5.6 + (i % 2) * 0.8, 5.25 + Math.floor(i / 2) * 0.5, 7.2, g, { cast: false });
  { const td = new THREE.Group(); td.position.set(4.6, 2.25, 6.6); g.add(td);   // teddy on bed foot
    const tm = toon({ color: '#b8825a' });
    add(new THREE.SphereGeometry(0.62, 12, 10), tm, 0, 0.55, 0, td, { cast: false });
    add(new THREE.SphereGeometry(0.48, 12, 10), tm, 0, 1.45, 0, td, { cast: false });
    for (const ex of [-0.42, 0.42]) add(new THREE.SphereGeometry(0.2, 8, 7), tm, ex, 1.88, 0, td, { cast: false }); }
  SG('🌈', '#eef6ff', 4.2, -5.2, 8.6, 16.7); SG('☀️', '#fff6e0', 4.2, 5.2, 8.6, 16.7);
}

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
    H.signG.scale.setScalar(pop); // v3 fixed front sign, never rotated into neighbours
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
  let size = 98; g.font = `900 ${size}px Arial, sans-serif`;
  while (g.measureText(name).width > 700 && size > 44) { size -= 4; g.font = `900 ${size}px Arial, sans-serif`; }
  g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 7; g.shadowOffsetY = 4;
  g.fillText(name, 384, 94);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: true, fog: false }));
  const w = Math.min(7.4, Math.max(4.8, 3.2 + name.length * 0.27)) * k;
  sp.scale.set(w, w * 176 / 768, 1); sp.renderOrder = 8; sp.userData.ndSkip = true; scene.add(sp); return sp;
}
const teacherSprites = TEACHERS.map((n) => nameSprite(n, 'rgba(14,110,120,.9)', 0.72));
const STAFF_NAMES=['abdou__benm25','nihalll_elf','afaf_cat','n__i__ss__r__i__ne','mgj._5','nour._.issss','omayma96328','nerme_en54','chochita_chams','si__rayen____m','hidaya.125','3echirt__babah_123','a.d.e.m_do0','ali_s_1a','x9s.imo','v1__abdo___22','chwayba_sahrawia'];
const staffSprites=STAFF_NAMES.map((n,i)=>{ const sp=nameSprite(n, i<7?'rgba(20,70,160,.95)':i===7?'rgba(20,60,140,.95)':i===16?'rgba(10,110,80,.95)':'rgba(10,90,100,.95)', 0.44); sp.material.sizeAttenuation=true; sp.material.depthTest=true; sp.renderOrder=20; return sp; });
const officerSprites = OFFICERS.map((n) => nameSprite(n, 'rgba(20,44,110,.9)', 0.78));


// ===== ep10 v4: REAL 3D CHARACTERS (no paper cards) =====
const V4 = (() => {
  const M3 = (c, r=0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.02 });
  const add3 = (geo, mat, x, y, z, parent) => { const q = new THREE.Mesh(geo, mat); q.position.set(x,y,z); q.castShadow = true; q.receiveShadow = true; parent.add(q); return q; };
  const SK = ['#f0c39c','#dfa878','#c68a5e','#a06a42','#7d4f30','#eac6a8'];
  const HR = ['#1c1410','#2b1a12','#54331f','#201626','#6e4020','#33241a'];
  function badge(parent, sym, accent) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.beginPath(); g.arc(64,64,58,0,7); g.fill();
    g.strokeStyle = accent; g.lineWidth = 10; g.stroke();
    g.fillStyle = accent; g.font = '900 58px Arial'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(sym,64,68);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const p = new THREE.Mesh(new THREE.CircleGeometry(0.21, 24), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
    p.position.set(0.34, 2.28, 0.47); parent.add(p);
  }
  function person(kind, i, accent='#12808a', sym='+') {
    const g = new THREE.Group(); const skin = M3(SK[i%6], .65), hair = M3(HR[(i+2)%6], .95);
    const spec = kind==='spec', nurse = kind==='nurse', mother = kind==='mother';
    const topC = spec ? ['#1d6fd1','#2456c8','#2e86de'][i%3] : nurse ? '#159a7c' : mother ? '#7a4fd0' : '#f7f9fb';
    const legC = spec ? '#174a8a' : nurse ? '#eef4f2' : mother ? '#5a3aa8' : '#12808a';
    const top = M3(topC, .8), legsM = M3(legC, .85);
    // legs with hip pivots + shoes
    const legL = new THREE.Group(), legR = new THREE.Group();
    legL.position.set(-0.27,1.52,0); legR.position.set(0.27,1.52,0); g.add(legL, legR);
    for (const leg of [legL, legR]) {
      add3(new THREE.CylinderGeometry(0.21,0.16,1.42,12), mother?skin:legsM, 0,-0.71,0, leg);
      const shoe = add3(new THREE.BoxGeometry(0.34,0.18,0.62), M3('#263238',.6), 0,-1.43,0.13, leg);
    }
    // torso: tapered volume, scaled depth
    const torso = add3(new THREE.CylinderGeometry(0.54,0.66,1.34,20), top, 0,2.18,0, g); torso.scale.z = 0.74;
    const hips = add3(new THREE.SphereGeometry(0.62,18,12), mother?top:legsM, 0,1.56,0, g); hips.scale.set(1,0.62,0.74);
    if (mother) { const skirt = add3(new THREE.CylinderGeometry(0.58,0.92,1.25,20,1,true), top, 0,1.45,0, g); skirt.scale.z=0.78;
      const belt = add3(new THREE.TorusGeometry(0.58,0.07,8,24), M3('#ffd94a'), 0,2.02,0, g); belt.rotation.x=Math.PI/2; belt.scale.z=0.78; }
    if (!spec && !nurse && !mother) { // white coat with thickness: skirt, lapels, shirt, buttons, pockets
      const coat = add3(new THREE.CylinderGeometry(0.68,0.78,1.05,20,1,true), top, 0,1.62,0, g); coat.scale.z=0.76;
      const shirt = add3(new THREE.BoxGeometry(0.52,1.05,0.1), M3('#12808a'), 0,2.28,0.42, g);
      for (const sx of [-1,1]) { const lap = add3(new THREE.BoxGeometry(0.34,1.15,0.09), M3('#ffffff'), sx*0.36,2.3,0.47, g); lap.rotation.z = sx*-0.18; lap.rotation.y = sx*0.22;
        add3(new THREE.BoxGeometry(0.34,0.3,0.07), M3('#e8eef2'), sx*0.42,1.78,0.5, g); }
      for (const by of [2.0,1.78]) add3(new THREE.SphereGeometry(0.055,8,8), M3('#78909c'), 0,by,0.52, g);
      // stethoscope: neck loop + tube + chest disc
      const loop = add3(new THREE.TorusGeometry(0.34,0.045,8,24), M3('#263238',.5), 0,2.72,0.18, g); loop.rotation.x=1.15;
      const tube = add3(new THREE.CylinderGeometry(0.04,0.04,0.62,8), M3('#263238',.5), 0.3,2.35,0.5, g); tube.rotation.z=0.25;
      add3(new THREE.CylinderGeometry(0.13,0.13,0.07,16), M3('#90a4ae',.35), 0.38,2.02,0.52, g).rotation.x=Math.PI/2;
    }
    if (spec) { // scrubs V-neck skin inset, chest pocket, waist band
      const v = add3(new THREE.BoxGeometry(0.34,0.5,0.08), skin, 0,2.6,0.44, g); v.rotation.z=0.0;
      add3(new THREE.BoxGeometry(0.36,0.34,0.07), M3('#155a9e'), -0.36,2.05,0.46, g);
      const band = add3(new THREE.TorusGeometry(0.64,0.06,8,24), M3('#0f3f7a'), 0,1.72,0, g); band.rotation.x=Math.PI/2; band.scale.z=0.76;
    }
    if (nurse) { add3(new THREE.BoxGeometry(0.5,0.12,0.08), M3('#ffffff'), 0,2.62,0.46, g);
      add3(new THREE.BoxGeometry(0.36,0.34,0.07), M3('#0f7a62'), -0.36,2.05,0.46, g); }
    if (!mother) badge(g, sym, accent);
    // arms shoulder pivots: sleeve + forearm skin + hand
    const armL = new THREE.Group(), armR = new THREE.Group();
    armL.position.set(-0.62,2.68,0); armR.position.set(0.62,2.68,0); g.add(armL, armR);
    for (const arm of [armL, armR]) {
      add3(new THREE.SphereGeometry(0.24,14,10), top, 0,0,0, arm);
      add3(new THREE.CylinderGeometry(0.19,0.16,0.62,12), top, 0,-0.34,0, arm);
      add3(new THREE.CylinderGeometry(0.14,0.12,0.58,12), skin, 0,-0.9,0, arm);
      add3(new THREE.SphereGeometry(0.16,12,10), skin, 0,-1.24,0, arm);
    }
    armL.rotation.z = 0.14; armR.rotation.z = -0.14;
    // neck + head + hair + face (front +z)
    add3(new THREE.CylinderGeometry(0.17,0.2,0.34,12), skin, 0,2.96,0, g);
    const head = add3(new THREE.SphereGeometry(0.44,24,18), skin, 0,3.38,0, g); head.scale.set(0.92,1.05,0.96);
    const hairTop = add3(new THREE.SphereGeometry(0.47,24,16), hair, 0,3.52,-0.07, g); hairTop.scale.set(0.96,0.82,1.0);
    if (mother || nurse) { const back = add3(new THREE.BoxGeometry(0.78,1.05,0.28), hair, 0,3.02,-0.36, g); }
    for (const sx of [-1,1]) {
      add3(new THREE.SphereGeometry(0.055,10,8), M3('#1a1210',.4), sx*0.16,3.44,0.41, g);
      const brow = add3(new THREE.BoxGeometry(0.17,0.04,0.04), hair, sx*0.16,3.58,0.42, g);
      add3(new THREE.SphereGeometry(0.11,10,8), skin, sx*0.42,3.36,0, g); // ears
    }
    add3(new THREE.SphereGeometry(0.07,10,8), skin, 0,3.3,0.44, g); // nose
    const mouth = add3(new THREE.TorusGeometry(0.13,0.032,8,18,Math.PI), M3('#8a3b2e',.6), 0,3.16,0.42, g);
    mouth.rotation.z = Math.PI; // smile arc
    if (spec) { // كمامة volumetric mask + pleats + straps
      const mask = add3(new THREE.SphereGeometry(0.4,20,14), M3('#dff2ff',.7), 0,3.18,0.26, g); mask.scale.set(0.92,0.72,0.62);
      for (const py of [3.3,3.18,3.06]) add3(new THREE.BoxGeometry(0.56,0.035,0.04), M3('#7ec8e8'), 0,py,0.5, g);
      for (const sx of [-1,1]) { const st = add3(new THREE.TorusGeometry(0.2,0.025,6,16), M3('#e8f6ff'), sx*0.44,3.34,0.05, g); st.rotation.y=Math.PI/2; }
    }
    if (nurse) { const cap = add3(new THREE.CylinderGeometry(0.4,0.44,0.3,18), M3('#ffffff'), 0,3.82,0, g);
      add3(new THREE.BoxGeometry(0.1,0.3,0.05), M3('#d7263d'), 0,3.84,0.43, g);
      add3(new THREE.BoxGeometry(0.3,0.1,0.05), M3('#d7263d'), 0,3.84,0.43, g); }
    g.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
    scene.add(g);
    return { g, armL, armR, legL, legR, mouth, head };
  }
  function walkPose(p, f, moving, seed, wave=false) {
    const sw = moving ? Math.sin(f*0.32+seed) : 0;
    p.legL.rotation.x = sw*0.62; p.legR.rotation.x = -sw*0.62;
    p.armL.rotation.x = -sw*0.5; p.armR.rotation.x = wave ? -2.5+Math.sin(f*0.3+seed)*0.35 : sw*0.5;
    p.g.position.y = moving ? Math.abs(Math.cos(f*0.32+seed))*0.09 : Math.sin(f*0.05+seed)*0.02;
  }
  const STAFFDEF = [
    ['spec','#ffd94a','+'],['spec','#ffd94a','+'],['spec','#d7263d','♥'],['spec','#d7263d','✚'],
    ['spec','#e86a92','🧸'],['spec','#e86a92','🧸'],['spec','#7a4fd0','✚'],
    ['diag','#2456a6','🔍'],
    ['gen','#12808a','+'],['gen','#12808a','+'],['gen','#12808a','+'],['gen','#12808a','+'],
    ['gen','#12808a','+'],['gen','#12808a','+'],['gen','#12808a','+'],['gen','#12808a','+'],
    ['nurse','#159a7c','💉']];
  const staff = STAFFDEF.map((d,i)=>person(d[0], i, d[1], d[2]));
  const mother = person('mother', 0);
  // child: small lying body, head on pillow, face toward camera (-z)
  const child = new THREE.Group(); scene.add(child);
  { const skin=M3('#dfa878',.65), hair=M3('#2b1a12',.95);
    const body = add3(new THREE.CylinderGeometry(0.42,0.5,2.5,16), M3('#7ec8e8'), 0.35,0,0, child);
    body.rotation.z = Math.PI/2; body.scale.z=0.8;
    const head = add3(new THREE.SphereGeometry(0.5,24,18), skin, -1.55,0.18,0, child); head.scale.set(0.95,1.0,0.95);
    const ht = add3(new THREE.SphereGeometry(0.52,24,16), hair, -1.62,0.42,0.14, child); ht.scale.set(0.95,0.75,0.95);
    for (const sx of [-1,1]) add3(new THREE.SphereGeometry(0.06,10,8), M3('#1a1210',.4), -1.55+sx*0.18,0.28,-0.47, child);
    const mouth = add3(new THREE.TorusGeometry(0.15,0.04,8,18,Math.PI), M3('#8a3b2e',.6), -1.55,0.02,-0.48, child);
    mouth.rotation.z = Math.PI; child.userData.mouth = mouth;
    const arm = add3(new THREE.CylinderGeometry(0.13,0.11,1.15,12), skin, -0.35,0.32,-0.42, child);
    arm.rotation.z = 1.25; child.userData.arm = arm;
    add3(new THREE.SphereGeometry(0.15,12,10), skin, 0.22,0.52,-0.42, child);
  }
  // waiting adults seated (3D, adult proportions)
  const waiters = [0,1,2,3].map(i=>{ const p=person('waiter', i+3); return p; });
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const seg = (f,a,b) => clamp01((f-a)/(b-a));
  const lerp3 = (a,b,t) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t];
  function pathPos(f, pts, times) {
    if (f<=times[0]) return pts[0];
    for (let k=0;k<times.length-1;k++) if (f<times[k+1]) return lerp3(pts[k], pts[k+1], (f-times[k])/(times[k+1]-times[k]));
    return pts[pts.length-1];
  }
  const HZ = HOSPITAL.z;
  function update(f) {
    // mother adult beside bed head, taller than child, holds hand then smiles/waves
    mother.g.position.set(2.2, 0, HZ+4.6); mother.g.scale.setScalar(1.06); mother.g.rotation.y = Math.PI-0.5;
    walkPose(mother, f, false, 3, f>=1860);
    mother.armR.rotation.x = f>=1860 ? -0.4 : -0.95; // reaching to child
    mother.mouth.rotation.z = f>=1650 ? Math.PI : 0; mother.mouth.position.y = f>=1650?3.16:3.08;
    mother.head.rotation.x = f>=1650 ? -0.05 : 0.22;
    // child small in bed
    child.position.set(0.1, 2.62, HZ+9); child.rotation.y = 0;
    const laugh = f>=1860;
    child.position.y = 2.62 + (laugh ? Math.abs(Math.sin(f*0.35))*0.1 : Math.sin(f*0.06)*0.02);
    child.userData.mouth.rotation.z = laugh ? Math.PI : 0;
    child.userData.mouth.scale.setScalar(laugh?1.35:0.8);
    child.userData.arm.rotation.z = laugh ? 1.25+Math.sin(f*0.35)*0.35 : 1.25;
    // waiters seated in lobby sides
    waiters.forEach((p,i)=>{ const x = i<2 ? -13.5+i*3.4 : 10.5+(i-2)*3.4;
      p.g.position.set(x, 0.55, HZ-7.5); p.g.rotation.y = Math.PI;
      p.legL.rotation.x = -1.35; p.legR.rotation.x = -1.35;
      p.armL.rotation.x = -0.5; p.armR.rotation.x = -0.5; p.head.rotation.x = f>=1200?-0.05:0.28;
      p.mouth.rotation.z = f>=1200?Math.PI:0; });
    // staff: walk from far street -> gate -> door -> lobby arc -> exam arc. No spawn.
    staff.forEach((p,i)=>{
      const lane = ((i%4)-1.5)*3.4, dep = 340 + i*34;
      const lobby = [ -8.4 + (i%9)*2.1, HZ-7.5 - Math.floor(i/9)*3.4 ];
      let exam;
      if (i<7) exam = [-6.3+i*2.1, HZ+13.6];
      else if (i===7) exam = [7.0, HZ+12.8];
      else if (i===16) exam = [-7.0, HZ+12.8];
      else { const gi=i-8; exam = [ (gi%2?1:-1)*5.8, HZ+4.6+Math.floor(gi/2)*2.6 ]; }
      const pts = [ [lane*1.7, HZ-64], [lane*1.25, HZ-42], [lane*0.55, HZ-24], [lane*0.32, HZ-17.5], lobby, lobby, exam ];
      const times = [dep, dep+150, dep+250, dep+300, dep+430, 1400+i*7, 1580+i*7];
      const [x,z] = pathPos(f, pts, times);
      const [x2,z2] = pathPos(f+4, pts, times);
      const moving = Math.hypot(x2-x,z2-z) > 0.01;
      p.g.position.x = x; p.g.position.z = z;
      if (moving) p.g.rotation.y = Math.atan2(x2-x, z2-z);
      else if (f>=1580) p.g.rotation.y = Math.atan2(-0.7-x, (HZ+9)-z); // face child
      walkPose(p, f, moving, i*1.7, f>=1980 && i%3===0);
      p._pos = [x,z]; p._dep = dep;
    });
  }
  return { update, staff };
})();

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
  const phase = (f>=660&&f<750) ? 1 : (f>=2020&&f<2190) ? 3 : 0;
  hudScene.visible = (phase===1||phase===3);
  const key = '' + phase;
  if (key === hudKey) return; hudKey = key;
  const g = hudG; g.clearRect(0, 0, W, H);
  if (phase === 1) { rr(g, 170, 120, 740, 150, 40, 'rgba(10,40,50,.88)', '#3affc8');
    txt(g, 'وصل الطاقم! 🩺', 540, 195, 64, '#a8ffe8'); }
  if (phase === 3) { rr(g, 60, 1090, 960, 680, 40, 'rgba(14,16,26,.90)', '#ffd94a');
    txt(g, 'شكراً للمتطوّعين ❤️', 540, 1195, 62, '#ffd94a');
    txt(g, 'لولاكم لما تعالج الناس', 540, 1275, 52, '#ffffff');
    STAFF_NAMES.forEach((n,i)=>{ const col=i%2,row=Math.floor(i/2);
      txt(g, '@'+n, 300+col*480, 1345+row*44, n.length>15?30:34, '#a8ffe8'); }); }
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

window.renderFrame = (f0) => { const f = Math.round(f0*2370/2190); // 73s voice, internal cues 2370
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); worldState(W_, f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  { const acts=actorsAt(f,T).filter(a=>!a.name.startsWith('staff:')&&a.name!=='mother'&&a.name!=='sick-child'&&!a.name.startsWith('waiting')); drawActors([...acts, ...fxAt(f, T)], camera); V4.update(f);
    staffSprites.forEach((sp,i)=>{ const p=V4.staff[i];
      sp.visible = f>=p._dep+90 && f<p._dep+340;
      if(p._pos) sp.position.set(p._pos[0], 4.35+(i%2)*0.65, p._pos[1]); });
    const du=Math.max(0,Math.min(1,(f-570)/90)), ds=du*du*(3-2*du);
    if(window.__doorL){ window.__doorL.position.x=-1.4-ds*2.6; window.__doorR.position.x=1.4+ds*2.6;
      window.__doorGlow.material.opacity=ds*0.28*(f<820?1:Math.max(0,1-(f-820)/200)); } }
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
