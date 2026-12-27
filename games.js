// The games themselves. Each theme names one (`play` in themes.js) and brings its drawings; the rules are here.
// Everything they share (score, best, pause, panels, keys) is in game.js, which hands each game `g` and calls:
//   size()    the window's size is known or changed      reset()   a new round      still()   set up the waiting picture
//   step(dt)  move everything, also while a round is ending (g.endAt)      draw()   one picture      tap(at)  a tap (at = where), or the space bar
//   drag(at)  a finger or the mouse button moves (only match uses it)      key(k)   takes over the keys (only match)
// every = how many points bring a cheer and new scenery.
const rnd = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), flip = rows => rows.map(r => [...r].reverse().join(""));
const mix = (a, b, t) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
const once = make => { let key, value; return k => k === key ? value : (key = k, value = make(k)); }; // big pictures are painted once, then reused until another is needed

export const GAMES = { blast, gallop, run, stack, match };

// ---- Space Break: blast the rocks ----
function blast(g) {
  // The shield takes 3 hits, and each one turns another third of its ring red, clockwise from the top.
  const ring = red => Array.from({ length: 18 }, (_, j) => Array.from({ length: 18 }, (_, i) => {
    const d = Math.hypot(i - 8.5, j - 8.5), turn = (Math.atan2(i - 8.5, 8.5 - j) / Math.PI / 2 + 1) % 1; // 0 = top, .5 = bottom
    return d > 7.6 && d < 8.8 ? turn * 3 < red ? "X" : "l" : ".";
  }).join(""));
  const { look, theme, sprite, put, rect, burst } = g, METAL = { R: "#ff6b6b", h: "#ced4da" };
  const HERO = sprite(g.who.rows, 4, theme.outline, g.who), BIG = sprite(look.rock, 6), SMALL = sprite(look.rock, 4), SHOT = sprite(look.shot, 4), SHIELD = [3, 2, 1, 0].map(red => sprite(ring(red), 4, "", { X: "#ff3b3b" })); // by hits left
  const GUN = sprite(look.gun, 4, "", METAL), GUN3 = sprite(look.gun, 4, "", { ...METAL, R: "#ffd43b" }); // gold while the triple blaster lasts
  const GIFT = sprite(theme.prize, 4), GIFT2 = sprite(theme.prize, 4, "", { Y: "#74c0fc", D: "#1c7ed6", r: "#ffffff" }); // a gold gift holds the triple blaster, a blue one a shield
  let hero, shots, rocks, gifts, stars, nextRock, nextShot, nextGift, tripleTill, shield, safeTill;
  const hits = (a, aw, ah, b, bw, bh) => Math.abs(a.x - b.x) < (aw + bw) / 2 && Math.abs(a.y - b.y) < (ah + bh) / 2;
  return {
    every: 50,
    size() {
      stars = Array.from({ length: 50 }, () => ({ x: Math.random() * g.W, y: Math.random() * g.H, s: Math.random() < .2 ? 3 : 2 }));
      if (hero) { hero.y = g.H - g.low; hero.x = Math.min(g.W - 20, hero.x); }
    },
    reset() {
      hero = { x: g.W / 2, y: g.H - g.low }; shots = []; rocks = []; gifts = [];
      nextShot = tripleTill = safeTill = 0; nextRock = .6; nextGift = rnd(8, 14); shield = 0;
    },
    still() {
      hero.y = g.H - 40;
      rocks = [[.18, .14, BIG], [.8, .1, SMALL], [.62, .24, SMALL], [.88, .3, BIG]].map(([a, b, s]) => ({ s, x: a * g.W, y: b * g.H }));
    },
    step(dt) {
      const { W, H, time } = g;
      for (const s of stars) { s.y += 14 * s.s * dt; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } }
      if (g.endAt) return; // the explosion plays out first
      const speed = 110 + time * 2.6;
      g.follow(hero, dt, 20, 900);
      if ((nextShot -= dt) <= 0) { nextShot = .24; for (const vx of time < tripleTill ? [-110, 0, 110] : [0]) shots.push({ x: hero.x, y: hero.y - 40, vx }); }
      if ((nextRock -= dt) <= 0) {
        nextRock = Math.max(.24, .85 - time * .011); const s = Math.random() < .3 ? BIG : SMALL;
        const x = rnd(s.w / 2, W - s.w / 2), v = speed * rnd(.8, 1.3);
        // Most drift a little. More and more of them (up to 4 in 10) head for where the hero is, so standing still doesn't work.
        rocks.push({ s, x, y: -s.h / 2, v, vx: Math.random() < Math.min(.4, time * .01) ? (hero.x - x) * v / hero.y : rnd(-35, 35) });
      }
      if ((nextGift -= dt) <= 0) { nextGift = rnd(10, 22); gifts.push({ x: rnd(30, W - 30), y: -20, blue: !shield && Math.random() < .5 }); }
      for (const b of shots) { b.y -= 560 * dt; b.x += b.vx * dt; }
      for (const p of gifts) { p.y += 110 * dt; if (hits(p, GIFT.w, GIFT.h, hero, HERO.w, HERO.h)) { p.y = 1e4; if (p.blue) shield = 3; else tripleTill = time + 7; } }
      for (const r of rocks) {
        r.y += r.v * dt; r.x += r.vx * dt;
        if (r.x < 20) r.vx = Math.abs(r.vx); else if (r.x > W - 20) r.vx = -Math.abs(r.vx); // bounces off the sides
        for (const b of shots) if (b.y > -10 && hits(r, r.s.w, r.s.h, b, 4, 12)) {
          b.y = -99; g.add(); burst(r, 8, 220, .4, "#ffa94d");
          if (r.s === BIG) { r.s = SMALL; continue; } // a big one breaks into a small one
          r.y = 1e4; break;
        }
        const up = shield || time < safeTill; // whatever touches the ring hits it; without one only the middle counts: exactly as wide as the blaster reaches
        if (up ? Math.hypot(r.x - hero.x, r.y - hero.y + 6) < 32 + r.s.w / 2 : hits(r, r.s.w - 10, r.s.h - 10, hero, HERO.w - 20, HERO.h - 8)) {
          if (!up) { burst(hero, 24, 420, .9, "#ffffff"); burst(hero, 24, 300, .9, "#ff922b"); return g.end(.9, theme.words.bonk); }
          if (shield && !--shield) safeTill = time + .8; // the last hit: all red for a moment to get clear, then gone
          burst(r, 24, 380, .5, "#74c0fc"); r.y = 1e4;
        }
      }
      shots = shots.filter(b => b.y > -20); rocks = rocks.filter(r => r.y < H + 40); gifts = gifts.filter(p => p.y < H + 40);
    },
    draw() {
      rect(look.skies[g.scene % look.skies.length], 0, 0, g.W, g.H);
      stars.forEach(s => rect("#5c6b94", s.x, s.y, s.s, s.s));
      shots.forEach(b => put(SHOT, b.x, b.y));
      gifts.forEach(p => put(p.blue ? GIFT2 : GIFT, p.x, p.y));
      rocks.forEach(r => put(r.s, r.x, r.y));
      if (g.endAt) return;
      put(HERO, hero.x, hero.y); if (shield || g.time < safeTill) put(SHIELD[shield], hero.x, hero.y - 6);
      put(g.time < tripleTill ? GUN3 : GUN, hero.x, hero.y - 22 - GUN.h / 2);
    }
  };
}

