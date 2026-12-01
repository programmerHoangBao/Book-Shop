# Book Shop frontend

A React and TypeScript application built with Vite. The starter page displays three locally defined books with expandable opening passages and runs independently of the backend.

## Development

Use Node.js 22.12 or later in the 22.x series, or a newer supported LTS release. From `front-end/`, run:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Edits appear automatically during development. Use `npm run typecheck` to check TypeScript on its own.

## API and Google configuration

Copy `.env.example` to `.env.local` inside `front-end/` for local settings. For production, set the variables in the build environment or in `front-end/.env.production.local` before running `npm run build`. Restart the development server or rebuild the production bundle after a change. `npm start` serves the values already built into the bundle.

| Variable | Meaning |
| --- | --- |
| `VITE_API_BASE_URL` | API base including its path. Defaults to `/api` on the storefront origin. If the backend runs on another origin, supply its full URL including `/api`. |
| `VITE_GOOGLE_CLIENT_ID` | Optional public Google web client ID. Use the same ID as the backend's `Authentication:Google:ClientId`. The frontend also accepts `Google_Client_Id` when the Vite-prefixed value is blank or unset. |

Use `apiUrl('books')` from `src/config/env.ts` to build the catalog URL. The module also exports `googleClientId`, which is `undefined` when omitted. The browser can read both settings. Keep OAuth client secrets and backend credentials on the server.

## Build and run in production

From `front-end/` with dependencies installed, run:

```sh
npm run build
npm start
```

The build checks TypeScript and writes the production bundle to `dist/`. The start command serves that directory with `http-server`. Set the `PORT` environment variable to select a port, or open the URL printed at startup.

For a separate runtime environment, copy `dist/`, `package.json`, and `package-lock.json` together, then run `npm ci --omit=dev` and `npm start` there. To inspect a build locally with Vite, use `npm run preview`.

## Source layout

| Path | Responsibility |
| --- | --- |
| `src/main.tsx` | Mount React and load global styles. |
| `src/app/` | Compose the application shell and its current page. |
| `src/pages/storefront/` | Assemble shopper-facing pages from feature components. |
| `src/features/books/` | Keep book-specific components, styles, types, and starter data together. |
| `src/styles/` | Define typography, shared colors, and page layout. |
