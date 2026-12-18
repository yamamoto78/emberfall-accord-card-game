# Emberfall Accord

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/yamamoto78/emberfall-accord-card-game/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/yamamoto78/emberfall-accord-card-game/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

Entry for the make.fun bounty: https://make.fun/bounty/best-card-game-20261218-0000

A dueling card game against **The Ashen Envoy**, played across three lanes
under paper lanterns. Command four suits — **Ember ▲**, **Tide ●**,
**Thorn ✿** and **Star ★** — seal the Accord at 15 points, or burn the pact
to ash by reducing your rival to 0 life.

![Title](screenshots/1-title.jpg)
![Duel](screenshots/2-play.jpg)

## How to play

Open `game/index.html` in a desktop browser (works fully offline), or run
`node serve.ts` and visit the printed local address. Pick a difficulty on
the title screen — Story, Standard or Ruthless — and begin the duel.

- **Energy** grows each round (3 → 6) and refills on your turn. The blue
  orb on each card is its cost.
- **Creatures** are played into your three lanes. When you end your turn,
  each of your creatures **clashes** with the creature opposite it — or
  strikes the rival hero if that lane is empty. Defenders strike back.
- **Spells** burn, mend, draw, shield and foresee. Click a targeted spell,
  then click a creature or the Envoy's portrait.
- **Suit Harmony:** playing a card whose suit already stands on your side
  grants +1 Accord and a stronger effect (+1/+1 for creatures).
- **Accord:** earn it from Harmony, Star foresight, and 1 point for every
  strike that lands on the rival hero. First to **15 Accord** seals the pact instantly.
- **Clash forecast:** the sidebar totals your next clash before you commit —
  hero damage, Accord strikes, kills and losses, plus the Envoy's reply if
  the board stands. It flashes **LETHAL** when ending your turn fells the
  Envoy, **SEALS THE ACCORD** when your clash strikes reach 15 Accord, and
  warns when the Envoy holds lethal (or an Accord seal) on you.
- **Harmony preview:** hand cards that would trigger Suit Harmony right now
  glow gold and carry a **✦ Harmony +1 ⚖** tag, so combos are visible
  before you spend energy.
- **Fatigue:** an empty deck bites — each failed draw costs escalating life,
  so every duel reaches a conclusion.

The Ashen Envoy plays by the same rules with visible plays and a running
Duel Chronicle. On Ruthless it hunts lethal, snipes your strongest
creatures and chains Harmonies; on Story it daydreams.

## Controls

| Input | Action |
| --- | --- |
| Mouse | Click a card, then a glowing lane or target |
| `1`–`7` | Select a card in hand |
| `Enter` | Play the selected card (first open lane / default target) |
| `E` | End turn (your creatures clash) |
| `H` | Help / pause panel |
| `M` | Mute |
| `Esc` | Cancel targeting / close panels |

## Tech

- Plain HTML, CSS and JavaScript — no libraries, fonts, images or network
  requests. All card art, frames, lanterns and the rune ring are CSS;
  icons are system emoji/SVG-style glyphs.
- Sound effects and the ambient pad are generated with WebAudio.
- Seeded RNG (mulberry32); deterministic screenshot states via
  `?shot=title|play|win|loss&seed=7`.
- `main.ts` (Node 22+, standard library only) copies `game/` and
  `screenshots/` into `$MAKEFUN_OUTPUT_DIR` (default `/output`) and writes
  `dossier.json` via the vendored `buildDossier`.

## License

MIT — see [LICENSE](LICENSE). All card names, art direction and text are
original to this entry.
