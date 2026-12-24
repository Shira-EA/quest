// The small game for quiet moments (offered by index.html): the frame every game shares. The games themselves are in games.js.
// Nothing here touches tasks, levels or rewards: only the best scores are saved, on this device.
// Easy on the battery: a still picture until someone presses Play, and it stops when it's over, paused or in the background.
import { GAMES } from "./games.js";
const CSS = `.game .gbox{position:relative;width:min(340px,100%);height:min(430px,100%);overflow:hidden;border-radius:14px;background:#14141c;color:#fff}
.game.on .gbox{width:min(460px,100%);height:min(680px,100%)}
@media (max-width:640px){.game.on{padding:0}.game.on .gbox{width:100%;height:100%;border-radius:0}}
.game{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.game canvas{display:block;width:100%;height:100%;touch-action:none}
.gpanel{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:20px;text-align:center;background:rgba(12,12,20,.74)}
.gpanel h2{margin:0;font-size:26px;font-weight:800;color:#ffd43b}.gpanel p{margin:0;max-width:270px;font-size:15px;white-space:pre-line}
.gquiet{display:flex}.gpanel button{height:44px;padding:0 20px;font-size:15px}.gpanel button.link,.gpanel button.link:hover{height:36px;color:#dde5f3;background:transparent}.gpanel button.link:hover{text-decoration:underline}
.game .gx{position:absolute;right:8px;top:calc(8px + env(safe-area-inset-top,0px));width:44px;height:44px;padding:0;font-size:22px;background:transparent;color:#fff;text-shadow:0 0 4px #000,0 1px 3px #000}`;

