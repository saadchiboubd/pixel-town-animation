FACE.snore = { eye: ["dash", "dash"], brow: [0, -1], mouth: "o" };
FACE.stubborn = { eye: ["lid", "lid"], brow: [4, -3], mouth: "frown" };
FACE.squint = { eye: ["slit", "slit"], brow: [3, -2], mouth: "dash" };

// ---------------- Roman-era cast (our own designs), built on the Pen / blob / face helpers above ----------------
const STEEL = "#aeb6bf", BRASS = "#d9a845", LEATHER = "#7a4a2a";
export const OUTFITS = {
  legion: { tunic: "#b8322f", cape: "#8f2228", skin: SKIN, helmet: true, armor: true, spear: true, shield: true },
  old: { tunic: "#9c4a3c", cape: "#6e3330", skin: "#f3d6bb", helmet: "old", armor: true, spear: true, shield: false, beard: "#f4f1ea", brows: "#f4f1ea" },
  toga: { tunic: "#f1ead8", skin: "#f5c9a0", toga: "#6b3c8f", hair: "#3b2a20", stout: true },
  civA: { tunic: "#4f7fb8", skin: "#f5c9a0", hair: "#5a3b2a" },
  civB: { tunic: "#d9a441", skin: SKIN, hair: "#2b211c", dress: "#c25a7a" },
  civC: { tunic: "#5d8a3a", skin: "#c99067", hair: "#1e1714", stout: true },
  workA: { tunic: "#8a5d3b", skin: "#f5c9a0", cap: "#c2733a", apron: "#d8c9a6" },
  workB: { tunic: "#3f6a6f", skin: "#ecd0b6", cap: "#5b4a8a", moustache: "#4a3020" },
  // follower-city residents (modern colours on the same bean-head rig)
  hero:  { tunic: "#12808a", skin: "#c99067", cap: "#e86a2a", pants: "#2e3a5c", pack: "#e8a13a" },
  sara:  { tunic: "#d94f7a", skin: "#f5c9a0", hair: "#2b1a12", dress: "#e86a92" },
  yassine:{ tunic: "#2e6fd8", skin: "#e8b088", hair: "#1e1714", pants: "#3a3a44" },
  omar:  { tunic: "#3f9a4a", skin: "#a8744c", cap: "#f2c230", pants: "#5c4632" },
  lina:  { tunic: "#e8a13a", skin: "#f5c9a0", hair: "#5a3b2a", dress: "#f2c230" },
  karim: { tunic: "#c23b2e", skin: "#c99067", hair: "#1e1714", pants: "#2e3a5c", stout: true },
  nour:  { tunic: "#7a4fd0", skin: "#ecd0b6", hair: "#241426", dress: "#9a6fe0" },
  adam:  { tunic: "#e8e2d4", skin: "#8a5c3a", cap: "#12808a", pants: "#c25a3a" },
  salma: { tunic: "#2ea88a", skin: "#e8b088", hair: "#3b2a20", dress: "#35c2a0" },
  rami:  { tunic: "#5b4a8a", skin: "#f5c9a0", hair: "#2b211c", pants: "#33333d" },
  dounia:{ tunic: "#e86a2a", skin: "#a8744c", hair: "#1e1714", dress: "#f28a4a" },
  bilal: { tunic: "#2e8a5c", skin: "#6e4a2e", cap: "#c23b2e", pants: "#e8e2d4" },
  ines:  { tunic: "#3a9ad8", skin: "#f5c9a0", hair: "#7a4a26", dress: "#5cb8e8" },
  kid:   { tunic: "#f2c230", skin: "#e8b088", cap: "#d94f7a", pants: "#2e6fd8" },
};