// ---- Gold Rush Gallop: tap to jump ----
function gallop(g) {
  const { look, sprite, put, rect, burst } = g, colors = { ...g.theme.colors, ...look.colors }, JUMP = 720, FALL = 2000; // about 130 high, 0.7 seconds in the air
  const HORSE = look.horse.map(rows => sprite(rows, 4, look.outline, colors)), RIDER = sprite(look.rider, 4, look.outline, g.who);
  const BLOCKS = look.blocks.map(rows => sprite(rows, 4, look.outline, colors)), COIN = sprite(look.coin, 4, "#8a5a00");
  const FAR = once(n => sprite(look.far, 7, "", { x: look.skies[n].far }));
  let x, ground, y, vy, tapAt, ridden, blocks, coins, stones, next, thrown, sky; // y = how high the horse is
  const steps = () => Math.floor(ridden / 60);
  return {
    every: 250,
    size() {
      ground = Math.round(g.H * (g.phone ? .72 : .84)); x = Math.max(58, g.W * .19);
      stones = Array.from({ length: 24 }, () => ({ x: Math.random() * g.W, y: rnd(18, g.H - ground), w: rnd(8, 28) }));
      sky = once(n => g.canvas(g.W, ground, k => { // bands of color, a sun or moon, a few clouds
        const { top, low, sun } = look.skies[n], h = Math.ceil(ground / 6), box = (c, a, b, w, t) => { k.fillStyle = c; k.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(t)); };
        for (let i = 0; i < 6; i++) box(mix(top, low, i / 5), 0, i * h, g.W, h + 1);
        for (let r = -9; r < 9; r++) { const w = Math.sqrt(81 - r * r) * 5; box(sun, g.W * .7 - w, ground * .42 + r * 5, w * 2, 5); }
        [[.08, .2], [.62, .13], [.3, .36]].forEach(([a, b]) => { box("rgba(255,255,255,.4)", a * g.W, b * ground, 66, 9); box("rgba(255,255,255,.4)", a * g.W + 13, b * ground - 9, 36, 9); });
      }));
    },
    reset() { y = vy = ridden = 0; tapAt = -1; next = 1.2; blocks = []; coins = []; thrown = null; },
    still() { blocks = [{ s: BLOCKS[0], x: g.W * .62 }]; coins = [-46, 0, 46].map((d, i) => ({ x: g.W * .62 + d, y: i === 1 ? 150 : 122 })); },
    tap() { tapAt = g.time; },
    step(dt) {
      const { W, time } = g, speed = 270 + time * 4, move = g.endAt ? 0 : speed * dt, before = steps();
      if (y || vy > 0) { y += vy * dt; vy -= FALL * dt; if (y <= 0) { y = vy = 0; burst({ x: x - 10, y: ground }, 5, 120, .3, look.dust); } }
      if (thrown) { // off he goes, over the horse's head
        if (!thrown.down) { thrown.x += 170 * dt; thrown.y += thrown.vy * dt; thrown.vy += 1500 * dt; }
        if (!thrown.down && thrown.y > ground - RIDER.h / 2 + 4) { thrown.down = true; thrown.y = ground - RIDER.h / 2 + 4; burst({ x: thrown.x, y: ground }, 12, 200, .5, look.dust); }
        return;
      }
      if (!y && time - tapAt < .13) { vy = JUMP; tapAt = -1; } // a tap just before landing still counts
      ridden += move; if (steps() > before) g.add();
      if ((next -= dt) <= 0) {
        const s = pick(BLOCKS), at = W + 40, each = s.w - 4, many = 1 + Math.floor(Math.random() * Math.min(time / 15, speed * .3 / each)); // a faster horse jumps farther, so later on they come in rows
        for (let i = 0; i < many; i++) blocks.push({ s, x: at + i * each });
        const mid = at + (many - 1) * each / 2, d = speed * .19;
        if (Math.random() < .6) coins.push({ x: mid - d, y: 122 }, { x: mid, y: 150 }, { x: mid + d, y: 122 }); // an arc to catch while jumping
        next = Math.max(.9, 1.45 - time * .008) + Math.random() * Math.max(.25, .9 - time * .01) + (many - 1) * each / speed;
        if (many === 1 && next > 1.5 && Math.random() < .6) [0, 1, 2].forEach(i => coins.push({ x: at + speed * next / 2 + i * 34, y: 34 })); // or a few to ride through
      }
      for (const c of coins) { c.x -= move; if (Math.abs(c.x - x) < 46 && Math.abs(c.y - y - 40) < 42) { burst({ x: c.x, y: ground - c.y }, 5, 160, .3, "#ffd43b"); c.x = -99; g.add(5); } }
      for (const b of blocks) {
        b.x -= move;
        if (Math.abs(b.x - x) < (b.s.w + 32) / 2 && y < b.s.h - 9) { // a hoof or a tail over it is fine
          thrown = { x: x - 4, y: ground - y - 50, vy: -430 }; burst({ x: b.x, y: ground - 20 }, 14, 260, .5, look.dust); return g.end(1.3, g.theme.words.bonk);
        }
      }
      blocks = blocks.filter(b => b.x > -50); coins = coins.filter(c => c.x > -30);
    },
    draw() {
      const { W, H, ctx } = g, n = g.scene % look.skies.length, land = look.skies[n].ground, far = FAR(n), up = ground - y - HORSE[0].h / 2 + 2, bob = !y && !g.endAt && Math.floor(ridden / 36) % 2;
      ctx.drawImage(sky(n).c, 0, 0, W, ground);
      for (let a = -(ridden * .1 % (far.w - 2)); a < W; a += far.w - 2) put(far, a + far.w / 2, ground - far.h / 2 + 2);
      rect(land, 0, ground, W, H - ground); rect("rgba(0,0,0,.14)", 0, ground, W, 7);
      stones.forEach(s => rect("rgba(0,0,0,.12)", ((s.x - ridden) % (W + 30) + W + 30) % (W + 30) - 30, ground + s.y, s.w, 4));
      blocks.forEach(b => put(b.s, b.x, ground - b.s.h / 2 + 2)); coins.forEach(c => put(COIN, c.x, ground - c.y));
      put(HORSE[bob || g.endAt && !y ? 1 : 0], x, up + (bob ? 3 : 0));
      if (thrown) put(RIDER, thrown.x, thrown.y); else put(RIDER, x - 4, up - 19 + (bob ? 3 : 0));
    }
  };
}

