# Book Shop frontend

A React and TypeScript application built with Vite. The starter page displays three locally defined books with expandable opening passages and runs independently of the backend.

## Run locally

Use Node.js 22.12 or later in the 22.x series, or a newer supported LTS release. From `front-end/`, run:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Run `npm run typecheck` to check TypeScript, `npm run build` to type-check and create the production bundle in `dist/`, and `npm run preview` to serve the built bundle locally.

## Source layout

| Path | Responsibility |
| --- | --- |
| `src/main.tsx` | Mount React and load global styles. |
| `src/app/` | Compose the application shell and its current page. |
| `src/pages/storefront/` | Assemble shopper-facing pages from feature components. |
| `src/features/books/` | Keep book-specific components, styles, types, and starter data together. |
| `src/styles/` | Define typography, shared colors, and page layout. |
