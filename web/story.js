// Follower City ep.7 — THE MATCH: boys vs girls 11v11 in the finished stadium,
// boys win 3-2 with a last-minute (90') winner, statue celebration on the
// pedestal, then NEW residents 217-231 at END (organized list overlay).
// Teams/scorers from ../teams.json. 231 residents total.
// STYLE-LOCK: Enzo voice, music -16.5dB / SFX -17.7dB, names only above
// houses, one continuous camera, 1080x1920 30fps, no birds, grounded y=0.
import { M, idle, blinkAt, q, clamp, lerp, ramp } from './motion.js';
export const FPS = 30, DECK = 0;
// Voice-cue sync @30fps (old voice, new ending similar length): kickoff 21.5s,
// goals 30.0/40.8/53.0/62.9/73.6s, statue line 80s, new residents 89.3s,
// next-episode line 101.2s, total ~121.5s. Finale card opens at FIN_A=3031.
export const DUR = { entry: 645, match: 1755, statue: 279, stop: 176, fin: 614 }; // 645+1755+279+176*2+614 = 3645f/121.5s
export const STOPS = [[217,224],[225,231]];
export const TOTAL = DUR.entry + DUR.match + DUR.statue + DUR.stop * STOPS.length + DUR.fin; // 3645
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
    [216, "@1_x_youssf_x_1", "#5b7fd0", 0, null],
  [217, "@abdlmalkbkh", "#e85a4a", 1, null],
  [218, "@d___kkake", "#2ea88a", 2, null],
  [219, "@imadbizgane", "#5cb8e8", 0, null],
  [220, "@farah82699", "#d94f7a", 1, "doctor"],
  [221, "@x_yassine_ly", "#e8a13a", 2, null],
  [222, "@yassir.ait.messaad", "#7ac74f", 0, null],
  [223, "@chorok7024", "#4a6fd0", 1, null],
  [224, "@soufian_8304", "#3a9ad8", 2, null],
  [225, "@anwar_ait_oubaali1", "#e86a2a", 0, null],
  [226, "@yaakoub_481", "#3f9a4a", 1, null],
  [227, "@zahra_abaar", "#e86a92", 2, null],
  [228, "@na__vvvser__10", "#12808a", 0, null],
  [229, "@amn13009", "#f2b230", 1, null],
  [230, "@abdellah_kz1", "#9a6fe0", 2, null],
  [231, "@rhino.69645660", "#35c2a0", 0, null]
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
// planted trees: south avenue (planting crews work here) + plaza ring + block fronts
export const TREES = [];
for (let i = 0; i < 5; i++) for (const sx of [-9, 9]) TREES.push({ x: sx, z: 12 + i * 7, s: 1.35 + (i % 3) * 0.16 });
for (let i = 0; i < 10; i++) { const a = 0.5 + i / 10 * Math.PI * 1.25; TREES.push({ x: Math.cos(a)*25, z: Math.sin(a)*25, s: 0.95 + (i % 4) * 0.1 }); }
for (let i = 0; i < 14; i++) { const phi = -0.95 + i * 0.145, d = sectorDir(phi);
  TREES.push({ x: d[0]*52, z: d[1]*52, s: 0.9 + (i % 3) * 0.12 }); }
export const doorPos = (h, out = 1.15) => [h.x + Math.sin(h.rot)*(h.d/2+out), h.z + Math.cos(h.rot)*(h.d/2+out)];

// ---------- timeline: entry/lineup -> match (5 goals, 3-2) -> statue -> new residents ----------
export const ENTRY_A = 0;
export const MATCH_A = DUR.entry;                       // 645 kickoff (21.5s)
export const STATUE_A = MATCH_A + DUR.match;            // 2400 statue line (80s)
export const TOUR_A = STATUE_A + DUR.statue;            // 2679 new residents (89.3s)
export const FIN_A = TOUR_A + DUR.stop * STOPS.length;  // 3031 finale / next-episode card (~101.2s)
export const PEDESTAL = [STADIUM.x, STADIUM.z + 48];
const HOUSE_ON = CITY.houses.map((h) => TOUR_A + STOPS.findIndex(([a, b]) => h.n >= a && h.n <= b) * DUR.stop + 40);
export const houseOn = (i) => HOUSE_ON[i];
const WHO = ['hero','sara','yassine','omar','lina','nour','karim','salma','adam','rami','dounia','bilal','ines','civA','civB','civC','workA','workB'];
export const RESIDENTS = CITY.houses
  .filter((h) => h.i % 5 === 0 || h.role)
  .map((h, k) => ({ who: WHO[k % WHO.length], house: h.i, appear: 5, seed: 3 + k }));
export const NEW_RESIDENTS = CITY.houses.filter((h) => h.n >= 217).map((h) => ({ n: h.n, name: h.name }));

// ---------- teams (../teams.json) ----------
export const BOYS = ['_marwantentaoui_','_1_ilyas','its__adem.br2011','soufian_8304','si__rayen____m','zemouriatef','mimoune__46__barekoka','abdellah_kz1','1_x_youssf_x_1','x_yassine_ly','v1__abdo___22'];
export const GIRLS = ['chochita_chams','nihalll_elf','stiticha_fvvt','chorok7024','sinjo.xx.1111','maryam163070','zahra_abaar','inas28499','sara359263','maryamblbaroudi','khawla91324'];
// formation in pitch-local coords (x: -27..27 goal to goal, z: -15..15 width).
// Boys defend -x, attack +x. Girls mirrored. [x,z] per shirt order above.
const FORM = [[-24.5,0],[-17,-9],[-18.5,-3],[-18.5,3.5],[-17,9.5],[-9,-6],[-10,1],[-9,7],[-3,-8],[-2.5,0.5],[-3.5,8.5]];
// scorers are forwards: swap formation slots so marwan/adem/yassine + chochita/nihall lead the line
const BOYS_SLOT = [9,1,10,5,2,3,4,6,7,8,0];   // player i -> formation slot (v1__abdo___22 = GK)
const GIRLS_SLOT = [8,9,5,1,10,2,3,4,6,7,0];  // khawla91324 = GK
const slotPos = (team, i) => { const sl = FORM[(team === 'boys' ? BOYS_SLOT : GIRLS_SLOT)[i]];
  return team === 'boys' ? [sl[0], sl[1]] : [-sl[0], -sl[1]]; };
