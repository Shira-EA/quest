// The looks people can pick. A theme is only words, colors and pixel drawings; how things move lives in index.html and game.js.
// To add one: copy a block in THEMES, change it, done. The picker shows whatever is in the list.
//
// A drawing ("sprite") is rows of letters, each letter a color ("." is empty). Colors come from the theme's own list, then PAL.
//   crew      who's who: h = their own color (hat, helmet, sleeve…), a = arms; `rows` if they don't all share `helper`.
//             A helper is always 8 wide and 11 tall, with its arms at rows 4 to 7 and its legs in the last three rows.
//   ranks     the vehicle at each level. fire = where its flames come out (up: true = a burner blowing up), boost = side flames too,
//             seats = where riders hold on: [how far down, how far out], prop = a second first row, so the propeller turns
//   jobs      six background scenes. prop/work/front(f) list what to draw at picture f (0 or 1), measured from the helper's top-left corner:
//             [color, x, y, w, h], ["arm", x, y, w, h] or [sprite, x, y]. work and front only show while the helper is at it, drop when it isn't.
//             dx = the helper stands a bit to the side, walk = it paces with something overhead, bubble = it talks ("" = three dots)
//   game      the small game: play = which one (games.js has them all), its title, and the drawings and colors that game asks for
const PAL = { Y: "#ffd43b", D: "#fab005", R: "#e03131", k: "#343a40", r: "#e8590c", w: "#ffffff", b: "#1c7ed6", l: "#74c0fc", o: "#868e96", h: "#dee2e6", v: "#1c7ed6", p: "#e8590c", g: "#495057" };
const flip = rows => rows.map(r => [...r].reverse().join(""));

// ---- Space ----
// Retro 1950s rocket: tall and pointy, red-and-white stripes, a round porthole, three fins.
const ROCKET = [
  ".....R.....", ".....R.....", "....RRR....", "....RRR....", "...wwwww...", "...wwwww...", "...RRRRR...",
  "..wwkkkww..", "..wkllbkw..", "..wkbbbkw..", "..wwkkkww..", "..RRRRRRR..", "..wwwwwww..", "..wwwwwww..",
  "..RRRRRRR..", ".RwwwwwwwR.", "RRwwwwwwwRR", "RR.RRRRR.RR", "R...ooo...R"];
// Side boosters: two narrow tanks bolted on either side of the rocket's lower half.
const BOOSTED = ROCKET.map((r, j) => {
  const L = j === 8 ? ".R" : j === 9 || j === 13 ? "RR" : j > 9 && j < 18 ? "ww" : j === 18 ? "oo" : "..";
  return L + "." + r + "." + flip([L])[0];
});
const ASTRO = ["..hhhh..", ".hvvvlh.", ".hvvvvh.", "..hhhh..", ".wwwwww.", "wwwppwww", "wwwwwwww", ".wwwwww.", ".ww..ww.", ".ww..ww.", ".gg..gg."];
const GIFT = ["..r..r..", "...rr...", "YYYrrYYY", "YYYrrYYY", "YYYrrYYY", "DDDrrDDD"]; // gold crate with a bow
const ROCK = ["..oooo..", ".ohhooo.", "ohhooogo", "ooooogoo", "oogooooo", "ooooohoo", ".ogoooo.", "..oooo.."];
const BLASTER = ["RR", "hh", "hh", "hh"], LASER = ["Y", "Y", "Y"];
// Scenes more than one theme uses
const LAPTOP = { dx: -12, prop: () => [["#868e96", 32, 20, 22, 3], ["#868e96", 34, 23, 3, 10], ["#868e96", 49, 23, 3, 10], ["#343a40", 36, 6, 15, 11], ["#74c0fc", 38, 8, 11, 7], ["#495057", 33, 17, 20, 3]],
  work: f => [["arm", 24, f ? 14 : 16, 9, 3]] };
const PHONE = { bubble: "", work: () => [["arm", 24, 3, 3, 10], ["#212529", 24, 0, 4, 6]] };
const flagJob = (color, badge) => ({ dx: -8, prop: f => [["#495057", 34, -12, 2, 46], [color, 36, -12 + f, 20, 6], [color, 36, -6 - f, 20, 6], [badge, 44, -8, 4, 4]], work: f => [["arm", 24, f ? 4 : 8, 3, 9]] });
const carryJob = rows => ({ walk: true, work: () => [["arm", -3, 2, 3, 10], ["arm", 24, 2, 3, 10], [rows, -3, 2 - rows.length * 3]], drop: () => [[rows, -15, 34 - rows.length * 3]] }); // 10 wide

// ---- Wild West ----
const COWBOY = ["..hhhh..", ".hhhhhh.", "hhhhhhhh", ".skssks.", ".smmmms.", ".cppppc.", "cccppccc", ".cccccc.", ".jjYYjj.", ".jj..jj.", ".tt..tt."];
const BALLOON = [
  "....RwwwR....", "..wRRwwwRRw..", ".wwRRwwwRRww.", "RwwRRwwwRRwwR", "RwwRRwwwRRwwR", "RwwRRwwwRRwwR", ".wwRRwwwRRww.", ".YYYYYYYYYYY.",
  "..wRRwwwRRw..", "...RRwwwRR...", "....RwwwR....", "....n...n....", "....n...n....", "....n...n....", "...BBBBBBB...", "...BnBnBnB...", "...nBnBnBn...", "...BBBBBBB..."];
