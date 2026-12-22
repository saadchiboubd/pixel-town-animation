// Follower City ep.6 — stadium FINISHED, contest announced, 216 residents.
// ORDER (Saad): finished stadium first -> contest (empty statue pedestal,
// boys vs girls, NO match played) -> how to join -> NEW houses 198-216 at
// END (old houses stay in world, not featured) -> finale. Sectors: 1-100 and
// 101-200 done, 201-216 third sector; full circle only at 500.
// STYLE-LOCK: Enzo voice, music -16.5dB / SFX -17.7dB, names only above
// houses, one continuous camera, 1080x1920 30fps, no birds, grounded y=0.
import { M, idle, blinkAt, q, clamp, lerp, ramp } from './motion.js';
export const FPS = 30, DECK = 0;
// Segment durations in frames @30fps. TOTAL 1350f = 45s matched to Enzo voice_ep6.wav 42.72s (voice ends ~2.3s before end, no stretch); to re-time edit DUR only (anchors derive from it).
export const DUR = { stad: 200, contest: 440, join: 330, stop: 220, fin: 240 }; // =1650f/55s voice 52.75s
export const STOPS = [[198,207],[208,216]];
export const TOTAL = DUR.stad + DUR.contest + DUR.join + DUR.stop * STOPS.length + DUR.fin;
export const SHOTS = [{ id: 'one', a: 0, b: TOTAL - 1 }];
export const shotAt = (f) => SHOTS[0];
const smooth = M.smooth;
export const PLAZA = [0, 0];
const houseDefs = [
  [1, "@d_o_h_a___19__", "#3a9ad8", 0, null],
  [2, "@yas_mi_n16", "#e86a2a", 1, null],
  [3, "@omer__________35", "#3f9a4a", 2, null],
  [4, "@sp.yassir", "#e86a92", 0, null],
  [5, "@__mar__yam69", "#12808a", 1, null],
  [6, "@its__adem.br2011", "#f2b230", 2, null],
  [7, "@1l45p", "#9a6fe0", 0, null],
  [8, "@27rayan27", "#35c2a0", 1, null],
  [9, "@zmagri_______tfa_", "#5b7fd0", 2, "bakery"],
  [10, "@assiabolkaid", "#e85a4a", 0, null],
  [11, "@ot5.n", "#2ea88a", 1, "mechanic"],
  [12, "@_mexi3", "#5cb8e8", 2, null],
  [13, "@nvm.xmmm", "#d94f7a", 0, null],
  [14, "@abdo.xx1666", "#e8a13a", 1, null],
  [15, "@samirmohamedamine888", "#7ac74f", 2, null],
  [16, "@maryam163070", "#4a6fd0", 0, null],
  [17, "@a.a_lj505", "#3a9ad8", 1, null],
  [18, "@_a10kt", "#e86a2a", 2, null],
  [19, "@s_i_r_j_y_o._.59", "#3f9a4a", 0, null],
  [20, "@abdou767841", "#e86a92", 1, null],
  [21, "@iyed_____dabbebi", "#12808a", 2, null],
  [22, "@a_b_d_o_141", "#f2b230", 0, null],
  [23, "@yaniiis_am", "#9a6fe0", 1, null],
  [24, "@wared_a_khamis", "#35c2a0", 2, "mechanic"],
  [25, "@qssc.a", "#5b7fd0", 0, null],
  [26, "@zoubir.__.31", "#e85a4a", 1, null],
  [27, "@_pj0c", "#2ea88a", 2, null],
  [28, "@bale___hmz", "#5cb8e8", 0, "mayor"],
  [29, "@ine_salisa", "#d94f7a", 1, "tailor"],
  [30, "@sm2015309", "#e8a13a", 2, null],
  [31, "@abrahymalshakr", "#7ac74f", 0, null],
  [32, "@abdelghani_belbashir_", "#4a6fd0", 1, null],
  [33, "@prim._avera", "#3a9ad8", 2, null],
  [34, "@yassin_iko_01", "#e86a2a", 0, "school"],
  [35, "@magouuuu7", "#3f9a4a", 1, null],
  [36, "@mrriou10", "#e86a92", 2, null],
  [37, "@ah_me2011", "#12808a", 0, null],
  [38, "@whikkkkbo", "#f2b230", 1, null],
  [39, "@walid_17_16", "#9a6fe0", 2, null],
  [40, "@ha__jora23", "#35c2a0", 0, null],
  [41, "@fassy.ael", "#5b7fd0", 1, null],
  [42, "@hamza_elguennouny", "#e85a4a", 2, "electrician"],
  [43, "@norddine_47_17", "#2ea88a", 0, null],
  [44, "@hodayfa__33", "#5cb8e8", 1, null],
  [45, "@israe_touria", "#d94f7a", 2, null],
  [46, "@kakachi____04", "#e8a13a", 0, null],
  [47, "@swi____mo___m9", "#7ac74f", 1, null],
  [48, "@abed_is_9a", "#4a6fd0", 2, null],
  [49, "@mohammed_hanouch", "#3a9ad8", 0, null],
  [50, "@ilyas_20068", "#e86a2a", 1, null],
  [51, "@216_ghazi", "#3f9a4a", 2, null],
  [52, "@bouyanfiffadoua", "#e86a92", 0, null],
  [53, "@fat._.ma._.hlm", "#12808a", 1, null],
  [54, "@2015_n92", "#f2b230", 2, null],
  [55, "@bensidikhamissa098", "#9a6fe0", 0, null],
  [56, "@mehdi_ouberri_", "#35c2a0", 1, null],
  [57, "@x._.ray._.67", "#5b7fd0", 2, null],
  [58, "@redo___kr", "#e85a4a", 0, null],
  [59, "@abdelouahebabdelouaheb1", "#2ea88a", 1, "cook"],
  [60, "@imon_hfby", "#5cb8e8", 2, null],
  [61, "@melis.sa232323", "#d94f7a", 0, null],
  [62, "@adam910397", "#e8a13a", 1, null],
  [63, "@nas_rou_9566", "#7ac74f", 2, null],
  [64, "@brahime_bak_57", "#4a6fd0", 0, null],
  [65, "@inas28499", "#3a9ad8", 1, null],
  [66, "@__luuux__0", "#e86a2a", 2, null],
  [67, "@aymen.9013", "#3f9a4a", 0, null],
  [68, "@lina.la40", "#e86a92", 1, null],
  [69, "@prlan8477", "#12808a", 2, null],
  [70, "@nihalll_elf", "#f2b230", 0, null],
  [71, "@lfasya_2012", "#9a6fe0", 1, null],
  [72, "@sousou353804", "#35c2a0", 2, null],
  [73, "@elhaiknaoual", "#5b7fd0", 0, "teacher"],
  [74, "@abde_znt9_48", "#e85a4a", 1, null],
  [75, "@yvvvhyvva", "#2ea88a", 2, "police"],
  [76, "@maysam_aborideh", "#5cb8e8", 0, null],
  [77, "@_ayman_700", "#d94f7a", 1, null],
  [78, "@yassine_abar1234", "#e8a13a", 2, null],
  [79, "@mehdi_el_mk", "#7ac74f", 0, "barber"],
  [80, "@djayjai_", "#4a6fd0", 1, null],
  [81, "@karm_ashrabi", "#3a9ad8", 2, null],
  [82, "@fatimazzahra._.aa", "#e86a2a", 0, "teacher"],
  [83, "@elephant.62931961", "#3f9a4a", 1, null],
  [84, "@othman__bourik7", "#e86a92", 2, null],
  [85, "@tues___me", "#12808a", 0, null],
  [86, "@zaka_riya_38", "#f2b230", 1, null],
  [87, "@penguin.5313009", "#9a6fe0", 2, null],
  [88, "@soso_dz1234567890", "#35c2a0", 0, null],
  [89, "@samira__er09", "#5b7fd0", 1, null],
  [90, "@unconnue._.20", "#e85a4a", 2, "teacher"],
  [91, "@maroin__officail", "#2ea88a", 0, null],
  [92, "@raef__21", "#5cb8e8", 1, null],
  [93, "@mhd.exxef", "#d94f7a", 2, null],
  [94, "@mhmdmshwr93", "#e8a13a", 0, null],
  [95, "@abrami.cn37", "#7ac74f", 1, null],
  [96, "@fasi______naim_____17", "#4a6fd0", 2, null],
  [97, "@rinconi__1253", "#3a9ad8", 0, "security"],
  [98, "@ihsene_ben_256", "#e86a2a", 1, null],
  [99, "@ysyn42185", "#3f9a4a", 2, null],
  [100, "@sinjo.xx.1111", "#e86a92", 0, "beauty"],
  [101, "@adam.v2.2029", "#12808a", 1, null],
  [102, "@raouf_nm112", "#f2b230", 2, null],
  [103, "@v1__abdo___22", "#9a6fe0", 0, "teacher"],
  [104, "@khawla91324", "#35c2a0", 1, null],
  [105, "@swi.__.nti.__.za", "#5b7fd0", 2, null],
  [106, "@aya202715", "#e85a4a", 0, null],
  [107, "@_1_ilyas", "#2ea88a", 1, null],
  [108, "@mla12345y", "#5cb8e8", 2, null],
  [109, "@mtzl__vv", "#d94f7a", 0, null],
  [110, "@its_meee_sa3d", "#e8a13a", 1, null],
  [111, "@hosni2865", "#7ac74f", 2, null],
  [112, "@ka_wt_ar114", "#4a6fd0", 0, null],
  [113, "@marwa_ouanaya14", "#3a9ad8", 1, null],
  [114, "@yasmina_d2014", "#e86a2a", 2, null],
  [115, "@imrane_bachar__", "#3f9a4a", 0, null],
  [116, "@mo__mmed_farss", "#e86a92", 1, null],
  [117, "@mohamad241952", "#12808a", 2, null],
  [118, "@nada._.lgr", "#f2b230", 0, null],
  [119, "@frdaous_14", "#9a6fe0", 1, null],
  [120, "@nada532816", "#35c2a0", 2, null],
  [121, "@sydrh412", "#5b7fd0", 0, null],
  [122, "@toxico__o_", "#e85a4a", 1, "mechanic"],
  [123, "@maysam_aborideh", "#2ea88a", 2, null],
  [124, "@fati.malaabadla10", "#5cb8e8", 0, null],
  [125, "@3skari.2008", "#d94f7a", 1, null],
  [126, "@fatiharachid31", "#e8a13a", 2, null],
  [127, "@angelicspirit2027", "#7ac74f", 0, "restaurant"],
  [128, "@bennani____007", "#4a6fd0", 1, null],
  [129, "@doooooojaaa", "#3a9ad8", 2, null],
  [130, "@ayoubb_bnn", "#e86a2a", 0, null],
  [131, "@smaail12372", "#3f9a4a", 1, null],
  [132, "@fatima_zahra20131", "#e86a92", 2, null],
  [133, "@diniz_aaaaa", "#12808a", 0, null],
  [134, "@____v1______x_________", "#f2b230", 1, null],
  [135, "@mawhiba_madfona", "#9a6fe0", 2, null],
  [136, "@imrmarzak2014", "#35c2a0", 0, null],
  [137, "@chochita_chams", "#5b7fd0", 1, null],
  [138, "@za.yd1070", "#e85a4a", 2, null],
  [139, "@coatwin__59", "#2ea88a", 0, null],
  [140, "@mal_ika201116", "#5cb8e8", 1, null],
  [141, "@siha_mvvvv", "#d94f7a", 2, null],
  [142, "@abdo__vinome_15", "#e8a13a", 0, null],
  [143, "@omaima_ossad", "#7ac74f", 1, null],
  [144, "@nouhailabenjadd", "#4a6fd0", 2, null],
  [145, "@ranibelle___ranibelle", "#3a9ad8", 0, null],
  [146, "@azerty88361", "#e86a2a", 1, null],
  [147, "@houriya_7070", "#3f9a4a", 2, null],
  [148, "@hafsa__________2", "#e86a92", 0, null],
  [149, "@ismahan__princesse", "#12808a", 1, null],
  [150, "@maryamblbaroudi", "#f2b230", 2, null],
  [151, "@nissrin_elh_", "#9a6fe0", 0, null],
  [152, "@hmzbyh64", "#35c2a0", 1, null],
  [153, "@its._.zakaria20", "#5b7fd0", 2, null],
  [154, "@zakaryaachuor", "#e85a4a", 0, null],
  [155, "@jal.5_dn", "#2ea88a", 1, null],
  [156, "@zafix_10k", "#5cb8e8", 2, null],
  [157, "@brahim_patissre", "#d94f7a", 0, null],
  [158, "@faris_kasset0.4", "#e8a13a", 1, null],
  [159, "@wissal18049", "#7ac74f", 2, null],
  [160, "@its_me_zwiwna16", "#4a6fd0", 0, null],
  [161, "@hatim_2_9_2_3", "#3a9ad8", 1, null],
  [162, "@ra._.ya._.n._.uh", "#e86a2a", 2, null],
  [163, "@adam_el_bouzaidi", "#3f9a4a", 0, null],
  [164, "@bobo.50follow", "#e86a92", 1, null],
  [165, "@j_o_k_i_r_x_7637", "#12808a", 2, null],
  [166, "@ghafouuur__09", "#f2b230", 0, null],
  [167, "@yassni__16", "#9a6fe0", 1, null],
  [168, "@houdalila3", "#35c2a0", 2, "cook"],
  [169, "@mostaphakarim6", "#5b7fd0", 0, null],
  [170, "@mrakchiiabb", "#e85a4a", 1, null],
  [171, "@its__yahya.11", "#2ea88a", 2, null],
  [172, "@obsmahdi", "#5cb8e8", 0, null],
  [173, "@gangoan2024", "#d94f7a", 1, null],
  [174, "@lm3sab___11111", "#e8a13a", 2, null],
  [175, "@allllll9irch__v2", "#7ac74f", 0, null],
  [176, "@no____revex", "#4a6fd0", 1, null],
  [177, "@dimaalla6", "#3a9ad8", 2, null],
  [178, "@_firdaus_1234_", "#e86a2a", 0, null],
  [179, "@k60286589", "#3f9a4a", 1, null],
  [180, "@cherry_al_fake", "#e86a92", 2, "cake"],
  [181, "@hasnaelmajnona", "#12808a", 0, "birthday"],
  [182, "@l_i_n_a.cute", "#f2b230", 1, "doctor"],
  [183, "@hc_v00", "#9a6fe0", 2, null],
  [184, "@mohameeeeed_280", "#35c2a0", 0, null],
  [185, "@_marwantentaoui_", "#5b7fd0", 1, null],
  [186, "@salma775415", "#e85a4a", 2, null],
  [187, "@nigro_ali2727", "#2ea88a", 0, null],
  [188, "@not___ur.boy", "#5cb8e8", 1, null],
  [189, "@samiyozi8", "#d94f7a", 2, null],
  [190, "@toufik_____ouak", "#e8a13a", 0, null],
  [191, "@mostafa_lamin2", "#7ac74f", 1, null],
  [192, "@liiiil.moon", "#4a6fd0", 2, null],
  [193, "@isl_rg_", "#3a9ad8", 0, null],
  [194, "@brahimhz__29", "#e86a2a", 1, null],
  [195, "@os1ma_exe.1", "#3f9a4a", 2, null],
  [196, "@wldxx7", "#e86a92", 0, null],
  [197, "@___yahyyaaaaa____", "#12808a", 1, null],
  [198, "@zemouriatef", "#9a6fe0", 0, null],
  [199, "@mohamedab3334", "#35c2a0", 1, null],
  [200, "@mfywzy3689", "#5b7fd0", 2, null],
  [201, "@deer9392026", "#e85a4a", 0, null],
  [202, "@sohil2an7", "#2ea88a", 1, null],
  [203, "@_farah_queen_05", "#5cb8e8", 2, null],
  [204, "@lalak59", "#d94f7a", 0, null],
  [205, "@df.hafsa", "#e8a13a", 1, null],
  [206, "@hassan__7731", "#7ac74f", 2, null],
  [207, "@yaa.7yaa", "#4a6fd0", 0, null],
  [208, "@houda_2285", "#3a9ad8", 1, null],
  [209, "@ilyass88453", "#e86a2a", 2, null],
  [210, "@dolphin.5652494", "#3f9a4a", 0, null],
  [211, "@yahya105368", "#e86a92", 1, null],
  [212, "@xxv_xchadi", "#12808a", 2, null],
  [213, "@hatima___59", "#f2b230", 0, null],
  [214, "@ayoub_lbrihi", "#9a6fe0", 1, null],
  [215, "@sara359263", "#35c2a0", 2, null],
  [216, "@1_x_youssf_x_1", "#5b7fd0", 0, null]
];
// sector geometry: phi measured from north, rotating east around fountain
// Saad fix 2026-12-22: sectors CLOSE together like a quarter circle around
// fountain (centres -50/0/+50deg, no empty gaps); circle completes at 500.
const SECTORS = [{ phi: -50 * Math.PI / 180, first: 1, rows: 10 }, { phi: 0, first: 101, rows: 10 }, { phi: 50 * Math.PI / 180, first: 201, rows: 10 }];
const R0 = 66, ROW_D = 11, COL_D = 6.4;
const sectorDir = (phi) => [Math.sin(phi), -Math.cos(phi)];       // outward from fountain
const sectorTan = (phi) => [Math.cos(phi), Math.sin(phi)];        // along the row
export const CITY = {
  houses: houseDefs.map(([n, name, color, roof, role], i) => {
    const sec = n <= 100 ? SECTORS[0] : n <= 200 ? SECTORS[1] : SECTORS[2];
    const k = n - sec.first, row = Math.floor(k / 10), col = k % 10;
    const u = (col - 4.5) * COL_D, v = R0 + row * ROW_D + (u * u) / 220; // slight arc bend
    const d = sectorDir(sec.phi), t = sectorTan(sec.phi);
    const x = d[0] * v + t[0] * u, z = d[1] * v + t[1] * u;
    const rot = Math.atan2(-x, -z); // facade + sign face the fountain
    return { i, n, x, z, y: 0, rot, name, color, roof, back: false, founder: n <= 100, role,
      sector: n <= 100 ? 0 : n <= 200 ? 1 : 2, row, col, w: role ? 6.8 : 5.6, d: 4.6, h: role ? 7.2 : 6.0 + (i % 3) * 0.6 };
  }),
  stalls: [0,1,2,3,4,5].map((i) => { const a = 2.2 + i * 0.42;
    return { i, x: Math.cos(a)*14.5, z: Math.sin(a)*14.5, rot: Math.atan2(-Math.cos(a), -Math.sin(a)),
      awn: [['#c23b2e','#f4e3c2'],['#12808a','#f4e3c2'],['#e8a13a','#fff3d6'],['#3f9a4a','#f4e3c2'],['#7a4fd0','#f4e3c2'],['#d94f7a','#fff3d6']][i] }; }),
  lamps: Array.from({length:12},(_,i)=>{ const a=i/12*Math.PI*2; let x=Math.cos(a)*17.5; const z=Math.sin(a)*17.5;
    if (z > 14 && Math.abs(x) < 4) x = 6.5; return [x, z]; }),
  palms: Array.from({length:8},(_,i)=>{ const a=1.2+i/8*Math.PI*1.4; let x=Math.cos(a)*11.5; const z=Math.sin(a)*11.5;
    if (z > 3 && Math.abs(x) < 10) x = (x < 0 ? -1 : 1) * 13.5;   // clear of ceremony stage
    return [x, z]; }),
};
// Saad fix: stadium FAR from houses, own distant place + own road (like mall)
export const STADIUM = { x: -172, z: 128, rot: 0.3 };
// Saad fix: mall FAR from houses, own distant place + own road
export const MALL = { x: 178, z: 118, rot: -0.3 };
// planted trees: south avenue (planting crews work here) + plaza ring + block fronts
export const TREES = [];
for (let i = 0; i < 5; i++) for (const sx of [-9, 9]) TREES.push({ x: sx, z: 12 + i * 7, s: 1.35 + (i % 3) * 0.16 });
for (let i = 0; i < 10; i++) { const a = 0.5 + i / 10 * Math.PI * 1.25; TREES.push({ x: Math.cos(a)*25, z: Math.sin(a)*25, s: 0.95 + (i % 4) * 0.1 }); }
for (let i = 0; i < 14; i++) { const phi = -0.95 + i * 0.145, d = sectorDir(phi);
  TREES.push({ x: d[0]*52, z: d[1]*52, s: 0.9 + (i % 3) * 0.12 }); }
