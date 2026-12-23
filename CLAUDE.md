# Task Quest for everyone

A to-do list made into an adventure, for anyone with the link. Plain HTML/JS, no build step, no server, no accounts.
It began as a copy of a private team app. Never bring anything back from there: no real names, tasks, emails, accounts or keys.

- `index.html` the app. `themes.js` every theme's words, colors and drawings. `game.js` the frame all small games share and `games.js` the games (loaded only when one opens). `store.js` saving. `sw.js` offline and updates.
- **Data** stays on the person's own device (`localStorage`, one entry per list, keys start with `quest.`). Nothing is sent anywhere. Never rename or reshape a saved list without converting what people already have.
- **Sections**: every list has two (`calls` and `focus` in the data). People can rename them (tap the name); their own names are in `quest.sections`, so always show `CATS[…].name`, never a fixed name.
- **Backups**: "Download a backup" / "Load a backup" at the bottom. Loading replaces everything and has Undo.
- **iPhone**: Safari may erase a website's data after a week without a visit, and a Home Screen app starts with its own empty storage. So iPhone visitors are asked to add it to the Home Screen before they type anything.
- **Themes**: to add one, copy a block in `THEMES`; the first lines of `themes.js` explain each part. Every theme needs 6 crew, 6 ranks, 6 jobs and a game that plays differently from the others. Text colors must stay at 4.5:1 or better on their background, light and dark. Keep them original: no film, brand or character names.
- **The games** never touch tasks, XP or rewards, are only a still picture until Play, and stop when over, paused or in the background. No instructions: just the title and the buttons. One thumb or a few keys. An average round should last about 30 to 60 seconds, and get harder until it ends. Each keeps its own best score (`quest.best.<game>`).
- **Undo rules**: anything that removes or moves something shows a toast with Undo.
- **Releases**: raise the number in `CACHE` in `sw.js` every time, and add new files to `SHELL`. Open apps update by themselves, but never while someone is typing or playing. The cache name must keep starting with `quest-`: other apps may live on the same address.
- Keep it simple (KISS, YAGNI, DRY), easy on the battery, readable at 320 px wide.
