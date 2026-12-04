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

Use `apiFetch`, `apiJson`, and `apiFormData` from `src/api/httpClient.ts` for backend requests. Each accepts an endpoint relative to the configured API base and returns a native `Response`. Check `response.ok` before reading the body.

```ts
const response = await apiFetch('books', { query: { cursor, pageSize: 10 }, signal })
if (!response.ok) throw new Error(`Catalog request failed (HTTP ${response.status})`)
const { data } = await response.json()

await apiJson(`books/${bookId}`, changes, { method: 'PUT' })

const form = new FormData()
form.append('File', file)
form.append('StoreId', storeId)
await apiFormData('books/import/new', form)
```

All three helpers accept fetch options and a `query` object or `URLSearchParams`. Array values produce repeated keys. Null and undefined values are skipped. Both body helpers default to POST. `apiJson` serializes the body as JSON. `apiFormData` lets the browser set the multipart content type and boundary.

`src/config/env.ts` also exports `googleClientId`, which is `undefined` when omitted. The browser can read both settings. Keep OAuth client secrets and backend credentials on the server.

## Build and run in production

From `front-end/` with dependencies installed, run:

```sh
npm run build
npm start
```

The build checks TypeScript and writes the production bundle to `dist/`. The start command serves that directory with `http-server`. Set the `PORT` environment variable to select a port, or open the URL printed at startup.

For a separate runtime environment, copy `dist/`, `scripts/`, `package.json`, and `package-lock.json` together, then run `npm ci --omit=dev` and `npm start` there. To inspect a build locally with Vite, use `npm run preview`.

## Routes

React Router handles browser history and direct links. The production server serves `index.html` for page requests such as `/staff/inventory`. When using a separate static host, configure the same fallback for frontend pages and forward API traffic to the backend.

| Area | Paths |
| --- | --- |
| Public | `/`, `/catalog`, `/books/:bookId`, `/login`, `/register` |
| Customer account | `/account`, with `profile`, `addresses`, `orders`, and `returns` |
| Staff | `/staff`, with `orders`, `inventory`, `returns`, and `reports` |
| Admin | `/admin`, with `catalog`, `categories`, `stores`, `users`, and `promotions` |

The catalog and book details use the starter reading shelf. Sign-in, registration, and the account and operations pages are navigable placeholders. Authentication, role checks, and live data belong to the upcoming session and API integration.

## Design system

Run `npm run dev` and open `/design-system` to try the components, submit an empty field to see its error state, or preview a title in a modal. The gallery is available during development.

Use `src/styles/tokens.css` for shared colors, fonts, spacing, and surfaces. Headings use the Baskervville/Georgia serif stack and body text uses DM Sans/Segoe UI. The seven spacing steps run from 0.25 to 3 rem. Compact layouts have a 1 rem page gutter. At 48 rem the gutter grows to 1.5 rem and the desktop navigation appears. At 72 rem the gutter grows to 2 rem.

Import the following components from `src/components/ui`:

| Component | Use |
| --- | --- |
| `Button` | Choose `primary`, `secondary`, or `danger`. Specify `type="submit"` for form submission. |
| `Input` | Supply a visible `label`, optional `hint`, and optional `error`. Native input props and refs pass through. |
| `Badge`, `Alert` | Give status a text label and a `neutral`, `info`, `success`, `warning`, or `danger` tone. Danger alerts use an assertive announcement. |
| `Dialog` | Control visibility with `open` and `onDismiss`. Supply a `title` for the accessible name. The native modal supports Escape and restores focus. |
| `Table` | Supply a `caption` and native table sections with scoped headers. Wide tables scroll inside a keyboard-focusable region. |
| `Card` | Group related content in an article. Set `padded={false}` for edge-to-edge artwork. |
| `LoadingIndicator` | Supply a visible `label` for the operation. The spinner respects the reduced-motion preference. |

## Source layout

| Path | Responsibility |
| --- | --- |
| `src/main.tsx` | Mount React and load global styles. |
| `src/app/` | Configure routes and render the current page inside the shared layout. |
| `src/layouts/` | Provide the header, responsive navigation, main content container, and footer for every route. |
| `src/pages/storefront/` | Assemble shopper-facing pages from feature components. |
| `src/features/books/` | Keep book-specific components, styles, types, and starter data together. |
| `src/styles/` | Define typography, shared colors, and page layout. |
