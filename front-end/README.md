# Book Shop frontend

A React and TypeScript application built with Vite. The reading shelf displays three locally defined books with expandable opening passages and runs independently of the backend. The public catalog loads books from the backend and supports cursor-based loading.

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
| `VITE_CURRENCY_CODE` | ISO 4217 currency used to display book prices. Defaults to `USD`. |


Use `apiFetch`, `apiJson`, and `apiFormData` from `src/api/httpClient.ts` for backend requests. Each accepts an endpoint relative to the configured API base and returns a native `Response`. Check `response.ok` before reading the body.

```ts
const response = await apiFetch('books', { query: { cursor, pageSize: 10 }, signal })
if (!response.ok) throw new Error(`Catalog request failed (HTTP ${response.status})`)
const { data } = await response.json()

await apiJson(`books/${bookId}`, changes, { method: 'PUT' })
=======
Use `apiFetch`, `apiJson`, and `apiFormData` from `src/api/httpClient.ts` for backend requests. Each accepts an endpoint relative to the configured API base and returns a native `Response`. Pass that response to `normalizeApiResponse` to parse its body and unwrap the common envelope when present.

Authentication methods are available from `src/api/auth.ts` as named functions or through `authService`. They use the documented `/auth` routes and return typed `NormalizedApiResponse` values; request and response data types are exported from the same module.

`AuthProvider` is mounted around the app. Use `useAuth()` to read `user`, `accessToken`, `refreshToken`, `roles`, and `isAuthenticated`; call `setSession(loginResult.data)` after successful login and `logout()` on sign-out. `logout()` clears the in-memory session immediately and then attempts server-side revocation. Protected requests automatically renew the session after an access-token `401`. User name, email, and role claims are decoded from the access token when available.

### Token storage

The backend contract returns access and refresh tokens in JSON and accepts the refresh token in the refresh/logout request body. It requires access tokens as bearer headers for protected routes, but does not specify issuing browser cookies. The frontend therefore keeps both tokens only in `AuthProvider` memory. It does not write tokens to `localStorage`, `sessionStorage`, IndexedDB, or cookies, and API requests default to `credentials: 'omit'`. Protected requests send the access token in `Authorization: Bearer <accessToken>`; after a `401`, the shared client calls `/auth/refresh-token` once and retries the request with the renewed access token. Refresh and logout send the refresh token in their documented JSON body. A refresh `401` or a retried request that still returns `401` clears the session and returns the user to `/login`. A `403` means the user is authenticated but lacks permission; it does not clear the session or trigger a refresh. Transient refresh failures leave the session available to retry. A page reload starts signed out.

This keeps tokens out of persistent browser storage, but memory-only storage does not protect them from scripts already running in the page. Persistent sign-in would require a backend-defined server-managed cookie contract, including issuance, rotation, logout, and CSRF behavior; the frontend should not invent that contract or persist the refresh token in JavaScript-accessible storage.

```ts
import { apiFetch, apiFormData, apiJson, normalizeApiResponse } from './src/api/httpClient'
import type { ApiCollection } from './src/api/types'

type Book = { id: string; name: string }

const response = await apiFetch('books', { query: { cursor, pageSize: 10 }, signal })
const result = await normalizeApiResponse<ApiCollection<Book>>(response)
if (!result.isSuccess) throw new Error(result.message ?? `Catalog request failed (HTTP ${result.httpStatus})`)
if (Array.isArray(result.data)) {
  // Raw-array endpoint: result.data is Book[]
} else {
  // Paged endpoint: result.data.items and pagination metadata remain together.
  const { items, currentPage, pageSize, totalItems, totalPages, nextCursor } = result.data
}

await apiJson(`books/${bookId}`, changes, { method: 'PUT', requiresAuth: true })

const form = new FormData()
form.append('File', file)
form.append('StoreId', storeId)
await apiFormData('books/import/new', form)
```

All three helpers accept fetch options and a `query` object or `URLSearchParams`. Array values produce repeated keys. Null and undefined values are skipped. Both body helpers default to POST. `apiJson` serializes the body as JSON. `apiFormData` lets the browser set the multipart content type and boundary.

`src/config/env.ts` also exports `googleClientId`, which is `undefined` when omitted. The browser can read both settings. Keep OAuth client secrets and backend credentials on the server.
=======
await apiFormData('books/import/new', form, { requiresAuth: true })
```

