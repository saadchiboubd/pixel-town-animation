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
export const TOTAL = 1578; // ep12 Enzo 52.1s + 0.5s tail = 52.6s @30fps; main remaps 1578->2370 internal
export const HOOK_A=0, EXPAND_A=570, SCHOOL_A=660, CLASS_A=900, TRAVEL_A=1140, POLICE_A=1320, LIFE_A=1830, HOUSES_A=2040, FIN_A=2150;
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
const LKEYS = [[0,'day'],[2050,'day'],[2369,'golden']]; // internal timeline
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
  // ep12 (internal 2370 = ext 1578): city 0->265, travel, winner over FULL
  // exterior sign, close team names, door opens, cross in, interior finale.
  [0,[-34,42,72],[0,0,10],64],
  [300,[-16,28,88],[0,0,26],63],
  [560,[26,30,84],[0,2,58],63],
  [820,[10,15,86],[0,10,150],60],
  [1050,[0,11,76],[0,10.5,152],58],
  [1220,[-2.2,4.8,129],[-2.7,4.2,144],56], // team pair 1 dwell (front 4 split 2+2 for readable pills)
  [1380,[-1.8,4.9,129.5],[-2.5,4.3,144],56],
  [1470,[1.8,4.9,129.5],[2.5,4.3,144],56], // pan to pair 2
  [1590,[2.2,5.0,130],[2.7,4.4,144],56],
  [1670,[0,6.0,132.5],[0,5.0,148.5],56], // back 3 dwell
  [1760,[0,5.4,127.5],[0,4.2,150],56], // pull back, door opens
  [1960,[-6,5,134],[0,3,156],57],
  [2180,[0,7,154],[0,2.5,174],58], // inside, past glass/piers
  [2369,[0,7.5,153],[0,2.5,174],59],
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
  // ===== ep10 staff: 17 real volunteers, each own role =====
  const STAFF=[
    ['_1_ilyas','#ffffff','#d7263d','👨‍🍳','chef'],
    ['penguin.5313009','#e8a13a','#ffffff','🍳','helper'],
    ['nouha._br','#7a4fd0','#ffd94a','⭐','waiter'],
    ['mimo_anaba','#12808a','#ffd94a','🍽️','waiter'],
    ['its__adem.br2011','#2456c8','#ffffff','🏆','waiter'],
    ['salafiya_200','#e86a92','#ffffff','🧮','helper'],
    ['yassir.ait.messaad','#2ea88a','#ffffff','💰','helper'],
  ];
  const staffDraw=(who,o,accent,sym,kind)=>(p)=>{ T.romanFront(p,who,o); const g=p.g;
    g.save();
    // uniform torso
    g.fillStyle=who.tunic; g.strokeStyle='#263238'; g.lineWidth=5;
    g.beginPath(); g.roundRect(222,470,156,300,30); g.fill(); g.stroke();
    g.fillStyle='rgba(0,0,0,.14)'; g.fillRect(222,470,26,300); g.fillRect(352,470,26,300);
    if(kind==='chef'){ // white chef jacket buttons + red neckerchief + tall chef hat
      g.fillStyle='#90a4ae'; for(const by of [560,620,680]){ g.beginPath(); g.arc(278,by,7,0,7); g.fill(); g.beginPath(); g.arc(322,by,7,0,7); g.fill(); }
      g.fillStyle=accent; g.beginPath(); g.moveTo(258,470); g.lineTo(342,470); g.lineTo(300,540); g.closePath(); g.fill(); g.stroke();
      g.fillStyle='#ffffff'; g.beginPath(); g.roundRect(242,222,116,42,14); g.fill(); g.stroke();
      g.beginPath(); g.arc(264,224,32,0,7); g.arc(300,200,38,0,7); g.arc(336,224,32,0,7); g.fill(); g.stroke();
    } else if(kind==='waiter'){ // apron + bow tie
      g.fillStyle='#ffffff'; g.beginPath(); g.roundRect(248,545,104,225,14); g.fill(); g.stroke();
      g.strokeStyle=accent; g.lineWidth=7; g.strokeRect(262,660,76,72);
      g.fillStyle=accent; g.beginPath(); g.moveTo(300,492); g.lineTo(262,472); g.lineTo(262,512); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(300,492); g.lineTo(338,472); g.lineTo(338,512); g.closePath(); g.fill(); g.stroke();
    } else { // helper: cap + apron stripe
      g.fillStyle='#ffffff'; g.beginPath(); g.roundRect(252,580,96,190,14); g.fill(); g.stroke();
      g.fillStyle=who.tunic; g.beginPath(); g.arc(300,256,60,Math.PI,0); g.fill(); g.stroke();
      g.fillRect(234,252,132,18); g.strokeRect(234,252,132,18);
    }
    g.fillStyle=accent; g.fillRect(222,735,156,35);
    g.beginPath(); g.arc(300,640,42,0,7); g.fillStyle='#ffffff'; g.fill(); g.strokeStyle=accent; g.lineWidth=8; g.stroke();
    g.font='900 32px Arial'; g.textAlign='center'; g.textBaseline='middle'; g.fillStyle=accent; g.fillText(sym,300,644);
    g.restore(); };
  STAFF.forEach((st,i)=>{
    const [name,tunic,accent,sym,kind]=st;
    // v9: 5/5/5/2 formation in front of door (row0 specialists nearest door),
    // name rows dwell 700-1020 frontal, then cross in row order, lobby
    // waypoint, tight exam arc AROUND bed, then part to sides revealing
    // mother/child. Spacing 2.4 + alternating row offset: heads countable.
    const col=i%4, row=Math.floor(i/4);
    const fx=row===1?(col-1)*2.7:(col-1.5)*2.7; // two presentation groups: front 4, back 3; pills never overlap
    const slotZ=HOSPITAL.z-28.3+row*4.8; // row0 z143.7 front group, row1 z148.5 back group
    const start=420+row*12;
    if (f < start) return;
    const street=[fx, slotZ-16];
    const doorFront=[fx, slotZ];
    const lobby=[fx*0.62, HOSPITAL.z-6-row*2.4];
    // exam arc around bed centre (0.2, z+9): inner 9 / outer 8, centre gap
    const inner=i<4, arcI=inner?i:i-4;
    const ang=inner?(arcI-1.5)*0.42:(arcI-1)*0.46;
    const Rx=inner?5.6:6.0, Rz=inner?4.8:6.8;
    const bed=[0.2+Math.sin(ang)*Rx*2.2, HOSPITAL.z+2-Math.cos(ang)*Rz]; // wide arc before counter
    // reveal: part to side clusters, centre view to mother/child clear
    const sgn=ang<0?-1:1, rank=Math.abs(ang);
    const side=bed; // finale: team stays in counter arc, never exits frame
    const gate=[fx*0.38, HOSPITAL.z-17.5];        // funnel through 7.2m door opening
    const roomGate=[bed[0]*0.32, HOSPITAL.z+3.5]; // funnel through partition centre gap
    const eApproach=smooth(ramp(f,start,900+row*12)); // team assembled before winner/team lines
    const eCrossA=smooth(ramp(f,1850+row*30,1960+row*30));
    const eCrossB=smooth(ramp(f,1960+row*30,2080+row*30));
    const eBedA=smooth(ramp(f,2080+i*4,2180+i*4));
    const eBedB=smooth(ramp(f,2180+i*4,2300+i*4));
    const eReveal=smooth(ramp(f,2280,2369));
    let x=lerp(street[0],doorFront[0],eApproach), z=lerp(street[1],doorFront[1],eApproach);
    x=lerp(x,gate[0],eCrossA); z=lerp(z,gate[1],eCrossA);
    x=lerp(x,lobby[0],eCrossB); z=lerp(z,lobby[1],eCrossB);
    x=lerp(x,roomGate[0],eBedA); z=lerp(z,roomGate[1],eBedA);
    x=lerp(x,bed[0],eBedB); z=lerp(z,bed[1],eBedB);
    x=lerp(x,side[0],eReveal); z=lerp(z,side[1],eReveal);
    const moving=[eApproach,eCrossA,eCrossB,eBedA,eBedB,eReveal].some(e=>e>0&&e<1);
    const nameRow=(f>=1200&&f<1850)?row:-1;
    const waving=(f>=1200&&f<1850)||f>=2100;
    const seed=3100+i, id=idle(fq,seed);
    const o={seed,expr:'smile',blink:blinkAt(fq,seed),bob:q(id.bob+(moving?Math.abs(Math.sin(f*0.57+seed))*0.05:0),3),
      tilt:q(id.tilt,1),headTilt:q(id.headTilt,1),step:moving?q((f/11+seed*0.37)%1,2):0,run:moving?0.5:0,kick:0,
      L:'hang',R:waving?'wave':'hang',wv:q(Math.sin(Math.floor(f/3)*0.55+seed),2)};
    const who={tunic,skin:SKINS[i%6],hair:HAIRS[(i+2)%6],pants:'#2e2e38'};
    const sc=lerp(2.2,1.6,smooth(ramp(f,1850,2300))); // team fits frame with readable pills, normal inside // large at door/names, smaller in exam arc, mother/child dominate
    out.push(R(T,who,o,[x,0,z],{s:sc,order:4,name:'staff:'+name,row,col,draw:staffDraw(who,o,accent,sym,kind)}));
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