export const doorPos = (h, out = 1.15) => [h.x + Math.sin(h.rot)*(h.d/2+out), h.z + Math.cos(h.rot)*(h.d/2+out)];

// ---------- timeline (adjust DUR to match Enzo voice; TOTAL derives) ----------
// finished stadium -> contest announcement -> how to join -> new houses -> finale
export const STAD_A = 0;
export const CON_A = DUR.stad;
export const JOIN_A = CON_A + DUR.contest;
export const TOUR_A = JOIN_A + DUR.join;
export const FIN_A = TOUR_A + DUR.stop * STOPS.length;
export const PEDESTAL = [STADIUM.x, STADIUM.z + 48];   // empty statue pedestal in front of stadium (x,z)
const HOUSE_ON = CITY.houses.map((h) => TOUR_A + STOPS.findIndex(([a, b]) => h.n >= a && h.n <= b) * DUR.stop + 50);
export const houseOn = (i) => HOUSE_ON[i];
const WHO = ['hero','sara','yassine','omar','lina','nour','karim','salma','adam','rami','dounia','bilal','ines','civA','civB','civC','workA','workB'];
export const RESIDENTS = CITY.houses
  .filter((h) => h.i % 5 === 0 || h.role)
  .map((h, k) => ({ who: WHO[k % WHO.length], house: h.i, appear: 5, seed: 3 + k }));