// pitch local -> world (stadium group rotation.y = STADIUM.rot)
const COSR = Math.cos(STADIUM.rot), SINR = Math.sin(STADIUM.rot);
export const pitchToWorld = (lx, lz) => [STADIUM.x + lx * COSR + lz * SINR, STADIUM.z - lx * SINR + lz * COSR];

// Goals at explicit voice-cue frames @30fps: 30.0/40.8/53.0/62.9/73.6s.
export const GOALS = [
  { min: 12, team: 'girls', scorer: 'chochita_chams',    score: [0, 1], f: 900 },
  { min: 28, team: 'boys',  scorer: '_marwantentaoui_', score: [1, 1], f: 1224 },
  { min: 51, team: 'girls', scorer: 'nihalll_elf',      score: [1, 2], f: 1590 },
  { min: 74, team: 'boys',  scorer: 'its__adem.br2011', score: [2, 2], f: 1887 },
  { min: 90, team: 'boys',  scorer: 'x_yassine_ly',     score: [3, 2], f: 2208 },
];
export const CLOCK_END = GOALS[GOALS.length - 1].f; // 2208: 90' winner, then celebration to STATUE_A
// Minute display interpolates between the goal cues, so the clock reads
// exactly 12/28/51/74/90 when each goal is announced.
const MINUTE_KEYS = [[MATCH_A, 0], ...GOALS.map((g) => [g.f, g.min])];
export const minuteAt = (f) => {
  if (f <= MATCH_A) return 0;
  for (let i = 1; i < MINUTE_KEYS.length; i++) {
    const [fa, ma] = MINUTE_KEYS[i - 1], [fb, mb] = MINUTE_KEYS[i];
    if (f <= fb) return lerp(ma, mb, (f - fa) / (fb - fa));
  }
  return 90;
};
const scorerIdx = (g) => (g.team === 'boys' ? BOYS : GIRLS).indexOf(g.scorer);
const ATTACK_LEN = 118; // build-up ending in the shot exactly on the goal cue
const ATTACKS = GOALS.map((g, gi) => {
  const si = scorerIdx(g), dir = g.team === 'boys' ? 1 : -1;
  const shotZ = gi % 2 ? -3.2 : 3.2;
  // waypoints: chain[0] start, two receivers, shot spot
  const wp = [[dir * -6, gi % 2 ? -2 : 2],
              [dir * 3, gi % 2 ? 4.5 : -4.5],
              [dir * 14.5, gi % 2 ? -4 : 4],
              [dir * 20.5, shotZ]];
  // chain picked by proximity to each waypoint, so receivers are already
  // near their lane (support runs bring them the rest of the way)
  const pickNear = (pt, exclude) => Array.from({ length: 10 }, (_, i) => i)
    .filter((i) => i !== si && !exclude.includes(i))
    .sort((a, b) => Math.hypot(slotPos(g.team, a)[0] - pt[0], slotPos(g.team, a)[1] - pt[1])
                  - Math.hypot(slotPos(g.team, b)[0] - pt[0], slotPos(g.team, b)[1] - pt[1]))[0];
  const c0 = pickNear(wp[0], []), c1 = pickNear(wp[1], [c0]), c2 = pickNear(wp[2], [c0, c1]);
  const chain = [c0, c1, c2, si];
  return { ...g, si, dir, chain, wp, net: [dir * 27.8, gi % 2 ? -2.2 : 2.2], a0: g.f - ATTACK_LEN };
});
const goalAt = (f) => ATTACKS.find((g) => f >= g.a0 && f < g.f + 105) || null;

// ---------- touch sequence: one continuous possession story ----------
// Every frame of play is a dribble (holder runs WITH the ball), a pass
// (passer kicks, receiver runs onto it) or the shot. Open play: the team
// that conceded kicks off, circulates, then loses it to chain[0] (the
// interception feeds the attack), so ball and players never teleport.
const otherTeam = (t) => t === 'boys' ? 'girls' : 'boys';
const rankedIdx = (team, pt, exclude = new Set()) => Array.from({ length: 11 }, (_, i) => i)
  .filter((i) => i !== 10 && !exclude.has(i))
  .sort((a, b) => Math.hypot(slotPos(team, a)[0] - pt[0], slotPos(team, a)[1] - pt[1])
                - Math.hypot(slotPos(team, b)[0] - pt[0], slotPos(team, b)[1] - pt[1]));