/** galea: iron bowl, brass brow band, cheek guards, transverse red crest */
const galea = (p, H, cx, hc, light, thick, ow, old, u) => {
  const crest = old ? "#8d4b3f" : "#d2372f", bowl = old ? "#8f8a7e" : STEEL;
  // crest (behind the bowl top)
  const cy0 = hc - H.b * 0.98;
  const cr = ellPts(cx, cy0, 0.66 * 2 * H.a, 0.42 * 2 * H.b, 180, 360, 0, 40);
  cr.push([cx + 0.66 * 2 * H.a * 0.98, cy0 + 4 * u], [cx - 0.66 * 2 * H.a * 0.98, cy0 + 4 * u]);
  const crP = [...ellPts(cx, cy0 + 2 * u, 0.62 * 2 * H.a, 0.36 * 2 * H.b, 180, 360, 0, 40)];
  p.shadedFill(crP, crest, mul(crest, [0.7, 0.62, 0.7]), light, 0.62 * 2 * H.a, 0.3);
  p.clip(crP, () => { for (let i = -9; i <= 9; i++) p.stroke([[cx + i * 7.4 * u, cy0], [cx + i * 9.4 * u, cy0 - 0.62 * H.b * Math.cos(i / 11)]], 1.4 * u, mul(crest, [0.62, 0.55, 0.62])); });
  if (old) p.clip(crP, () => { for (let i = 0; i < 6; i++) p.ell(cx + (i - 3) * 22 * u, cy0 - 18 * u - (i % 2) * 10 * u, 9 * u, 5 * u, "#6f6a5e", 0); });
  p.inkRing(crP, ow * 0.85, thick);
  p.poly(rrect(cx - 10 * u, cy0 - 6 * u, cx + 10 * u, cy0 + 6 * u, 3 * u), BRASS, 2 * u);
  // bowl: upper head cap
  const bandY = hc - H.b * 0.42;
  const bp = ellPts(cx, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
  p.shadedFill(bp, bowl, mul(bowl, [0.62, 0.64, 0.72]), light, H.a, 0.4);
  p.clip(bp, () => {
    p.stroke(ellPts(cx - 20 * u, bandY - 0.3 * H.b, 0.25 * H.a, 0.18 * H.b, 200, 300, 0, 16), 4 * u, "#ffffff55");
    if (old) for (let i = 0; i < 9; i++) p.ell(cx + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (3 + (i % 3) * 2) * u, (2 + (i % 2)) * u, "#8a4b22", 0);
  });
  p.inkRing(bp, ow * 0.9, thick);
  p.band([[cx - H.a * 1.04, bandY], [cx + H.a * 1.04, bandY]], old ? "#a88a4a" : BRASS, 7 * u, 1.8 * u, "round");
  for (const s of [-1, 1]) p.dot(cx + s * 0.55 * H.a, bandY, 2.2 * u, "#fff3c4");
};
const cheeks = (p, H, cx, hc, light, ow, old, u) => {
  const bowl = old ? "#8f8a7e" : STEEL;
  for (const s of [-1, 1]) {
    const x0 = cx + s * 0.78 * H.a, x1 = cx + s * 1.07 * H.a, y0 = hc - H.b * 0.42, y1 = hc + H.b * 0.48;
    const pts = [[x0, y0], [x1, y0], [x1 - s * 0.04 * H.a, y1 - 0.1 * H.b], [x0 + s * 0.06 * H.a, y1], [x0 - s * 0.05 * H.a, (y0 + y1) / 2]];
    p.shadedFill(pts, bowl, mul(bowl, [0.62, 0.64, 0.72]), light, 0.2 * H.a, 0.3);
    p.poly(pts, null, ow * 0.8);
    p.dot((x0 + x1) / 2, (y0 + y1) / 2 - 0.05 * H.b, 2.2 * u, BRASS);
  }
};
const cobweb = (p, cx, cy, r, u) => {
  const g = p.g; g.save(); g.globalAlpha = 0.8;
  for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 6); p.stroke([[cx, cy], [cx + Math.cos(a) * r, cy + Math.sin(a) * r]], 1.1 * u, "#f2f2f2"); }
  for (let k = 1; k <= 4; k++) { const rr = r * k / 4.3, pts = []; for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 6); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } p.stroke(pts, 1 * u, "#f2f2f2"); }
  g.restore();
};

/** front-facing Roman-era character. opts: expr, blink, look, facing, seed, L/R arm poses, tilt, headTilt, bob, nohelmet, light,
 *  step (walk/run phase in cycles), run 0..1 (run-cycle amplitude at phase `step`: legs swing fore/aft with knee
 *  drive + toe-off, opposite arms pump; only overrides "hang" arms), kick 0..1 (pose amount: kicking leg swings
 *  forward/up, body leans away, arms counterbalance; kickSide -1|1 picks the leg, default right/+1; kick wins over run).
 *  run=0 and kick=0 draws exactly as before (step-only walk), so older episodes are unchanged. */
