// Everything is saved on this device only, in the browser's own storage: one entry per list ("questtest.tasks", "questtest.rewards"…),
// each holding { id: fields }. Nothing is ever sent anywhere.
// db.collection(name) gives: onSnapshot(cb), add(fields), doc(id).get/set/update/delete. Each change re-reads the list first, so two open tabs don't overwrite each other.
//
// A task: title, createdAt, order (lower sits higher), and when they apply: done + doneAt, trashedAt, later (true: on the Later tab),
//   date ("2026-12-28": the day it moves to Today), repeat ("day" or "week") + weekday (0 = Sunday), steps [{ text, done }],
//   waiting (a name), note, cat (its section's id), next (a finished repeating task: the id of the one that comes after it)
// extra: { points: { n } } tasks to count on top of the finished ones, so nobody lost a level when the way of counting changed.
const LISTS = ["extra", "sections", "tasks", "rewards", "wins"], STORE = "questtest.", VERSION = 2;

// Version 1 also had follow-up tasks, questions, things "with others", two fixed sections and bonus points. This turns
// all of it into the lists above, losing nothing. Used once on what's saved here, and for backups made back then.
function upgrade(old, now = Date.now()) {
  const list = name => Object.entries(old[name] || {}).map(([id, d]) => ({ id, ...d }));
  const tasks = list("tasks"), byId = new Map(tasks.map(t => [t.id, t]));
  const joined = notes => (notes || []).map(n => n.text).join("\n");
  const add = t => { tasks.push(t); byId.set(t.id, t); };

  // Bonus points for finishing tasks quickly one after another: counted as extra tasks from now on.
  const done = tasks.filter(t => t.done).sort((a, b) => a.doneAt - b.doneAt);
  let xp = 0, run = 0, last = -Infinity;
  done.forEach(t => { run = t.doneAt - last <= 90 * 60e3 ? run + 1 : 1; last = t.doneAt; xp += 10 + Math.min(run - 1, 5) * 2; });
  const points = Math.floor(xp / 10) - done.length;

  // With others: back on the list as "Waiting for Sam", if a name can be told. Finished or deleted ones go to Deleted tasks.
  list("others").forEach(x => {
    const first = joined(x.notes).split("\n")[0], who = (/^([\p{L}'’.-]+(?: [\p{L}'’.-]+)?)\s*:/u.exec(x.text) || [])[1] || (/^[\p{L}'’.-]+( [\p{L}'’.-]+)?$/u.test(first) ? first : "someone else");
    const gone = x.trashedAt || (x.doneAt ? now : null), more = { title: x.text, waiting: who, note: joined(x.notes), trashedAt: gone };
    const from = byId.get(x.fromTaskId);
    if (!from || !from.awayAt) return add({ id: x.id, createdAt: x.createdAt, ...more });
    const at = from.awayAt;
    tasks.filter(t => t.awayAt === at).forEach(t => { t.awayAt = null; t.trashedAt = gone; });
    Object.assign(from, more);
  });
  tasks.filter(t => t.awayAt).forEach(t => { t.trashedAt ||= now; }); // handed over, and that note was deleted for good

  // Follow-ups become steps of the open task they sit under; under a finished one, they become tasks of their own.
  const together = (a, b) => a.trashedAt || b.trashedAt ? a.trashedAt === b.trashedAt : !a.master === !b.master;
  const holder = t => { let p = byId.get(t.parentId); for (let i = 0; p && p.done && !p.trashedAt && i < 99; i++) p = byId.get(p.parentId); return p && !p.done && p !== t && together(p, t) ? p : null; };
  const open = tasks.filter(t => !t.done), under = new Map(), home = new Map(), roots = [];
  open.forEach(t => { const p = holder(t); if (p) under.set(p, [...(under.get(p) || []), t]); });
  const collect = (t, root) => (under.get(t) || []).sort((a, b) => a.createdAt - b.createdAt).flatMap(k => home.has(k) ? [] : (home.set(k, root), [{ text: k.title, done: false }, ...collect(k, root)]));
  const settle = t => { home.set(t, t); roots.push(t); t.steps = collect(t, t); };
  open.filter(t => !holder(t)).forEach(settle);
  open.filter(t => !home.has(t)).forEach(t => { if (!home.has(t)) settle(t); }); // follow-ups that point at each other: still kept

  // Questions: a step of the task they were about, or a task: "Ask: …"
  list("questions").forEach(q => {
    const text = /^ask\b/i.test(q.text) ? q.text : "Ask: " + q.text, notes = joined(q.notes), about = home.get(byId.get(q.taskId));
    if (about && (about.trashedAt || null) === (q.trashedAt || null)) about.steps.push({ text: text + (notes ? " (" + notes.replace(/\n/g, "; ") + ")" : ""), done: false });
    else { const t = { id: q.id, title: text, note: notes, createdAt: q.createdAt, trashedAt: q.trashedAt }; add(t); roots.push(t); }
  });

  // Sections stay for people who used them: named one, or have open tasks in both.
  const names = old.sections || {}, inUse = id => roots.some(t => !t.trashedAt && (t.cat || "focus") === id && old.tasks[t.id]);
  let kept = [["calls", "Meetings & Calls"], ["focus", "Focus Work"]].filter(([id]) => names[id] || inUse(id));
  if (kept.length === 1 && !names[kept[0][0]]) kept = [];

  const clean = t => {
    const parent = !t.done && byId.get(t.parentId), from = parent && home.get(t) === t ? "Follow-up to: " + parent.title : "", cat = old.tasks && old.tasks[t.id] ? t.cat || "focus" : "";
    return Object.fromEntries(Object.entries({
      title: t.title, done: !!t.done, doneAt: t.doneAt, createdAt: t.createdAt, trashedAt: t.trashedAt, later: !!t.master,
      order: t.master ? -(t.morder ?? t.createdAt) : t.order ?? t.createdAt, cat: kept.some(([id]) => id === cat) ? cat : "",
      steps: t.steps && t.steps.length ? t.steps : null, waiting: t.waiting, note: [t.note, from].filter(Boolean).join("\n")
    }).filter(([k, v]) => k === "done" || (v !== undefined && v !== null && v !== "" && v !== false)));
  };
  // The office ideas everyone started with, if they weren't changed.
  const swap = { "Leave 15 minutes early today": "Take a long, warm bath or shower", "Take a 30-minute no-interruptions block": "Spend 30 minutes on a hobby", "Pick the music for the next meeting": "Pick tonight’s movie or show", "Ask someone else to make the next coffee": "Let someone else do the dishes", "Skip one small task today": "Sleep in on your next free morning" };
  return {
    extra: points > 0 ? { points: { n: points } } : {},
    sections: Object.fromEntries(kept.map(([id, std], i) => [id, { text: (names[id] || {}).text || std, createdAt: i + 1 }])),
    tasks: Object.fromEntries([...done, ...roots].map(t => [t.id, clean(t)])),
    rewards: Object.fromEntries(Object.entries(old.rewards || {}).map(([id, r]) => [id, { ...r, text: swap[r.text] || r.text }])),
    wins: old.wins || {}
  };
}

