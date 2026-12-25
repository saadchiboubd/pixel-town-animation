// Follower City ep.7 — THE MATCH: boys vs girls 11v11 in the finished stadium,
// boys win 3-2 with a last-minute (90') winner, statue celebration on the
// pedestal, then NEW residents 217-231 at END (organized list overlay).
// Teams/scorers from ../teams.json. 231 residents total.
// STYLE-LOCK: Enzo voice, music -16.5dB / SFX -17.7dB, names only above
// houses, one continuous camera, 1080x1920 30fps, no birds, grounded y=0.
import { M, idle, blinkAt, q, clamp, lerp, ramp } from './motion.js';
export const FPS = 30, DECK = 0;
// ep8 v2 REAL final roster: 1800f / 60s @30fps. 2 teachers + 5 officers (forever____y10, __mar__yam69 officers; v_3_abde teacher — per Saad).
// Real added content, no slow-motion. Keep middle name card + spoken thanks once; NO finale thanks.
export const TOTAL = 2190; // 73s = Enzo v3 voice 73.06s; main.js remaps 2190->2370 internal cue timeline
export const HOOK_A=0, EXPAND_A=570, SCHOOL_A=660, CLASS_A=900, TRAVEL_A=1140, POLICE_A=1320, LIFE_A=1830, HOUSES_A=2040, FIN_A=2040;
export const SHOTS = [{ id: 'one', a: 0, b: TOTAL - 1 }];
export const shotAt = (f) => SHOTS[0];
const smooth = M.smooth;
export const PLAZA = [0, 0];
const houseDefs = [
  [1, "@d_o_h_a___19__", "#3a9ad8", 0, null],
  [2, "@yas_mi_n16", "#e86a2a", 1, null],
  [3, "@omer__________35", "#3f9a4a", 2, null],
  [4, "@sp.yassir", "#e86a92", 0, null],
  [6, "@__mar__yam69", "#12808a", 1, null],
  [7, "@its__adem.br2011", "#f2b230", 2, null],
  [8, "@1l45p", "#9a6fe0", 0, null],
  [9, "@27rayan27", "#35c2a0", 1, null],
  [10, "@zmagri_______tfa_", "#5b7fd0", 2, "bakery"],
  [11, "@assiabolkaid", "#e85a4a", 0, null],
  [12, "@ot5.n", "#2ea88a", 1, "mechanic"],
  [13, "@_mexi3", "#5cb8e8", 2, null],
  [14, "@nvm.xmmm", "#d94f7a", 0, null],
  [15, "@abdo.xx1666", "#e8a13a", 1, null],
  [16, "@samirmohamedamine888", "#7ac74f", 2, null],
  [18, "@maryam163070", "#4a6fd0", 0, null],
  [19, "@a.a_lj505", "#3a9ad8", 1, null],
  [20, "@_a10kt", "#e86a2a", 2, null],
  [21, "@s_i_r_j_y_o._.59", "#3f9a4a", 0, null],
  [22, "@abdou767841", "#e86a92", 1, null],
  [23, "@iyed_____dabbebi", "#12808a", 2, null],
  [24, "@a_b_d_o_141", "#f2b230", 0, null],
  [25, "@yaniiis_am", "#9a6fe0", 1, null],
  [26, "@wared_a_khamis", "#35c2a0", 2, "mechanic"],
  [28, "@qssc.a", "#5b7fd0", 0, null],
  [29, "@zoubir.__.31", "#e85a4a", 1, null],
  [30, "@_pj0c", "#2ea88a", 2, null],
  [31, "@bale___hmz", "#5cb8e8", 0, "mayor"],
  [32, "@ine_salisa", "#d94f7a", 1, "tailor"],
  [33, "@sm2015309", "#e8a13a", 2, null],
  [34, "@abrahymalshakr", "#7ac74f", 0, null],
  [35, "@abdelghani_belbashir_", "#4a6fd0", 1, null],
  [36, "@prim._avera", "#3a9ad8", 2, null],
  [37, "@yassin_iko_01", "#e86a2a", 0, "school"],
  [38, "@magouuuu7", "#3f9a4a", 1, null],
  [40, "@mrriou10", "#e86a92", 2, null],
  [41, "@ah_me2011", "#12808a", 0, null],
  [42, "@whikkkkbo", "#f2b230", 1, null],
  [43, "@walid_17_16", "#9a6fe0", 2, null],
  [44, "@ha__jora23", "#35c2a0", 0, null],
  [45, "@fassy.ael", "#5b7fd0", 1, null],
  [46, "@hamza_elguennouny", "#e85a4a", 2, "electrician"],
  [47, "@norddine_47_17", "#2ea88a", 0, null],
  [48, "@hodayfa__33", "#5cb8e8", 1, null],
  [50, "@israe_touria", "#d94f7a", 2, null],
  [51, "@kakachi____04", "#e8a13a", 0, null],
  [52, "@swi____mo___m9", "#7ac74f", 1, null],
  [53, "@abed_is_9a", "#4a6fd0", 2, null],
  [54, "@mohammed_hanouch", "#3a9ad8", 0, null],
  [55, "@ilyas_20068", "#e86a2a", 1, null],
  [56, "@216_ghazi", "#3f9a4a", 2, null],
  [57, "@bouyanfiffadoua", "#e86a92", 0, null],
  [58, "@fat._.ma._.hlm", "#12808a", 1, null],
  [59, "@2015_n92", "#f2b230", 2, null],
  [61, "@bensidikhamissa098", "#9a6fe0", 0, null],
  [62, "@mehdi_ouberri_", "#35c2a0", 1, null],
  [63, "@x._.ray._.67", "#5b7fd0", 2, null],
  [64, "@redo___kr", "#e85a4a", 0, null],
  [65, "@abdelouahebabdelouaheb1", "#2ea88a", 1, "cook"],
  [66, "@imon_hfby", "#5cb8e8", 2, null],
  [67, "@melis.sa232323", "#d94f7a", 0, null],
  [68, "@adam910397", "#e8a13a", 1, null],
  [69, "@nas_rou_9566", "#7ac74f", 2, null],
  [70, "@brahime_bak_57", "#4a6fd0", 0, null],
  [72, "@inas28499", "#3a9ad8", 1, null],
  [73, "@__luuux__0", "#e86a2a", 2, null],
  [74, "@aymen.9013", "#3f9a4a", 0, null],
  [75, "@lina.la40", "#e86a92", 1, null],
  [76, "@prlan8477", "#12808a", 2, null],
  [77, "@nihalll_elf", "#f2b230", 0, null],
  [78, "@lfasya_2012", "#9a6fe0", 1, null],
  [79, "@sousou353804", "#35c2a0", 2, null],
  [80, "@elhaiknaoual", "#5b7fd0", 0, "teacher"],
  [81, "@abde_znt9_48", "#e85a4a", 1, null],
  [82, "@yvvvhyvva", "#2ea88a", 2, "police"],
  [84, "@maysam_aborideh", "#5cb8e8", 0, null],
  [85, "@_ayman_700", "#d94f7a", 1, null],
  [86, "@yassine_abar1234", "#e8a13a", 2, null],
  [87, "@mehdi_el_mk", "#7ac74f", 0, "barber"],
  [88, "@djayjai_", "#4a6fd0", 1, null],
  [89, "@karm_ashrabi", "#3a9ad8", 2, null],
  [90, "@fatimazzahra._.aa", "#e86a2a", 0, "teacher"],
  [91, "@elephant.62931961", "#3f9a4a", 1, null],
  [92, "@othman__bourik7", "#e86a92", 2, null],
  [94, "@tues___me", "#12808a", 0, null],
  [95, "@zaka_riya_38", "#f2b230", 1, null],
  [96, "@penguin.5313009", "#9a6fe0", 2, null],
  [97, "@soso_dz1234567890", "#35c2a0", 0, null],
  [98, "@samira__er09", "#5b7fd0", 1, null],
  [99, "@unconnue._.20", "#e85a4a", 2, "teacher"],
  [100, "@maroin__officail", "#2ea88a", 0, null],
  [101, "@raef__21", "#5cb8e8", 1, null],
  [102, "@mhd.exxef", "#d94f7a", 2, null],
  [103, "@mhmdmshwr93", "#e8a13a", 0, null],
  [105, "@abrami.cn37", "#7ac74f", 1, null],
  [106, "@fasi______naim_____17", "#4a6fd0", 2, null],
  [107, "@rinconi__1253", "#3a9ad8", 0, "security"],
  [108, "@ihsene_ben_256", "#e86a2a", 1, null],
  [109, "@ysyn42185", "#3f9a4a", 2, null],
  [110, "@sinjo.xx.1111", "#e86a92", 0, "beauty"],
  [111, "@adam.v2.2029", "#12808a", 1, null],
  [112, "@raouf_nm112", "#f2b230", 2, null],
  [113, "@v1__abdo___22", "#9a6fe0", 0, "teacher"],
  [114, "@khawla91324", "#35c2a0", 1, null],
  [116, "@swi.__.nti.__.za", "#5b7fd0", 2, null],
  [117, "@aya202715", "#e85a4a", 0, null],
  [118, "@_1_ilyas", "#2ea88a", 1, null],
  [119, "@mla12345y", "#5cb8e8", 2, null],
  [120, "@mtzl__vv", "#d94f7a", 0, null],
  [121, "@its_meee_sa3d", "#e8a13a", 1, null],
  [122, "@hosni2865", "#7ac74f", 2, null],
  [123, "@ka_wt_ar114", "#4a6fd0", 0, null],
  [124, "@marwa_ouanaya14", "#3a9ad8", 1, null],
  [125, "@yasmina_d2014", "#e86a2a", 2, null],
  [127, "@imrane_bachar__", "#3f9a4a", 0, null],
  [128, "@mo__mmed_farss", "#e86a92", 1, null],
  [129, "@mohamad241952", "#12808a", 2, null],
  [130, "@nada._.lgr", "#f2b230", 0, null],
  [131, "@frdaous_14", "#9a6fe0", 1, null],
  [132, "@nada532816", "#35c2a0", 2, null],
  [133, "@sydrh412", "#5b7fd0", 0, null],
  [134, "@toxico__o_", "#e85a4a", 1, "mechanic"],
  [135, "@maysam_aborideh", "#2ea88a", 2, null],
  [136, "@fati.malaabadla10", "#5cb8e8", 0, null],
  [138, "@3skari.2008", "#d94f7a", 1, null],
  [139, "@fatiharachid31", "#e8a13a", 2, null],
  [140, "@angelicspirit2027", "#7ac74f", 0, "restaurant"],
  [141, "@bennani____007", "#4a6fd0", 1, null],
  [142, "@doooooojaaa", "#3a9ad8", 2, null],
  [143, "@ayoubb_bnn", "#e86a2a", 0, null],
  [144, "@smaail12372", "#3f9a4a", 1, null],
  [145, "@fatima_zahra20131", "#e86a92", 2, null],
  [146, "@diniz_aaaaa", "#12808a", 0, null],
  [147, "@____v1______x_________", "#f2b230", 1, null],
  [148, "@mawhiba_madfona", "#9a6fe0", 2, null],
  [150, "@imrmarzak2014", "#35c2a0", 0, null],
  [151, "@chochita_chams", "#5b7fd0", 1, null],
  [152, "@za.yd1070", "#e85a4a", 2, null],
  [153, "@coatwin__59", "#2ea88a", 0, null],
  [154, "@mal_ika201116", "#5cb8e8", 1, null],
  [155, "@siha_mvvvv", "#d94f7a", 2, null],
  [156, "@abdo__vinome_15", "#e8a13a", 0, null],
  [157, "@omaima_ossad", "#7ac74f", 1, null],
  [158, "@nouhailabenjadd", "#4a6fd0", 2, null],
  [160, "@ranibelle___ranibelle", "#3a9ad8", 0, null],
  [161, "@azerty88361", "#e86a2a", 1, null],
  [162, "@houriya_7070", "#3f9a4a", 2, null],
  [163, "@hafsa__________2", "#e86a92", 0, null],
  [164, "@ismahan__princesse", "#12808a", 1, null],
  [165, "@maryamblbaroudi", "#f2b230", 2, null],
  [166, "@nissrin_elh_", "#9a6fe0", 0, null],
  [167, "@hmzbyh64", "#35c2a0", 1, null],
  [168, "@its._.zakaria20", "#5b7fd0", 2, null],
  [169, "@zakaryaachuor", "#e85a4a", 0, null],
  [170, "@jal.5_dn", "#2ea88a", 1, null],
  [172, "@zafix_10k", "#5cb8e8", 2, null],
  [173, "@brahim_patissre", "#d94f7a", 0, null],
  [174, "@faris_kasset0.4", "#e8a13a", 1, null],
  [175, "@wissal18049", "#7ac74f", 2, null],
  [176, "@its_me_zwiwna16", "#4a6fd0", 0, null],
  [177, "@hatim_2_9_2_3", "#3a9ad8", 1, null],
  [178, "@ra._.ya._.n._.uh", "#e86a2a", 2, null],
  [179, "@adam_el_bouzaidi", "#3f9a4a", 0, null],
  [180, "@bobo.50follow", "#e86a92", 1, null],
  [182, "@j_o_k_i_r_x_7637", "#12808a", 2, null],
  [183, "@ghafouuur__09", "#f2b230", 0, null],
  [184, "@yassni__16", "#9a6fe0", 1, null],
  [185, "@houdalila3", "#35c2a0", 2, "cook"],
  [186, "@mostaphakarim6", "#5b7fd0", 0, null],
  [187, "@mrakchiiabb", "#e85a4a", 1, null],
  [188, "@its__yahya.11", "#2ea88a", 2, null],
  [189, "@obsmahdi", "#5cb8e8", 0, null],
  [190, "@gangoan2024", "#d94f7a", 1, null],
  [191, "@lm3sab___11111", "#e8a13a", 2, null],
  [193, "@allllll9irch__v2", "#7ac74f", 0, null],
  [194, "@no____revex", "#4a6fd0", 1, null],
  [195, "@dimaalla6", "#3a9ad8", 2, null],
  [196, "@_firdaus_1234_", "#e86a2a", 0, null],
  [197, "@k60286589", "#3f9a4a", 1, null],
  [198, "@cherry_al_fake", "#e86a92", 2, "cake"],
  [199, "@hasnaelmajnona", "#12808a", 0, "birthday"],
  [200, "@l_i_n_a.cute", "#f2b230", 1, "doctor"],
  [201, "@hc_v00", "#9a6fe0", 2, null],
  [202, "@mohameeeeed_280", "#35c2a0", 0, null],
  [204, "@_marwantentaoui_", "#5b7fd0", 1, null],
  [205, "@salma775415", "#e85a4a", 2, null],
  [206, "@nigro_ali2727", "#2ea88a", 0, null],
  [207, "@not___ur.boy", "#5cb8e8", 1, null],
  [208, "@samiyozi8", "#d94f7a", 2, null],
  [209, "@toufik_____ouak", "#e8a13a", 0, null],
  [210, "@mostafa_lamin2", "#7ac74f", 1, null],
  [211, "@liiiil.moon", "#4a6fd0", 2, null],
  [212, "@isl_rg_", "#3a9ad8", 0, null],
  [213, "@brahimhz__29", "#e86a2a", 1, null],
  [215, "@os1ma_exe.1", "#3f9a4a", 2, null],
  [216, "@wldxx7", "#e86a92", 0, null],
  [217, "@___yahyyaaaaa____", "#12808a", 1, null],
  [218, "@zemouriatef", "#9a6fe0", 0, null],
  [219, "@mohamedab3334", "#35c2a0", 1, null],
  [220, "@mfywzy3689", "#5b7fd0", 2, null],
  [221, "@deer9392026", "#e85a4a", 0, null],
  [222, "@sohil2an7", "#2ea88a", 1, null],
  [223, "@_farah_queen_05", "#5cb8e8", 2, null],
  [224, "@lalak59", "#d94f7a", 0, null],
  [226, "@df.hafsa", "#e8a13a", 1, null],
  [227, "@hassan__7731", "#7ac74f", 2, null],
  [228, "@yaa.7yaa", "#4a6fd0", 0, null],
  [229, "@houda_2285", "#3a9ad8", 1, null],
  [230, "@ilyass88453", "#e86a2a", 2, null],
  [231, "@dolphin.5652494", "#3f9a4a", 0, null],
  [232, "@yahya105368", "#e86a92", 1, null],
  [233, "@xxv_xchadi", "#12808a", 2, null],
  [234, "@hatima___59", "#f2b230", 0, null],
  [235, "@ayoub_lbrihi", "#9a6fe0", 1, null],
  [237, "@sara359263", "#35c2a0", 2, null],
    [216, "@1_x_youssf_x_1", "#5b7fd0", 0, null],
  [239, "@abdlmalkbkh", "#e85a4a", 1, null],
  [240, "@d___kkake", "#2ea88a", 2, null],
  [241, "@imadbizgane", "#5cb8e8", 0, null],
  [242, "@farah82699", "#d94f7a", 1, "doctor"],
  [243, "@x_yassine_ly", "#e8a13a", 2, null],
  [244, "@yassir.ait.messaad", "#7ac74f", 0, null],
  [245, "@chorok7024", "#4a6fd0", 1, null],
  [246, "@soufian_8304", "#3a9ad8", 2, null],
  [248, "@anwar_ait_oubaali1", "#e86a2a", 0, null],
  [249, "@yaakoub_481", "#3f9a4a", 1, null],
  [250, "@zahra_abaar", "#e86a92", 2, null],
  [251, "@na__vvvser__10", "#12808a", 0, null],
  [252, "@amn13009", "#f2b230", 1, null],
  [253, "@abdellah_kz1", "#9a6fe0", 2, null],
  [254, "@rhino.69645660", "#35c2a0", 0, null]
];
// v3 circular layout (Saad): houses ADJACENT/touching in concentric arc rows
// forming a filled quarter-disc around the fountain — no square blocks, no
// empty corners. Row counts grow with radius so arc spacing stays ~6.1.
const SECTORS = [{ phi: -40 * Math.PI / 180, first: 1 }, { phi: 0, first: 101 }, { phi: 40 * Math.PI / 180, first: 201 }];
const ROW_COUNTS = [16, 18, 20, 22, 24, 26, 28, 30, 32, 15]; // =231 (last row = new 217-231)
const sectorDir = (phi) => [Math.sin(phi), -Math.cos(phi)];
const sectorTan = (phi) => [Math.cos(phi), Math.sin(phi)];
const POS = [];
ROW_COUNTS.forEach((count, row) => {
  const v = 64 + row * 6.2, span = count * 6.1 / v; // ~87-98deg, centred north
  for (let col = 0; col < count; col++) {
    const phi = -span / 2 + (col + 0.5) * (span / count), d = sectorDir(phi);
    POS.push({ x: d[0] * v, z: d[1] * v, row, col, phi });
  }
});
export const CITY = {
  houses: houseDefs.map(([n, name, color, roof, role], i) => {
    const { x, z, row, col } = POS[i];
    const rot = Math.atan2(-x, -z);
    return { i, n, x, z, y: 0, rot, name, color, roof, back: false, founder: n <= 100, role,
      sector: 1, row, col, w: 5.95, d: 5.7, h: role ? 7.2 : 6.0 + (i % 3) * 0.6 };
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
export const SCHOOL = { x: -148, z: 26 };
export const POLICE = { x: 148, z: 26 };
export const HOSPITAL = { x: 0, z: 172 };
// planted trees: south avenue (planting crews work here) + plaza ring + block fronts
export const TREES = [];
for (let i = 0; i < 5; i++) for (const sx of [-9, 9]) TREES.push({ x: sx, z: 12 + i * 7, s: 1.35 + (i % 3) * 0.16 });
for (let i = 0; i < 10; i++) { const a = 0.5 + i / 10 * Math.PI * 1.25; TREES.push({ x: Math.cos(a)*25, z: Math.sin(a)*25, s: 0.95 + (i % 4) * 0.1 }); }
for (let i = 0; i < 14; i++) { const phi = -0.95 + i * 0.145, d = sectorDir(phi);
  TREES.push({ x: d[0]*52, z: d[1]*52, s: 0.9 + (i % 3) * 0.12 }); }
export const doorPos = (h, out = 1.15) => [h.x + Math.sin(h.rot)*(h.d/2+out), h.z + Math.cos(h.rot)*(h.d/2+out)];

// ---------- ep8 v2 timeline ----------
export const TEACHERS = ['wadie__tal_bi_44','v_3_abde'];
export const OFFICERS = ['jr___mk_','nihalll_elf','chochita_chams','forever____y10','__mar__yam69'];
export const teacherPos = (i) => [SCHOOL.x + (i - (TEACHERS.length - 1) / 2) * 6.2, 0.95, SCHOOL.z - 9.2];
export const kidPos = (i) => [SCHOOL.x + [-7.5,-2.5,2.5,7.5][i%4] + (i<4?-1.6:1.6), 0.55, SCHOOL.z - 6.5 + Math.floor(i/4)*5.2];
export const officerPos = (f,i) => {
  // real team of 5: each patrols a short stretch around his own post so all
  // five named officers stay in the close shot, names never overlapping
  const base = POLICE.x + (i - (OFFICERS.length - 1) / 2) * 5.7;
  const span = 1.2, speed = 0.045 + i*0.008;
  const u = ((f*speed + i*4) % (span*2));
  const x = base - span/2 + (u < span ? u : span*2-u);
  return [x, 0, POLICE.z + 20 + (i%2)*2.5];
};
const PRESETS = {
  day: { az: 135, el: 48, sky: '#c4d6f2', ground: '#55853f', hemi: 1.18, sun: '#fff1dc', sunI: 2.55, fog: '#cadcf0', fogNear: 140, fogFar: 1300,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.12, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.18, shadowExt: 52 },
  golden: { az: 62, el: 24, sky: '#c4d2ea', ground: '#6a8a4c', hemi: 1.12, sun: '#ffd9a8', sunI: 2.55, fog: '#e6dfba', fogNear: 160, fogFar: 1300,
    skyTop: '#5f8fd2', skyHor: '#eed3ac', sunDisc: '#fff0c8', sunSize: 0.003, sat: 1.08, gain: '#fff8ee', waterDeep: '#2e5a86', waterShal: '#6ab0c8', glint: '#ffe2a8', vig: 0.18, shadowExt: 52 },
};
export const LIGHTS = PRESETS;
const LKEYS = [[0,'day'],[2040,'day'],[TOTAL-1,'golden']];
const hexLerp = (a,b,t) => { const pa=[1,3,5].map(i=>parseInt(a.slice(i,i+2),16)), pb=[1,3,5].map(i=>parseInt(b.slice(i,i+2),16));
  return '#'+pa.map((v,i)=>Math.round(lerp(v,pb[i],t)).toString(16).padStart(2,'0')).join(''); };
export const lightFor = (S, f) => {
  let a=LKEYS[0], b=LKEYS[LKEYS.length-1];
  for (let i=0;i<LKEYS.length-1;i++) if (f>=LKEYS[i][0] && f<=LKEYS[i+1][0]) { a=LKEYS[i]; b=LKEYS[i+1]; break; }
  const t=smooth(ramp(f,a[0],b[0])), A=PRESETS[a[1]], B=PRESETS[b[1]], L={};
  for (const k of Object.keys(B)) L[k]=typeof B[k]==='number'?lerp(A[k]??B[k],B[k],t):(String(B[k]).startsWith('#')?hexLerp(A[k]||B[k],B[k],t):B[k]);
  return L;
};
// one continuous cinematic camera: fountain -> school road -> classroom -> police road -> finale
// CUE SYNC (Saad): visual lands BEFORE its word. Camera arrives early:
// school visible by f170 (word ~185), police HQ by f232 (word ~235),
// classroom/teachers/kids by f506 (sentence 521), HQ by f741 (756),
// officers f780 (word ~823), patrol car driving f800 (word ~907),
// fountain f976 (991), houses/signs f1194 (1209), finale wide+CTA f1429 (1444).
// No-repeat pass (Saad flagged identical stills): every segment changes
// angle AND action — school 3/4 exterior -> road travel east -> police
// east-side exterior -> high aerial both-roads name card -> classroom
// diagonal wide -> classroom close reverse angle -> HQ far wide ->
// officers close from east -> patrol car on road -> fountain residents ->
// house arcs close -> finale wide once (slow orbit, never a frozen repeat).
// v6 DRONE one-take: high wide swoop-in -> orbit child/mother -> rise pullback
// over street groups -> swoop down to door as it opens -> orbit/follow groups
// through door -> aerial orbit all-17 lobby -> follow to exam -> orbit bed ->
// close mother/child -> rise pullback hospital -> city aerial. No cuts.
const CAMKEYS = [
  // v8 TRUE drone path: INSIDE child room close mother/child -> pull back
  // through lobby -> out centre of OPEN door -> orbit staff+door outside ->
  // follow through door -> INSIDE lobby/exam arcs -> close happy mother/child
  // -> thank wide -> exit south, rise clear of roof, city aerial. No facade filming.
  [0,    [-6.5,4.2,HOSPITAL.z-1],[1.8,2.2,HOSPITAL.z+7.5],54],
  [170,  [0,3.9,HOSPITAL.z-4],[1.8,2.2,HOSPITAL.z+7.5],54],
  [320,  [6.5,4.2,HOSPITAL.z-1],[1.5,2.3,HOSPITAL.z+7],55],
  [430,  [7,5.2,HOSPITAL.z-4],[0,3.4,HOSPITAL.z-22],57],
  [560,  [5,5,HOSPITAL.z-10],[0,3.4,HOSPITAL.z-28],57],
  [660,  [13,7,HOSPITAL.z-42],[0,3,HOSPITAL.z-24],58],
  
  [830,  [0,7.5,HOSPITAL.z-46],[0,3,HOSPITAL.z-22],59],
  [980,  [-13,7,HOSPITAL.z-42],[0,3,HOSPITAL.z-18],58],
  [1100, [0,6.5,HOSPITAL.z-28],[0,2.8,HOSPITAL.z-8],57],
  [1220, [0,5.5,HOSPITAL.z-13],[0,2.6,HOSPITAL.z+4],57],
  [1400, [-10,7.5,HOSPITAL.z-13],[0,2.4,HOSPITAL.z+6],57],
  [1580, [10,7.5,HOSPITAL.z-13],[0,2.4,HOSPITAL.z+6],57],
  [1750, [-5,3.8,HOSPITAL.z-1],[1.8,2.1,HOSPITAL.z+7.5],53],
  [1920, [5,3.8,HOSPITAL.z-1],[1.8,2.1,HOSPITAL.z+7.5],53],
  [2050, [0,7.5,HOSPITAL.z-13],[0,2.6,HOSPITAL.z+5],58],
  [2150, [0,6,HOSPITAL.z-34],[0,5,HOSPITAL.z-12],59],
  [2260, [15,36,HOSPITAL.z-72],[0,8,HOSPITAL.z-5],61],
  [2369, [24,68,HOSPITAL.z-18],[0,0,34],64],
];
const smoother = (t) => { t=Math.max(0,Math.min(1,t)); return t*t*t*(t*(t*6-15)+10); };
export const camAt = (f) => {
  let a=CAMKEYS[0], b=CAMKEYS[CAMKEYS.length-1];
  for (let i=0;i<CAMKEYS.length-1;i++) if (f>=CAMKEYS[i][0] && f<=CAMKEYS[i+1][0]) { a=CAMKEYS[i]; b=CAMKEYS[i+1]; break; }
  const u=smoother((f-a[0])/Math.max(1,b[0]-a[0]));
  const c={ pos:a[1].map((v,i)=>lerp(v,b[1][i],u)), look:a[2].map((v,i)=>lerp(v,b[2][i],u)), fov:lerp(a[3],b[3],u) };
  // gentle living drift, never static
  c.pos[0]+=Math.sin(f*0.021)*0.35; c.pos[1]+=Math.sin(f*0.017+1)*0.22; c.roll=Math.sin(f*0.008)*1.6;
  c.shadowAt=c.look; return c;
};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
export const dofAt=(f)=>{ const C=camAt(f); return { focus: dist(C.pos,C.look), cinf: 1.1 }; };
export const worldAt = (f) => ({
  houses: CITY.houses.map(()=>1),
  gold: CITY.houses.map((h)=> h.founder ? 0.22 : 0),
  crowns: CITY.houses.map(()=>0),
  stalls: CITY.stalls.map(()=>1), lamps: CITY.lamps.map(()=>1),
  fountain: 1, flags: 1, palms: 1, tower: 1, smoke: 1, trees: 1,
  stadBuild: 1, mallBuild: 1,
  contest: { confetti: 0, excitement: 0.2, statue: 0 },
  tumble: null, shutter: 0, f,
});
// ---------- actors ----------
const R=(T,who,o,pos,extra={})=>({key:(extra.name||(typeof who==='string'?who:who.tunic))+JSON.stringify(o)+(extra.pose||''),draw:extra.draw||((p)=>T.romanFront(p,who,o)),x:pos[0],y:pos[1]||0,z:pos[2],ground:0,...extra});
// ep9 poses: lying = whole character rotated horizontal in-card (head left,
// feet right, under the 3D blanket); seated = legs cropped below card bottom
// so the card bottom sits on the chair seat.
const lyingDraw=(T,who,o)=>(p)=>{const g=p.g;g.save();g.translate(300,500);g.rotate(o.expr==='laugh'?Math.PI/2.35:Math.PI/2);g.scale(0.66,0.66);g.translate(-300,-560);T.romanFront(p,who,o);g.restore();};
const seatedDraw=(T,who,o)=>(p)=>{const g=p.g;g.save();g.translate(0,300);T.romanFront(p,who,o);g.restore();};
const waveOpts=(f,seed)=>({R:'wave',wv:q(Math.sin(Math.floor(f/3)*0.55+seed),2)});
const SKINS = ['#f5c9a0','#e8b088','#c99067','#a8744c','#8a5c3a','#ecd0b6'];
const HAIRS = ['#1e1714','#2b1a12','#5a3b2a','#241426','#7a4a26','#3b2a20'];
const TEACHER_COLS = ['#12808a','#e86a92','#7a4fd0','#e8a13a'];
export const actorsAt=(f,T)=>{
  const out=[], fq=Math.floor(f/3)*3;
  // plaza residents (hook + finale life)
  const WHO=['hero','sara','yassine','omar','lina','nour','karim','salma','adam','rami','dounia','bilal'];
  WHO.forEach((who,i)=>{
    const seed=40+i, id=idle(fq,seed), a=i/WHO.length*Math.PI*2 + f*0.0016;
    const x=Math.cos(a)*(10+(i%3)*2.4), z=Math.sin(a)*(10+(i%3)*2.4)+4;
    const walking=i%3!==0;
    const o={seed,expr:'smile',blink:blinkAt(fq,seed),
      bob:q(id.bob+(walking?Math.abs(Math.sin(f*0.57+seed))*0.05:0),3),tilt:q(id.tilt,1),headTilt:q(id.headTilt,1),
      step:walking?q((f/11+seed*0.37)%1,2):0,run:walking?0.5:0,kick:0,
      ...{L:'hang',R:'hang'}};
    out.push(R(T,who,o,[x,0,z],{s:1.05,order:2,name:'plaza'+i}));
  });
  // mother beside sick child in hospital bed (sad, holding on, waiting)
  { const seed=2001, id=idle(fq,seed);
    const o={seed,expr:f>=1650?'smile':'nervous',blink:blinkAt(fq,seed),bob:q(id.bob*0.4,3),tilt:q(id.tilt+(f>=1650?0:3),1),headTilt:q(id.headTilt+(f>=1650?0:6),1),
      step:0,run:0,kick:0,L:'point',R:f>=1650?'wave':'hang',wv:q(Math.sin(Math.floor(f/3)*0.55+seed),2)};
    const who={tunic:'#7a4fd0',skin:SKINS[0],hair:HAIRS[0],pants:'#3a2a4a'};
    out.push(R(T,who,o,[3.4,0,HOSPITAL.z+6.2],
      {s:2.6,order:3,name:'mother'})); }
  { const seed=2002, id=idle(fq,seed);
    const o={seed,expr:f>=1860?'laugh':'stubborn',blink:blinkAt(fq,seed),bob:q(id.bob*0.15,3),tilt:0,headTilt:q(id.headTilt+(f>=1860?0:4),1),
      step:0,run:0,kick:0,L:'hang',R:'hang'};
    const who={tunic:'#7ec8e8',skin:SKINS[1],hair:HAIRS[1],pants:'#2e3a5c'};
    out.push(R(T,who,o,[0.6,f>=1860?-1.15:-1.0,HOSPITAL.z+9.0],
      {s:3.3,order:3,name:'sick-child',pose:'lying',draw:lyingDraw(T,who,o),blob:false,shadow:false})); }
  // sad waiting people on chairs, NO doctor anywhere
  for(let i=0;i<6;i++){
    const seed=2010+i, id=idle(fq,seed);
    const x=[10,14.5,19,10,14.5,19][i], z=HOSPITAL.z+(i<3?-7:-1);
    const o={seed,expr:f>=1140?'smile':(i%2?'nervous':'neutral'),blink:blinkAt(fq,seed),bob:q(id.bob*0.35,3),tilt:q(id.tilt+4,1),headTilt:q(id.headTilt+7,1),
      step:0,run:0,kick:0,L:'hang',R:'hang'};
    const who={tunic:['#5a6a7a','#8a6a5a','#4a5a6e','#6e5a7a','#5a7a6a','#7a5a5a'][i],skin:SKINS[i%6],hair:HAIRS[i%6],pants:'#2e2e38'};
    out.push(R(T,who,o,[x,1.78,z],
      {s:2.35,order:3,name:'waiting'+i,pose:'seated',draw:seatedDraw(T,who,o),blob:false})); }
  // two more waiting near reception, standing, looking at empty desk
  for(let i=0;i<2;i++){
    const seed=2030+i, id=idle(fq,seed);
    const o={seed,expr:'nervous',blink:blinkAt(fq,seed),bob:q(id.bob*0.4,3),tilt:q(id.tilt+3,1),headTilt:q(id.headTilt+6,1),
      step:0,run:0,kick:0,L:'hang',R:'hang'};
    out.push(R(T,{tunic:i?'#a85a6a':'#4a6a8a',skin:SKINS[(i+2)%6],hair:HAIRS[(i+3)%6],pants:'#2e2e38'},o,[16+i*4.5,0,HOSPITAL.z-4.5],
      {s:2.05,order:3,name:'waiting-stand'+i})); }

  // ===== ep10 staff: 17 real volunteers, each own role =====
  const STAFF=[
    // Saad 2026-12-25: doctors white; specialists blue scrubs + كمامة (mask), badge distinct
    ['abdou__benm25','#1d6fd1','#ffd94a','+','spec'],['nihalll_elf','#2456c8','#ffd94a','+','spec'],
    ['afaf_cat','#1d6fd1','#d7263d','♥','spec'],['n__i__ss__r__i__ne','#2456c8','#d7263d','🚑','spec'],
    ['mgj._5','#2e86de','#e86a92','🧸','spec'],['nour._.issss','#1d6fd1','#e86a92','🧸','spec'],
    ['omayma96328','#2456c8','#7a4fd0','✚','spec'],
    ['nerme_en54','#f4f6f8','#2456a6','🔍','diag'],
    ['chochita_chams','#f4f6f8','#12808a','+','gen'],['si__rayen____m','#f4f6f8','#12808a','+','gen'],
    ['hidaya.125','#f4f6f8','#12808a','+','gen'],['3echirt__babah_123','#f4f6f8','#12808a','+','gen'],
    ['a.d.e.m_do0','#f4f6f8','#12808a','+','gen'],['ali_s_1a','#f4f6f8','#12808a','+','gen'],
    ['x9s.imo','#f4f6f8','#12808a','+','gen'],['v1__abdo___22','#f4f6f8','#12808a','+','gen'],
    ['chwayba_sahrawia','#2ea88a','#ffffff','💉','nurse'],
  ];
  const staffDraw=(who,o,accent,sym,kind)=>(p)=>{ T.romanFront(p,who,o); const g=p.g;
    // Saad: specialists = blue scrubs + face mask; general/diagnosing doctors
    // = white coat; nurse distinct green + cap. Badge symbol stays distinct.
    g.save();
    g.fillStyle=who.tunic; g.strokeStyle='#263238'; g.lineWidth=5;
    g.beginPath(); g.roundRect(222,470,156,300,30); g.fill(); g.stroke(); g.fillStyle='rgba(0,0,0,.14)'; g.fillRect(222,470,26,300); g.fillRect(352,470,26,300); g.fillStyle='rgba(255,255,255,.35)'; g.fillRect(292,470,16,300);
    if(kind==='spec'){ // blue scrubs V-neck, no white coat panels
      g.fillStyle='#0f3f7a'; g.beginPath(); g.moveTo(262,470); g.lineTo(338,470); g.lineTo(300,545); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle='#bfe3ff'; g.lineWidth=6; g.beginPath(); g.moveTo(262,470); g.lineTo(300,545); g.lineTo(338,470); g.stroke();
    } else if(kind!=='nurse'){ // white coat: lapels + teal shirt V + buttons
      g.fillStyle='#12808a'; g.beginPath(); g.moveTo(264,470); g.lineTo(336,470); g.lineTo(300,560); g.closePath(); g.fill();
      g.fillStyle='#ffffff'; g.strokeStyle='#263238'; g.lineWidth=5;
      g.beginPath(); g.moveTo(205,470); g.lineTo(264,470); g.lineTo(292,560); g.lineTo(282,770); g.lineTo(205,770); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(395,470); g.lineTo(336,470); g.lineTo(308,560); g.lineTo(318,770); g.lineTo(395,770); g.closePath(); g.fill(); g.stroke();
      g.fillStyle='#90a4ae'; for(const by of [600,650,700]){ g.beginPath(); g.arc(300,by,7,0,7); g.fill(); }
    }
    g.fillStyle=accent; g.fillRect(222,735,156,35); g.strokeStyle='rgba(38,50,56,.55)'; g.lineWidth=4; g.strokeRect(238,672,42,48); g.strokeRect(320,672,42,48); if(kind!=='nurse'){g.strokeStyle='#263238';g.lineWidth=8;g.beginPath();g.arc(300,505,52,0.1*Math.PI,0.9*Math.PI);g.stroke();g.beginPath();g.arc(352,552,12,0,7);g.fillStyle='#90a4ae';g.fill();g.stroke();}
    g.beginPath(); g.arc(300,640,42,0,7); g.fillStyle='#ffffff'; g.fill(); g.strokeStyle=accent; g.lineWidth=8; g.stroke();
    g.font='900 32px Arial'; g.textAlign='center'; g.textBaseline='middle'; g.fillStyle=accent; g.fillText(sym,300,644);
    if(kind==='nurse'){ g.fillStyle='#ffffff'; g.beginPath(); g.roundRect(238,318,124,58,18); g.fill(); g.strokeStyle='#263238'; g.lineWidth=5; g.stroke();
      g.fillStyle='#d7263d'; g.fillRect(288,328,24,38); g.fillRect(281,335,38,24); }
    if(kind==='diag'){ g.strokeStyle='#2456a6'; g.lineWidth=10; g.beginPath(); g.arc(300,520,66,0.15*Math.PI,0.85*Math.PI); g.stroke();
      g.beginPath(); g.arc(366,585,14,0,7); g.fillStyle='#2456a6'; g.fill(); }
    if(kind==='spec'){ // كمامة: light mask over nose+mouth, ear straps, pleats — big/readable
      g.strokeStyle='#e8f6ff'; g.lineWidth=7;
      g.beginPath(); g.moveTo(240,388); g.lineTo(208,372); g.moveTo(360,388); g.lineTo(392,372);
      g.moveTo(242,432); g.lineTo(210,448); g.moveTo(358,432); g.lineTo(390,448); g.stroke();
      g.fillStyle='#dff2ff'; g.strokeStyle='#263238'; g.lineWidth=5;
      g.beginPath(); g.roundRect(232,368,136,88,22); g.fill(); g.stroke();
      g.strokeStyle='#7ec8e8'; g.lineWidth=5;
      for(const py of [390,408,426]){ g.beginPath(); g.moveTo(244,py); g.lineTo(356,py); g.stroke(); }
    }
    g.restore(); };
  STAFF.forEach((st,i)=>{
    const [name,tunic,accent,sym,kind]=st;
    // v6: 4 full groups (rows of 5/5/5/2) walk together street->door->lobby,
    // dwell in front of the OPEN door, then ALL 17 group, then exam arc.
    const col=i%5, row=Math.floor(i/5);
    const fx=(col-2)*1.75 + (row===3?1.75:0);       // last row centred (2 people)
    const fz=-row*2.6;
    const start=260+row*18;
    if (f < start) return;
    const street=[fx, HOSPITAL.z-50+fz];
    const doorFront=[fx, HOSPITAL.z-31+fz];
    const lobby=[fx*1.15, HOSPITAL.z-10+fz];
    const arcN=i<9?9:8, arcI=i<9?i:i-9, arcR=i<9?6.8:10.2;
    const ang=-1.15+2.3*(arcI/(arcN-1));
    const bed=[Math.sin(ang)*arcR, HOSPITAL.z+8.2-Math.cos(ang)*arcR*0.62];
    const eApproach=smooth(ramp(f,start,560+row*18));
    const eCross=smooth(ramp(f,640+row*30,830+row*30));
    const eBed=smooth(ramp(f,1180+i*7,1400+i*7));
    let x=lerp(street[0],doorFront[0],eApproach), z=lerp(street[1],doorFront[1],eApproach);
    x=lerp(x,lobby[0],eCross); z=lerp(z,lobby[1],eCross);
    x=lerp(x,bed[0],eBed); z=lerp(z,bed[1],eBed);
    const moving=(eApproach>0&&eApproach<1)||(eCross>0&&eCross<1)||(eBed>0&&eBed<1);
    const seed=3100+i, id=idle(fq,seed);
    const o={seed,expr:'smile',blink:blinkAt(fq,seed),bob:q(id.bob+(moving?Math.abs(Math.sin(f*0.57+seed))*0.05:0),3),
      tilt:q(id.tilt,1),headTilt:q(id.headTilt,1),step:moving?q((f/11+seed*0.37)%1,2):0,run:moving?0.5:0,kick:0,
      L:'hang',R:(f>=1860&&i%3===0)?'wave':'hang',wv:q(Math.sin(Math.floor(f/3)*0.55+seed),2)};
    const who={tunic,skin:SKINS[i%6],hair:HAIRS[(i+2)%6],pants:kind==='spec'?'#174a8a':kind==='nurse'?'#ffffff':'#12808a'};
    out.push(R(T,who,o,[x,0,z],{s:1.65,order:4,name:'staff:'+name,row,draw:staffDraw(who,o,accent,sym,kind)}));
  });
  return out;
};
const FX=(key,draw,pos,s,extra={})=>({key,draw,x:pos[0],y:pos[1],z:pos[2],s,blob:false,shadow:false,order:5,ground:0,...extra});
export const fxAt=(f,T)=>{
  const out=[];
  if (f>=FIN_A) for (let i=0;i<=7;i++){ const t0=FIN_A+i*7;
    if (f>=t0 && f<t0+40){ const h=CITY.houses[[0,30,60,99,150,199,220,230][i]], t=q((f-t0)/40,2);
      out.push(FX('gspark'+t,(p)=>T.fxSparkle(p,t,'#ffe98a'),[h.x,h.h+1.6,h.z],2.4)); } }
  return out;
};