// ---------- contest state: confetti only (NO match, pedestal stays EMPTY) ----------
export const contestAt = (f) => ({
  confetti: Math.max(
    smooth(ramp(f, CON_A + 30, CON_A + 100)) * (f < TOUR_A ? 0.8 : 0.25),
    f >= FIN_A ? 0.55 * smooth(ramp(f, FIN_A, FIN_A + 60)) : 0),
});
const PRESETS = {
  arrival: { az: 118, el: 34, sky: '#c4d6f2', ground: '#9a8262', hemi: 1.12, sun: '#ffe9c4', sunI: 2.45, fog: '#e2d4b4', fogNear: 120, fogFar: 1100,
    skyTop: '#4a90d8', skyHor: '#f0dcb0', sat: 0.95, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 46 },
  day: { az: 135, el: 48, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.18, sun: '#fff1dc', sunI: 2.55, fog: '#cadcf0', fogNear: 140, fogFar: 1300,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.12, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.18, shadowExt: 48 },
  // ep.5 fix: softened golden — was a heavy orange wash over sky/sand/fog
  golden: { az: 62, el: 24, sky: '#c4d2ea', ground: '#8a7c60', hemi: 1.12, sun: '#ffd9a8', sunI: 2.55, fog: '#e2d2b4', fogNear: 160, fogFar: 1300,
    skyTop: '#5f8fd2', skyHor: '#eed3ac', sunDisc: '#fff0c8', sunSize: 0.003, sat: 1.08, gain: '#fff8ee', waterDeep: '#2e5a86', waterShal: '#6ab0c8', glint: '#ffe2a8', vig: 0.18, shadowExt: 48 },
};
export const LIGHTS = PRESETS;
const LKEYS = [[0,'day'],[CON_A,'day'],[FIN_A,'day'],[FIN_A + Math.round(DUR.fin * 0.55),'golden'],[TOTAL - 1,'golden']];
const hexLerp = (a,b,t) => { const pa=[1,3,5].map(i=>parseInt(a.slice(i,i+2),16)), pb=[1,3,5].map(i=>parseInt(b.slice(i,i+2),16));
  return '#'+pa.map((v,i)=>Math.round(lerp(v,pb[i],t)).toString(16).padStart(2,'0')).join(''); };