const TOUCHES = [];
function addTouch(t0, t1, kind, team, idx, from, to, extra = {}) {
  const touch = { t0, t1, kind, team, idx, from, to, n: TOUCHES.length, ...extra };
  const mid = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  const possTeam = extra.receiverTeam || team; // who ends up with the ball
  if (extra.receiverTeam && extra.receiverTeam !== team) {
    // interception: the losing team presses the receiver, winners support him
    const def = rankedIdx(team, to, new Set([idx]));
    touch.press = def[0]; touch.cover = def[1];
    touch.support = rankedIdx(possTeam, to, new Set([extra.receiver])).slice(0, 3);
  } else {
    const def = rankedIdx(otherTeam(team), mid);
    touch.press = def[0]; touch.cover = def[1];
    touch.support = rankedIdx(team, mid, new Set([idx, extra.receiver ?? -1])).slice(0, 3);
  }
  TOUCHES.push(touch); return touch;
}
GOALS.forEach((g, gi) => {
  const atk = ATTACKS[gi], dir = atk.dir, side = gi % 2 ? 1 : -1;
  const startT = gi === 0 ? MATCH_A : GOALS[gi - 1].f + 105; // after ball returns to centre
  const D = atk.a0 - startT, kickTeam = otherTeam(g.team);
  const centre = gi === 0 ? [dir * 0.9, 0] : [0, 0]; // kickoff holder stands behind the ball
  const kickIdx = rankedIdx(kickTeam, [0, 0])[0];
  const mateIdx = rankedIdx(kickTeam, [-dir * 14, -side * 5], new Set([kickIdx]))[0];
  const mate2Idx = rankedIdx(kickTeam, [-dir * 15, side * 6], new Set([kickIdx, mateIdx]))[0];
  const stages = [
    { kind: 'dribble', team: kickTeam, idx: kickIdx, from: centre, to: [-dir * 6, side * 3], w: 30 },
    { kind: 'pass', team: kickTeam, idx: kickIdx, from: [-dir * 6, side * 3], to: [-dir * 14, -side * 5], receiver: mateIdx, w: 12 },
    { kind: 'dribble', team: kickTeam, idx: mateIdx, from: [-dir * 14, -side * 5], to: [-dir * 9, side * 2], w: 26 },
  ];
  if (D > 115) stages.push(
    { kind: 'pass', team: kickTeam, idx: mateIdx, from: [-dir * 9, side * 2], to: [-dir * 15, side * 6], receiver: mate2Idx, w: 12 },
    { kind: 'dribble', team: kickTeam, idx: mate2Idx, from: [-dir * 15, side * 6], to: [-dir * 10, -side * 2], w: 24 });
  const last = stages[stages.length - 1];
  stages.push({ kind: 'pass', team: kickTeam, idx: last.idx, from: last.to, to: atk.wp[0],
                receiver: atk.chain[0], receiverTeam: g.team, w: 13 }); // intercepted: attack starts
  const passDur = 15, nPass = stages.filter((st) => st.kind === 'pass').length;
  const dribbleW = stages.filter((st) => st.kind === 'dribble').reduce((v, st) => v + st.w, 0);
  const durs = stages.map((st) => st.kind === 'pass' ? passDur
    : Math.max(12, Math.round((D - passDur * nPass) * st.w / dribbleW)));
  durs[0] += D - durs.reduce((v, d) => v + d, 0); // rounding lands on first dribble
  let t = startT;
  stages.forEach((st, si2) => {
    addTouch(t, t + durs[si2], st.kind, st.team, st.idx, st.from, st.to,
             { receiver: st.receiver, receiverTeam: st.receiverTeam });
    t += durs[si2];
  });
  const c = atk.chain, wp = atk.wp, recvSpot = [dir * 19, wp[3][1] * 1.25];
  const atkStages = [
    ['dribble', c[0], wp[0], [dir * -1, wp[0][1] * 0.6], 22, null],
    ['pass',    c[0], [dir * -1, wp[0][1] * 0.6], wp[1], 14, c[1]],
    ['dribble', c[1], wp[1], [dir * 8.5, wp[1][1] * 0.55], 18, null],
    ['pass',    c[1], [dir * 8.5, wp[1][1] * 0.55], wp[2], 14, c[2]],
    ['dribble', c[2], wp[2], [dir * 17.5, wp[2][1] * 0.6], 14, null],
    ['pass',    c[2], [dir * 17.5, wp[2][1] * 0.6], recvSpot, 12, c[3]],
    ['dribble', c[3], recvSpot, wp[3], 10, null],
    ['shot',    c[3], wp[3], atk.net, 14, null],
  ];
  t = atk.a0;
  for (const [kind, idx, from, to, dur, receiver] of atkStages) {
    addTouch(t, t + dur, kind, g.team, idx, from, to, { receiver: receiver ?? undefined });
    t += dur;
  }
});
const touchAt = (f) => TOUCHES.find((t) => f >= t.t0 && f < t.t1) || null;
ATTACKS.forEach((a) => { a.joiners = rankedIdx(a.team, a.wp[3]).slice(0, 6); });
const pathPoint = (touch, u) => { const uu = lerp(u, smooth(u), 0.35);
  return [lerp(touch.from[0], touch.to[0], uu), lerp(touch.from[1], touch.to[1], uu)]; };
const ballPoint = (touch, f) => { // ball xz during a touch (dribble = just ahead of holder)
  const u = clamp((f - touch.t0) / (touch.t1 - touch.t0));
  if (touch.kind === 'dribble') {
    const p = pathPoint(touch, u), dx = touch.to[0] - touch.from[0], dz = touch.to[1] - touch.from[1];
    const len = Math.hypot(dx, dz) || 1, tap = Math.sin((f - touch.t0) * 0.55);
    return [p[0] + dx / len * 0.95 - dz / len * tap * 0.28, p[1] + dz / len * 0.95 + dx / len * tap * 0.28];
  }
  const uu = touch.kind === 'shot' ? u * u : u * u * (3 - 2 * u);
  return [lerp(touch.from[0], touch.to[0], uu), lerp(touch.from[1], touch.to[1], uu)];
};

// ball position (pitch local + height) for any frame
function ballLocal(f) {
  if (f < MATCH_A) return { x: 0, z: 0, y: 0.55, holder: null }; // centre spot
  const g = goalAt(f);
  if (g && f >= g.f && f < g.f + 105) { // in the net, then back to centre for kickoff
    const u = smooth(ramp(f, g.f + 55, g.f + 105));
    return { x: lerp(g.net[0], 0, u), z: lerp(g.net[1], 0, u), y: 0.55, holder: null, receiver: null, attack: g };
  }
  if (f >= CLOCK_END) return { x: 0, z: 0, y: 0.55, holder: null }; // full time
  const touch = touchAt(f);
  if (!touch) return { x: 0, z: 0, y: 0.55, holder: null };
  const u = clamp((f - touch.t0) / (touch.t1 - touch.t0)), [x, z] = ballPoint(touch, f);
  const y = touch.kind === 'dribble' ? 0.55 + Math.abs(Math.sin((f - touch.t0) * 0.55)) * 0.14
    : 0.55 + Math.sin(u * Math.PI) * (touch.kind === 'shot' ? 1.1 : 0.35);
  return { x, z, y, touch, shot: touch.kind === 'shot',
           holder: touch.kind === 'dribble' ? [touch.team, touch.idx] : null,
           receiver: touch.kind === 'pass' ? [touch.receiverTeam || touch.team, touch.receiver] : null,
           attack: g || undefined };
}