const BIG_BALLOON = ["......nYY....", "......nYY....", ...BALLOON.slice(0, 14), "..YBBBBBBBY..", ".YYBnBnBnBYY.", ".YYnBnBnBnYY.", "...BBBBBBB..."]; // a flag on top, sandbags on the basket
const FIRE = ["....R....", "....r....", "...rr.R..", "..RrYr...", "..rYYrR..", ".RrYYYr..", ".rYYwYrR.", ".nnnnnnn.", "nn.nnn.nn"];
const CACTUS = ["...pp....", "...GGG...", "...GLG...", "G..GGG..G", "G..GLG..G", "GG.GGG.GG", ".GGGLGGG.", "...GGG...", "...GLG...", "..nnnnn..", "..nnnnn.."];
const ANVIL = ["gggggggggg", "oggggggggo", "...gggg...", "...gggg...", "..gggggg..", ".nnnnnnnn.", ".nBnnnnBn.", ".nnnnnnnn."];
const HAY = ["YYDYYYYDYY", "DYrDYYDrYD", "YYrYDYYrYY", "YDrYYYDrDY", "YYDYDYYDYY"];
const GUITAR = [".BB.......", "BBBB......", "BBkBnnnnnn", "BBBB......", ".BB......."];
const STRONGBOX = [".rrrrrr.", "YYYYYYYY", "rrrDDrrr", "YYYDDYYY", "YYYYYYYY", "rrrrrrrr"];
const SAGUARO = ["...GGG...", "...GLG...", "G..GGG..G", "G..GLG..G", "GG.GGG.GG", ".GGGLGGG.", "...GGG...", "...GLG...", "...GGG...", "...GLG..."];
const BARREL = [".BBBBBB.", "gggggggg", "BnBBnBBn", "BnBBnBBn", "gggggggg", "BnBBnBBn", "BnBBnBBn", "gggggggg", ".BBBBBB."];
const FENCE = ["..BB......BB..", "..BB......BB..", "nnnnnnnnnnnnnn", "BBBBBBBBBBBBBB", "..BB......BB..", "nnnnnnnnnnnnnn", "BBBBBBBBBBBBBB", "..BB......BB..", "..BB......BB.."];
const COIN = [".YYYY.", "YwYYDY", "YwYYDY", "YwYYDY", "YYYYDY", ".DDDD."];
const HORSE = ["................M.H...", "...............MMHHH..", "...............MHHkHH.", "..............MMHHHHHH", "..............MMHHH.uu", "M............MMHHH....", "MM...HHHHHHHHHHHHH....", ".MM.HHHHHHHHHHHHHH....", ".MMHHHHHHHHHHHHHHH....", "..MHHHHHHHHHHHHHH....."];
const GALLOP = [[...HORSE, "...HHHH.....HHHHH.....", "..HHH.HH.....HH.HHH...", ".HH....HH.....HH..HHH.", "HH......HH......HH..tt", "tt.......tt......tt..."], // legs stretched out, then gathered under
  [...HORSE, "...HHHHH...HHHHHH.....", "....HHHH....HHHHH.....", ".....HHH...HHH.HH.....", "......HH..HHH..HH.....", "......tt..tt...tt....."]];
const RIDER = ["...hhhh...", "...hhhh...", ".hhhhhhhh.", "...sssks..", "...smmms..", "...pppp...", "..ccccc...", "..cccccaaa", "..cccc....", "..nYYn....", "..jjjj....", "...jjj....", "....jj....", "....ttt..."];
const DESERT = [ // cactus and flat-topped rocks on the horizon
  "................xxxxxxxx........................", "................xxxxxxxx............x...........", "......x........xxxxxxxxxx........x..x...........", "....x.x........xxxxxxxxxx........x..x..x........",
  "....x.x.x.....xxxxxxxxxxxx.......xxxx..x........", "....xxxxx.....xxxxxxxxxxxx..........xxxx........", "......x......xxxxxxxxxxxxxx.........x...........", "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"];

// ---- Lost Temple ----
const DIGGER = ["..hhhh..", "..nnnn..", "hhhhhhhh", ".skssks.", ".ssssss.", ".nwwwwc.", "ccnwwccc", ".ccnncc.", ".jjjnnn.", ".jj..jj.", ".tt..tt."];
// A small plane seen from above, nose up.
const PLANE = [
  "....ooooooo....", ".......k.......", "......RRR......", ".....RRRRR.....", "wwwwwwRRRwwwwww", "RRwwwwRRRwwwwRR", "RRwwwwRRRwwwwRR", "wwwwwwkkkwwwwww",
  "......klk......", "......klk......", "......RRR......", "......RRR......", "......RRR......", ".......R.......", "....wwwRwww....", "....RwwRwwR....", ".......R......."];
const PROP = "......ooo......"; // the propeller, half a turn later
// Two more engines on the wings
const BIG_PLANE = [
  "....ooooooo....", ".......k.......", "..ooo.RRR.ooo..", "...k.RRRRR.k...", "wwRRRwRRRwRRRww", "RRRRRwRRRwRRRRR", "RRwRwwRRRwwRwRR", "wwwwwwkkkwwwwww",
  "......klk......", "......klk......", "......RRR......", "......RRR......", "......RRR......", ".......R.......", "....wwwRwww....", "....RwwRwwR....", "....R..R..R...."];
const MAP = ["PPPPPPPPPP", "PGGPPPPRPR", "PGGPnPPPRP", "PPPnPnPRPR", "PnnPPPnPPP", "PPPPPPPPPP"];
const TORCH = [".RY.", "RYYr", ".YwR", ".nn.", ".nn.", ".nn."];
const CHEST = [".BBBBBBBB.", "BBBBBBBBBB", "YYYYkkYYYY", "BBBBkkBBBB", "BBBBBBBBBB"];
const IDOL = ["Y.YYYY.Y", "YYYYYYYY", ".YkYYkY.", ".YYDDYY.", "..YYYY..", ".YYDDYY.", ".YY..YY.", "oooooooo", ".oooooo.", ".oooooo.", "oooooooo"];
const DIRT = ["....BB....", "..BBnBBB..", ".BnBBBnBB.", "BBBBnBBBBB"];
const TREASURE = [".YYYYYY.", "YYYYYYYY", "rrrDDrrr", "YYYDDYYY", "YYYYYYYY", "DDDDDDDD"];
const RUNNER = ["..hhhh..", ".hhhhhh.", "hhhhhhhh", "..nnnn..", "..ssss..", ".cnnccc.", "accnncca", "accccnna", ".ccccBB.", ".jjjjBB.", ".jj..jj.", ".jj..tt.", ".tt....."]; // seen from behind, bag on the hip
const SNAKE = ["..........GGG.", "..........GkGR", "..GGG....GGG..", ".GGLGG..GGL...", "GGL.GGGGGL....", "GL...GGGL....."];
const GEM = [".lll.", "lwllb", "lllbb", ".lbb.", "..b.."];

