# Into the Darkness Demo 2026

Phaser 3 action platformer demo. Pick **L-SOUL** or the new **LORD SOUL** look, fight through London and the sewers, and beat the sewer boss.

Play online: https://into-the-darkness-demo.pages.dev/

## Run locally

Needs internet, because Phaser 3.90 loads from a CDN.

    python3 -m http.server 5173
    # or: npm start

Then open http://localhost:5173/.

Every push to `main` deploys the site with Cloudflare Pages.

## Controls

Title screen:

- `Enter` or click: start
- `A` / `D` or `Left` / `Right`: change character (L-SOUL, LORD SOUL)

In game:

- `A` / `D` or `Left` / `Right`: move
- `W` or `Up`: jump. Press again in the air for a second jump (somersault). Press at a wall to wall-jump.
- `Space`: dash
- `V`: attack. Press again to chain combos (4 on the ground, 2 in the air).
- `X`: dodge roll
- `B`: hold on the ground to guard. With a direction: flash-step.
- `C`: blast. Tap for a one-hand shot. Hold and release to charge; a full charge fires the beam. Tap in the air for an air blast.
- `G`: ice floor on the ground, ice blast in the air
- `Shift`: hold while in the air to fly (`Space` while flying: boost)
- `H`: hurt test
- `1`-`6`: jump to a level
- `L`: skip the level