// ---- Boulder Run: slide left and right, don't stumble ----
function run(g) {
  const { look, theme, sprite, put, rect, burst } = g, legs = look.runner.length - 3;
  const RUNNER = [look.runner, [...look.runner.slice(0, legs), ...flip(look.runner.slice(legs))]].map(rows => sprite(rows, 5, theme.outline, g.who));
  const SNAKE = [look.snake, flip(look.snake)].map(rows => sprite(rows, 4, "#1d3b1c", look.colors)), GEM = sprite(look.gem, 4, "#0b4f8a"), IDOL = sprite(look.idol, 4, "#6b4a00"), TORCH = sprite(look.torch, 5, "", theme.colors);
  const R = 17, C = 7, big = R * C; // the boulder: a circle of 7-point squares; its six pictures make one full turn
  const speck = (i, j) => { const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return v - Math.floor(v); };
  const BOULDER = [0, 1, 2, 3, 4, 5].map(f => g.canvas(big * 2 + C, big * 2 + C, k => {
    const dot = (c, i, j) => { k.fillStyle = c; k.fillRect((i + R) * C, (j + R) * C, C, C); };
    const turn = j => ((j + f * 6) % 36 + 36) % 36; // it rolls away from us, so its marks move up
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const d = i * i + j * j; if (d > R * R + R) continue;
      const light = (-i - j * 1.2) / R + (speck(i, turn(j)) - .5) * .5, crack = [[-7, 4, 5], [4, 12, 7], [-3, 22, 6], [6, 30, 4]].some(([a, b, n]) => i >= a && i < a + n && turn(j) === b + ((i - a) % 3 === 1 ? 1 : 0));
      dot(d > (R - 1.4) ** 2 ? "#4a4231" : crack ? "#5f5540" : light > .8 ? "#d8cda9" : light > .2 ? "#beb18c" : light > -.6 ? "#a29678" : "#83785c", i, j);
    }
  }));
  let wall, lane, hall, hero, things, next, open, near, gap, better, safeTill, slowTill, gone, boulderX;
  const laneX = i => wall + lane * (i + .5);
  const pit = (x, w) => ({ x, y: -50, w, h: 62, pit: true });
  return {
    every: 250,
    size() {
      const T = 48, LONG = T * 12; wall = Math.round(g.W * .12); lane = (g.W - wall * 2) / 3;
      hall = g.canvas(g.W, LONG, k => { // the paved way between two walls, painted once; it repeats
        const box = (c, a, b, w, h) => { k.fillStyle = c; k.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); }, tile = lane / 2;
        box("#7f7354", 0, 0, g.W, LONG);
        for (let r = 0; r < 12; r++) for (let i = 0; i < 6; i++) { const a = wall + i * tile, b = r * T; box(pick(look.tiles), a + 1, b + 1, tile - 2, T - 2); if (Math.random() < .15) { box("#7f9a5a", a + 4, b + T - 11, 13, 6); box("#7f9a5a", a + 4, b + T - 17, 6, 6); } }
        for (const a of [0, g.W - wall]) for (let r = 0; r < 12; r++) { box(r % 2 ? "#4d5a45" : "#56644d", a, r * T, wall, T - 2); box("#3a4636", a + wall * (r % 2 ? .35 : .65), r * T, 3, T - 2); }
        box("rgba(0,0,0,.25)", wall, 0, 9, LONG);
        for (let r = 0; r < 8; r++) for (const s of [0, 1]) { const a = s ? g.W - wall - 6 : wall - 7, b = r * 72 + rnd(0, 40); box("#3f7a3c", a, b, 13, 24); box("#5a9c4f", a + (s ? -5 : 9), b + 7, 9, 9); }
        [[wall / 2, 130], [g.W - wall / 2, 420]].forEach(([a, b]) => { k.fillStyle = "rgba(255,190,80,.22)"; k.beginPath(); k.arc(a, b, 42, 0, 7); k.fill(); k.drawImage(TORCH.c, a - TORCH.w / 2, b - TORCH.h / 2 + 6, TORCH.w, TORCH.h); });
      });
      if (hero) { hero.y = g.H - (g.phone ? 260 : 200); hero.x = clamp(hero.x, wall + 18, g.W - wall - 18); }
    },
    reset() {
      hero = { x: g.W / 2, y: g.H - (g.phone ? 260 : 200) }; boulderX = g.W / 2; things = []; next = 60; open = 1; gone = 0;
      near = 2; gap = 104; better = 0; safeTill = slowTill = 0; // near = how many steps behind the boulder is
    },
    still() { hero.y = g.H - 150; gap = 30; things = [{ ...pit(laneX(0), lane - 14), y: 70 }, { s: IDOL, x: laneX(2), y: 90 }, { s: SNAKE[0], x: laneX(0), y: g.H - 170, vx: 0 }, { s: GEM, x: laneX(2), y: g.H - 210 }, { s: GEM, x: laneX(2), y: g.H - 170 }]; },
    step(dt) {
      const { time } = g, speed = (230 + time * 3.4) * (time < slowTill ? .45 : 1), move = g.endAt ? 0 : speed * dt, before = Math.floor(gone / 60);
      gap += ((g.endAt ? -big - 60 : near * 48 + 8) - gap) * Math.min(1, dt * (g.endAt ? 5 : 3)); boulderX += (hero.x - boulderX) * Math.min(1, dt * 1.5);
      gone += g.endAt ? speed * dt : move;
      if (g.endAt) return; // it rolls right over
      if (Math.floor(gone / 60) > before) g.add();
      g.follow(hero, dt, wall + 18, 700);
      if (near < 2 && time > better) { near++; better = time + 9; } // nine clean seconds win back a step
      if ((next -= move) <= 0) {
        next = speed * Math.max(.45, 1.25 - time * .009); open = Math.random() < .75 ? (open + pick([1, 2])) % 3 : open; // the free lane usually changes
        if (time > 6 && Math.random() < .35) for (let n = 0; n < (time > 35 ? 2 : 1); n++) things.push({ s: SNAKE[0], x: laneX(n ? 2 : pick([0, 1])), y: -40, vx: pick([-1, 1]) * Math.min(130, 45 + time * 1.5) });
        else {
          const both = Math.random() < Math.min(.8, .2 + time * .012), shut = [0, 1, 2].filter(i => i !== open);
          if (!both) things.push(pit(laneX(pick(shut)), lane - 14));
          else if (open === 1) shut.forEach(i => things.push(pit(laneX(i), lane - 14)));
          else things.push(pit((laneX(shut[0]) + laneX(shut[1])) / 2, lane * 2 - 14));
          if (Math.random() < .15) things.push({ s: IDOL, x: laneX(pick(shut)), y: -130, worth: 20 }); // right behind a pit: worth the risk?
          else if (Math.random() < .6) [0, 1, 2].forEach(i => things.push({ s: GEM, x: laneX(open), y: -70 - i * 38, worth: 5 }));
        }
      }
      for (const t of things) {
        t.y += move; if (t.vx) { t.x += t.vx * dt; if (t.x < wall + 30) t.vx = Math.abs(t.vx); else if (t.x > g.W - wall - 30) t.vx = -Math.abs(t.vx); t.s = SNAKE[t.vx < 0 ? 1 : 0]; }
        const dx = Math.abs(t.x - hero.x), dy = Math.abs(t.y - hero.y - (t.worth ? 0 : 18)); // treasure is taken with the whole body, traps count at the feet
        if (t.worth) { if (dx < 34 && dy < 38) { burst(t, 6, 180, .35, t.worth > 5 ? "#ffd43b" : "#74c0fc"); t.y = 1e4; g.add(t.worth); } }
        else if (time > safeTill && dx < (t.pit ? t.w / 2 : 26) && dy < (t.pit ? t.h / 2 - 4 : 14)) {
          burst({ x: hero.x, y: hero.y + 24 }, 12, 240, .5, "#f0e6c8"); near--; better = time + 9; safeTill = time + 1.2; slowTill = time + .35;
          if (near < 0) return g.end(1.2, theme.words.bonk);
        }
      }
      things = things.filter(t => t.y < g.H + 60);
    },
    draw() {
      const { W, H, ctx, time } = g, down = gone % hall.h, foot = RUNNER[0].h / 2;
      for (let y = down - hall.h; y < H; y += hall.h) ctx.drawImage(hall.c, 0, Math.round(y), W, hall.h);
      const tint = look.tints[g.scene % look.tints.length]; if (tint) rect(tint, 0, 0, W, H);
      things.forEach(t => {
        if (!t.pit) return put(t.s, t.x, t.y);
        rect("#6b6046", t.x - t.w / 2, t.y - t.h / 2, t.w, t.h); rect("#17130d", t.x - t.w / 2 + 6, t.y - t.h / 2 + 6, t.w - 12, t.h - 12); rect("#2b2417", t.x - t.w / 2 + 6, t.y - t.h / 2 + 6, t.w - 12, 8);
      });
      rect("rgba(0,0,0,.28)", hero.x - 22, hero.y + foot - 7, 44, 9);
      if (time > safeTill || Math.floor(time * 12) % 2 || g.endAt) put(RUNNER[Math.floor(gone / 42) % 2], hero.x, hero.y); // blinks after a stumble: safe for a moment
      put(BOULDER[Math.floor(gone / 42) % 6], clamp(boulderX, W / 2 - 30, W / 2 + 30), hero.y + foot + gap + big);
    }
  };
}