export const romanFront = (p, key, opts = {}) => {
  const O = typeof key === "string" ? OUTFITS[key] : key;
  const { expr = "neutral", blink = 0, look = 0, facing = 0, seed = 3, L = "hang", R = O.spear ? "spear" : "hang", tilt = 0, headTilt = 0,
    bob = 0, nohelmet = false, light = rad(-120), web = false, step = 0, run = 0, kick = 0, kickSide = 1 } = opts;
  const clamp01 = (v) => Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
  const runAmp = clamp01(run), kickAmp = clamp01(kick), ks = kickSide < 0 ? -1 : 1;
  const kickE = kickAmp * kickAmp * (3 - 2 * kickAmp); // smoothstep: soft in/out, caller may ease on top
  const animated = runAmp > 0 || kickAmp > 0;
  // run: lean toward facing + shoulder rock; kick: lean away from the kicking leg. Both 0 when not animated.
  const lean = tilt + facing * 5 * runAmp + Math.sin(Math.PI * 4 * step) * 1.6 * runAmp - ks * 9 * kickE;
  const lid = lidOf(blink), skin = O.skin ?? SKIN;
  const H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const torsoL = O.stout ? 1.12 : 1.08, legsL = 1.38, sole = 975;
  // run flight lift + a small crouch dip mid-kick, on top of the caller's bob
  const bobEff = bob + (animated ? runAmp * 0.025 * Math.abs(Math.sin(Math.PI * 2 * step)) - 0.035 * Math.sin(Math.PI * kickAmp) : 0);
  const torsoBot = sole - legsL * HH - bobEff * HH, chin = torsoBot - torsoL * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u, cx = 300;
  const legCol = O.pants || mix(O.tunic, INK, 0.62), armCol = mix(O.tunic, INK, 0.5);
  const helmet = !!O.helmet && !nohelmet, old = O.helmet === "old";
  p.rot = null;
  // ---- cape behind everything ----
  if (O.cape) {
    const cp = [[cx - 0.48 * W, chin + 0.08 * HH], [cx + 0.48 * W, chin + 0.08 * HH], [cx + 0.62 * W, sole - 0.55 * HH], [cx + 0.2 * W, sole - 0.45 * HH], [cx - 0.2 * W, sole - 0.5 * HH], [cx - 0.62 * W, sole - 0.55 * HH]];
    p.gradFill(cp, O.cape, mul(O.cape, [0.6, 0.6, 0.7]), light); p.inkRing(cp, ow * 0.8, thick);
  }
  if (O.pack) { const bp = rrect(cx - 0.52 * W, chin + 0.02 * HH, cx + 0.52 * W, torsoBot - 0.05 * HH, 18 * u);
    p.gradFill(bp, O.pack, mul(O.pack, SH_CLOTH), light); p.inkRing(bp, ow * 0.85, thick);
    p.poly(rrect(cx - 0.34 * W, chin + 0.3 * HH, cx + 0.34 * W, chin + 0.72 * HH, 12 * u), mul(O.pack, [0.82,0.82,0.9]), 2 * u); }
  // ---- legs ----
  const dress = !!O.dress;
  const sandal = O.helmet ? LEATHER : "#5a3b2a";
  if (!animated) {
    // original step-only walk, untouched for older episodes
    for (const side of [-1, 1]) {
      const up = Math.max(0, Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0)))) * 30 * (step ? 1 : 0);
      const hx = cx + side * 16 * u, fx = cx + side * 22 * u, fy = sole - 4 * u - up;
      p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 2 * u, (hipY + fy) / 2], [fx, fy]), 5.8 * u, legCol);
      p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u + 3, INK);
      p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u, sandal);
      if (O.helmet) for (let k = 1; k <= 3; k++) p.stroke([[fx - 4 * u, fy - k * 0.07 * HH], [fx + 4 * u, fy - k * 0.07 * HH - 2 * u]], 2 * u, LEATHER);
    }
  } else {
    // Run / kick legs: explicit hip-knee-ankle joints. Front view, so fore/aft reads as depth:
    // forward leg = foot planted under the hip, bigger and lighter; trailing leg = heel up in
    // toe-off, smaller and darker; swing-through = knee driven up with the foot tucked under it.
    const lerpPt = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const legPose = (side) => {
      const hip = [cx + side * 16 * u, hipY];
      const knee0 = [cx + side * 20 * u, hipY + 0.78 * HH], ank0 = [cx + side * 22 * u, sole - 4 * u];
      if (kickAmp > 0) {
        if (side === ks) { // kicking leg: knee lifts, shin extends forward/up toward the viewer (foot grows)
          const knee = lerpPt(knee0, [cx + side * 52 * u, hipY + 0.3 * HH], kickE);
          const ank = lerpPt(ank0, [cx + side * 88 * u, sole - 4 * u - 1.02 * HH], kickE);
          return { side, hip: [hip[0] + side * 4 * u * kickE, hip[1]], knee, ank, depth: 2,
            ws: 1 + 0.25 * kickE, fs: 1 + 0.55 * kickE, toe: -0.6 * kickE, col: mix(legCol, "#ffffff", 0.12 * kickE) };
        }
        // support leg: planted, slight knee bend, hip shifts away from the kick
        const bend = Math.sin(Math.PI * kickAmp);
        return { side, hip: [hip[0] - ks * 5 * u * kickE, hip[1]],
          knee: lerpPt(knee0, [cx + side * 27 * u, hipY + 0.72 * HH], Math.max(kickE, bend * 0.7)),
          ank: lerpPt(ank0, [cx + side * 24 * u, sole - 4 * u], kickE),
          depth: 0, ws: 1, fs: 1, toe: 0, col: legCol };
      }
      const th = Math.PI * 2 * (step + (side > 0 ? 0.5 : 0));
      const fore = Math.sin(th), fwd = Math.max(0, fore), back = Math.max(0, -fore);
      const drive = Math.pow(Math.max(0, Math.cos(th)), 1.3); // swing-through: knee drive peaks as the leg passes under the body
      const knee = lerpPt(knee0, [cx + side * (20 + 12 * drive - 3 * fwd + 4 * back) * u,
        hipY + HH * (0.78 - 0.34 * drive - 0.04 * fwd + 0.06 * back)], runAmp);
      const ank = lerpPt(ank0, [cx + side * (22 - 9 * fwd + 9 * back - 11 * drive) * u,
        sole - 4 * u - HH * (0.44 * drive + 0.11 * back + 0.02 * fwd)], runAmp);
      return { side, hip, knee, ank, depth: fore + 0.6 * drive,
        ws: 1 + runAmp * (0.16 * fwd - 0.14 * back + 0.1 * drive),
        fs: 1 + runAmp * (0.38 * fwd - 0.28 * back + 0.18 * drive),
        toe: runAmp * (0.85 * drive + 0.75 * back - 0.1 * fwd), // toe points down tucked / in toe-off, flat on landing
        col: back > fwd ? mix(legCol, INK, 0.28 * back * runAmp) : mix(legCol, "#ffffff", 0.1 * fwd * runAmp) };
    };
    for (const lg of [legPose(-1), legPose(1)].sort((a, b) => a.depth - b.depth)) { // trailing leg behind
      p.stroke([lg.hip, lg.knee], 6.4 * u * lg.ws, lg.col);       // thigh
      p.stroke([lg.knee, lg.ank], 5.2 * u * lg.ws, lg.col);       // shin
      p.dot(lg.knee[0], lg.knee[1], 3 * u * lg.ws, lg.col);
      const fl = 17 * u * lg.fs;
      const toe = [lg.ank[0] + lg.side * Math.cos(lg.toe) * fl, lg.ank[1] + Math.sin(lg.toe) * fl];
      const heel = [lg.ank[0] - lg.side * 5 * u * lg.fs, lg.ank[1] - Math.sin(lg.toe) * 4 * u];
      p.stroke([heel, lg.ank, toe], 7.5 * u * lg.fs + 3, INK);
      p.stroke([heel, lg.ank, toe], 7.5 * u * lg.fs, sandal);
    }
  }
  // ---- upper body ----
  p.rot = lean ? [rad(lean), cx, hipY] : null;
  const T = { a: (0.4 * W) / 1.06 * (O.stout ? 1.12 : 1), b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: O.stout ? 0.17 : 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing + (animated ? Math.sin(Math.PI * 2 * step) * 4 * u * runAmp - ks * 5 * u * kickE : 0),
    tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const S = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const arm = (side, pose) => {
    const s = S(side), X = (k) => tcx + side * (T.a * 1.1 + k * u);
    switch (pose) {
      case "spear": return { pts: [s, [X(6), s[1] + 0.42 * HH], [X(10), s[1] + 0.2 * HH]], front: false };
      case "point": return { pts: [s, [X(28), s[1] - 0.02 * HH], [X(62), s[1] - 0.1 * HH]], front: false, finger: true };
      case "up": return { pts: [s, [X(14), s[1] - 0.3 * HH], [X(22), s[1] - 0.75 * HH]], front: false };
      case "wave": return { pts: [s, [X(16), s[1] - 0.2 * HH], [X(30 + 10 * Math.sin(opts.wv || 0)), s[1] - 0.62 * HH]], front: false };
      case "hip": return { pts: [s, [X(22), s[1] + 0.3 * HH], [tcx + side * T.a * 0.95, torsoBot - 0.3 * HH]], front: false };
      case "belly": return { pts: [s, [X(8), s[1] + 0.45 * HH], [tcx + side * 0.25 * T.a, torsoBot - 0.35 * HH]], front: true };
      case "temple": return { pts: [s, [X(26), s[1] + 0.05 * HH], [cx + side * (H.a + 16 * u), hc - 0.1 * HH]], front: false, swirl: true };
      case "lift": return { pts: [s, [X(20), s[1] - 0.25 * HH], [X(4), s[1] - 0.82 * HH]], front: false };
      case "shield": return { pts: [s, [X(4), s[1] + 0.4 * HH], [tcx + side * 0.6 * T.a, torsoBot - 0.1 * HH]], front: true };
      case "cross": return { pts: [s, [X(2), s[1] + 0.38 * HH], [tcx - side * 0.45 * T.a, s[1] + 0.32 * HH]], front: true };
      case "reach": { const lf = (opts.lift || 0) * 0.62 * HH; return { pts: [s, [X(42), s[1] - 0.12 * HH - lf * 0.6], [X(82), s[1] - 0.5 * HH - lf]], front: false }; }
      case "cheek": return { pts: [s, [X(16), s[1] + 0.05 * HH], [cx + side * (H.a + 2 * u), hc + 0.25 * H.b]], front: false };
      case "thumb": return { pts: [s, [X(20), s[1] + 0.12 * HH], [X(44), s[1] - 0.12 * HH]], front: false, thumb: true };
      default: {
        const hang = [s, [X(4), s[1] + 0.48 * HH], [X(3), chin + 1.04 * HH]];
        if (!animated || pose !== "hang") return { pts: hang, front: false };
        // run/kick only take over hanging arms; explicit poses (up, point, spear...) keep priority
        let target, front = false, amp;
        if (kickAmp > 0) { // counterbalance: opposite arm out/up, same-side arm sweeps back/down
          amp = kickE;
          target = side !== ks
            ? [s, [X(26), s[1] + 0.3 * HH], [X(44), s[1] - 0.02 * HH]]
            : [s, [X(18), s[1] + 0.44 * HH], [X(34), s[1] + 0.78 * HH]];
        } else { // arm pump opposite the same-side leg: forward hand up at the chest, back hand low by the hip
          amp = runAmp;
          const t = (1 - Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0)))) / 2; // 1 = arm forward
          target = [s,
            [tcx + side * (T.a * 1.08 + 16 * u), s[1] + HH * (0.46 - 0.08 * t)],
            [tcx + side * (T.a * (1.18 - 0.62 * t) + 14 * u * (1 - t)), s[1] + HH * (0.86 - 0.58 * t)]];
          front = t > 0.55; // forward hand crosses in front of the torso
        }
        return { pts: hang.map((pt, i) => [pt[0] + (target[i][0] - pt[0]) * amp, pt[1] + (target[i][1] - pt[1]) * amp]),
          front: front && amp > 0.35 };
      }
    }
  };
  const arms = [arm(-1, L), arm(1, R)];
  const drawArm = (a) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
    const [hx, hy] = a.pts[2];
    p.dot(hx, hy, 5.5 * u);
    if (a.finger) { const dx = a.pts[2][0] - a.pts[1][0], dy = a.pts[2][1] - a.pts[1][1], l = Math.hypot(dx, dy); p.stroke([[hx, hy], [hx + dx / l * 14 * u, hy + dy / l * 14 * u]], 2.6 * u); }
    if (a.thumb) p.stroke([[hx, hy], [hx + Math.sign(hx - cx) * 6 * u, hy - 12 * u]], 2.6 * u);
  };
  // spear behind
  if (O.spear && R === "spear") {
    const [hx, hy] = arms[1].pts[2], s0 = [hx + 2 * u, sole - 2 * u], s1 = [hx - 3 * u, 70];
    p.band([s0, s1], old ? "#6d5236" : "#8a5a34", 4.2 * u, 1.4 * u, "round");
    const tip = [[s1[0] - 7 * u, s1[1] + 6 * u], [s1[0], s1[1] - 34 * u], [s1[0] + 7 * u, s1[1] + 6 * u], [s1[0], s1[1] + 14 * u]];
    p.poly(tip, old ? "#8b7c6a" : "#c9cfd6", 2 * u);
    if (web) cobweb(p, s1[0] - 2 * u, s1[1] + 60 * u, 70 * u, u);
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso
  if (dress) {
    const D = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(cx, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, O.dress, mul(O.dress, SH_CLOTH), light); p.inkRing(dp, ow, thick);
  }
  // skirt / pteruges below the torso
  if (!dress) {
    const sk = [[tcx - 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 1.0 * T.a, torsoBot + 0.3 * HH], [tcx - 1.0 * T.a, torsoBot + 0.3 * HH]];
    p.gradFill(sk, O.tunic, mul(O.tunic, SH_CLOTH), light); p.poly(sk, null, ow * 0.8);
    if (O.armor) for (let i = -3; i <= 3; i++) { const x = tcx + i * 0.27 * T.a, st = [[x - 9 * u, torsoBot - 0.05 * HH], [x + 9 * u, torsoBot - 0.05 * HH], [x + 9 * u, torsoBot + 0.22 * HH], [x - 9 * u, torsoBot + 0.22 * HH]]; p.poly(st, old ? "#5e4632" : LEATHER, 1.6 * u); }
  }
  p.gradFill(tp, O.tunic, mul(O.tunic, SH_CLOTH), light);
  p.clip(tp, () => {
    if (O.armor) {
      const top = chin - 0.1 * HH, bot = torsoBot - 0.25 * HH, n = 5;
      for (let i = 0; i < n; i++) {
        const y0 = top + (bot - top) * i / n, y1 = top + (bot - top) * (i + 1) / n;
        const c = old ? (i % 2 ? "#8d8679" : "#9a9384") : (i % 2 ? "#a7b0ba" : "#bcc4cc");
        p.poly([[tcx - 1.5 * T.a, y0], [tcx + 1.5 * T.a, y0 + 3 * u], [tcx + 1.5 * T.a, y1 + 3 * u], [tcx - 1.5 * T.a, y1]], c, 1.8 * u);
      }
      p.band([[tcx - 1.4 * T.a, torsoBot - 0.2 * HH], [tcx + 1.4 * T.a, torsoBot - 0.2 * HH]], LEATHER, 0.08 * HH, 1.5 * u);
      for (let i = -2; i <= 2; i++) p.dot(tcx + i * 0.3 * T.a, torsoBot - 0.2 * HH, 2.4 * u, BRASS);
      if (old) for (let i = 0; i < 5; i++) p.ell(tcx + Math.sin(i * 1.7) * 0.7 * T.a, top + (bot - top) * ((i * 0.31) % 1), 6 * u, 3 * u, "#8a4b22", 0);
    } else {
      p.band([[tcx - 1.4 * T.a, torsoBot - 0.24 * HH], [tcx + 1.4 * T.a, torsoBot - 0.24 * HH]], O.apron ? "#5a3b2a" : "#e2c27a", 0.05 * HH, 1.2 * u);
      if (O.toga) p.band([[tcx - 1.0 * T.a, chin - 0.1 * HH], [tcx + 1.1 * T.a, torsoBot - 0.1 * HH]], O.toga, 0.16 * HH, 1.6 * u);
      if (O.apron) p.poly([[tcx - 0.55 * T.a, torsoBot - 0.2 * HH], [tcx + 0.55 * T.a, torsoBot - 0.2 * HH], [tcx + 0.6 * T.a, torsoBot + 0.2 * HH], [tcx - 0.6 * T.a, torsoBot + 0.2 * HH]], O.apron, 1.6 * u);
      p.stroke([[tcx - 0.2 * T.a, chin + 0.02 * HH], [tcx, chin + 0.16 * HH], [tcx + 0.2 * T.a, chin + 0.02 * HH]], 2 * u);
      if (O.badge) { // police: gold badge + chest stripe + belt buckle
        p.band([[tcx - 1.4 * T.a, chin + 0.30 * HH], [tcx + 1.4 * T.a, chin + 0.30 * HH]], "#f2c230", 0.045 * HH, 1.2 * u);
        p.ell(tcx + 0.42 * T.a, chin + 0.52 * HH, 9 * u, 11 * u, "#ffd94a", 2.2 * u);
        p.ell(tcx + 0.42 * T.a, chin + 0.52 * HH, 4 * u, 5 * u, "#c9922e", 1.4 * u);
        p.poly(rrect(tcx - 8 * u, torsoBot - 0.30 * HH, tcx + 8 * u, torsoBot - 0.18 * HH, 2 * u), "#ffd94a", 1.8 * u);
      }
    }
  });
  p.inkRing(tp, ow, thick);
  if (O.armor) for (const s of [-1, 1]) { // shoulder plates
    const sp = ellPts(tcx + s * 0.72 * T.a, chin + 0.1 * HH, 0.42 * T.a, 0.13 * HH, 180, 360, s * 8, 20);
    p.poly(sp, old ? "#9a9384" : "#c5ccd3", 1.8 * u);
  }
  if (O.moss) {/* reserved */}
  for (const a of arms) if (a.front) drawArm(a);
  // shield in front, held by the left hand
  if (O.shield && L === "shield") {
    const sx = tcx - 0.55 * T.a, sy = torsoBot + 0.05 * HH, sw = 0.36 * W, sh = 0.78 * HH;
    const sp = rrect(sx - sw, sy - sh, sx + sw, sy + sh, 8 * u);
    p.gradFill(sp, "#c0302c", "#7d1d22", light);
    p.clip(sp, () => {
      p.band([[sx - sw, sy], [sx + sw, sy]], BRASS, 6 * u, 1.2 * u);
      p.band([[sx, sy - sh], [sx, sy + sh]], BRASS, 6 * u, 1.2 * u);
      for (const s of [-1, 1]) { p.stroke([[sx + s * 12 * u, sy - 14 * u], [sx + s * 34 * u, sy - 46 * u], [sx + s * 22 * u, sy - 44 * u], [sx + s * 46 * u, sy - 74 * u]], 3.5 * u, BRASS); p.stroke([[sx + s * 12 * u, sy + 14 * u], [sx + s * 34 * u, sy + 46 * u], [sx + s * 22 * u, sy + 44 * u], [sx + s * 46 * u, sy + 74 * u]], 3.5 * u, BRASS); }
      p.stroke(ellPts(sx - sw * 0.5, sy - sh * 0.7, sw * 0.3, sh * 0.1, 200, 320, 0, 10), 3 * u, "#ffffff44");
    });
    p.ell(sx, sy, 13 * u, 13 * u, "#e6c068", 2.2 * u);
    p.inkRing(sp, ow, thick);
  }
  // ---- head ----
  const [cpx, cpy] = rotAbout([cx, chin], rad(lean), [cx, hipY]);
  const Ah = lean + headTilt + ks * 3 * kickE; // head counter-tilts a little against the kick lean
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  if (helmet) galea(p, H, cx, hc, light, thick, ow, old, u);
  const hp = blobPts(cx, hc, H);
  if (O.hair && !helmet) { const hb = blobPts(cx, hc - 0.03 * HH, { ...H, a: H.a * 1.04, b: H.b * 1.05 }); p.poly(hb, O.hair, 0); }
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  if (helmet) {
    const bandY = hc - H.b * 0.42, bp = ellPts(cx, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
    p.shadedFill(bp, old ? "#8f8a7e" : STEEL, mul(old ? "#8f8a7e" : STEEL, [0.62, 0.64, 0.72]), light, H.a, 0.4);
    p.clip(bp, () => { p.stroke(ellPts(cx - 20 * u, bandY - 0.3 * H.b, 0.25 * H.a, 0.18 * H.b, 200, 300, 0, 16), 5 * u, "#ffffff66");
      if (old) for (let i = 0; i < 9; i++) p.ell(cx + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (4 + (i % 3) * 2) * u, (2.5 + (i % 2)) * u, "#8a4b22", 0); });
    p.poly(bp, null, ow * 0.9);
    p.band([[cx - H.a * 1.05, bandY], [cx + H.a * 1.05, bandY]], old ? "#a88a4a" : BRASS, 7 * u, 1.8 * u, "round");
    p.poly(rrect(cx - 4 * u, bandY - 0.55 * H.b, cx + 4 * u, bandY - 3 * u, 2 * u), old ? "#a88a4a" : BRASS, 1.5 * u);
    cheeks(p, H, cx, hc, light, ow, old, u);
  } else if (O.cap) hatOn(p, { hat: "cap", cap: O.cap, jacket: O.tunic }, hp, H, cx, hc, light, seed, facing, false);
  else if (O.hair) hatOn(p, { hat: "hair", hair: O.hair, jacket: O.tunic }, hp, H, cx, hc, light, seed, facing, false);
  else if (O.helmet && nohelmet) { // bald old head with white side tufts
    for (const s of [-1, 1]) p.ell(cx + s * 0.9 * H.a, hc - 0.1 * H.b, 0.22 * H.a, 0.3 * H.b, "#f4f1ea", 3 * u);
  }
  if (O.beard) {
    const bd = blobPts(cx + 6 * u * facing, hc + 0.85 * H.b, { a: 0.62 * H.a, b: 0.75 * H.b, nTop: 2.4, nBot: 1.6, egg: -0.35, asym: 0, rot: 0, noise: 0.02, seed: seed + 4 });
    p.shadedFill(bd, O.beard, mul(O.beard, [0.86, 0.86, 0.92]), light, 0.6 * H.a, 0.3);
    p.clip(bd, () => { for (let i = -3; i <= 3; i++) p.stroke([[cx + i * 9 * u, hc + 0.45 * H.b], [cx + i * 7 * u, hc + 1.35 * H.b]], 1.2 * u, "#c9c4bb"); });
    p.inkRing(bd, ow * 0.8, thick);
  }
  faceFront(p, cx, hc, W, expr, facing, look, lid, helmet, skin, O.beard ? O.beard : O.moustache, !!O.stout);
  if (O.brows) for (const s of [-1, 1]) p.ell(cx + 7 * u * facing + s * 14 * u, hc - 20 * u, 11 * u, 5 * u, O.brows, 2 * u);
  if (O.beard) { // re-draw the mouth over the beard for open mouths
    if (expr === "shock" || expr === "snore") p.ell(cx + 8 * u * facing, hc + 22 * u, 6 * u, 7 * u, "#5a1e28", 2 * u);
  }
  p.rot = null;
  if (arms.some((a) => a.swirl)) { // cuckoo swirl next to the temple
    const a = arms.find((x) => x.swirl), [hx, hy] = a.pts[2], ph = opts.swirl || 0, pts = [];
    for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 4 + ph, r = (4 + i * 0.7) * u; pts.push([hx + Math.cos(t) * r, hy - 40 * u + Math.sin(t) * r]); }
    p.stroke(pts, 3 * u, "#ffffff"); p.stroke(pts, 1.4 * u, INK);
  }
};

