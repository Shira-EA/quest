# Task Quest for everyone

A to-do list made into an adventure, for anyone with the link. Plain HTML/JS, no build step, no server, no accounts.
Live at https://shira-ea.github.io/quest/ (GitHub Pages, `main` of Shira-EA/quest). Push to `main` only when the owner says "deploy".
It began as a copy of a private team app. Never bring anything back from there: no real names, tasks, emails, accounts or keys.

- `index.html` the app. `themes.js` every look's words, colors and drawings. `game.js` the frame all small games share and `games.js` the games (loaded only when one opens). `store.js` saving, what a task looks like, and the conversion from version 1. `sw.js` offline and updates.
- **Simple first.** A task shows a circle to tick it, a bin to delete it and one small line at most; everything else is behind a tap on it. Everything that isn't about tasks is in the menu (the gear). Before adding a button to the list or a tab, ask if it can live there instead.
- **Words**: plain and the same everywhere: Today, Later, Done, Steps, Restore, Delete. No XP, no work jargon. The app is in English; what people type can be any language (`dir="auto"`).
- **Data** stays on the person's own device (`localStorage`, one entry per list, keys start with `quest.`). Nothing is sent anywhere. Never rename or reshape a saved list without converting what people already have: raise `VERSION` in `store.js`, extend `upgrade`, and keep old saved copies opening.
- **Dates and repeats**: a task with a date waits in Later and moves to the top of Today on its day (`moveDue`: on opening, on coming back, at midnight). Ticking a repeating task makes a copy with the next date; restoring it takes that copy away again.
- **Levels**: 5 finished tasks each, worked out from the finished tasks. `extra.points` holds what people had more of in version 1.
- **Saving while typing**: boxes in a pop-up save by themselves when left, on closing and when the app goes to the background. Buttons don't take the focus at the press, only at the click, so nothing moves under a finger.
- **iPhone**: Safari may erase a website's data after a week without a visit, and a Home Screen app starts with its own empty storage. So iPhone visitors are asked to add it to the Home Screen before they type anything.
- **Looks**: to add one, copy a block in `THEMES`; the first lines of `themes.js` explain each part. Every look needs 6 crew, 6 ranks, 6 jobs and a game that plays differently from the others. Text colors must stay at 4.5:1 or better on their background, light and dark, also on a selected choice. Keep them original: no film, brand or character names.
- **The games** never touch tasks, levels or rewards, are only a still picture until Play, and stop when over, paused or in the background. No instructions: just the title and the buttons. One thumb or a few keys. An average round should last about 30 to 60 seconds, and get harder until it ends. Each keeps its own best score (`quest.best.<game>`).
- **Printing**: a PDF made on the device. The PDF tool only has Latin letters, so any other text (Hebrew, emoji) is drawn by the device and placed as a picture (`pdfText`). Wrap what people typed in `apart()` when it goes inside an English line.
- **Undo**: anything that removes, ticks or replaces something shows a message with Undo.
- **Releases**: raise the number in `CACHE` in `sw.js` every time, and add new files to `SHELL`. Open apps update by themselves, but never while someone is typing, playing or has a pop-up open. The cache name must keep starting with `quest-`: other apps may live on the same address.
- Keep it simple (KISS, YAGNI, DRY), easy on the battery (nothing moves on a phone at rest), readable at 320 px wide.
