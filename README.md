# Game Finder

A playful desktop for daily web games (Wordle, Krillion, Globle, Bandle and about 70 more).
Every game is a pixel folder. Open one to see what it is, rate it, and play.

## What it does
- **Folders:** hover to peek at the picture inside, click to open the game's window, Ctrl-click to go straight to the game.
- **Flip the coin:** the "o" in *play today* is a coin. Flip it to get a random game you haven't played today. Better-rated games come up more often.
- **Coins:** every game you play today earns one. The counter starts again each day.
- **Search** by name or by what the game is ("flag", "country", "math"). Press `/` from anywhere.
- **Tiers:** rate games S to D in their window, or drag them around on the tier board. On a phone, press and hold first.
- **Share** your tier list as a read-only link.
- **Add, edit and remove** games. Games you add get a picture made from their name.
- **Stickers, a cat, a dog and sound effects.** Drag the stickers, tap the pets. Sound is off until you turn it on, and the pets can be told to sit still in settings.

It's a static site with no server and no database. Your list is saved in your browser.
To move it to another device, open settings, export it, and import the file there.

## Add a game for everyone
1. Add an entry to `games.js`.
2. Optional: draw its 32×22 folder picture in `art.js`, under `CARDS`, with the same id.
3. Commit and push. Vercel redeploys automatically.

## Files
- `index.html`, `style.css`: the page
- `app.js`: folders, search, tiers, sharing, saving
- `toys.js`: stickers, pets and sounds. The site works without touching it.
- `art.js`: all the pixel art, drawn in code
- `games.js`: the starter game list

Fonts: Jersey 15, Instrument Serif and Hanken Grotesk, from Google Fonts.

To run it locally: `python -m http.server`, then open `http://localhost:8000`.