// one player's target during one touch: holder dribbles with the ball,
// nearest opponent presses, second covers, teammates make support runs,
// the next receiver runs onto the pass before it is played.
function touchTarget(f, touch, team, i) {
  const [hx, hz] = slotPos(team, i), teamDir = team === 'boys' ? 1 : -1;
  const [bx, bz] = ballPoint(touch, f), u = clamp((f - touch.t0) / (touch.t1 - touch.t0));
  const possTeam = touch.receiverTeam || touch.team, attacking = team === possTeam;
  const base = [hx + bx * 0.30 + Math.sin(f * 0.021 + i * 1.7 + (team === 'girls' ? 9 : 0)) * 0.7,
                hz + bz * 0.22 + Math.cos(f * 0.017 + i * 2.3) * 0.6];
  let pos = base, run = 0.62, kick = 0;
  if (i === 10) { // GK tracks the ball; dives at the shot
    if (touch.kind === 'shot' && team !== touch.team)
      return { x: touch.to[0] - Math.sign(touch.to[0]) * 3, z: lerp(0, touch.to[1], smooth(u)), run: 1, kick: 0, celeb: 0 };
    return { x: hx, z: clamp(bz * 0.45, -3, 3), run: 0.3, kick: 0, celeb: 0 };
  }
  const isHolder = touch.kind === 'dribble' && team === touch.team && i === touch.idx;
  const isPasser = touch.kind !== 'dribble' && team === touch.team && i === touch.idx;
  const isReceiver = touch.kind === 'pass' && team === possTeam && i === touch.receiver;
  let anticip = null;
  for (let k = touch.n + 1; k <= touch.n + 3; k++) {
    const up = TOUCHES[k];
    if (up && up.kind === 'pass' && team === (up.receiverTeam || up.team) && i === up.receiver) { anticip = up; break; }
  }
  const prev = TOUCHES[touch.n - 1];
  const wasPasser = prev && prev.kind === 'pass' && team === prev.team && i === prev.idx;
  if (isHolder) { pos = pathPoint(touch, u); run = 0.95; }
  else if (isPasser) { // kick + follow-through step toward the pass
    const dx = touch.to[0] - touch.from[0], dz = touch.to[1] - touch.from[1], len = Math.hypot(dx, dz) || 1;
    const step = smooth(ramp(f, touch.t0, touch.t0 + 12)) * 0.9;
    pos = [touch.from[0] + dx / len * step, touch.from[1] + dz / len * step];
    run = 0.55; kick = clamp(1 - (f - touch.t0) / (touch.kind === 'shot' ? 13 : 11));
  } else if (isReceiver) { // run onto the ball, arriving with it
    const dx = touch.to[0] - touch.from[0], dz = touch.to[1] - touch.from[1], len = Math.hypot(dx, dz) || 1;
    const wait = [touch.to[0] - dx / len * 2.1, touch.to[1] - dz / len * 2.1];
    const w = smooth(ramp(f, touch.t0, touch.t1 - 2));
    pos = [lerp(wait[0], touch.to[0], w), lerp(wait[1], touch.to[1], w)]; run = 0.95;
  } else if (anticip) { // anticipation run to the waiting point, started three touches early
    const dx = anticip.to[0] - anticip.from[0], dz = anticip.to[1] - anticip.from[1], len = Math.hypot(dx, dz) || 1;
    const wait = [anticip.to[0] - dx / len * 2.1, anticip.to[1] - dz / len * 2.1];
    const start = TOUCHES[Math.max(0, anticip.n - 3)].t0;
    const w = smooth(ramp(f, start, anticip.t0 - 2));
    pos = [lerp(base[0], wait[0], w), lerp(base[1], wait[1], w)]; run = 1;
  } else if (!attacking && i === touch.press) { // nearest opponent presses the ball
    const px = touch.kind === 'pass' ? lerp(bx, touch.to[0], 0.55) : bx;
    const pz = touch.kind === 'pass' ? lerp(bz, touch.to[1], 0.55) : bz;
    pos = [px - teamDir * 2.3, pz + clamp(hz - pz, -1, 1) * 0.8]; run = 1;
  } else if (!attacking && i === touch.cover) { // second defender covers goal-side
    pos = [lerp(bx, -teamDir * 20, 0.38), lerp(hz, bz, 0.45)]; run = 0.85;
  } else if (attacking && touch.support.includes(i)) { // support run ahead / wide of the ball
    const rank = touch.support.indexOf(i), laneSide = hz >= (touch.from[1] + touch.to[1]) / 2 ? 1 : -1; // static per touch: no lane flip
    pos = [clamp(base[0] + teamDir * (3.5 + rank * 1.5) + (bx - base[0]) * 0.18, -24, 24),
           clamp(lerp(base[1], bz + laneSide * (3.5 + rank * 2), 0.45), -13, 13)]; run = 0.9;
  } else if (wasPasser) { // passer follows his pass into a support run
    pos = [lerp(prev.from[0] + teamDir * 4.5, base[0], smooth(u)), lerp(prev.from[1], base[1], smooth(u))];
    run = 0.85;
  } else if (!attacking) { // defence drops toward its goal as the ball advances
    const deep = (bx * -teamDir) > 0 ? 0.32 : 0.12;
    pos = [lerp(base[0], -teamDir * 17, deep), base[1]]; run = 0.78;
  } else { pos = [base[0] + teamDir * 1.6, base[1]]; run = 0.68; }
  return { x: clamp(pos[0], -26, 26), z: clamp(pos[1], -14.2, 14.2), run, kick, celeb: 0 };
}
const entryForm = (team, i) => {
  if (team === TOUCHES[0].team && i === TOUCHES[0].idx) return TOUCHES[0].from; // kickoff holder
  if (team !== TOUCHES[0].team && i === TOUCHES[0].press) return [(team === 'boys' ? 1 : -1) * -3.2, 1.6];
  return slotPos(team, i);
};
function matchPosAt(f, team, i) {
  const touch = touchAt(f) || TOUCHES.find((t) => t.t0 > f) || TOUCHES[TOUCHES.length - 1];
  const cur = touchTarget(Math.min(f, touch.t1 - 1), touch, team, i);
  const entryKey = team === touch.team && i === touch.idx; // holder only; presser settles in
  if (touch.n === 0 && !entryKey && f - touch.t0 < 30) { // settle from entry formation into first roles
    const [ex, ez] = entryForm(team, i), w = smooth((f - touch.t0) / 30);
    return { x: lerp(ex, cur.x, w), z: lerp(ez, cur.z, w), run: Math.max(cur.run, 0.75 * (1 - w)), kick: cur.kick, celeb: 0 };
  }
  const prev = TOUCHES[touch.n - 1];
  // Crossfade role changes from the actual previous position so nobody snaps
  // between jobs; holder/receiver/passer settle in 6f to stay with the ball.
  let anticipating = false;
  for (let k = touch.n + 1; k <= touch.n + 3; k++) {
    const up = TOUCHES[k];
    if (up && up.kind === 'pass' && team === (up.receiverTeam || up.team) && i === up.receiver) anticipating = true;
  }
  const keyRole = anticipating || (team === touch.team && i === touch.idx)
    || (touch.kind === 'pass' && team === (touch.receiverTeam || touch.team) && i === touch.receiver);
  if (prev && prev.t1 === touch.t0) {
    const before = matchPosAt(touch.t0 - 1, team, i);
    const dist = Math.hypot(cur.x - before.x, cur.z - before.z);
    const blend = keyRole ? clamp(dist / 0.9, 4, 14) : clamp(dist / 0.28, 14, 80);
    if (f - touch.t0 >= blend) return cur;
    const w = smooth((f - touch.t0) / blend);
    return { x: lerp(before.x, cur.x, w), z: lerp(before.z, cur.z, w),
             run: Math.max(cur.run, before.run * (1 - w)), kick: cur.kick, celeb: 0 };
  }
  return cur;
}
const fulltimePos = (team, i) => team === 'boys'
  ? { x: Math.cos(i / 11 * Math.PI * 2) * 6, z: Math.sin(i / 11 * Math.PI * 2) * 4.5, run: 0.3, kick: 0, celeb: 1 }
  : { x: 13 + (i % 6) * 2.4 - 6, z: 9.5 + Math.floor(i / 6) * 2.6, run: 0, kick: 0, celeb: 0.5 };

