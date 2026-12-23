// Everything is saved on this device only, in the browser's own storage: one entry per list ("quest.tasks", "quest.rewards"…),
// each holding { id: fields }. Nothing is ever sent anywhere.
// db.collection(name) gives: onSnapshot(cb), add(fields), doc(id).get/set/update/delete. Each change re-reads the list first, so two open tabs don't overwrite each other.
const LISTS = ["tasks", "questions", "others", "rewards", "wins", "sections"], STORE = "quest.";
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
  return {
    collection,
    // Backups: everything out, or everything replaced. If it doesn't all fit, the old lists go back.
    all: () => Object.fromEntries(LISTS.map(n => [n, read(n)])),
    replaceAll(lists) {
      const before = db.all(), put = from => LISTS.forEach(n => write(n, from[n] || {}));
      try { put(lists); } catch (e) { LISTS.forEach(n => localStorage.removeItem(STORE + n)); put(before); throw e; }
    }
  };
})();
function saveFile(filename, data) {
  const url = URL.createObjectURL(data), a = document.createElement("a");
  a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60e3);
}