const db = (() => {
  const watchers = {}, waiting = new Set();
  const read = name => JSON.parse(localStorage.getItem(STORE + name) || "{}");
  const snap = (id, data) => ({ id, exists: data !== undefined, data: () => ({ ...data }) });
  const tell = name => (watchers[name] || []).forEach(cb => cb({ docs: Object.entries(read(name)).map(([id, d]) => snap(id, d)) }));
  // Several changes in a row are shown together, once.
  function changed(name) {
    if (!waiting.size) setTimeout(() => { const names = [...waiting]; waiting.clear(); names.forEach(tell); });
    waiting.add(name);
  }
  const write = (name, list) => { localStorage.setItem(STORE + name, JSON.stringify(list)); changed(name); }; // a full disk throws here, and the app says it couldn't save
  addEventListener("storage", e => { if (e.key && e.key.startsWith(STORE) && LISTS.includes(e.key.slice(STORE.length))) changed(e.key.slice(STORE.length)); }); // changed in another tab
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  const collection = name => ({
    onSnapshot(cb) { (watchers[name] ||= []).push(cb); changed(name); },
    async add(fields) { const list = read(name), id = newId(); list[id] = fields; write(name, list); return { id }; },
    doc: id => ({
      async get() { return snap(id, read(name)[id]); },
      async set(fields) { const list = read(name); list[id] = fields; write(name, list); },
      async update(fields) { const list = read(name); if (!list[id]) return; list[id] = { ...list[id], ...fields }; write(name, list); }, // gone meanwhile: nothing to change
      async delete() { const list = read(name); delete list[id]; write(name, list); }
    })
  });
  const all = () => Object.fromEntries(LISTS.map(n => [n, read(n)]));
  // Everything replaced. If it doesn't all fit, the old lists go back.
  function replaceAll(lists) {
    const before = all(), put = from => LISTS.forEach(n => write(n, from[n] || {}));
    try { put(lists); } catch (e) { LISTS.forEach(n => localStorage.removeItem(STORE + n)); put(before); throw e; }
  }
  // The first time version 2 opens. What was saved before stays in "questtest.v1", untouched, just in case.
  try {
    if (+localStorage.getItem(STORE + "version") !== VERSION) {
      const old = Object.fromEntries(["tasks", "questions", "others", "rewards", "wins", "sections"].map(n => [n, read(n)]));
      if (Object.values(old).some(l => Object.keys(l).length)) {
        const next = upgrade(old);
        try { localStorage.setItem(STORE + "v1", JSON.stringify(old)); } catch {} // no room for a copy: go on without it
        replaceAll(next);
        ["questions", "others", "masterToast"].forEach(n => localStorage.removeItem(STORE + n));
      }
      localStorage.setItem(STORE + "version", VERSION);
    }
  } catch {} // storage switched off: the app says so when it can't save
  return { collection, newId, all, replaceAll };
})();
function saveFile(filename, data) {
  const url = URL.createObjectURL(data), a = document.createElement("a");
  a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60e3);
}