// ---- Office snacks ----
const COFFEE = [".oooooo.", "oooooooo", "wwwwwwww", "hhkhhkhh", "hhhhhhhh", "hhhkkhhh", ".wwwwww.", ".wwwwww.", "..k..k..", "..k..k..", ".kk..kk."];
const PIZZA = ["CCCCCCCC", "CCCCCCCC", "YYYYYYYY", "YYkYYkYY", "YRYYYYYY", ".YYkkYY.", ".YYYYRY.", "..YYYY..", "..k..k..", "..k..k..", ".kk..kk."];
const DONUT = ["..hhhh..", ".hwhhYh.", "hhhhhhhh", "hlkhhkhw", "hhh..hhh", "hYh..hlh", ".ChhhhC.", "..CCCC..", "..k..k..", "..k..k..", ".kk..kk."];
// A to-go cup with fins
const CUP_SHIP = [
  "....ooo....", "...ooooo...", "..ooooooo..", ".ooooooooo.", "..wwwwwww..", "..wwwwwww..", "..RRRRRRR..", "..RRnnnRR..", "..RnnlnnR..", "..RnlnnnR..", "..RnnlnnR..",
  "..RRnnnRR..", "..RRRRRRR..", "..wwwwwww..", ".RwwwwwwwR.", "RRwwwwwwwRR", "RR.wwwww.RR", "R...ggg...R"];
// …and donuts for boosters
const BIG_CUP = CUP_SHIP.map((r, j) => { const L = { 7: ".PP.", 8: "PwPP", 9: "P..P", 10: "PPlP", 11: ".PP.", 13: ".PP.", 14: "PPwP", 15: "P..P", 16: "PlPP", 17: ".gg." }[j] || "...."; return L + r + flip([L])[0]; });
const PIZZA_BOXES = ["wwwwwwwwww", "wwwRRRRwww", "wwwwwwwwww", "hhhhhhhhhh", "wwwwwwwwww", "wwwRRRRwww", "wwwwwwwwww"];
const BREWER = ["kkkkkkkkk", "kllkkkkRk", "kkkkkkkkk", "kgggogggk", "kgggngggk", "kggwwwggk", "kggwwwwgk", "kggwwwggk", "kkkkkkkkk", "kkkkkkkkk"], BREWER_OFF = BREWER.map((r, j) => j === 4 ? "kgggggggk" : r);
const CHART = ["ooooooooooo", "owwwwwwwwwo", "owwwwwwwRwo", "owwwwwGwRwo", "owwwbwGwRwo", "owYwbwGwRwo", "ooooooooooo", "..o.....o..", "..o.....o..", "..o.....o..", ".oo.....oo."];
const LUNCH = ["..rrrr..", "..r..r..", "YYYYYYYY", "YYYrrYYY", "YYrrrrYY", "DDDDDDDD"]; // a lunch bag with handles

// ---- Flower Shop ----
const FLORIST = ["..hhhh..", ".pppppp.", "hhhhhhhh", ".mksskm.", "mmssssmm", "mcwwwwcm", "cccwwccc", ".cwwwwc.", ".cccccc.", ".ss..ss.", ".tt..tt."]; // sun hat with a ribbon, long hair, an apron
const GARDENER = ["..hhhh..", "hhhhhhhh", ".mssssm.", ".sksskj.", ".jjjjjj.", ".cwjjwc.", "cccwwccc", ".cwwwwc.", ".cccccc.", ".cc..cc.", ".tt..tt."]; // a cap and a beard
const BEE = [".k....k.", "..YYYY..", ".YkYYkY.", ".YYYYYY.", "lkkkkkkl", "lYYYYYYl", ".kkkkkk.", ".YYYYYY.", "..kkkk..", "..k..k..", ".kk..kk."];
const BUTTERFLY = ["k......k", ".kssssk.", "hskssksh", "hssssssh", "hhhkkhhh", "hphkkhph", "hhhkkhhh", "hphkkhph", "hh.kk.hh", "..k..k..", ".kk..kk."];
// A flower cart under a striped awning, and later a van full of flowers. Both fly on a big daisy.
const CART = [
  "...PPPPPPP...", "......Y......", "......G......", "..RRwwRwwRR..", ".RRwwwRwwwRR.", "RRRwwwRwwwRRR", "RRRwwwRwwwRRR", ".R..w..R.w.R.", ".n..P...v..n.", ".n.PYP.vYv.n.", ".nw.P.r.v.wn.",
  ".nGGGGGGGGGn.", ".BBBBBBBBBBB.", ".BwBBBPBBBwB.", ".BBBBBBBBBBB.", ".nnnnnnnnnnn.", "..gg.....gg..", "..gg.....gg.."];
const VAN = [
  "....PPPPPPP....", ".......Y.......", "..vvv..G..rrr..", "..vYvPPPPPrYr..", "..vvvPPYPPrrr..", "..GGGGPGPGGGG..", "..nnnnnnnnnnn..", "..RRRRRRRRRRR..", ".RkkkkkkkkkkkR.", ".RkllllkllllkR.", ".RklwllklwllkR.",
  ".RkllllkllllkR.", ".RRRRRRRRRRRRR.", "RRRRRRwPwRRRRRR", "RYYRRRPYPRRRYYR", "RYYRRRwPwRRRYYR", "ooooooooooooooo", ".kkk.......kkk.", ".kkk.......kkk."];