// ---- Donut Tower: tap to drop ----
function stack(g) {
  const { look, sprite, put, rect, burst } = g, S = 5, HIGH = 7 * S, WIDE = 26, colors = g.theme.colors, plateH = 8;
  const crew = g.theme.crew.map(c => sprite(c.rows, 4, g.theme.outline, { ...colors, ...c }));
  const baked = {}; // each width and flavor is drawn once
  const donut = (n, f) => baked[n + "-" + f] = baked[n + "-" + f] || g.canvas(n * S + 4, HIGH + 4, k => {
    const [icing, ...sugar] = look.flavors[f], cut = Math.min(2, Math.floor((n - 1) / 2));
    const line = (c, j, from, to, h = 1, o = 0) => { k.fillStyle = c; k.fillRect(2 + from * S - o, 2 + j * S - o, (to - from) * S + o * 2, h * S + o * 2); };
    line("#5a3420", 0, cut, n - cut, 7, 2); line("#5a3420", 1, 1, n - 1, 5, 2); line("#5a3420", 2, 0, n, 3, 2); // the outline
    line(icing, 0, cut, n - cut); line(icing, 1, 1, n - 1); line(icing, 2, 0, n, 2); line("#d9954a", 4, 0, n); line("#d9954a", 5, 1, n - 1); line("#b8742f", 6, cut, n - cut);
    for (let i = 1; i < n - 1; i++) if ((i * 7 + n) % 5 < 2) line(icing, 4, i, i + 1); // icing running down
    for (let i = 2; i < n - 2; i += 3) line(sugar[i % sugar.length], (i * 5 + n) % 3 ? 2 : 1, i, i + 1);
  });
  let desk, tower, next, phase, perfect, cam, wait, view; // tower: { l: left edge, n: width }, in squares from the middle
  const topOf = count => g.H - desk - plateH - count * HIGH, swing = () => Math.min(130, g.W / 2 - WIDE * S / 2 - 4), hang = () => g.H * .3;
  const fresh = () => { next = { n: tower[tower.length - 1].n, f: tower.length % look.flavors.length, y: hang(), vy: 0 }; };
  return {
    every: 10,
    size() {
      desk = g.phone ? 120 : 80;
      view = {}; // the window on each floor: daylight below, stars up high
    },
    reset() { tower = [{ l: -WIDE / 2, n: WIDE, f: 0 }]; phase = -1.2; perfect = cam = wait = 0; fresh(); next.x = g.W / 2 + Math.sin(phase) * swing(); },
    still() { tower.push({ l: -WIDE / 2 + 1, n: WIDE - 1, f: 1 }, { l: -WIDE / 2 + 1, n: WIDE - 2, f: 2 }); fresh(); next.x = g.W / 2 - 50; next.y = g.H * .22; },
    tap() { if (next && !next.vy && !wait) next.vy = 60; },
    step(dt) {
      const top = tower[tower.length - 1], want = Math.max(0, g.H * .6 - topOf(tower.length));
      cam += (want - cam) * Math.min(1, dt * 5);
      if (wait) { wait = Math.max(0, wait - dt); if (!wait) fresh(); }
      phase += dt * 2 * Math.PI / Math.max(1.8, 4.2 - g.score * .08); // swings faster and faster
      if (!next) return;
      if (!next.vy) { next.x = g.W / 2 + Math.sin(phase) * swing(); next.y = hang() - Math.sin(phase) ** 2 * 14; return; }
      next.vy += 2600 * dt; next.y += next.vy * dt;
      if (g.endAt) { next.x += next.vx * dt; return; } // missed: down it goes
      const land = topOf(tower.length + 1) + HIGH / 2 + cam; if (next.y < land) return;
      let { n } = next, l = Math.round((next.x - g.W / 2) / S - n / 2); const off = l - top.l, spot = { x: g.W / 2, y: land };
      if (Math.abs(off) <= 1) { // spot on. From the third in a row, the donuts grow back a little
        l = top.l; perfect++; if (perfect > 1) g.cheer("Perfect ×" + perfect + "!"); if (perfect > 2 && n < WIDE) { n = Math.min(WIDE, n + 2); l--; }
        for (const side of [l, l + n]) burst({ x: spot.x + side * S, y: land }, 6, 160, .4, "#ffffff");
      } else {
        const from = Math.max(l, top.l), to = Math.min(l + n, top.l + top.n); perfect = 0;
        if (to - from < 3) { next.y = land; next.vx = off < 0 ? -90 : 90; return g.end(1.1, g.theme.words.bonk); }
        burst({ x: spot.x + (off < 0 ? (l + from) / 2 : (to + l + n) / 2) * S, y: land }, 6 + Math.abs(off) * 2, 190, .8, "#d9954a", 900); // what hung over breaks off
        l = from; n = to - from;
      }
      tower.push({ l, n, f: next.f }); next = null; wait = .18; g.add();
    },
    draw() {
      const { W, H, ctx } = g, base = H - desk + cam, mid = W / 2, w = W - 68;
      rect(look.wall, 0, 0, W, H);
      for (let i = 0; i < 99; i++) { // the windows go by at half speed, with someone cheering in each
        const bottom = H - desk - 150 - i * 400 + cam * .5; if (bottom < 0) break; if (bottom - 250 > H) continue;
        const n = Math.min(i, look.skies.length - 1); view[n] = view[n] || g.canvas(w, 250, k => pane(k, w, look.skies[n], n));
        ctx.drawImage(view[n].c, 34, Math.round(bottom - 250), w, 250); if (i) put(crew[i % crew.length], i % 2 ? 74 : W - 74, bottom - 32);
      }
      rect(look.desk, 0, base, W, desk + 400); rect("rgba(255,255,255,.18)", 0, base, W, 10); rect("rgba(0,0,0,.2)", 0, base + 10, W, 4);
      put(crew[0], W - 44, base - crew[0].h / 2 + 2);
      rect("#5a3420", mid - 92, base - plateH - 2, 184, plateH + 2); rect("#f4f7f9", mid - 90, base - plateH, 180, plateH - 2);
      tower.forEach((d, i) => { const y = topOf(i + 1) + HIGH / 2 + cam; if (y < H + 30) put(donut(d.n, d.f), mid + (d.l + d.n / 2) * S, y); });
      const x = next && !next.vy ? next.x : mid + Math.sin(phase) * swing(), y = (next && !next.vy ? next.y : hang()) - HIGH / 2; // the hook keeps swinging
      ctx.strokeStyle = "#22323b"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(mid, -60); ctx.lineTo(x, y - 18); ctx.stroke();
      rect("#22323b", x - 17, y - 20, 34, 7); rect("#22323b", x - 17, y - 14, 6, 15); rect("#22323b", x + 11, y - 14, 6, 15);
      if (next) put(donut(next.n, next.f), next.x, next.y);
    }
  };
}
// One office window: the frame, the sky, and the city below (or stars, once the tower is high enough)
function pane(k, w, sky, n) {
  const box = (c, a, b, x, h) => { k.fillStyle = c; k.fillRect(Math.round(a), Math.round(b), Math.round(x), Math.round(h)); };
  box("rgba(0,0,0,.28)", 0, 0, w, 250); box(sky[1], 9, 9, w - 18, 232); box(sky[0], 9, 9, w - 18, 110);
  if (n > 1) for (let i = 0; i < 26; i++) box("rgba(255,255,255,.8)", rnd(14, w - 20), rnd(14, 220), 3, 3);
  for (let a = 14, i = 0; a < w - 50; a += 46, i++) { const h = [120, 88, 150, 104, 66, 130][i % 6] - n * 45; if (h < 12) continue; box(sky[2], a, 241 - h, 40, h); for (let b = 250 - h; b < 230; b += 17) for (let c = 0; c < 3; c++) box(sky[3], a + 6 + c * 11, b, 6, 8); }
  box("rgba(0,0,0,.28)", w / 2 - 4, 9, 8, 232);
}

