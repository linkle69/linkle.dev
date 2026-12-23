# linkle.dev

One-page personal website built with Astro and deployed to GitHub Pages at linkle.dev.

## Commands

- `npm ci` installs dependencies. Node.js 22.23.4 or newer is required.
- `npm run dev` starts the development server on localhost:4321.
- `npm run build` builds the site into `dist/`. It needs no secrets or environment variables.
- `npm run preview` serves the built site.

There are no lint or test scripts. Pull requests are checked by building the site.

Change dependencies with npm 11 or newer (`npx npm@11 install ...`). npm 10 drops the `libc` fields from `package-lock.json`, which makes every install download binaries it can't use.

## How it works

- `src/pages/index.astro` is the whole page, including its CSS and theme script. CSS and the avatar are inlined, so visitors get everything in one request.
- `src/lib/accent.ts` picks the accent color from the avatar at build time. All theme colors are derived from it, so check changes with light, dark and gray avatars.
- `favicon.mjs` runs before `dev` and `build`. It generates `favicon.png`, `apple-touch-icon.png`, `share.jpg` (link previews) and `button.png` (88x31 button) in `public/`. They are not committed.
- `src/avatar.*` and `.github/discord-avatar-hash` are managed by the Update Avatar workflow. Don't edit them by hand. The avatar can be an animated GIF, and it has to stay animated on the page.
- Everything pushed to `main` is deployed.