All three helpers accept fetch options and a `query` object or `URLSearchParams`. Array values produce repeated keys. Null and undefined values are skipped. Both body helpers default to POST. `apiJson` serializes the body as JSON. `apiFormData` lets the browser set the multipart content type and boundary. Mark protected requests with `requiresAuth: true`; the shared client reads the current `AuthProvider` access token and sends `Authorization: Bearer <accessToken>`. A protected request retries once after a `401`, using a shared refresh call when several requests fail together. Passing `accessToken` directly remains available for explicit overrides. Requests without either option keep their existing authorization behavior. Successful non-GET requests invalidate their resource query keys through `src/api/queryInvalidation.ts`; mounted views can subscribe with `subscribeToQueryInvalidation`, and the public catalog/detail views reload after book mutations. Failed HTTP responses and unsuccessful common envelopes do not invalidate queries. `normalizeApiResponse` uses the HTTP status for `httpStatus` and `isSuccess`; when a common envelope is present, it also requires the envelope's `isSuccess` flag. It handles `204` as successful with `data: null`, preserves the rate-limit message and body for `429`, and includes `retryAfterSeconds` when the `Retry-After` header is present (delay-seconds or HTTP-date). `mapApiError` adds clear retry timing to rate-limit messages. The client does not automatically retry `429` responses; write retries require an explicit safe strategy such as an idempotency key. It preserves `401` middleware responses and non-envelope `403` framework responses raw, and retains common-envelope `403` details as authorization errors. Direct image-upload objects and the raw `/WeatherForecast` array are preserved as `data` rather than treated as envelopes. `ApiCollection<T>` represents either a raw `T[]` or an `ItemsResponse<T>` object. The normalizer keeps both shapes intact; `ItemsResponse` retains `items`, known pagination fields (`currentPage`, `pageSize`, `totalItems`, `totalPages`, `nextCursor`), and additional endpoint metadata.

```ts
await apiFetch('protected/endpoint', { requiresAuth: true })
```

`src/config/env.ts` exports `apiBaseUrl`, `googleClientId`, and `currencyCode`. Keep OAuth client secrets and backend credentials on the server.

Use `formatCurrency`, `formatQuantity`, and `formatUtcDateTime` from `src/formatters/format.ts` for consistent numeric and date display. Currency formatting uses `VITE_CURRENCY_CODE` and the viewer's locale. UTC timestamps are converted to the viewer's local time for display; date-only values keep their calendar date. Date-range query values remain UTC ISO strings: keep `startDate` inclusive and `endDate` exclusive, and never send a localized display string back as a filter bound.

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
| Customer | `/account`, with `profile`, `addresses`, `orders`, and `returns` |
| Admin, Manager, Employee | `/staff`, with `orders`, `inventory`, `returns`, and `reports` |
| Admin | `/admin`, with `catalog`, `categories`, `stores`, `users`, and `promotions` |

The home page uses the starter reading shelf. The public catalog loads `GET /api/books` in pages of 10, appending each page when the user selects **Load more books** and stopping when `nextCursor` is null. Catalog pagination is reflected in `pageNumber` and `pageSize` URL parameters; `pageNumber` records the number of cursor batches to restore and is not sent to the API. On reload or browser navigation, cursor pages are replayed to restore the loaded list. Pagination changes preserve other query parameters. Catalog and book-detail requests use the public endpoints. Sign-in, registration, and the account and operations pages are navigable placeholders. Account, staff, and admin routes require a matching role claim; visitors without a session are sent to sign-in, and signed-in users without the required role see an access-denied page. The navigation only shows sections available to the signed-in user's roles. These client-side guards improve navigation and user experience; the backend must still enforce authorization on API endpoints.

Unknown URLs and missing book IDs show a not-found page with links to the catalog and reading shelf. If a routed page fails to render, the shared navigation stays available and a new navigation clears the route error. If the router, layout, or a shared provider fails to render, a standalone screen offers a reload and a direct link home.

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
| `ConfirmationDialog` | Supply a `title`, a `description` explaining the consequence, and an explicit `confirmLabel` such as “Delete book” or “Refund payment”. |
| `Table` | Supply a `caption` and native table sections with scoped headers. Wide tables scroll inside a keyboard-focusable region. |
| `PaginationControls` | Control page-number results with `currentPage`, `totalPages` or `totalItems` plus `pageSize`, and `onPageChange`. It shows a compact page range and item count when available. |
| `Card` | Group related content in an article. Set `padded={false}` for edge-to-edge artwork. |
| `LoadingIndicator` | Supply a visible `label` for the operation. The spinner respects the reduced-motion preference. |
| `AsyncState` | Present query loading, empty, error/retry, and success states consistently. |
| `MutationFeedback` | Present mutation pending, error/retry, and success feedback. A retry action is opt-in. |
| `useToast` | Returns a `notify` function for operation feedback. The shared `ToastProvider` keeps notifications visible across route changes. |