// ---- Bouquet Match: swap two neighbors to line up three. Every bouquet brings water; when the water runs out, it's over ----
function match(g) {
  const { look, theme, sprite, put, rect, burst } = g, COLS = 6, HERO = sprite(g.who.rows, 4, theme.outline, g.who);
  const KEYS = { ArrowLeft: [0, -1], a: [0, -1], ArrowRight: [0, 1], d: [0, 1], ArrowUp: [-1, 0], w: [-1, 0], ArrowDown: [1, 0], s: [1, 0] };
  let rows, cell, left, up, art, small, wall, grid, held, cursor, asked, tried, move, water, chain, touched, joy, vases; // grid[r][c] = { f: which flower, x, y: how far it still is from its place, v: falling speed }
  const at = (r, c) => grid[r] && grid[r][c], each = fn => grid.forEach((line, r) => line.forEach((t, c) => fn(t, r, c)));
  const kinds = () => g.scene ? 6 : 5; // a sixth flower joins later on
  const fresh = y => ({ f: Math.floor(Math.random() * kinds()), x: 0, y, v: 0 });
  function lines() { // every flower that is part of three or more in a row
    const hit = new Set();
    each((t, r, c) => [[0, 1], [1, 0]].forEach(([dr, dc]) => { let n = 1; while (at(r + dr * n, c + dc * n)?.f === t.f) n++; if (n > 2) for (let i = 0; i < n; i++) hit.add(at(r + dr * i, c + dc * i)); }));
    return hit;
  }
  const trade = (a, b) => { const t = grid[a.r][a.c]; grid[a.r][a.c] = grid[b.r][b.c]; grid[b.r][b.c] = t; };
  function findMove() { // a swap that works, for the hint; null when there is none left
    const all = [];
    each((_, r, c) => [[0, 1], [1, 0]].forEach(([dr, dc]) => { const a = { r, c }, b = { r: r + dr, c: c + dc }; if (!at(b.r, b.c)) return; trade(a, b); if (lines().size) all.push([a, b]); trade(a, b); }));
    return all.length ? pick(all) : null;
  }
  function deal() { // a new board: nothing lined up yet, and at least one good swap
    do { grid = []; for (let r = 0; r < rows; r++) { grid.push([]); for (let c = 0; c < COLS; c++) do grid[r][c] = fresh(-cell * (rows + 1) + r * 6); while (at(r, c - 1)?.f === grid[r][c].f && at(r, c - 2)?.f === grid[r][c].f || at(r - 1, c)?.f === grid[r][c].f && at(r - 2, c)?.f === grid[r][c].f); } } while (!(move = findMove()));
  }
  function swap(a, b) { // both slide over; step() sees whether it was any good
    trade(a, b); const dx = (b.c - a.c) * cell, dy = (b.r - a.r) * cell;
    Object.assign(at(a.r, a.c), { x: dx, y: dy, v: 0 }); Object.assign(at(b.r, b.c), { x: -dx, y: -dy, v: 0 });
  }
  const ask = (a, dr, dc) => { held = null; touched = g.time; const b = { r: a.r + dr, c: a.c + dc }; if (at(b.r, b.c)) asked = [a, b]; };
  const spot = p => { const r = Math.floor((p.y - up) / cell), c = Math.floor((p.x - left) / cell); return at(r, c) ? { r, c, x: p.x, y: p.y } : null; };
  const X = c => left + (c + .5) * cell, Y = r => up + (r + .5) * cell;
  const game = {
    every: 100,
    size() {
      const wide = Math.min((g.W - 20) / COLS, 72); up = g.top + 72;
      if (!grid) rows = clamp(Math.floor((g.H - up - 76) / wide), 5, 8);
      const was = cell; cell = Math.floor(Math.min(wide, (g.H - up - 76) / rows)); left = Math.round((g.W - cell * COLS) / 2);
      if (cell !== was) { const S = Math.max(2, Math.floor((cell - 7) / 9)); art = look.flowers.map(f => sprite(f, S, look.outline, theme.colors)); small = look.flowers.map(f => sprite(f, 3, look.outline, theme.colors)); }
      wall = once(n => g.canvas(g.W, g.H, k => { for (let a = 0, i = 0; a < g.W; a += 40, i++) { k.fillStyle = look.walls[n][i % 2]; k.fillRect(a, 0, 40, g.H); } }));
    },
    reset() { grid = null; game.size(); held = cursor = asked = tried = null; water = 1; chain = 0; touched = -3.5; joy = 0; vases = [0, 2, 4, 3]; deal(); },
    still() { each(t => { t.y = 0; }); },
    tap(p) {
      const s = p && spot(p); cursor = null; if (!s) { held = null; return; }
      if (held && Math.abs(held.r - s.r) + Math.abs(held.c - s.c) === 1) return ask(held, s.r - held.r, s.c - held.c); // tap one, then its neighbor
      held = s;
    },
    drag(p) { // or slide it over
      if (!held || held.x === undefined) return; const dx = p.x - held.x, dy = p.y - held.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > cell * .4) Math.abs(dx) > Math.abs(dy) ? ask(held, 0, Math.sign(dx)) : ask(held, Math.sign(dy), 0);
    },
    key(k) { // arrows walk around the board; space picks a flower up, and then an arrow swaps it
      const dir = KEYS[k]; if (!dir && k !== " " && k !== "Enter") return;
      if (!cursor) { cursor = { r: rows >> 1, c: COLS >> 1 }; return; }
      if (!dir) { held = held ? null : { ...cursor }; return; }
      if (held) return ask(held, ...dir);
      cursor = { r: clamp(cursor.r + dir[0], 0, rows - 1), c: clamp(cursor.c + dir[1], 0, COLS - 1) };
    },
    step(dt) {
      if (g.endAt) return each((t, r, c) => { if ((t.v += dt) > ((c * 7 + r * 3) % 10) * .05) t.y += (t.v * 1500) * dt; }); // they all drop
      water -= dt / Math.max(2.5, 18 - g.time * .22); // it dries out faster and faster
      let moving = false;
      each(t => {
        if (t.x) t.x = Math.sign(t.x) * Math.max(0, Math.abs(t.x) - 560 * dt);
        if (t.y > 0) t.y = Math.max(0, t.y - 560 * dt); else if (t.y < 0) { t.v += 3000 * dt; t.y = Math.min(0, t.y + t.v * dt); if (!t.y) t.v = 0; }
        if (t.x || t.y) moving = true;
      });
      if (moving) return;
      const hit = lines();
      if (hit.size) {
        const n = hit.size, spots = []; chain++; tried = null; joy = g.time + .5; touched = g.time;
        each((t, r, c) => { if (hit.has(t)) spots.push({ x: X(c), y: Y(r), f: t.f }); });
        spots.forEach(s => burst(s, 5, 220, .5, look.petals[s.f], 300));
        vases = [...vases.slice(1), spots[0].f]; water = Math.min(1, water + n * .034 * Math.min(2, .75 + chain * .25));
        g.add((n < 4 ? 3 : n * 2) * chain); if (chain > 1) g.cheer("×" + chain + "!", 1); else if (n > 3) g.cheer(look.cheers[n > 4 ? 1 : 0], 1);
        for (let c = 0; c < COLS; c++) { // the rest moves down, new ones come in from above
          const stay = grid.map((line, r) => ({ t: line[c], r })).filter(o => !hit.has(o.t)), gap = rows - stay.length;
          stay.forEach(({ t, r }, i) => { t.y = (r - i - gap) * cell; grid[i + gap][c] = t; });
          for (let r = 0; r < gap; r++) grid[r][c] = fresh(-gap * cell);
        }
        return;
      }
      if (tried) { swap(...tried); tried = null; return; } // no good: back they go
      if (chain) { chain = 0; if (!(move = findMove())) { g.cheer(look.fresh); return deal(); } }
      if (water <= 0) { each(t => { t.v = 0; }); return g.end(1.3, theme.words.bonk); }
      if (asked) { swap(...asked); tried = asked; asked = null; }
    },
    draw() {
      const { W, H, ctx, time } = g, high = rows * cell, wide = COLS * cell, end = up + high, shelf = Math.round(H - Math.max(22, (H - end) * .32)), roof = g.top + 34;
      ctx.drawImage(wall(g.scene % look.walls.length).c, 0, 0, W, H);
      for (let a = 0, i = 0; a < W; a += 40, i++) { rect(look.awning[i % 2], a, 0, 40, roof); rect(look.awning[i % 2], a + 4, roof, 32, 5); rect(look.awning[i % 2], a + 10, roof + 5, 20, 4); }
      rect("rgba(0,0,0,.12)", 0, roof - 4, W, 4);
      // the water
      const full = Math.max(0, water), dry = full < .25; rect("#4a3a55", left - 3, up - 27, wide + 6, 16); rect("#efe6f5", left, up - 24, wide, 10); rect(dry ? (Math.floor(time * 5) % 2 ? "#e8590c" : "#ffa94d") : "#339af0", left, up - 24, wide * full, 10); rect("rgba(255,255,255,.45)", left, up - 24, wide * full, 3);
      // the board
      rect(look.frame, left - 6, up - 6, wide + 12, high + 12);
      for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) rect(look.soil[(r + c) % 2], left + c * cell, up + r * cell, cell, cell);
      ctx.save(); ctx.beginPath(); ctx.rect(left, up, wide, g.endAt ? H : high); ctx.clip();
      const on = held || cursor; if (on) { rect(held ? "#ffd43b" : "rgba(255,255,255,.75)", left + on.c * cell, up + on.r * cell, cell, cell); rect("#fffdf8", left + on.c * cell + 4, up + on.r * cell + 4, cell - 8, cell - 8); }
      const nudge = move && !held && !asked && !tried && time - touched > 5 ? Math.max(0, Math.sin((time - touched - 5) * 5)) * cell * .16 : 0; // after a quiet moment, two flowers lean toward each other
      each((t, r, c) => {
        let x = X(c) + t.x, y = Y(r) + t.y; if (nudge) { const i = move.findIndex(m => m.r === r && m.c === c), o = move[1 - i]; if (i >= 0) { x += (o.c - c) * nudge; y += (o.r - r) * nudge; } }
        if (y > up - cell) put(art[t.f], x, y);
      });
      ctx.restore();
      // the counter, with the last bouquets
      rect(look.counter, 0, shelf, W, H - shelf); rect("rgba(255,255,255,.2)", 0, shelf, W, 5); rect("rgba(0,0,0,.2)", 0, shelf + 5, W, 3);
      vases.forEach((f, i) => { const x = W / 2 + [-120, -68, 68, 120][i] * Math.min(1, W / 340); if (shelf - end < 48) return; put(small[f], x, shelf - 32); rect("#4a3a55", x - 9, shelf - 18, 18, 19); rect("#a5d8ff", x - 7, shelf - 16, 14, 15); rect("#fff", x - 5, shelf - 14, 3, 8); });
      put(HERO, W / 2, shelf - HERO.h / 2 + 2 - (time < joy ? Math.abs(Math.sin((joy - time) * 12)) * 8 : 0));
    }
  };
  return game;
}
