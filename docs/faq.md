# FAQ

## Does the website work offline?

Yes. After the initial load the site makes **zero network requests**: fonts are bundled,
all art is procedural, all sound is synthesized with the Web Audio API, and high scores
live in `localStorage`. You can load the page, disconnect, and keep playing every arcade
game. See [Architecture → Assets and bundling](architecture.md#8-assets-and-bundling).

## Are the games browser-based?

Yes — all five sims run on a custom Canvas 2D engine inside the page
([Games guide](games.md)). There are no downloads, plugins or installs.

## Are high scores persistent?

Per browser, yes. Scores are stored in `localStorage` and survive reloads. They are local
to your device and browser profile — there is no server, no account, and no sync.

## Does the site need an account?

No. Nothing to sign up for, nothing tracks you. The "operative" identity is decoration.

## Which browsers and devices are supported?

Any current browser with WebGL 2: Chrome, Edge, Firefox and Safari, on desktop and
mobile. The scene auto-downgrades (DPR, particle counts, shadows) on weaker hardware via
`useAdaptiveQuality`, and games are touch-playable. Very old browsers without WebGL will
still render the page content — the 3D backdrop is decorative.

## How do I control audio?

Use the **[SND ON] / [SND OFF]** toggle in the navigation bar (also in the mobile menu).
The choice is remembered. All sound is subtle by default, and nothing on the site
requires sound to be understood — every cue has a visual twin.

## What is the pixel bear doing on my cards?

Patrolling. The pixel companion flies around the page, perches on panels, and comments —
and when you go idle for a few seconds it starts hunting the cards (shake, damage
numbers, the occasional growl). Move your mouse and it stops immediately. It is purely
decorative: it never intercepts clicks, and it stands down while you play a game.

## Can I change how the site looks?

Yes, partially. The **Sentinel Archive** sector lets you switch between four guardian
variants and four environment themes; your environment choice re-colors the background
scene page-wide and persists. See
[Mascot & characters](mascot-and-characters.md).

## Does it collect any data?

No analytics, no cookies, no telemetry. The only persisted state is in your own
`localStorage`: high scores, audio preference, and your showcase selection.

## How do I contribute or add a game?

Fork the repository, read [Development](development.md) (the engine contract, audio cues
and registration steps are documented there), and open a pull request. The
[`AGENTS.md`](../AGENTS.md) file at the repository root lists the project's hard rules:
offline-first, nothing-fake, palette discipline, verified commits.

## Is this a security product?

No. PROTOBEAR MK1 is a fan-style character site with an arcade — the "cyber-warfare"
framing is fiction. The threat feed and statistics are part of the performance.

## Why is it called MK1?

The mascot is the first (and, so far, only) production sentinel of the Grid — "prototype
bear, mark 1". The Sentinel Archive hints at what MK2 might be.
