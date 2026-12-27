# The town of Phulera

![Town map](design/town-map.png)

A canal runs through the town, with a bridge across it. Your home and your tapri are on the west side.

| # | Place | What you do there |
|---|---|---|
| | Your tapri, by the crossroads | Make chai, serve, count money |
| 1 | Hostel | Look around |
| 2 | Polytechnic and canteen | Look around |
| 3 | Sitara Sweets | Buy food, and snacks that help your next turn |
| 4 | Pyare Pets | Buy a pet that follows you |
| 5 | Bazaar | Buy trays, new kinds of chai, furniture and paint |
| 6 | Home and Baba's cycle shop | Sleep, eat with your family, buy rides and cars from Baba |
| 7 | Bus stand | Open the phone: travel, carts and workers, homes |
| 8 | Nirmaan Works | Look around |
| 9 | Pillai uncle's house | Look around |
| 10 | Rocky Fashion | Buy clothes |
| 11 | Ice cream booth | Sold out. Again |
| 12 | Government hospital | Get your health back at the desk |

## For the build

- The town is 44 × 30 squares. One step is one square. [town.json](design/town.json) holds it in a form the game can load.
- `python design/draw_map.py` redraws the picture. It stops with an error if a place can't be reached.
- No art, names, music or screens from Nintendo or Pokémon.