// one player's pitch-local position + state
function playerLocal(f, team, i, ball) {
  const [hx, hz] = slotPos(team, i), teamDir = team === 'boys' ? 1 : -1;
  if (f < MATCH_A) { // entry: tunnel -> lineup row (held for the lineup card) -> formation
    const lineX = (i - 5) * 3.1, lineZ = team === 'boys' ? -3.4 : 3.4;
    const u1 = smooth(ramp(f, 25 + i * 9 + (team === 'girls' ? 45 : 0), 300 + i * 9 + (team === 'girls' ? 45 : 0)));
    const u2 = smooth(ramp(f, MATCH_A - 90, MATCH_A - 10));
    const form = entryForm(team, i);
    const x = lerp(lerp(lineX * 0.4, lineX, u1), form[0], u2);
    const z = lerp(lerp(19.5, lineZ, u1), form[1], u2);
    return { x, z, run: (u1 > 0 && u1 < 1) || (u2 > 0 && u2 < 1) ? 0.75 : 0, kick: 0, celeb: 0 };
  }
  const g = ATTACKS.find((a) => f >= a.f && f < a.f + 125);
  if (g) { // goal celebration / disappointment, blended in and back out to play
    let celebPos;
    if (team === g.team && i === g.si) {
      const [sx, sz] = g.wp[3];
      celebPos = { x: sx + g.dir * 2.2, z: sz + Math.sin((f - g.f) * 0.3) * 1.2, run: 0.4, kick: 0, celeb: 1 };
    } else if (team === g.team && g.joiners.includes(i)) { // nearest teammates mob the scorer
      const [sx, sz] = g.wp[3], a = g.joiners.indexOf(i) / g.joiners.length * Math.PI * 2;
      celebPos = { x: sx + Math.cos(a) * 5.5, z: sz + Math.sin(a) * 4.2, run: 0.6, kick: 0, celeb: 1 };
    } else if (team === g.team) celebPos = { x: hx, z: hz, run: 0.3, kick: 0, celeb: 1 }; // celebrate in place
    else celebPos = { x: hx * 0.92, z: hz, run: 0, kick: 0, celeb: -1 }; // heads down
    const before = matchPosAt(g.f - 1, team, i), wIn = smooth(ramp(f, g.f, g.f + 38));
    let pos = { x: lerp(before.x, celebPos.x, wIn), z: lerp(before.z, celebPos.z, wIn),
                run: Math.max(celebPos.run, before.run * (1 - wIn)), kick: 0,
                celeb: lerp(0, celebPos.celeb, wIn) };
    if (f > g.f + 62) { // drift back to kickoff shape / full-time circle
      const after = g.f === CLOCK_END ? fulltimePos(team, i) : matchPosAt(f, team, i);
      const wOut = smooth(ramp(f, g.f + 62, g.f + 122));
      pos = { x: lerp(pos.x, after.x, wOut), z: lerp(pos.z, after.z, wOut),
              run: Math.max(pos.run, after.run * wOut), kick: 0, celeb: lerp(pos.celeb, after.celeb, wOut) };
    }
    return pos;
  }
  if (f >= CLOCK_END) return fulltimePos(team, i);
  return matchPosAt(f, team, i);
}

// full match state for main.js (HUD, sprites, ball, flags, crowd)
function matchAtRaw(f) {
  const ball = ballLocal(f);
  const [bx, bz] = pitchToWorld(ball.x, ball.z);
  const players = [];
  for (const team of ['boys', 'girls']) (team === 'boys' ? BOYS : GIRLS).forEach((name, i) => {
    const p = playerLocal(f, team, i, ball), [wx, wz] = pitchToWorld(p.x, p.z);
    players.push({ name, team, i, lx: p.x, lz: p.z, x: wx, z: wz, run: p.run, kick: p.kick || 0, celeb: p.celeb, gk: i === 10 });
  });
  // referees: centre ref follows play diagonally; linesmen patrol touchlines
  const refLocal = f < MATCH_A ? [0, 0] : [ball.x * 0.55, clamp(-ball.z * 0.7, -9, 9)];
  const refs = [
    { name: 'الحكم', lx: refLocal[0], lz: refLocal[1], flag: false },
    { name: 'حكم مساعد', lx: clamp(ball.x * 0.8, -24, 24), lz: -16.2, flag: true },
    { name: 'حكم مساعد', lx: clamp(-ball.x * 0.8, -24, 24), lz: 16.2, flag: true },
  ].map((r) => { const [wx, wz] = pitchToWorld(r.lx, r.lz); return { ...r, x: wx, z: wz }; });
  const scored = GOALS.filter((g) => f >= g.f);
  const score = scored.length ? scored[scored.length - 1].score : [0, 0];
  const lastGoal = scored.length && f - scored[scored.length - 1].f < 100 ? scored[scored.length - 1] : null;
  const excitement = f < MATCH_A ? 0.75
    : lastGoal ? 1 : (ball.shot ? 0.9 : f >= CLOCK_END ? 1 : 0.35 + 0.2 * Math.sin(f * 0.05));
  return { ball: { lx: ball.x, lz: ball.z, x: bx, z: bz, y: ball.y, holder: ball.holder, receiver: ball.receiver }, players, refs,
    minute: minuteAt(f), score, lastGoal, excitement,
    phase: f < MATCH_A ? 'entry' : f < CLOCK_END ? 'match' : f < STATUE_A ? 'fulltime'
      : f < TOUR_A ? 'statue' : f < FIN_A ? 'tour' : 'fin' };
}
let matchCache = { f: -1, val: null };
export function matchAt(f) {
  if (matchCache.f === f) return matchCache.val;
  const val = matchAtRaw(f); matchCache = { f, val }; return val;
}
export const contestAt = (f) => { const m = matchAt(f);
  return { confetti: m.phase === 'entry' ? 0.7 : m.lastGoal ? 1 : m.phase === 'statue' ? 1
    : m.phase === 'fulltime' || m.phase === 'fin' ? 0.7 : 0.12, excitement: m.excitement,
    statue: smooth(ramp(f, STATUE_A + 5, STATUE_A + 55)) }; };

