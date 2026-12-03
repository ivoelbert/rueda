# Rueda

An arcade rueda de casino game.

## The game

`guapea/` is an isometric pixel rueda de casino, tuned for feel rather than accuracy, and a rhythm and memory game in it: you're a dancer learning the rueda. It's live at https://ivoelbert.github.io/rueda/guapea/, and the site's root page opens it.

- **Title**: SPACE goes on. The first time it takes you to your dancer; after that to the menu, and N starts a new game.
- **Your dancer**: lead or follow, and how you look (skin, hair, shirt, pants and hat, or dress and flower). ▲ ▼ picks a row, ◄ ► changes it, SPACE goes on.
- **The class**: four couples in a studio, with the profe across the circle from you. Everyone stands waiting while he talks, in a speech bubble; SPACE goes on. He tells you what a rueda is, calls "¡Música, maestro!" and the band starts, then he shows you the counts and teaches you the beginner moves one at a time. For each one he calls it on the 5 and the class dances it while its keys light up over the count strip as they play; then you dance it with its keys showing, then from memory. Miss and he shows it to you again. Once you know all three, he takes you to a rueda. Later classes ask you which move to practice or learn (▲ ▼, SPACE): the moves you've learned and the ones you've seen called in a rueda, those still to learn with a NEW! badge.
- **The rueda**, at the plaza. First you pick one (▲ ▼): Beginner, Easy, Intermediate or Advanced, each with your best score. A perfect rueda opens the next one. Each adds moves to the ones before and calls more of them:
  - Beginner: dame, enchufla, pelota uno. 6 calls.
  - Easy: pelota dos, pelota tres, doble play con mambo. 8 calls.
  - Intermediate: sombrero, enchufla doble, pelota de 4, festival pelota. 10 calls.
  - Advanced: setenta, setenta corrido, uno, pelota. 12 calls.

  The caller calls random moves from the rueda's, never the same one twice in a row, with every move it adds at least once. A move you haven't learned is a certain miss: it shows up in class as new, to learn there.

  SPACE and the band starts; the caller calls each move on the 5 of a guapea bar. Dance each one from its 1 with its keys, an arrow or SPACE (a clap) on its counts, from memory: as in a real rueda, its keys don't show, only what you press, green if it was right and red if not. A key counts within 0.15 s of its count, about halfway to the next at full speed; a move is right when every key is on its count and nothing extra is pressed while it lasts. Keys pressed in the guapea between moves don't count. The score comes at the end, with the rueda it opened and the moves you've still to learn: SPACE goes to the menu, R dances the same rueda again.