// art: { el, pix, theme, hero } from the app. idle: offered by itself (adds "Not today"). onClose(notToday)
export function open(art, idle, onClose) {
  if (document.querySelector(".game")) return;
  const { el, theme } = art, look = theme.game, BEST = "questtest.best." + look.play;
  if (!document.getElementById("gameCss")) { const s = el("style", CSS); s.id = "gameCss"; document.head.append(s); }
  const m = el("div", "", "modal game"), box = el("div", "", "gbox"), cv = el("canvas"), x = el("button", "×", "gx");
  m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", look.title + " game");
  x.setAttribute("aria-label", "Close the game"); x.onclick = () => close();
  box.append(cv, x); m.append(box); document.body.append(m);
  const ctx = cv.getContext("2d"), phone = matchMedia("(pointer:coarse)").matches;
  let top, state = "ready", raf = 0, last = 0, endedAt = 0, best = 0, bits, shout, want, keys;
  try { best = +localStorage.getItem(BEST) || 0; } catch {}

  // What a game gets to work with
  const g = {
    ctx, theme, look, phone, who: art.hero, W: 0, H: 0, time: 0, score: 0, scene: 0, endAt: 0,
    low: phone ? 130 : 70, // on phones, room for a thumb below the hero
    // Drawings are painted once and then copied, which is much lighter than redrawing every pixel.
    canvas(w, h, paint) { const c = el("canvas"); c.width = w * 2; c.height = h * 2; const k = c.getContext("2d"); k.scale(2, 2); paint(k); return { c, w, h }; },
    sprite: (rows, S, outline = "", colors = {}) => g.canvas(rows[0].length * S + 2, rows.length * S + 2, k => art.pix(k, rows, 1, 1, S, outline, colors)),
    put(s, X, Y) { ctx.drawImage(s.c, Math.round(X - s.w / 2), Math.round(Y - s.h / 2), s.w, s.h); }, // X, Y = its middle
    rect(c, X, Y, w, h) { ctx.fillStyle = c; ctx.fillRect(Math.round(X), Math.round(Y), Math.round(w), Math.round(h)); },
    burst(o, n, power, secs, c, fall = 0) { for (let i = 0; i < n; i++) bits.push({ x: o.x, y: o.y, vx: (Math.random() - .5) * power, vy: (Math.random() - .5) * power, fall, till: g.time + secs, c }); },
    cheer(text, secs = 1.3) { shout = { text, till: g.time + secs }; },
    add(n = 1) { // points, with a cheer now and then
      const was = g.score; g.score += n; g.scene = Math.floor(g.score / game.every);
      if (g.scene > Math.floor(was / game.every)) g.cheer(g.scene * game.every + "!"); else if (best && was <= best && g.score > best) g.cheer("New best!");
    },
    end(secs, text) { g.endAt = g.time + secs; if (text) g.cheer(text, secs); }, // the last moment plays out first
    follow(hero, dt, edge, most) { // left and right: arrow keys, or toward the finger or mouse
      const dir = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
      if (dir) { hero.x += dir * 360 * dt; want = null; } else if (want !== null) hero.x += Math.max(-most * dt, Math.min(most * dt, want - hero.x));
      hero.x = Math.max(edge, Math.min(g.W - edge, hero.x));
    }
  };
  const game = GAMES[look.play](g);

  function reset() { g.time = g.score = g.scene = g.endAt = 0; bits = []; shout = want = null; keys = { l: false, r: false }; game.reset(); }
  function size() {
    const d = Math.min(2, devicePixelRatio || 1); g.W = box.clientWidth; g.H = box.clientHeight;
    cv.width = g.W * d; cv.height = g.H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    top = g.top = x.offsetTop + 12; // level with the ×, below a phone's camera notch
    game.size();
  }
  function step(dt) {
    g.time += dt;
    for (const p of bits) { p.vy += p.fall * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    bits = bits.filter(p => p.till > g.time);
    game.step(dt);
    if (g.endAt && g.time > g.endAt) over();
  }
  function draw() {
    game.draw();
    bits.forEach(p => g.rect(p.c, p.x - 2, p.y - 2, 4, 4));
    if (state === "ready") return;
    const say = (t, c, px, X, Y, align) => { ctx.font = "800 " + px + "px Inter,sans-serif"; ctx.textBaseline = "top"; ctx.textAlign = align; ctx.lineJoin = "round"; ctx.lineWidth = px > 30 ? 6 : 4; ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.strokeText(t, X, Y); ctx.fillStyle = c; ctx.fillText(t, X, Y); };
    say(String(g.score), "#fff", 20, 16, top, "left");
    if (best) say(g.score > best ? "New best!" : "Best " + best, g.score > best ? "#ffd43b" : "#fff", 13, 16, top + 24, "left");
    if (shout && g.time < shout.till) say(shout.text, "#ffd43b", 36, g.W / 2, g.H * .17, "center");
  }
  function frame(now) {
    if (state !== "playing") return;
    if (document.querySelector(".modal:not(.game), .blast")) return pause(); // a question or a level-up came in: it goes first
    raf = requestAnimationFrame(frame);
    if (now - last < 12) return; // at most about 60 pictures a second, also on faster screens
    const dt = Math.min(.034, (now - last) / 1000); last = now;
    step(dt); if (state === "playing") draw();
  }

  function panel(title, text, buttons) {
    box.querySelector(".gpanel")?.remove();
    if (!title) return;
    const p = el("div", "", "gpanel"); p.append(el("h2", title)); if (text) p.append(el("p", text));
    const quiet = el("div", "", "gquiet"); // the text-only choices share one row
    buttons.forEach(([label, cls, fn]) => { const b = el("button", label, cls); b.onclick = fn; (cls === "link" ? quiet : p).append(b); });
    p.append(quiet); box.append(p); box.append(x); // the × stays on top
    return p;
  }
  const back = ["Back to tasks", "link", () => close()];
  function run() { state = "playing"; panel(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
  function play() { m.classList.add("on"); size(); reset(); run(); }
  function pause() { if (state !== "playing") return; state = "paused"; keys.l = keys.r = false; panel("Paused", "Your score so far: " + g.score, [["Keep playing", "ok", run], back]); }
  function over() {
    state = "over"; endedAt = Date.now(); draw();
    const score = g.score, away = best - score, close = away >= 0 && away <= Math.max(3, best * .1);
    const p = panel(away < 0 ? "New best!" : close ? "So close!" : "Game over", "Score: " + score + (away < 0 ? "" : !away ? "\nThe same as your best!" : close ? "\nOnly " + away + " away from your best!" : "\nBest: " + best), [["Play again", "ok", play], back]);
    p.inert = true; setTimeout(() => { p.inert = false; }, 400); // the last taps of the game shouldn't press a button
    if (away < 0) { best = score; try { localStorage.setItem(BEST, best); } catch {} }
  }
  function close(notToday) {
    state = "closed"; cancelAnimationFrame(raf); m.remove();
    removeEventListener("keydown", onKey, true); removeEventListener("keyup", onKey, true); removeEventListener("resize", onResize); document.removeEventListener("visibilitychange", onHide);
    onClose(!!notToday);
  }

  const onHide = () => { if (document.hidden) pause(); };
  const onResize = () => { size(); if (state !== "playing") draw(); };
  const live = () => state === "playing" && !g.endAt, tap = at => { if (live()) game.tap?.(at); };
  function onKey(e) {
    if (document.querySelector(".modal:not(.game)") || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key, down = e.type === "keydown", side = k === "ArrowLeft" || k === "a" ? "l" : k === "ArrowRight" || k === "d" ? "r" : null;
    if (state === "playing" && (k.length === 1 || k.startsWith("Arrow") || k === "Enter")) { // nothing typed or scrolled behind the game
      if (game.key) { if (down && live()) game.key(k); } else if (side) keys[side] = down; else if (down && !e.repeat) tap();
      e.preventDefault(); return e.stopPropagation();
    }
    if (!down) return;
    if (k === "Escape") { e.stopPropagation(); return state === "playing" ? pause() : close(); }
    if (k === " " || k === "Enter") {
      if (state !== "playing" && m.contains(document.activeElement) && document.activeElement.tagName === "BUTTON") return; // a button was picked with Tab
      e.preventDefault(); e.stopPropagation();
      if (state === "ready") play(); else if (state === "paused") run(); else if (state === "over" && Date.now() - endedAt > 600) play();
    } else if (state === "ready" && k.length === 1) close(); // someone started typing: back to work, and the letter goes where they were typing
  }
  const spot = e => { const b = cv.getBoundingClientRect(), at = { x: e.clientX - b.left, y: e.clientY - b.top }; if (state === "playing") want = at.x; return at; };
  cv.addEventListener("pointermove", e => { const at = spot(e); if (e.buttons && live()) game.drag?.(at); }); cv.addEventListener("pointerdown", e => tap(spot(e)));
  m.addEventListener("click", e => { if (e.target === m && state !== "playing") close(); }); // a tap beside the card
  addEventListener("keydown", onKey, true); addEventListener("keyup", onKey, true); addEventListener("resize", onResize); document.addEventListener("visibilitychange", onHide);

  size(); reset(); game.still(); draw(); // the waiting picture stands still
  panel(look.title, "", [["Play", "ok", play], back, ...(idle ? [["Not today", "link", () => close(true)]] : [])]);
}