const DAISY_TURN = [".....PPP.....", "......PPP......"]; // the daisy, half a turn later (cart, van)
const TULIPS = ["P.P..v.v", "PPP..vvv", "PPP..vvv", ".G....G.", ".G.G..G.", "GG.G.GG.", ".GGG.GG.", ".G...G.."];
const CAN = [".ooo....", "o..ooo.o", "o.ooooo.", ".oooooo.", "..oooo.."]; // watering can
const VASE = ["P.Y.v.", "PPYYvv", ".GGGG.", "..ll..", ".llll.", ".llll.", "..ll.."];
const CRATE = ["P.YY.vv.rr", "PPYYvvvrrr", ".GGGGGGGG.", "BBBBBBBBBB", "BnnBnnBnnB", "BBBBBBBBBB"];
const VISITOR = ["P...P", "PP.PP", ".PkP.", "P.k.P"]; // a butterfly passing by
const FLOWER_BOX = [".P.YY.v.", "PPPYYvvv", ".PGGGGv.", "rrrwwrrr", "rrrwwrrr", "DDDwwDDD"];
const FLOWERS = [ // rose, tulip, daisy, sunflower, bluebell, lily: each its own shape as well as its own color
  ["..RRRRR..", ".RRdddRR.", "RRdRRRdRR", "RRdRdRdRR", "RRdRdddRR", "RRRdRRRRR", ".RRRddRR.", "..RRRRR..", "..GG.GG.."], [".P..P..P.", ".PP.P.PP.", ".PPPPPPP.", ".PPqPqPP.", ".PPqPqPP.", "..PPPPP..", "....G....", ".GG.G.GG.", "..GGGGG.."],
  ["..ww.ww..", ".wwwwwww.", "wwwYYYwww", "wwYYYYYww", ".wYYDYYw.", "wwYYYYYww", "wwwYYYwww", ".wwwwwww.", "..ww.ww.."], ["....Y....", ".YYYYYYY.", ".YYnnnYY.", ".YnnBnnY.", "YYnBnBnYY", ".YnnBnnY.", ".YYnnnYY.", ".YYYYYYY.", "....Y...."],
  ["..GGG....", "....G....", "..bbbbb..", ".bblbbbb.", ".bblbbbb.", ".bbbbbbb.", ".bbbbbbb.", "bbbbbbbbb", "bb.bYb.bb"], ["....v....", "...vvv...", "vv.vvv.vv", "vvvvYvvvv", ".vvYYYvv.", "..vvYvv..", ".vvv.vvv.", ".vv...vv.", ".v.....v."]];

const LEVELS = [1, 2, 4, 7, 11, 16]; // where each rank starts
const ladder = (...ranks) => ranks.map((r, i) => ({ level: LEVELS[i], scale: [0, 0, 0, 1, 1, 2][i], ...r }));

