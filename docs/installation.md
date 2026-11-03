# Installation

All commands below are taken verbatim from `package.json` and `vite.config.ts`.

## Prerequisites

- **Node.js 20 or newer** (the CI workflow pins Node 20; local development has been
  verified on Node 22).
- **npm** (ships with Node; the project uses `package-lock.json`).
- A browser with WebGL 2 support for the 3D scene (any current Chrome, Edge, Firefox or
  Safari).

## Clone and install

```bash
git clone https://github.com/motebaya/protobearmk1.git
cd protobearmk1
npm install
```

## Development mode

```bash
npm run dev
```

Starts Vite at `http://localhost:5173` (Vite picks the next free port if 5173 is taken).
Hot module replacement is enabled; most edits apply without a full reload.

## Type checking

```bash
npm run typecheck
```

Runs `tsc --noEmit` over `src` and `vite.config.ts`. This is the project's code-quality
gate — run it before committing.

> Note: a `lint` script also exists but currently fails because the repository still uses
> the legacy `.eslintrc.cjs` format with ESLint 9, which expects a flat config. Migrating
> it is a welcome contribution; until then, rely on `typecheck`.

## Production build

```bash
npm run build
```

Runs `tsc -b && vite build` — the type check is part of the build. Output lands in
`dist/` with hashed, fingerprinted assets.

## Preview the production build

```bash
npm run preview
```

Serves the `dist/` folder locally so you can verify the built artifact (including
GitHub Pages base-path builds — see below).

## GitHub Pages deployment

The repository targets GitHub Pages at
`https://motebaya.github.io/protobearmk1/`:

- `vite.config.ts` switches the Vite `base` to `/protobearmk1/` when the environment
  variable `GITHUB_PAGES` is set. Local builds stay at `/` and need no configuration.
- `.github/workflows/deploy.yml` builds and deploys on every push to `main` (and can be
  triggered manually via `workflow_dispatch`).

One-time manual step in the GitHub repository settings:

1. **Settings → Pages → Build and deployment → Source:** select **GitHub Actions**.
2. Push to `main`. The workflow builds with `GITHUB_PAGES=1` and publishes `dist/`.

To reproduce the Pages build locally:

```bash
GITHUB_PAGES=1 npm run build   # POSIX shell
npm run preview                # serves dist/ including the base path
```

## Offline check

After the page has loaded you can disconnect from the network entirely — fonts, art and
audio are bundled or synthesized, and high scores live in `localStorage`. If something
still reaches the network, that is a bug: the project treats zero runtime requests as a
hard requirement.