/** loose helmet prop card (lifted off the old soldier) */
export const helmetCard = (p) => {
  const H = headBlob(3, 118, 0), u = 2 * H.a / 100, hc = 560, light = rad(-120), thick = thickAngle(light), ow = 5 * u;
  galea(p, H, 300, hc, light, thick, ow, true, u);
  const bandY = hc - H.b * 0.42, bp = ellPts(300, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
  // dark inside visible from below
  p.ell(300, bandY, H.a * 1.05, 0.12 * H.b, "#2a221e", 0);
  p.shadedFill(bp, "#8f8a7e", mul("#8f8a7e", [0.62, 0.64, 0.72]), light, H.a, 0.4);
  p.clip(bp, () => { for (let i = 0; i < 9; i++) p.ell(300 + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (4 + (i % 3) * 2) * u, (2.5 + (i % 2)) * u, "#8a4b22", 0); });
  p.poly(bp, null, ow * 0.9);
  p.band([[300 - H.a * 1.05, bandY], [300 + H.a * 1.05, bandY]], "#a88a4a", 7 * u, 1.8 * u, "round");
  cheeks(p, H, 300, hc, light, ow, true, u);
};

/** ZZZ for the sleeping guard */
export const fxZ = (p, t) => {
  const g = p.g; g.save(); g.font = "900 120px Arial Black, Arial"; g.lineJoin = "round";
  for (let i = 0; i < 3; i++) {
    const k = (t + i / 3) % 1, x = 220 + i * 70 + Math.sin(k * 6) * 20, y = 700 - k * 500, s = 0.5 + k * 0.7;
    g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = Math.min(1, (1 - k) * 2.5);
    g.lineWidth = 16; g.strokeStyle = INK; g.strokeText("Z", 0, 0); g.fillStyle = "#ffffff"; g.fillText("Z", 0, 0); g.restore();
  }
  g.restore();
};
/** falling leaf */
export const fxLeaf = (p, col) => { p.poly([[300, 380], [420, 470], [300, 620], [180, 470]], col, 14); p.stroke([[300, 400], [300, 600]], 8); };
/** dust cloud puff (k 0..1 growth) */
export const fxDust = (p, k, col = "#e8dcc4") => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - k * k);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = 90 + 150 * k; p.ell(300 + Math.cos(a) * r, 520 + Math.sin(a) * r * 0.6, 120 + 60 * k, 100 + 50 * k, col, 12); }
  p.ell(300, 520, 170 + 110 * k, 140 + 80 * k, col, 0);
  g.restore();
};
export const fxDrip = (p) => p.ell(300, 500, 40, 64, "#9fd4ff", 10);
export const fxWood = (p, seed) => { p.poly([[200, 420], [400, 400], [420, 560], [230, 600]], "#5b3d22", 14); p.stroke([[240, 450], [380, 440]], 6, "#3a2614"); p.ell(330, 520, 26, 18, "#4d7a32", 0); };

