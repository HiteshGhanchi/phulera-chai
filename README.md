# Phulera Chai

![Phulera Chai. One tapri. ₹60. Full revenge.](public/cover.jpg)

You had the best café in the city. Your rich partner Dhanraj cheated you out of it. Now you have one rented room, an old tapri and ₹60. Make chai through your own eyes, eat, grow from a tapri to your own company, then buy his company and throw him out. The faster you do it, the higher you stand on the board.

**Status:** a silly game made for fun, to see what can be made in a browser. Playable [right here](https://phulera-chai.hiteshghanchi87.workers.dev).

| | |
|---|---|
| ![Narendra at his tapri under the big tree](photos/town.jpg) | ![Making chai at the counter, with a customer waiting](photos/counter.jpg) |
| Your tapri in Phulera | Behind the counter |
| ![Dhanraj laughing from his car](photos/story.jpg) | ![The street outside the city station](photos/city.jpg) |
| Dhanraj, who cheated you | The big city |

## Play it

You need Node.js. The first time, run `npm install`. Then:

| Command | What it does |
|---|---|
| `npm run dev` | Starts the game and prints its address. The world board works too, from a file in `.local/` that only this computer sees |
| `npm test` | Two computer players live a whole life, from ₹60 to Dhanraj’s company, and check that the game is fair. The world board is tested too |
| `tests/autoplay.js` | Plays the real game in the browser on a fast clock, with real taps, and times it. In the console of `npm run dev`: `(await import('/tests/autoplay.js')).play({ pace: 1.4 })` |
| `tests/sweep.js` | Opens every screen and looks for anything cut off: `(await import('/tests/sweep.js')).screens()`, and the same for `places()` and `counter()` |
| `npm run build` | Makes the finished files in `dist/` |

## How it goes

**In town:** arrow keys, WASD, or tap where you want to walk. Enter talks and opens the tapri. B is your bag, P is your phone.

**At the tapri:**

1. Tap the water, the tea leaves and the milk. When it boils, tap the stove.
2. Tap a clay cup. Drag the pot to it and hold. Let go when it is nearly full.
3. Drag the spoon from the sugar to the cup, once for each sugar they asked for.
4. Drag the cup to the customer.
5. Tap the snack they want on the shelf, if you sell snacks.
6. They pay. Tap their money to put it in your till. The counter shows what to give back: tap the notes and coins, then press **Give change**.

Happy customers in a row pay bigger tips. Watch for boil-overs and the goat.

**How to win:** open **Business** on your phone and climb.

| Step | Price | You also need |
|---|---|---|
| Tapri | you have it | |
| Chai shop | ₹1,200 | 1 cart |
| Big café | ₹7,000 | 3 carts |
| Your own company | ₹24,000 | 4 carts |
| Dhanraj’s company | ₹80,000, less for every duel you win | your own company |

Each step stands in the street, makes people pay more, and brings income. Dhanraj comes to mock you at every step, and more as you get close.

**Hearts and samosas:** the two bars at the top are health and food. Food falls all the time you play, also while you serve. When it is nearly empty your hearts fall, and at zero you die. Go home and eat with your family, or buy food. After dying you can wake up in hospital for a third of your cash, or start a new life.

**One sitting:** a win takes about one to two hours: about an hour if you are quick, about an hour and a half for most, and up to two and a half if you are very slow. These times come from computer players in the real game, not from real people yet.

**The funny ones**, all made up for this game: **Tikona**, a samosa in shoes, runs from you in the street; catch him and he drops his savings. **Golu**, a panda in a lungi, wanders about and naps; find him and he shares his bamboo, which is good for your health. **Pappu Punchline** the comedian finds your chai crazy, brings you followers, and later roasts Dhanraj until his price falls. **Jhakaas Jaggu**, a chaiwala with star glasses, teaches you the high pour for better tips. They and six more also turn up as customers.

**There are no days.** Payday comes every 4 minutes of play: income in, rent and wages out.

**Your time:** the red clock counts how long you have played, until you buy Dhanraj’s company. It waits during the story and while the game is closed. Then your time goes on the board (**Winners** on your phone) and you get a picture to send. One board holds the lives played on this device. The other holds the whole world, and your win goes up by itself under the name you typed when that life began. Without a name, it only goes up if you press the button.

**The world board** keeps a name, a time and a cup count, and nothing else about anybody. A minute into a life the game asks the server for a secret key. When you win, the server checks that enough real time has passed since then, that the time is at least 30 minutes, and that the name is not rude. Somebody who really tries can still cheat, because the game runs on their own device. Without internet the game works as before, and a waiting win is sent later.

**Your phone:** messages from people who know Narendra (some want to borrow money, and may not pay it back), Chaifeed followers who raise your tips, food delivery, story photos, travel, carts and workers, homes, family, and Dhanraj. Now and then he sets up next to you: beat his number in one turn and the price of his company falls.

**With the money:** trays, new kinds of chai, clothes, pets, things for your home, ten carts, four homes, and rides from chappals to a jeep. Cars really drive: take the road at the east end of town, over the highway, into the city.

**Settings** switches each visual effect on and off, and opens **See all the art**.

## Files

| Path | What it holds |
|---|---|
| `src/game/` | The rules: prices and goals (`rules.ts`), hunger, family, workers and Dhanraj (`life.ts`), one turn at the tapri (`shift.ts`), times (`board.ts`) |
| `src/game/story.ts` | Every word of the story. Change a line here and it changes in the game |
| `src/world/` | The town, the city, the rooms, `shop.ts`, your shop, café and office, and `tapri.ts`, the first-person counter |
| `src/gfx/` | The code that paints textures, people and light |
| `src/gfx/critter.ts` | Golu and Tikona |
| `src/gfx/people.ts`, `sprites.ts` | Every face, and every walking person, drawn by code |
| `src/ui/` | Buttons, shops, phone, share card, sounds, and `anime.ts`, which draws the story pictures |
| `server/` | The world board: `worker.ts` is the way in, `board.ts` answers the game, `names.ts` lists refused words, `migrations/` makes the table, `local.js` runs it all on this computer |
| `wrangler.jsonc`, `.env` | Settings for going online. The game’s address goes in when you build: `VITE_SITE=https://… npm run build`. It is only for the picture people see when they share the link |
| `src/assets/` | The sculpted models: cart, stove, pot, cups, till and the rest |
| `design/tapri.py` | Sculpts those models in Blender 4.5 and bakes their surfaces |
| `design/draw_map.py` | Builds the town map |

To take a rude name off the board once it is online: `npx wrangler d1 execute DB --remote --command "UPDATE runs SET hidden = 1 WHERE name = 'the name'"`

To sculpt again: `blender -b -P design/tapri.py -- src/assets/things.glb "" cup,pot,stove` (the full list of parts is at the top of the script).

**Easy to change:** the hero’s name is `HERO` in `src/game/rules.ts`, the steps from tapri to company are `STAGES` and snacks are `DISHES` in the same file, Dhanraj’s price is `CAFE` in `life.ts`, special customers and their lines are `GUESTS` in `cast.ts`, phone messages are `MAIL` in `src/game/social.ts`.

## License

[MIT](LICENSE). Do what you like with it.