export const lightFor = (S, f) => {
  let a=LKEYS[0], b=LKEYS[LKEYS.length-1];
  for (let i=0;i<LKEYS.length-1;i++) if (f>=LKEYS[i][0] && f<=LKEYS[i+1][0]) { a=LKEYS[i]; b=LKEYS[i+1]; break; }
  const t=smooth(ramp(f,a[0],b[0])), A=PRESETS[a[1]], B=PRESETS[b[1]], L={};
  for (const k of Object.keys(B)) L[k]=typeof B[k]==='number'?lerp(A[k]??B[k],B[k],t):(String(B[k]).startsWith('#')?hexLerp(A[k]||B[k],B[k],t):B[k]);
  return L;
};
// ---------- camera: one continuous slow move, stops on each ~30 ----------
const stopCam = (s) => {
  const [a, b] = STOPS[s], hs = CITY.houses.slice(a - 1, b);
  const cx = hs.reduce((v,h)=>v+h.x,0)/hs.length, cz = hs.reduce((v,h)=>v+h.z,0)/hs.length;
  const phi = SECTORS[hs[0].sector].phi, d = sectorDir(phi);
  const rows = new Set(hs.map(h=>h.row)).size;
  const dist = 78, hgt = 30; // ep.6: wider stops, all new names readable, none cropped
  return { pos: [cx - d[0]*dist, hgt, cz - d[1]*dist], look: [cx, 5.2, cz], fov: 72 };
};
const KEYS = [
  { f: 0,              pos: [STADIUM.x + 58, 46, STADIUM.z + 148], look: [STADIUM.x, 4, STADIUM.z], fov: 62 },
  { f: CON_A,          pos: [STADIUM.x - 44, 20, STADIUM.z + 66], look: [STADIUM.x, 5, STADIUM.z + 10], fov: 62 },
  { f: CON_A + 130,    pos: [PEDESTAL[0], 9, PEDESTAL[1] + 58], look: [PEDESTAL[0], 4.2, PEDESTAL[1]], fov: 58 },
  { f: JOIN_A,         pos: [PEDESTAL[0] - 30, 10, PEDESTAL[1] + 48], look: [PEDESTAL[0], 4.2, PEDESTAL[1]], fov: 58 },
  { f: JOIN_A + 130,   pos: [PEDESTAL[0] + 30, 9, PEDESTAL[1] + 52], look: [PEDESTAL[0], 4.6, PEDESTAL[1]], fov: 58 },
  { f: TOUR_A,         pos: [-24, 44, 205], look: [0, 3, -30], fov: 62 },
];
const mixCam = (A, B, u) => ({ pos: A.pos.map((v,i)=>lerp(v,B.pos[i],u)),
  look: A.look.map((v,i)=>lerp(v,B.look[i],u)), fov: lerp(A.fov, B.fov, u) });