const THEMES = {
  space: {
    name: "Space", icon: "🚀",
    light: { bg: "#eef4fb", line: "#dde6f0", border: "#c9d4e1", accent: "#1971c2", ok: "#cc4a06", "fuel-a": "#ff8a3d", "fuel-b": "#ffd43b", "sky-a": "#cfe5fb", "sky-b": "#f1f8ff", frame: "#155d9e", pop: "#cc4a06" },
    dark: { bg: "#10151c", card: "#19202a", line: "#263040", border: "#34404f", accent: "#3d94e6", "on-accent": "#04121f", ok: "#ff8a3d", "on-ok": "#1f0d00" },
    outline: "#8a99ab", colors: {}, helper: ASTRO, visor: [2, 1, 4, 2],
    crew: ["#e8590c", "#7048e8", "#2f9e44", "#d6336c", "#0c8599", "#cc7a00"].map(c => ({ h: c, p: c })),
    says: ["Hi!", "Hey boss!", "On it!", "Back to work!", "Coffee? ☕", "All systems go!", "Whee!", "You got this!", "🚀"],
    words: { gauge: "Fuel", go: "Blast off!", grab: "Got it!", bonk: "Oof!", miss: "Whoa!", onward: "Onward 🚀", claim: "🚀 Claim now", win: "Mission complete" },
    prize: GIFT, prizeColors: {}, rain: ["⭐", "🚀", "🪐"],
    smoke: ["#ced4da", "#adb5bd", "#e9ecef"], jet: ["#ff8a3d", "#ffd43b"],
    fire: { row: 19 }, seats: [[.12, 1], [.62, 1]],
    ranks: ladder(
      { name: "Rookie", rows: ROCKET, colors: {}, note: "Your first ship: a trusty retro rocket." },
      { name: "Cadet", rows: ROCKET, colors: { R: "#1c7ed6", b: "#ffd43b", l: "#fff3bf" }, note: "Your ship gets a fresh blue paint job." },
      { name: "Astronaut", rows: BOOSTED, boost: true, colors: { R: "#1c7ed6", b: "#ffd43b", l: "#fff3bf" }, note: "Twin side boosters fitted for extra thrust." },
      { name: "Explorer", rows: BOOSTED, boost: true, colors: { R: "#f59f00", w: "#fff9db", k: "#5c3d00", b: "#e8590c", l: "#ffc078", o: "#b08900" }, note: "A bigger ship, trimmed in gold." },
      { name: "Pioneer", rows: BOOSTED, boost: true, colors: { R: "#7048e8", w: "#f1f3f5", b: "#74c0fc", l: "#d0ebff" }, note: "A royal purple command ship." },
      { name: "Commander", rows: BOOSTED, boost: true, colors: { R: "#e03131", w: "#ffffff", k: "#212529", b: "#ffd43b", l: "#fff9db", o: "#adb5bd" }, note: "The flagship: the biggest, boldest ship in the fleet." }),
    ground: [["#c5ced8", -40, 34, 80, 6], ["#aab5c2", -32, 40, 64, 6], ["#aab5c2", -18, 46, 36, 5]], // a floating rock
    jobs: [LAPTOP, PHONE,
      { walk: true, work: () => [["arm", -3, 2, 3, 10], ["arm", 24, 2, 3, 10], ["#8d6e63", -3, -15, 30, 17], ["#b08968", -2, -14, 28, 15], ["#e9d8c4", 10, -14, 4, 15]], drop: () => [["#8d6e63", -15, 18, 30, 17], ["#b08968", -14, 19, 28, 15], ["#e9d8c4", -2, 19, 4, 15]] },
      { dx: -12, prop: f => [["#b03f06", 37, 3, 18, 31], ["#e8590c", 38, 4, 16, 29], ["#fff", 38, 12, 16, 3], ["#fff", 41, 18, 10, 8], [f ? "#2f9e44" : "#ffd43b", 43, 20, 6, 4]], work: () => [["arm", 24, 14, 8, 3], ["#495057", 31, 14, 7, 3], ["#495057", 35, 17, 3, 6]] },
      { dx: -12, prop: () => [["#adb5bd", 38, 14, 16, 18], ["#868e96", 41, 18, 10, 3], ["#dee2e6", 40, 2, 12, 9], ["#868e96", 45, 10, 2, 4]], work: f => [["arm", 24, f ? 9 : 15, 9, 3], ["#495057", 32, f ? 5 : 11, 3, 9], ...(f ? [] : [["#ffd43b", 36, 10, 2, 2], ["#ff8a3d", 37, 7, 2, 2]])] },
      flagJob("#e8590c", "#fff")],
    game: { play: "blast", title: "Space Break", rock: ROCK, shot: LASER, gun: BLASTER, skies: ["#0b1026", "#241038", "#06262b", "#33121f", "#101a4a"] }
  },

  west: {
    name: "Wild West", icon: "🤠",
    light: { bg: "#fbf3e6", line: "#eee0c8", border: "#d9c5a3", muted: "#6b5a45", accent: "#9a3412", ok: "#2c6e49", "fuel-a": "#d9480f", "fuel-b": "#ffc94d", "sky-a": "#fce0b8", "sky-b": "#fff6e5", frame: "#9a3412", pop: "#b3350f" },
    dark: { bg: "#19120c", card: "#241a12", line: "#3a2c1f", border: "#4f3d2c", muted: "#c0ab93", accent: "#f0935a", "on-accent": "#241004", ok: "#8bc34a", "on-ok": "#142000" },
    outline: "#5a4030", colors: { s: "#f0c39b", m: "#5b3a1e", j: "#3b5b8c", t: "#4a2c17", n: "#7a4a21", B: "#c98f4e", G: "#4f9152", L: "#8cc68a", g: "#5c636a" }, helper: COWBOY,
    crew: [
      { h: "#8a4b16", p: "#e03131", c: "#f5e6c8", a: "#f5e6c8" }, { h: "#343a40", p: "#1c7ed6", c: "#e9ecef", a: "#e9ecef", s: "#8d5a3a", m: "#241509" }, { h: "#a61e4d", p: "#ffd43b", c: "#fbd5e0", a: "#fbd5e0", m: "#f0c39b" },
      { h: "#2c6e49", p: "#e8590c", c: "#d8efd3", a: "#d8efd3", s: "#c98d62" }, { h: "#5f3dc4", p: "#ffd43b", c: "#e5dbff", a: "#e5dbff", m: "#b5651d" }, { h: "#b3350f", p: "#0c8599", c: "#ffe8cc", a: "#ffe8cc", s: "#a86b42", m: "#a86b42" }],
    says: ["Howdy!", "Giddy up!", "On it, boss!", "Yee-haw!", "Hold your horses!", "Saddle up!", "You got this!", "🤠"],
    words: { gauge: "Grit", go: "Yee-haw!", grab: "Got it!", bonk: "Dagnabbit!", miss: "Whoa, Nelly!", onward: "Ride on 🤠", claim: "🤠 Claim now", win: "Well done, partner" },
    prize: STRONGBOX, prizeColors: { Y: "#b5723a", r: "#7a4a21", D: "#ffd43b" }, rain: ["🤠", "🌵", "⭐"],
    smoke: ["#e6cfa8", "#d3b483", "#f3e4c8"], jet: ["#d3b483", "#f3e4c8"],
    fire: { row: -4, up: true, len: 3 }, seats: [[.04, .95], [.7, .5]],
    ranks: ladder(
      { name: "Greenhorn", rows: BALLOON, colors: { R: "#d9480f", w: "#fff1dc" }, note: "Your first balloon. She’s seen some weather, but she flies." },
      { name: "Ranch Hand", rows: BALLOON, colors: { R: "#0c8599", w: "#fff1dc" }, note: "New cloth, turquoise as a desert sky." },
      { name: "Cowhand", rows: BIG_BALLOON, colors: { R: "#0c8599", w: "#ffe8a3" }, note: "A flag on top and sandbags all round: ready for the long trail." },
      { name: "Trail Boss", rows: BIG_BALLOON, colors: { R: "#2c6e49", w: "#f3e4b8" }, note: "A bigger balloon for the one who leads the way." },
      { name: "Sheriff", rows: BIG_BALLOON, colors: { R: "#1d3f72", w: "#f8f9fa" }, note: "Navy and white, with a gold band. The law has landed." },
      { name: "Legend", rows: BIG_BALLOON, colors: { R: "#2b2b2b", w: "#ffd43b", Y: "#e03131" }, note: "Black and gold. They sing songs about this one." }),
    ground: [["#e0b070", -40, 34, 80, 6], ["#c98f4e", -32, 40, 64, 6], ["#a9713a", -18, 46, 36, 5]],
    jobs: [
      { dx: -12, prop: f => [[f ? flip(FIRE) : FIRE, 30, 7]], work: f => [["arm", 24, 14, 6, 3], ["#6b4423", 29, 14 - f, 11, 2], ["#fff", 39, 12 - f, 5, 5]] }, // toasting a marshmallow
      { bubble: "♪ ♫", front: f => [[GUITAR, -1, 15], ["arm", -3, 12, 3, 9], ["arm", 6, f ? 20 : 23, 6, 3]] },
      carryJob(HAY),
      { dx: -12, prop: () => [[CACTUS, 30, 1]], work: f => [["arm", 24, 14, 7, 3], ["#868e96", 30, 10, 8, 7], ["#868e96", 37, 9, 5, 2], ...(f ? [["#4dabf7", 41, 13, 2, 3]] : [["#4dabf7", 42, 18, 2, 3]])] },
      { dx: -12, prop: () => [[ANVIL, 27, 10]], work: f => [["arm", 24, f ? 2 : 6, 6, 3], ["#7a4a21", 29, f ? -4 : 2, 3, 9], ["#495057", 26, f ? -8 : -2, 9, 5], ...(f ? [] : [["#ffd43b", 38, 4, 2, 2], ["#ff8a3d", 42, 1, 2, 2], ["#ffd43b", 45, 6, 2, 2]])] },
      flagJob("#b3350f", "#ffd43b")],
    game: { play: "gallop", title: "Gold Rush Gallop", horse: GALLOP, rider: RIDER, blocks: [SAGUARO, BARREL, FENCE], coin: COIN, far: DESERT, colors: { H: "#a5612d", M: "#4a2c17", u: "#d9a679" }, outline: "#3b2413", dust: "#fff0d6",
      skies: [ // afternoon, dusk, night, morning
        { top: "#e8803f", low: "#fde3b4", sun: "#fff1c9", far: "#d98650", ground: "#d9a05b" }, { top: "#5b3a7a", low: "#f2a07b", sun: "#ffe3c2", far: "#8a4a5f", ground: "#a8705a" },
        { top: "#141a3c", low: "#3c4a80", sun: "#f1f3f5", far: "#232a52", ground: "#5a4a58" }, { top: "#4f9fcd", low: "#fbe6c8", sun: "#fff6d6", far: "#c98b5e", ground: "#dcab6b" }] }
  },

  temple: {
    name: "Lost Temple", icon: "🧭",
    light: { bg: "#f2f5ea", line: "#dfe5d0", border: "#c4ceb0", muted: "#59634d", accent: "#2b6a45", ok: "#955300", "fuel-a": "#5c940d", "fuel-b": "#ffd43b", "sky-a": "#d3e8c5", "sky-b": "#f8fbee", frame: "#2b6a45", pop: "#955300" },
    dark: { bg: "#0f150f", card: "#182118", line: "#28352a", border: "#3a4a3b", muted: "#a5b3a0", accent: "#6fbf87", "on-accent": "#06170c", ok: "#f0b429", "on-ok": "#241800" },
    outline: "#4b4433", colors: { s: "#f0c39b", n: "#5b3a1e", w: "#fdf6e3", c: "#a9793f", a: "#a9793f", j: "#c2ab7d", t: "#4a2c17", B: "#8a5a2b", P: "#f3dfb0", G: "#7fae6a" }, helper: DIGGER,
    crew: [
      { h: "#8a5a2b" }, { h: "#2b6a45", c: "#6d7f45", a: "#6d7f45", s: "#8d5a3a" }, { h: "#a04747", c: "#8f6a86", a: "#8f6a86" },
      { h: "#3f5f8a", c: "#7a8fa8", a: "#7a8fa8", s: "#c98d62" }, { h: "#955300", c: "#d1a25a", a: "#d1a25a", s: "#a86b42" }, { h: "#5b4a78", c: "#a9793f" }],
    says: ["Hello!", "On it!", "X marks the spot!", "Don’t touch that!", "Snakes? Where?", "What a find!", "This way!", "You got this!", "🧭"],
    words: { gauge: "Fuel", go: "Take off!", grab: "Got it!", bonk: "Oof!", miss: "Wait for me!", onward: "Onward 🧭", claim: "🧭 Claim now", win: "Treasure found" },
    prize: TREASURE, prizeColors: { Y: "#9a6430", r: "#ffd43b", D: "#5b3a1e" }, rain: ["💎", "🪙", "🏺"],
    smoke: ["#e9ecef", "#dee2e6", "#f8f9fa"], jet: ["#d8c9a0", "#f3e8cc"],
    seats: [[.16, 1], [.72, .5]],
    ranks: ladder(
      { name: "Novice", rows: PLANE, prop: PROP, colors: { R: "#c92a2a", w: "#f8f0dc" }, note: "Your first plane: small, loud and brave." },
      { name: "Scout", rows: PLANE, prop: PROP, colors: { R: "#2b6a45", w: "#f3e8c0" }, note: "Jungle green, so nobody sees you coming." },
      { name: "Digger", rows: BIG_PLANE, prop: PROP, colors: { R: "#2b6a45", w: "#f3e8c0" }, note: "Two more engines, for heavier treasure." },
      { name: "Pathfinder", rows: BIG_PLANE, prop: PROP, colors: { R: "#d17a00", w: "#fff3d6", k: "#5c3d00" }, note: "A bigger plane in desert gold." },
      { name: "Relic Hunter", rows: BIG_PLANE, prop: PROP, colors: { R: "#1d3f72", w: "#dbe4f0" }, note: "Midnight blue, for secret expeditions." },
      { name: "Legend", rows: BIG_PLANE, prop: PROP, colors: { R: "#2b2b2b", w: "#ffd43b", l: "#fff9db" }, note: "Black and gold. Every museum wants it. You’re keeping it." }),
    ground: [["#7ba05b", -40, 34, 80, 3], ["#a9a58c", -40, 37, 80, 4], ["#8b8770", -32, 41, 64, 6], ["#8b8770", -18, 47, 36, 4]], // a mossy stone slab
    jobs: [
      { dx: -12, prop: () => [["#7a4a21", 32, 17, 3, 17], ["#7a4a21", 53, 17, 3, 17], [MAP, 29, 3]], work: f => [["arm", 24, f ? 8 : 13, 8, 3]] },
      { bubble: "Hmm…", front: f => [["arm", 24, 13, 3, 9], ["arm", -3, 3, 3, 10], [f ? flip(TORCH) : TORCH, -8, -15]] },
      carryJob(CHEST),
      { dx: -12, prop: () => [[IDOL, 32, 1]], work: f => [["arm", 24, 10, 6, 3], ["#7a4a21", 29, f ? 7 : 10, 3, 3], ["#f3dfb0", 32, f ? 5 : 9, 3, 6]] }, // dusting a golden idol
      { dx: -12, prop: () => [[DIRT, 28, 22]], work: f => [["arm", 24, f ? 9 : 13, 5, 3], ["#7a4a21", 28, f ? 3 : 7, 3, 14], ["#868e96", 26, f ? 16 : 20, 7, 6], ...(f ? [["#8a5a2b", 38, 10, 3, 3], ["#8a5a2b", 44, 5, 3, 3]] : [["#8a5a2b", 42, 14, 3, 3]])] },
      flagJob("#2b6a45", "#ffd43b")],
    game: { play: "run", title: "Boulder Run", runner: RUNNER, snake: SNAKE, gem: GEM, idol: IDOL, torch: TORCH, colors: { G: "#3f9a45", L: "#a6d96a" },
      tiles: ["#a89a74", "#b3a57d", "#9f916c", "#aca07a"], tints: ["", "rgba(20,60,130,.28)", "rgba(150,50,20,.22)", "rgba(80,30,110,.25)"] }
  },

  snacks: {
    name: "Office Snacks", icon: "☕",
    light: { bg: "#fdf4f2", line: "#f3e0db", border: "#e2c6be", muted: "#6f5650", accent: "#b3264a", ok: "#7a4a21", "fuel-a": "#7a4a21", "fuel-b": "#ffb38a", "sky-a": "#ffdbe3", "sky-b": "#fff8f3", frame: "#b3264a", pop: "#7a4a21" },
    dark: { bg: "#191113", card: "#25191c", line: "#3b2930", border: "#523a43", muted: "#c4abb0", accent: "#ff8fab", "on-accent": "#2b0713", ok: "#f0b777", "on-ok": "#2a1600" },
    outline: "#6b4a3f", colors: { w: "#fffaf2", o: "#a47551", C: "#d9954a", Y: "#ffd166", R: "#d9381e", n: "#4a2c17", P: "#f783ac", G: "#51a36b", h: "#e9dccb" }, helper: COFFEE,
    crew: [
      { rows: COFFEE, h: "#2f8f6b", a: "#2f8f6b" }, { rows: PIZZA, h: "#c0392b", a: "#d9954a" }, { rows: DONUT, h: "#e64980", a: "#e64980" },
      { rows: COFFEE, h: "#b3264a", a: "#b3264a" }, { rows: DONUT, h: "#8a4b2a", a: "#8a4b2a", k: "#fff3e0" }, { rows: PIZZA, h: "#c0392b", a: "#d9954a" }],
    says: ["Hi!", "Coffee? ☕", "Slice of help?", "On it, boss!", "Snack break?", "Donut worry!", "Freshly brewed!", "You got this!", "🍕"],
    words: { gauge: "Buzz", go: "Order up!", grab: "Got it!", bonk: "Splat!", miss: "Wait for me!", onward: "Refill ☕", claim: "☕ Claim now", win: "Order complete" },
    prize: LUNCH, prizeColors: { Y: "#e3b27a", D: "#c08a50", r: "#b3264a" }, rain: ["☕", "🍕", "🍩"],
    smoke: ["#f1e6dc", "#e3d2c3", "#ffffff"], jet: ["#c08a50", "#ffd166"],
    fire: { row: 18 }, seats: [[.1, .95], [.5, .9]],
    ranks: ladder(
      { name: "Intern", rows: CUP_SHIP, colors: { R: "#2f8f6b" }, note: "Your first cup: small, black and full of promise." },
      { name: "Snacker", rows: CUP_SHIP, colors: { R: "#d9381e", o: "#5b3a1e" }, note: "A fresh red sleeve and a double shot." },
      { name: "Barista", rows: BIG_CUP, boost: true, colors: { R: "#d9381e", o: "#5b3a1e" }, note: "Now with donut boosters. Of course." },
      { name: "Pizza Pro", rows: BIG_CUP, boost: true, colors: { R: "#e8890c", o: "#7a4a21", P: "#ffd166", w: "#fff4dc" }, note: "A bigger cup, extra cheese." },
      { name: "Donut Boss", rows: BIG_CUP, boost: true, colors: { R: "#c2255c", o: "#862e4c", P: "#ffa8c5" }, note: "Pink frosting, corner office." },
      { name: "Snack Chief", rows: BIG_CUP, boost: true, colors: { R: "#2b2b2b", o: "#ffd43b", P: "#ffd43b", l: "#ffd43b" }, note: "Black and gold, bottomless refills." }),
    ground: [["#b98a5e", -40, 34, 80, 6], ["#8f6540", -36, 40, 72, 3], ["#8f6540", -30, 43, 5, 10], ["#8f6540", 25, 43, 5, 10]], // a table
    jobs: [LAPTOP, PHONE, carryJob(PIZZA_BOXES),
      { dx: -12, prop: f => [[f ? BREWER_OFF : BREWER, 30, 4]], work: f => [["arm", 24, f ? 9 : 12, 7, 3]] },
      { dx: -12, prop: f => [["#fff", 36, f ? 5 : 1, 16, 12], ["#ced4da", 39, f ? 8 : 4, 10, 2], ["#868e96", 30, 14, 28, 20], ["#495057", 33, 20, 22, 3], ["#51a36b", 50, 26, 4, 3]], work: f => [["arm", 24, f ? 14 : 10, 7, 3]] }, // the printer
      { dx: -12, prop: () => [[CHART, 27, 1]], work: f => [["arm", 24, f ? 6 : 10, 7, 3]] }],
    game: { play: "stack", title: "Donut Tower", flavors: [["#f06595", "#fff", "#ffd43b", "#74c0fc"], ["#6b3f22", "#fff", "#ffd166", "#f783ac"], ["#fff3e6", "#e03131", "#1c7ed6", "#2f9e44"], ["#8f6be0", "#fff", "#ffd43b", "#ffc9de"], ["#ff9d5c", "#fff", "#6b3f22", "#ffe08a"]],
      wall: "#3f6f86", desk: "#8a5a36", skies: [["#cfeaf4", "#a9d8ea", "#84b7cc", "#cfeaf4"], ["#f7a07a", "#fbd0a0", "#a86a7a", "#ffe08a"], ["#232c5c", "#3f4a86", "#1a2147", "#ffe08a"], ["#10142e", "#1b2148", "#10142e", "#ffe08a"]] }
  },

  flowers: {
    name: "Flower Shop", icon: "🌷",
    light: { bg: "#f8f3fb", line: "#eadff2", border: "#d2c0e0", muted: "#62566e", accent: "#7b3fa0", ok: "#2f7a4c", "fuel-a": "#c2408a", "fuel-b": "#ffb3d1", "sky-a": "#f0e2fa", "sky-b": "#fff5fb", frame: "#7b3fa0", pop: "#b0286e" },
    dark: { bg: "#15111a", card: "#201a27", line: "#32293c", border: "#473a55", muted: "#b9abc6", accent: "#c99be8", "on-accent": "#230a35", ok: "#7ccf95", "on-ok": "#06200f" },
    outline: "#584863", colors: { s: "#f0c39b", m: "#6b3f22", j: "#a8a29a", w: "#fffdf8", t: "#5b3a1e", G: "#4f9a52", n: "#8a5a36", B: "#c98f5e", P: "#f06595", q: "#c2255c", v: "#8f6be0", d: "#a61e2c", o: "#7d93a6", D: "#e67700" }, helper: FLORIST,
    crew: [
      { h: "#b9772e", p: "#f06595", c: "#8f6be0", a: "#f0c39b" }, { rows: BEE, h: "#a86400", a: "#343a40" }, { h: "#c2255c", p: "#ffd43b", c: "#2f9e6e", a: "#8d5a3a", s: "#8d5a3a", m: "#241509" },
      { rows: BUTTERFLY, h: "#d6569a", p: "#ffd43b", a: "#343a40" }, { rows: GARDENER, h: "#2f7a4c", c: "#4a78b0", a: "#4a78b0" }, { h: "#7b3fa0", p: "#fff", c: "#e8803a", a: "#d9a066", s: "#d9a066", m: "#b0451c" }],
    says: ["Hi there!", "Smells lovely!", "On it!", "Fresh cut!", "Bee right back!", "Bloom on!", "Just picked!", "You got this!", "🌷"],
    words: { gauge: "Bloom", go: "Up we grow!", grab: "Got it!", bonk: "Oh, petals!", miss: "Wait for me!", onward: "Keep growing 🌷", claim: "🌷 Claim now", win: "In full bloom" },
    prize: FLOWER_BOX, prizeColors: { r: "#e64980", D: "#c2255c", v: "#8f6be0", P: "#f783ac", G: "#4f9a52" }, rain: ["🌸", "🌷", "🦋"],
    smoke: ["#ffd6e6", "#ead9ff", "#ffffff"], jet: ["#f783ac", "#ffd43b"], // it takes off in a cloud of petals
    seats: [[.2, 1], [.68, .92]],
    ranks: ladder(
      { name: "Seedling", rows: CART, prop: DAISY_TURN[0], colors: { R: "#e64980" }, note: "Your first cart: small, pink and full of flowers." },
      { name: "Sprout", rows: CART, prop: DAISY_TURN[0], colors: { R: "#2f9e6e", P: "#ffa94d" }, note: "A fresh green awning. Business is growing." },
      { name: "Blossom", rows: VAN, prop: DAISY_TURN[1], colors: { R: "#e64980" }, note: "A van! With a garden on the roof." },
      { name: "Florist", rows: VAN, prop: DAISY_TURN[1], colors: { R: "#8f6be0", v: "#ffd43b" }, note: "A bigger van, in lavender." },
      { name: "Head Florist", rows: VAN, prop: DAISY_TURN[1], colors: { R: "#f08c00", v: "#e03131", o: "#8a5a36" }, note: "Sunflower orange. Weddings, parties, the lot." },
      { name: "Garden Star", rows: VAN, prop: DAISY_TURN[1], colors: { R: "#fffdf8", o: "#e6ac1f", k: "#5b4a78", n: "#e6ac1f" }, note: "White and gold, the finest flowers in town." }),
    ground: [["#8cc084", -40, 34, 80, 4], ["#a07a56", -40, 38, 80, 4], ["#83603f", -32, 42, 64, 6], ["#83603f", -18, 48, 36, 4]], // a flower bed
    jobs: [
      { dx: -12, prop: () => [[TULIPS, 36, 10]], work: f => [["arm", 24, 5, 4, 3], [CAN, 24, -6], ["#4dabf7", 49, f ? 2 : 0, 2, 4], ["#4dabf7", 53, f ? 6 : 3, 2, 4]] },
      { dx: -12, prop: () => [["#c98f5e", 30, 20, 28, 4], ["#8a5a36", 32, 24, 3, 10], ["#8a5a36", 53, 24, 3, 10], [VASE, 35, -1]], work: f => [["arm", 24, f ? 9 : 13, 8, 3]] },
      carryJob(CRATE), PHONE,
      { dx: -12, prop: f => [[DIRT, 28, 22], ["#4f9a52", 42, f ? 12 : 15, 3, f ? 11 : 8], ["#4f9a52", 38, f ? 16 : 18, 4, 3], ...(f ? [["#f06595", 40, 6, 7, 6], ["#ffd43b", 42, 8, 3, 3]] : [])], work: f => [["arm", 24, f ? 13 : 16, 6, 3], ["#8a5a36", 29, f ? 10 : 13, 3, 6], ["#868e96", 28, f ? 16 : 19, 5, 6]] },
      { bubble: "So pretty!", prop: f => [[VISITOR, f ? 40 : 45, f ? 8 : 12]], work: f => [["arm", 24, f ? 3 : 6, 3, 10]] }],
    game: { play: "match", title: "Bouquet Match", flowers: FLOWERS, petals: ["#e03131", "#f06595", "#fffdf8", "#ffd43b", "#1c7ed6", "#8f6be0"], outline: "#4a3a55", soil: ["#d5e8c8", "#c6ddb7"], frame: "#8a5a36", awning: ["#e64980", "#b81e5b"], counter: "#a87148", cheers: ["Lovely!", "Gorgeous!"], fresh: "Fresh flowers!",
      walls: [["#bfe0ea", "#b0d6e2"], ["#f6cdb4", "#f0bfa3"], ["#5a5490", "#524c86"], ["#d3c4ee", "#c7b6e6"]] } // day, sunset, evening, morning
  }
};

// ---- The chosen theme (remembered on this device) ----
const THEME_KEY = "quest.theme";
const savedTheme = () => { try { return THEMES[localStorage.getItem(THEME_KEY)] ? localStorage.getItem(THEME_KEY) : ""; } catch { return ""; } };
const BASE = { light: { card: "#fff", text: "#1a1d23", title: "#0d0f13", muted: "#5a6573", "on-accent": "#fff", "on-ok": "#fff", bad: "#c92a2a" }, dark: { text: "#eceef2", title: "#fff", muted: "#a3adba", bad: "#ff8787" } };
let T;
function useTheme(id) {
  T = THEMES[id] || THEMES.space;
  const vars = mode => ":root{" + Object.entries({ ...BASE[mode], ...T[mode] }).map(([k, v]) => "--" + k + ":" + v).join(";") + "}";
  document.getElementById("skin").textContent = vars("light") + "@media (prefers-color-scheme:dark){" + vars("dark") + "}";
  document.querySelector('meta[name="theme-color"]').content = T.light.accent;
}
useTheme(savedTheme());