const PRESETS = {
  day: { az: 135, el: 48, sky: '#c4d6f2', ground: '#55853f', hemi: 1.18, sun: '#fff1dc', sunI: 2.55, fog: '#cadcf0', fogNear: 140, fogFar: 1300,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.12, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.18, shadowExt: 52 },
  golden: { az: 62, el: 24, sky: '#c4d2ea', ground: '#6a8a4c', hemi: 1.12, sun: '#ffd9a8', sunI: 2.55, fog: '#e6dfba', fogNear: 160, fogFar: 1300,
    skyTop: '#5f8fd2', skyHor: '#eed3ac', sunDisc: '#fff0c8', sunSize: 0.003, sat: 1.08, gain: '#fff8ee', waterDeep: '#2e5a86', waterShal: '#6ab0c8', glint: '#ffe2a8', vig: 0.18, shadowExt: 52 },
};
export const LIGHTS = PRESETS;
const LKEYS = [[0,'day'],[FIN_A,'day'],[FIN_A + 240,'golden'],[TOTAL - 1,'golden']];
const hexLerp = (a,b,t) => { const pa=[1,3,5].map(i=>parseInt(a.slice(i,i+2),16)), pb=[1,3,5].map(i=>parseInt(b.slice(i,i+2),16));
  return '#'+pa.map((v,i)=>Math.round(lerp(v,pb[i],t)).toString(16).padStart(2,'0')).join(''); };
