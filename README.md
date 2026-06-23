# Lumenfall

Lumenfall is a cinematic browser action game about a living lighthouse falling through collapsing dreams. It is built with vanilla HTML, CSS, and JavaScript, using a canvas renderer, procedural particles, Web Audio, keyboard controls, pointer aim, and touch controls.

## Play

Open `index.html` directly or serve the folder locally:

```bash
python -m http.server 3000
```

Then visit `http://localhost:3000`.

## Gameplay

- Recover memory shards to unlock each dream gate.
- Fight seekers, wardens, spinners, and the Black Meridian.
- Choose resonance upgrades between acts.
- Use movement, lantern pulses, dashes, orbitals, gravity pull, and chain sparks to survive.

## Onboarding

The game opens with an in-game tutorial that explains:

- movement with WASD, arrow keys, or the mobile touch stick
- aiming and firing lantern pulses with mouse click or the Pulse button
- dashing with Space or the Dash button
- the objective loop: recover shards, enter gates, choose upgrades, and defeat the final boss
- the 3-stage structure: Harbor of Glass, Glass Monsoon, and Black Meridian

Players can reopen the tutorial anytime with the `?` button in the HUD.

## Vercel

This repository is ready for Vercel as a static site.

- Framework preset: Other
- Build command: leave empty
- Output directory: `.`

The included `vercel.json` keeps clean URLs and cache-friendly static assets.