export const headCenter = (seed = 3) => { const H = headBlob(seed, 118, 0), HH = 2 * H.b; return 975 - 1.38 * HH - 1.08 * HH - H.b; };

/** suitcase prop card (design canvas, handle top) */
export const fxSuitcase = (p, col = "#c23b2e") => {
  p.band([[255, 430], [255, 360], [345, 360], [345, 430]], "#5a3a24", 16, 4, "round");
  const b = rrect(150, 430, 450, 880, 36);
  p.gradFill(b, col, mul(col, SH_CLOTH), rad(-120)); p.inkRing(b, 14, rad(-40));
  p.band([[150, 560], [450, 560]], "#f2c230", 26, 4); p.band([[150, 740], [450, 740]], "#12808a", 26, 4);
  p.poly(rrect(262, 620, 338, 690, 12), "#e8c47a", 5);
  for (const x of [205, 395]) { p.ell(x, 905, 30, 30, "#2b2430", 7); p.ell(x, 905, 11, 11, "#e8e2d4", 0); }
  p.poly([[205,505],[258,478],[282,520],[228,545]], "#fff3d6", 5);
};
/** balloon prop card */
export const fxBalloon = (p, col = "#d94f7a") => {
  p.stroke([[300, 980], [268, 760], [312, 580], [300, 470]], 5, "#4a3a2a");
  p.ell(300, 300, 150, 185, col, 13);
  p.ell(248, 225, 42, 66, "#ffffff88", 0);
  p.poly([[282, 478], [318, 478], [300, 512]], col, 7);
};
/** potted plant prop card */
export const fxPlant = (p) => {
  for (let i = -2; i <= 2; i++) { const a = rad(-90 + i * 32);
    p.ell(300 + Math.cos(a) * 105, 520 + Math.sin(a) * 105, 42, 92, i % 2 ? "#3f9a4a" : "#2e7a3a", 8, 0, 360, i * 32); }
  const pot = [[215, 620], [385, 620], [360, 860], [240, 860]];
  p.gradFill(pot, "#c25a3a", "#8a3a22", rad(-120)); p.inkRing(pot, 12, rad(-40));
  p.band([[205, 620], [395, 620]], "#e87a4a", 34, 5);
};
/** sparkle burst for pops / crowns (t 0..1) */
export const fxSparkle = (p, t, col = "#ffd84a") => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - t * 0.85);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + t * 1.2, d = 60 + 260 * t, x = 300 + Math.cos(a) * d, y = 500 + Math.sin(a) * d * 0.8, r = 34 * (1 - t * 0.5);
    p.poly([[x, y - r], [x + r * 0.32, y - r * 0.32], [x + r, y], [x + r * 0.32, y + r * 0.32], [x, y + r], [x - r * 0.32, y + r * 0.32], [x - r, y], [x - r * 0.32, y - r * 0.32]], col, 5); }
  g.restore();
};
/** distant bird (flap t) */
export const fxBird = (p, t, col = "#2b3550") => {
  const w = Math.sin(t * Math.PI * 2) * 70;
  p.stroke([[130, 500 - w], [255, 545], [300, 530], [345, 545], [470, 500 - w]], 17, col);
};