export const lightFor = (S, f) => {
  let a=LKEYS[0], b=LKEYS[LKEYS.length-1];
  for (let i=0;i<LKEYS.length-1;i++) if (f>=LKEYS[i][0] && f<=LKEYS[i+1][0]) { a=LKEYS[i]; b=LKEYS[i+1]; break; }
  const t=smooth(ramp(f,a[0],b[0])), A=PRESETS[a[1]], B=PRESETS[b[1]], L={};
  for (const k of Object.keys(B)) L[k]=typeof B[k]==='number'?lerp(A[k]??B[k],B[k],t):(String(B[k]).startsWith('#')?hexLerp(A[k]||B[k],B[k],t):B[k]);
  return L;
};
// ---------- camera: one continuous move ----------
const stopCam = (s) => {
  const [a, b] = STOPS[s], hs = CITY.houses.slice(a - 1, b);
  const cx = hs.reduce((v,h)=>v+h.x,0)/hs.length, cz = hs.reduce((v,h)=>v+h.z,0)/hs.length;
  const d = sectorDir(Math.atan2(cx, -cz));
  // from the city side, look pulled toward centre so the new outer row sits
  // in the upper frame and the city (not empty grass) fills the middle
  return { pos: [cx - d[0]*74, 47, cz - d[1]*74], look: [cx - d[0]*34, 3, cz - d[1]*34], fov: 62 };
};
export const camAt = (f) => {
  let c;
  if (f < MATCH_A) { // entry: wide stadium -> push to the lineup rows
    const A = { pos: [STADIUM.x + 34, 52, STADIUM.z + 118], look: [STADIUM.x, 3, STADIUM.z], fov: 62 };
    const B = { pos: [STADIUM.x, 20, STADIUM.z + 52], look: [STADIUM.x, 2.2, STADIUM.z], fov: 54 };
    c = mixCam(A, B, smooth(ramp(f, 170, MATCH_A - 60)));
  } else if (f < STATUE_A) { // broadcast view, pans with the ball, pushes in on goals
    const m = matchAt(f), lx = m.ball.lx;
    const push = m.lastGoal ? smooth(ramp(f, m.lastGoal.f, m.lastGoal.f + 30)) * (1 - smooth(ramp(f, m.lastGoal.f + 70, m.lastGoal.f + 100))) : 0;
    const focusX = STADIUM.x + lx * 0.62, dist = 64 - push * 18, hgt = 34 - push * 12;
    const u = smooth(ramp(f, MATCH_A, MATCH_A + 60));
    const A = { pos: [STADIUM.x, 20, STADIUM.z + 52], look: [STADIUM.x, 2.2, STADIUM.z], fov: 54 };
    const B = { pos: [focusX, hgt, STADIUM.z + dist], look: [focusX, 0.5, STADIUM.z - 4], fov: 50 };
    c = mixCam(A, B, u);
  } else if (f < TOUR_A) { // statue celebration at the pedestal
    const A = { pos: [STADIUM.x + 10, 26, STADIUM.z + 84], look: [STADIUM.x, 2, STADIUM.z], fov: 62 };
    const B = { pos: [PEDESTAL[0] - 11, 8, PEDESTAL[1] + 38], look: [PEDESTAL[0], 4.6, PEDESTAL[1]], fov: 56 };
    const C2 = { pos: [PEDESTAL[0] + 12, 7.5, PEDESTAL[1] + 34], look: [PEDESTAL[0], 4.8, PEDESTAL[1]], fov: 56 };
    c = f < STATUE_A + 110 ? mixCam(A, B, smooth(ramp(f, STATUE_A, STATUE_A + 110)))
      : mixCam(B, C2, smooth(ramp(f, STATUE_A + 110, TOUR_A)));
  } else if (f < FIN_A) { // new-resident stops, near-still holds so names read
    const s = Math.min(STOPS.length - 1, Math.floor((f - TOUR_A) / DUR.stop)), t = (f - TOUR_A) - s * DUR.stop;
    const cur = stopCam(s);
    if (t < 50) { const prev = s === 0
        ? { pos: [PEDESTAL[0] + 12, 7.5, PEDESTAL[1] + 34], look: [PEDESTAL[0], 4.8, PEDESTAL[1]], fov: 56 }
        : stopCam(s - 1);
      c = mixCam(prev, cur, smooth(t / 50));
    } else {
      const u = (t - 50) / (DUR.stop - 50);
      c = { pos: [cur.pos[0] + Math.sin(u * Math.PI) * 2.4, cur.pos[1] + Math.sin(u * Math.PI) * 1.2, cur.pos[2]],
            look: cur.look, fov: cur.fov };
    }
  } else { // finale pull-back over the whole city
    const A = stopCam(STOPS.length - 1), B = { pos: [-118, 108, 192], look: [-8, -6, -2], fov: 62 };
    c = mixCam(A, B, smooth(ramp(f, FIN_A, FIN_A + 260))); // pull back, then hold under the finale card
  }
  c.shadowAt = c.look; return c;
};
const mixCam = (A, B, u) => ({ pos: A.pos.map((v,i)=>lerp(v,B.pos[i],u)),
  look: A.look.map((v,i)=>lerp(v,B.look[i],u)), fov: lerp(A.fov, B.fov, u) });
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
export const dofAt=(f)=>{ const C=camAt(f); return { focus: dist(C.pos,C.look), cinf: 1.1 }; };
export const worldAt = (f) => {
  const s = f >= TOUR_A && f < FIN_A ? Math.min(STOPS.length - 1, Math.floor((f - TOUR_A) / DUR.stop)) : -1;
  const t = s >= 0 ? (f - TOUR_A) - s * DUR.stop : 0;
  return {
  houses: CITY.houses.map((h)=>{
    if (s < 0) return 1;
    const inStop = (k) => h.n >= STOPS[k][0] && h.n <= STOPS[k][1];
    if (t < 50 && s > 0) { const u = smooth(t/50);
      return lerp(inStop(s-1) ? 1 : 0.32, inStop(s) ? 1 : 0.32, u); }
    return inStop(s) ? 1 : 0.32;
  }),
  gold: CITY.houses.map((h)=> h.founder ? 0.22 : (h.n >= 217 && s >= 0 ? 0.35 : 0)),
  crowns: CITY.houses.map(()=>0),
  stalls: CITY.stalls.map(()=>1), lamps: CITY.lamps.map(()=>1),
  fountain: 1, flags: 1, palms: 1, tower: 1, smoke: 1, trees: 1,
  stadBuild: 1, mallBuild: 0.9 + 0.1 * ramp(f, 0, TOTAL),
  contest: contestAt(f), tumble: null, shutter: 0, f,
  };
};
// ---------- actors ----------
const R=(T,who,o,pos,extra={})=>({key:(extra.name||(typeof who==='string'?who:who.tunic))+JSON.stringify(o),draw:(p)=>T.romanFront(p,who,o),x:pos[0],y:pos[1]||0,z:pos[2],ground:0,...extra});
const waveOpts=(f,seed)=>({R:'wave',wv:q(Math.sin(Math.floor(f/3)*0.55+seed),2)});
const clapOpts=(f,seed)=>({L:'clap',R:'clap',clap:q(0.5+0.5*Math.sin(Math.floor(f/2)*0.62+seed*1.7),2)});
const SKINS = ['#f5c9a0','#e8b088','#c99067','#a8744c','#8a5c3a','#ecd0b6'];
const HAIRS = ['#1e1714','#2b1a12','#5a3b2a','#241426','#7a4a26','#3b2a20'];
const kitFor = (team, i, gk) => gk
  ? { tunic: team === 'boys' ? '#f2c230' : '#2e8a5c', skin: SKINS[i % 6], hair: HAIRS[i % 6], pants: '#22242a' }
  : team === 'boys'
    ? { tunic: '#1e5ad8', skin: SKINS[i % 6], hair: HAIRS[(i + 2) % 6], pants: '#f4f1ea' }   // blue kit, white shorts
    : { tunic: '#e83a7a', skin: SKINS[(i + 3) % 6], hair: HAIRS[(i + 1) % 6], pants: '#2e2e38' }; // pink kit