export const camAt = (f) => {
  let c;
  if (f < TOUR_A) {
    let a = KEYS[0], b = KEYS[KEYS.length-1];
    for (let i=0;i<KEYS.length-1;i++) if (f>=KEYS[i].f && f<=KEYS[i+1].f) { a=KEYS[i]; b=KEYS[i+1]; break; }
    c = mixCam(a, b, smooth(ramp(f, a.f, b.f)));
  } else if (f < FIN_A) {
    const s = Math.min(STOPS.length - 1, Math.floor((f - TOUR_A) / DUR.stop)), t = (f - TOUR_A) - s * DUR.stop;
    const cur = stopCam(s);
    if (t < 45) { const prev = s === 0 ? KEYS[KEYS.length-1] : stopCam(s - 1);
      c = mixCam(prev, cur, smooth(t / 45));
    } else { // HOLD: near-still slow drift so names can be read/searched
      const u = (t - 45) / (DUR.stop - 45), phi = SECTORS[CITY.houses[STOPS[s][0]-1].sector].phi, tn = sectorTan(phi);
      c = { pos: [cur.pos[0] + tn[0]*Math.sin(u*Math.PI)*2.2, cur.pos[1] + Math.sin(u*Math.PI)*1.2,
                   cur.pos[2] + tn[1]*Math.sin(u*Math.PI)*2.2], look: cur.look, fov: cur.fov };
    }
  } else {
    const A = stopCam(STOPS.length - 1), u = (f - FIN_A) / (TOTAL - 1 - FIN_A), t = smooth(u);
    // ep.5 fix: closer SW-diagonal finale (was [0,168,368] due south, houses tiny).
    // Diagonal projected width is narrower, so all 197 + fountain + stadium +
    // mall stay in frame closer; facades of both sectors face this camera.
    // Look eases to centre faster than position so the city is centred by f1900.
    const B = { pos: [-196, 172, 292], look: [-12, -10, -6], fov: 62 }; // finale: quarter-circle sectors + far stadium/mall + centre tower
    c = mixCam(A, B, t);
    const tl = smooth(Math.min(1, u * 1.7));
    c.look = A.look.map((v, i) => lerp(v, B.look[i], tl));
  }
  c.shadowAt = c.look; return c;
};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
export const dofAt=(f)=>{ const C=camAt(f); return { focus: dist(C.pos,C.look), cinf: 1.1 }; };
export const worldAt = (f) => {
  const s = f >= TOUR_A && f < FIN_A ? Math.min(STOPS.length - 1, Math.floor((f - TOUR_A) / DUR.stop)) : -1;
  const t = s >= 0 ? (f - TOUR_A) - s * DUR.stop : 0;
  return {
  houses: CITY.houses.map((h)=>{
    if (s < 0) return 1;
    const inStop = (k) => h.n >= STOPS[k][0] && h.n <= STOPS[k][1];
    if (t < 45 && s > 0) { const u = smooth(t/45);
      return lerp(inStop(s-1) ? 1 : 0.32, inStop(s) ? 1 : 0.32, u); }
    return inStop(s) ? 1 : 0.32;
  }),
  gold: CITY.houses.map((h)=> h.founder ? 0.22 : (h.n >= 198 && s >= 0 ? 0.35 : 0)),
  crowns: CITY.houses.map(()=>0),
  stalls: CITY.stalls.map(()=>1),
  lamps: CITY.lamps.map(()=>1),
  fountain: 1,
  flags: 1,
  palms: 1,
  tower: 1,
  smoke: 1,
  trees: 1,
  stadBuild: 1,                              // stadium FINISHED
  mallBuild: 0.8 + 0.1 * ramp(f, 0, TOTAL),  // mall still building, progressing slightly
  contest: contestAt(f),
  tumble: null, shutter: 0, f,
  };
};
const R=(T,who,o,pos,extra={})=>({key:(typeof who==='string'?who:who.tunic)+JSON.stringify(o),draw:(p)=>T.romanFront(p,who,o),x:pos[0],y:pos[1]||0,z:pos[2],ground:0,...extra});
const waveOpts=(f,seed)=>({R:'wave',wv:q(Math.sin(Math.floor(f/3)*0.55+seed),2)});
const clapOpts=(f,seed)=>({L:'clap',R:'clap',clap:q(0.5+0.5*Math.sin(Math.floor(f/2)*0.62+seed*1.7),2)});
export const actorsAt=(f,T)=>{
  const out=[], fq=Math.floor(f/3)*3, tint=f>FIN_A+120?'#ffe2c8':'#ffffff';
  for (const r of RESIDENTS){
    const h=CITY.houses[r.house], id=idle(fq,r.seed), dirx=Math.sin(h.rot), dirz=Math.cos(h.rot);
    const tang=Math.sin(f*0.011+r.seed*1.7)*2.6;
    const x=h.x+dirx*5.2 - dirz*tang, z=h.z+dirz*5.2 + dirx*tang;
    const walking=Math.abs(Math.cos(f*0.011+r.seed*1.7))>0.3;
    const celebrate=f>FIN_A+60, featured=!!h.role;
    const o={seed:r.seed,expr:celebrate?'laugh':(fq+r.seed)%150<60?'grin':'smile',blink:blinkAt(fq,r.seed),
      bob:q(id.bob+(walking?Math.abs(Math.sin(f*0.57+r.seed))*0.05:0),3),tilt:q(id.tilt,1),headTilt:q(id.headTilt,1),
      step:walking?q((f/11+r.seed*0.37)%1,2):0,
      ...(celebrate?{L:'up',R:'up'}:featured?waveOpts(f,r.seed):walking?{L:'hang',R:'hang'}:waveOpts(f,r.seed+40))};
    out.push(R(T,r.who,o,[x,0,z],{s:0.98,tint,order:2}));
  }
  // mall crew keeps building (stadium is FINISHED: no stadium crew/crane)
  const crews=[];
  for (let i=0;i<8;i++) crews.push({who:i%2?'workB':'workA',x:MALL.x-14+i*4,z:MALL.z-14,seed:80+i,pose:i%3?'reach':'lift'});
  for (let i=0;i<6;i++) crews.push({who:['sara','lina','nour','salma','dounia','ines'][i],x:MALL.x-10+i*4.2,z:MALL.z-19.5,seed:95+i,pose:'wave'});
  for (const c of crews){
    const id=idle(fq,c.seed), lift=q(0.5+0.5*Math.sin(f*0.09+c.seed),2);
    const o={seed:c.seed,expr:'grin',blink:blinkAt(fq,c.seed),
      bob:q(id.bob+Math.abs(Math.sin(f*0.12+c.seed))*0.03,3),
      tilt:q(id.tilt+(c.pose==='reach'?4:0),1),headTilt:q(id.headTilt,1),step:0,lift,
      ...(c.pose==='wave'?waveOpts(f,c.seed):c.pose==='lift'?{L:'lift',R:'lift'}:{L:'reach',R:'reach'})};
    out.push(R(T,c.who,o,[c.x,0,c.z],{s:1.28,tint,order:2}));
  }
  // ---- CONTEST cast at the empty pedestal (present until tour; NO match) ----
  if (f < TOUR_A) {
    const BOYS=['hero','yassine','omar','karim','adam','rami','bilal','civA','workA','workB','hero'];
    const GIRLS=['sara','lina','nour','salma','dounia','ines','civB','civC','sara','lina','nour'];
    const team=(list,side,tintC,seed0)=>{
      list.forEach((who,i)=>{
        const row=Math.floor(i/6), k=i%6;
        const x=PEDESTAL[0]+side*(7.5+k*2.6), z=PEDESTAL[1]+2.5-row*3.2;
        const seed=seed0+i, id=idle(fq,seed);
        const bounce=Math.abs(Math.sin(f*0.3+seed))*0.09;
        const o={seed,expr:i%3?'grin':'laugh',blink:blinkAt(fq,seed),
          bob:q(id.bob+bounce,3),tilt:q(id.tilt,1),headTilt:q(id.headTilt,1),step:0,
          ...(i%4===1?clapOpts(f,seed):waveOpts(f,seed))};
        out.push(R(T,who,o,[x,0,z],{s:1.5,tint:tintC,order:3}));
      }); };
    team(BOYS,-1,'#cfe4ff',400);   // boys left, blue tint
    team(GIRLS,1,'#ffd6e8',450);   // girls right, pink tint
    // crowd arcs behind camera-side of pedestal, clapping/waving (join segment)
    for (let i=0;i<24;i++){
      const row=Math.floor(i/12), k=i%12;
      const x=PEDESTAL[0]-16.5+k*3, z=PEDESTAL[1]+15+row*3.4;
      const seed=500+i, id=idle(fq,seed);
      const o={seed,expr:'grin',blink:blinkAt(fq,seed),
        bob:q(id.bob+Math.abs(Math.sin(f*0.28+seed))*0.07,3),tilt:q(id.tilt,1),headTilt:q(id.headTilt,1),step:0,
        ...(f>=JOIN_A?waveOpts(f,seed):clapOpts(f,seed))};
      out.push(R(T,WHO[(i*5)%WHO.length],o,[x,0,z],{s:1.35+row*0.12,tint,order:2}));
    }
  }
  return out;
};
const FX=(key,draw,pos,s,extra={})=>({key,draw,x:pos[0],y:pos[1],z:pos[2],s,blob:false,shadow:false,order:5,ground:0,...extra});
export const fxAt=(f,T)=>{
  const out=[];
  for (const h of CITY.houses){ const t0=HOUSE_ON[h.i];
    if (f>=t0 && f<t0+26){ const [dx,dz]=doorPos(h,0.7), t=q((f-t0)/26,2);
      out.push(FX('spark'+t,(p)=>T.fxSparkle(p,t),[dx,2.2,dz],1.7)); } }
  if (f>=FIN_A+40) for (let i=0;i<=7;i++){ const t0=FIN_A+50+i*22;
    if (f>=t0 && f<t0+40){ const h=CITY.houses[[0,30,60,99,133,150,197,215][i]], t=q((f-t0)/40,2);
      out.push(FX('gspark'+t,(p)=>T.fxSparkle(p,t,'#ffe98a'),[h.x,h.h+1.6,h.z],2.4)); } }
  return out;
};