- **The menu**: dance a rueda (once you've learned the beginner moves in class), go to class (it says when there are new moves to learn), or change your dancer.
- Esc leaves the class or the rueda for the menu, and the menu for the title. M mutes.
- Your dancer, the moves you've learned and seen, and your best score in each rueda are kept in the browser (localStorage), so the game goes on where you left it.
- A move's keys are its `keys` in `guapea/moves.js`; the ruedas are `LEVELS` in `guapea/game.js`.
- `?lang=es` plays it in Spanish: https://ivoelbert.github.io/rueda/guapea/?lang=es (the site's root page passes it on). Every text the game shows goes through `tr(english, spanish)` in `guapea/lang.js`; the moves library stays in English.

## The moves library

https://ivoelbert.github.io/rueda/guapea/?library is the moves library, for trying the moves out. Its URL options below open it too.

The list on the left has the calls. Pick one and press Space (or tap the game): the whole rueda dances it from the next 1, then goes back to the guapea, or for a call such as Arriba keeps doing what the call leads to until the next one. As in a real rueda, call on 5: a move prepares on the 7 and 8 before its 1, so a call made on 7 or 8 waits for the 1 after. A second call can be queued while a move is running; during a longer move it waits for the move to end. The list shows only the moves that can be called next, under "Guapea – available moves", "Arriba – available moves" or "Adentro y afuera – available moves".

From the guapea, each ending with everyone on a new partner:

- **Dame**: a dile que no with the girl on your right.
- **Enchufla**: she turns under his arm and they swap places, then a dame.
- **Enchufla doble**: she starts the enchufla, on 5 his hand on her back stops her, her free arm goes up and he sends her back; then a whole enchufla.
- **Sombrero**: both hands, crossed: an exhíbela, then an enchufla without letting go into the coronación on 7, each wearing the other's arm as a hat. A dile que no hands her on, then a dame.
- **Setenta**: both hands: an exhíbela that wraps her left arm behind her back, an enchufla without letting go that unwinds it, then his enchufla and hers, round like gears. A dile que no, then a dame.
- **Setenta corrido**: the setenta, with a bar after the first in which the couple walks once round each other, clockwise, still wrapped.
- **Uno**: hands like a handshake, he steps in behind her and they swap sides behind each other; on 5 of the second bar her arm goes over her head into the coronación. A dile que no, then a dame.
- **Pelota uno, dos, tres**: an enchufla where everyone claps on 7; on 7 and 8; or on 7, 8 and the dame's 1.
- **Festival pelota**: the pelota uno, dos and tres back to back.
- **Pelota**: an enchufla that takes the guys inside the circle and the girls outside; on 1 the golpe, the guys pointing to the center and the girls out. She turns, he turns, an enchufla back into line, the setenta's dile que no, then a dame.
- **Doble play con mambo**: an enchufla that stops facing the next girl, a bar of mambo with claps on 5 and 7, then a dame with her.
- **Pelota de 4**: an enchufla that stops facing the next girl, a whole bar of mambo, then a turn to the left in four quarters with a clap on 1, 3, 5 and 7, then a dame with her.
- **Arriba**: a dile que si into the closed hold. The rueda closes up and every couple walks round the circle in the hold, a place a bar, the joined hands pumping, until the next call.

From arriba:

- **Dile que no**: out of the closed hold, back into the guapea with the same partner.
- **Tarrito**: the joined hands go up into an arch, he walks on under her arm to the girl ahead and they walk on arriba. Everyone has a new partner.
- **Tarrito hasta la tuya**: the tarrito, but he walks on round the inside of the circle until he is back with his own girl.
- **Adentro y afuera**: they stop walking and open and close like a V in the hold, him in and her out on 1, the other way on 5, until the next call.
- **La exhibo**: they stop walking for it, then as from adentro y afuera.

From adentro y afuera, where a call must come by the 5:

- **Dile que no**, and **Arriba**, walking on from the middle.
- **Tarrito**: as from arriba, but the girls wait stepping in place, so he walks one place.
- **La exhibo**: on 1-2-3 the in and out, but she stays facing the center and walks on into it; on 5-6-7 she turns once round under his lifted arm, reaching out to the center. Then the in and out again.

The comment above each figure in `guapea/figures/` says what happens on every count.

- Keys: Space = call the selected move, ▲ ▼ or 1-9 and 0 = pick one of the moves listed (0 is the tenth; from the eleventh on, ▲ ▼ or a click), ◄ ► = lead/follow, S = ½× speed, M = mute, T = the tune panel.
- The tune panel's sliders (tempo, bounce, straight legs, hips, step size, arm swing, styling, timing, springiness, looseness, couples) are saved in the URL, so a tuned version can be shared as a link.
- URL options: `?beat=N` freezes the clock at a beat (count 1 is beat 0). `?call=enchufla` queues a move from the second measure (beat 8); a list dances one call after another, each from the measure after `@` or right after the one before, so `?call=arriba,adentro@3,exhibo@5,dilequeno@7` walks arriba, goes in and out from beat 24, has la exhibo on beats 40-47 and the dile que no on beats 56-63. The ids are the keys of `MOVES` in `guapea/moves.js`; `arriba2` and `tarrito2` are those calls out of adentro y afuera, and `exhibo2` is la exhibo out of arriba. `?play=1` skips the title, `?role=follow`, `?move=enchufla` selects a move.

## Code

`guapea/` is plain ES modules served as static files, with no build step.

- `main.js`: the frame loop, drawing the dancers, the HUD of the dancing (the counts, the calls, the keys), the keyboard, the tune panel, and `window.rueda` for the tools.
- `stage.js`: what the game and the library share: which of the two the page is, the band and the beat clock (which holds on the 8 while the band is quiet), the scene (the plaza or the studio), the caller's voice and you.
- `screens.js`: the game, screen by screen: the title, your dancer, the menu, the class and the rueda.
- `profile.js`: your dancer and how far you've got, kept in localStorage.
- `lang.js`: English or Spanish (`?lang=es`), and `tr()`, which every text the game shows goes through.
- `game.js`: dancing with the keys: the ruedas (levels), the caller, judging your keys, and the keys and score on screen, for the rueda and the class.
- `school.js`: the class: what the profe says and when he calls which move, and his speech bubble.
- `library.js`: the moves library: its title, the list, and calling the picked move.
- `moves.js`: the moves library. Each move has its name, its call, its bars, the blurb shown in the list, its keys in the game, and where it can be called from (`from`) and what it leads to (`loop`, `to`).
- `figures/`: the bars the moves are made of, one figure per bar, by family: `guapea.js` (the guapea, dame, enchufla, doble and pelotas uno to tres), `two-hands.js` (exhíbela, sombrero, dile que no, setenta, setenta corrido, uno), `pelota.js`, `shines.js` (mambo, pelota de 4) and `arriba.js` (dile que si, arriba, the tarritos, adentro y afuera, la exhibo). A figure gives the lead and the follow a path round the circle and footsteps; the formats are explained above `GUAPEA`.
- `timeline.js`: the calls, which figure dances in which measure, and what the rueda does between moves.
- `body.js`: the dancers, where each one is (`root()`), and their bodies, legs and feet (`body()`).
- `hands.js`: where every hand goes, one function per kind of hold.
- `draw.js` and `plaza.js`: drawing the dancers and the floor, the plaza's or the studio's; `sprite.js` turns the strokes into palette pixel sprites, and `font.js` is the HUD's 5x7 bitmap font.
- `music.js`: the casino band on an FM sound chip, the sound effects, and the beat clock everything reads.

Outside it: `index.html` sends the site's root page to the game, with its URL options, `.nojekyll` tells GitHub Pages to serve the files as they are, `tools/` has the checks below, and `serve.py` serves the site locally.

## Tools

`tools/` has checks for working on the moves. They run the game in a headless Chromium with Playwright, so run `npm install` and `npx playwright install chromium` once first.

- `npm run check` dances every move in the library, each from the guapea, arriba or adentro y afuera as it needs, and reports per move: the biggest jump from one 0.05-beat step to the next of any pelvis, hand or heading (a snap), how far planted feet slide, how close any two dancers come, and anything the page throws. A number past the limits at the top of `tools/check.mjs` is marked with `!` and the command fails; the limits sit just above the worst the moves had when the tools were added, so they catch a move getting worse.
  - `npm run check -- --against HEAD` also dances them at that commit and says which moves now dance differently and from which beat, so a change can be seen to touch only the moves it should. Add `--pictures` to also compare the drawn frames every half beat, which takes a few minutes and shows that a change meant to change nothing on screen, such as a refactor, doesn't.
  - `--only setenta,uno` checks just those moves; `--query '&stand=1'` adds URL options.
- `npm run strip -- out.png setentacorrido 2 15 16 17 18` draws couple 2 (lead 2 and the girl nearest him) alone at those beats, side by side, labeled with the counts. The calls are what `?call=` takes (`''` for the guapea); `--all` draws everyone.

For them the game exposes `window.rueda`, with `pose(beat)` to pose everyone without drawing, `only(f)` to draw just the dancers `f` picks, and `moves`, `leads()`, `follows()`, `seek(beat)` and `proj`.

## Running

Run `python3 serve.py 8000` and open http://localhost:8000/. The site is plain static files, deployed to GitHub Pages from `main`.

The first style prototypes (three arcade cabinets, neon, pixel and toon) are in the git history up to commit a3b3089.