const REF_KIT = { tunic: '#22242e', skin: '#e8b088', hair: '#1e1714', pants: '#14141a' };
export const actorsAt=(f,T)=>{
  const out=[], fq=Math.floor(f/3)*3, tint='#ffffff';
  const m = matchAt(f);
  if (f < STATUE_A) {
    // 22 players
    for (const pl of m.players) {
      const seed = 600 + (pl.team === 'girls' ? 40 : 0) + pl.i, id = idle(fq, seed);
      const celeb = pl.celeb > 0.4, sad = pl.celeb < 0;
      const o = { seed, expr: celeb ? 'laugh' : sad ? 'neutral' : (fq + seed) % 150 < 60 ? 'grin' : 'smile',
        blink: blinkAt(fq, seed),
        bob: q(id.bob + (pl.run > 0.1 ? Math.abs(Math.sin(f * 0.62 + seed)) * 0.055 * pl.run : 0)
             + (celeb ? Math.abs(Math.sin(f * 0.42 + seed)) * 0.1 : 0), 3),
        tilt: q(id.tilt + (sad ? 5 : pl.run * 2.5), 1), headTilt: q(id.headTilt + (sad ? 8 : 0), 1),
        step: pl.run > 0.1 ? q((f * (0.045 + 0.075 * pl.run) + seed * 0.37) % 1, 2) : 0,
        run: q(pl.run, 2), kick: q(pl.kick || 0, 2),
        ...(celeb ? { L: 'up', R: 'up' } : pl.celeb === 0.5 ? clapOpts(f, seed) : { L: 'hang', R: 'hang' }) };
      out.push(R(T, kitFor(pl.team, pl.i, pl.gk), o, [pl.x, 0, pl.z],
        { s: 1.18, tint, order: 3, name: pl.name }));
    }
    // 3 referees (centre + 2 linesmen; flags are 3D in main.js)
    m.refs.forEach((r, ri) => {
      const seed = 700 + ri, id = idle(fq, seed);
      const pointing = m.lastGoal && ri === 0;
      const o = { seed, expr: 'smile', blink: blinkAt(fq, seed), bob: q(id.bob, 3),
        tilt: q(id.tilt, 1), headTilt: q(id.headTilt, 1),
        step: f >= MATCH_A && f < CLOCK_END ? q((f / 11 + ri) % 1, 2) : 0,
        run: f >= MATCH_A && f < CLOCK_END ? 0.6 : 0, kick: 0,
        ...(pointing ? { L: 'hang', R: 'point' } : ri > 0 ? { L: 'hang', R: 'up' } : { L: 'hang', R: 'hang' }) };
      out.push(R(T, REF_KIT, o, [r.x, 0, r.z], { s: 1.18, tint, order: 3, name: 'ref' + ri }));
    });
  }
  if (f >= STATUE_A && f < TOUR_A) {
    // statue celebration: golden winner figure rises on the pedestal, boys around, girls applaud
    const rise = smooth(ramp(f, STATUE_A + 5, STATUE_A + 55));
    const o = { seed: 800, expr: 'laugh', blink: 0, bob: 0, tilt: 0, headTilt: 0, step: 0, L: 'up', R: 'up' };
    out.push(R(T, { tunic: '#e8b84a', skin: '#ffd94a', hair: '#c9922e', pants: '#c9922e', crown: true, scarf: '#c23b2e' },
      o,  [PEDESTAL[0], 3.1 - (1 - rise) * 1.2, PEDESTAL[1]], { s: 2.1 * Math.max(0.35, rise), tint: '#ffe9a8', order: 4, name: 'statue' }));
    BOYS.forEach((name, i) => { const a = i / 11 * Math.PI * 2, seed = 600 + i, id = idle(fq, seed);
      const o2 = { seed, expr: 'laugh', blink: blinkAt(fq, seed),
        bob: q(id.bob + Math.abs(Math.sin(f * 0.42 + seed)) * 0.1, 3), tilt: q(id.tilt, 1), headTilt: q(id.headTilt, 1), step: 0, L: 'up', R: 'up' };
      out.push(R(T, kitFor('boys', i, i === 10), o2,
        [PEDESTAL[0] + Math.cos(a) * 8.5, 0, PEDESTAL[1] + Math.sin(a) * 6.5], { s: 1.3, tint, order: 3, name: 'cel-' + name })); });
    GIRLS.forEach((name, i) => { const seed = 640 + i, id = idle(fq, seed);
      const o2 = { seed, expr: 'grin', blink: blinkAt(fq, seed), bob: q(id.bob, 3),
        tilt: q(id.tilt, 1), headTilt: q(id.headTilt, 1), step: 0, ...clapOpts(f, seed) };
      out.push(R(T, kitFor('girls', i, i === 10), o2,
        [PEDESTAL[0] - 15 + (i % 6) * 6, 0, PEDESTAL[1] + 13.5 + Math.floor(i / 6) * 3.4], { s: 1.25, tint, order: 3, name: 'cel-' + name })); });
  }
  if (f >= TOUR_A - 60) {
    // city residents + mall crew for the tour/finale
    for (const r of RESIDENTS){
      const h=CITY.houses[r.house], id=idle(fq,r.seed), dirx=Math.sin(h.rot), dirz=Math.cos(h.rot);
      const tang=Math.sin(f*0.011+r.seed*1.7)*2.6;
      const x=h.x+dirx*5.2 - dirz*tang, z=h.z+dirz*5.2 + dirx*tang;
      const walking=Math.abs(Math.cos(f*0.011+r.seed*1.7))>0.3;
      const celebrate=f>FIN_A, featured=!!h.role;
      const o={seed:r.seed,expr:celebrate?'laugh':(fq+r.seed)%150<60?'grin':'smile',blink:blinkAt(fq,r.seed),
        bob:q(id.bob+(walking?Math.abs(Math.sin(f*0.57+r.seed))*0.05:0),3),tilt:q(id.tilt,1),headTilt:q(id.headTilt,1),
        step:walking?q((f/11+r.seed*0.37)%1,2):0,run:walking?0.55:0,kick:0,
        ...(celebrate?{L:'up',R:'up'}:featured?waveOpts(f,r.seed):walking?{L:'hang',R:'hang'}:waveOpts(f,r.seed+40))};
      out.push(R(T,r.who,o,[x,0,z],{s:0.98,tint,order:2}));
    }
    for (let i=0;i<8;i++){ const seed=80+i, id=idle(fq,seed), lift=q(0.5+0.5*Math.sin(f*0.09+seed),2);
      const o={seed,expr:'grin',blink:blinkAt(fq,seed),bob:q(id.bob,3),tilt:q(id.tilt,1),headTilt:q(id.headTilt,1),step:0,lift,
        ...(i%3?{L:'reach',R:'reach'}:{L:'lift',R:'lift'})};
      out.push(R(T,i%2?'workB':'workA',o,[MALL.x-14+i*4,0,MALL.z-14],{s:1.28,tint,order:2})); }
  }
  return out;
};
const FX=(key,draw,pos,s,extra={})=>({key,draw,x:pos[0],y:pos[1],z:pos[2],s,blob:false,shadow:false,order:5,ground:0,...extra});
export const fxAt=(f,T)=>{
  const out=[];
  for (const h of CITY.houses){ const t0=HOUSE_ON[h.i];
    if (h.n >= 217 && f>=t0 && f<t0+26){ const [dx,dz]=doorPos(h,0.7), t=q((f-t0)/26,2);
      out.push(FX('spark'+t,(p)=>T.fxSparkle(p,t),[dx,2.2,dz],1.7)); } }
  const m = matchAt(f);
  if (m.lastGoal && f - m.lastGoal.f < 45) { const t = q((f - m.lastGoal.f) / 45, 2);
    out.push(FX('goalburst'+t,(p)=>T.fxBurst(p,t,'#ffd94a'),[m.ball.x,3.4,m.ball.z],3.2)); }
  if (f>=FIN_A) for (let i=0;i<=7;i++){ const t0=FIN_A+i*7;
    if (f>=t0 && f<t0+40){ const h=CITY.houses[[0,30,60,99,150,199,220,230][i]], t=q((f-t0)/40,2);
      out.push(FX('gspark'+t,(p)=>T.fxSparkle(p,t,'#ffe98a'),[h.x,h.h+1.6,h.z],2.4)); } }
  return out;
};