Use `AsyncState` around page query results. For errors, supply `onRetry` only when another request is safe; if the response includes `Retry-After`, the retry button stays disabled until that delay passes. Retries are always user initiated. `MutationFeedback` follows the same pattern for writes, but only shows a retry button when its caller supplies `onRetry` with a safe strategy such as reusing the same idempotency key.

For page-number endpoints, pass the selected page as the backend's `pageNumber` query parameter. Keep the selected page in the page component and use the returned pagination metadata to render the controls:

```tsx
<PaginationControls
  currentPage={result.data.currentPage ?? pageNumber}
  pageSize={result.data.pageSize ?? pageSize}
  totalItems={result.data.totalItems}
  totalPages={result.data.totalPages}
  onPageChange={(nextPage) => {
    setPageNumber(nextPage)
    loadOrders({ pageNumber: nextPage, pageSize })
  }}
/>
```

Page numbers are one-based. The control is hidden when the result has zero or one page; it clamps an out-of-range displayed page and disables navigation while the caller is loading. Pass `disabled` during a query if page changes should wait for the current request. The backend remains responsible for validating page parameters and authorizing the data request.

```tsx
{loading ? <AsyncState status="loading" label="Loading orders…" />
  : error ? <AsyncState status="error" error={error} onRetry={loadOrders} />
    : orders.length === 0 ? <AsyncState status="empty" title="No orders yet" />
      : <AsyncState status="success"><OrderTable orders={orders} /></AsyncState>}
```

Open a confirmation dialog when the user requests an action. Run the operation in `onConfirm` and close the dialog on success. `onCancel` handles both the secondary button and Escape. Use `cancelLabel="Keep order"` when the confirm button says “Cancel order”. For a restore action, use `confirmVariant="primary"` with a label such as “Restore book”.

For an API call, set `pending` while the request is in flight to show progress and disable both choices. If the request fails, clear `pending` and pass a user-facing `error` message. The draft preview on `/design-system` demonstrates the synchronous flow.

Call `const notify = useToast()` in a component. After an operation succeeds, call `notify('success', 'Changes saved.')`. When a failure is recoverable, explain the next step with a message such as `notify('error', 'Couldn’t save your changes. Check your connection and try again.')`. Success messages clear after five seconds and stay visible while hovered or focused. Errors stay until dismissed. The design-system page demonstrates both outcomes with its **Copy title** button.

## Forms

Use `ValidatedForm` with named controls. Set native constraints such as `required`, `type="email"`, or `min` on each control. Pass its error to `Input` to display the message below the field and associate it with the input for screen readers.

```tsx
import { ValidatedForm } from './components/forms/ValidatedForm'
import { Button, Input } from './components/ui'

function ContactForm({ save }: { save: (values: FormData) => void }) {
  return (
    <ValidatedForm onValidSubmit={save}>
      {(errors) => (
        <>
          <Input name="email" label="Email address" type="email" required error={errors.email} />
          <Button type="submit">Save</Button>
        </>
      )}
    </ValidatedForm>
  )
}
```

A field shows errors after blur and updates as the user edits. Submitting checks all named fields and focuses the first invalid control. For custom or cross-field rules, pass a `validate(values)` function that returns messages keyed by field name. These messages take precedence over the browser's validation messages. A `type="reset"` button clears validation feedback. For controlled inputs, restore their values in `onReset`. The title preview on `/design-system` demonstrates both custom validation and reset.

For API submissions, return the `Response` from `onValidSubmit` (or return a `NormalizedApiResponse`). `ValidatedForm` converts `400`/`E001` messages into field errors when the text or field key matches a control's `name` or label. Unmatched validation messages appear in a form-level alert. It disables the fields while submitting, supports an optional `successMessage`, and exposes `isSubmitting` as the render callback's second argument. `onRetry` is optional and should only be provided when the write has a safe retry strategy; when provided it receives the original submitted `FormData`. Editing a field clears that field's stale server error; other field errors remain until edited or resubmitted. `mapApiError` in `src/api/errors.ts` distinguishes unauthenticated, forbidden, rate-limited, business, network, server, and unknown errors. Stack traces and recognized exception, database, and file-path details are suppressed from form messages.

## Source layout

| Path | Responsibility |
| --- | --- |
| `src/main.tsx` | Mount React and load global styles. |
| `src/app/` | Configure routes and render the current page inside the shared layout. |
| `src/layouts/` | Provide the header, responsive navigation, main content container, and footer for every route. |
| `src/pages/storefront/` | Assemble shopper-facing pages from feature components. |
| `src/features/books/` | Keep book-specific components, styles, types, and starter data together. |
| `src/styles/` | Define typography, shared colors, and page layout. |
