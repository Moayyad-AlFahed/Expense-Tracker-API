# Liquid Glass Arabic Expense Tracker

A personal expense-tracking application with a **React (Vite) web client** and an **ASP.NET Core API** backed by **SQL Server**. Users register, sign in, organize spending by category, record expenses, set monthly budgets, and view summary reports. The web UI follows the **Stitch** design *Liquid Glass Arabic Expense Tracker*: dark liquid-glass layout, cyan accents, Arabic-first copy, English support, and optional light theme.

---

## What the project includes

| Part | Path | Role |
|------|------|------|
| **API & data** | [`server/`](server/) | REST API, JWT auth, Identity, EF Core, SQL Server |
| **Web app** | [`client/`](client/) | Main product: dashboards, forms, i18n, themes, animations |

---

## Features

### Account & security

- **Register** with username, email, and password (server rules: 8+ characters, upper, lower, digit).
- **Sign in / sign out** with JWT access token and refresh flow (client retries after `401` via refresh).
- **Profile**: update username, email, and password (current password required when changing password).
- **Show/hide password** on login, register, and profile forms.

### Categories

- Create, rename, and delete categories (per user).
- See total spent per category on the categories page.

### Expenses

- Add expenses: category, amount, optional date and description.
- List expenses with **pagination**, **filter by category name**, and **filter by month**.
- Delete expenses.

### Budgets

- Create monthly budgets per category or **overall** (no category = global cap).
- View budget list and **status** (spent vs limit, over-budget flag).
- Delete budgets.

### Reports (dashboard)

- **Monthly report**: total for the month, daily average, top categories.
- **Lifetime summary**: total spent across all time.
- **Budget progress** for the current month on the dashboard.

### Web experience (client)

- **Liquid glass** UI aligned with Google Stitch project tokens (IBM Plex, Material icons, sidebar shell, ambient glow).
- **Arabic (RTL) and English (LTR)** — default Arabic; language persisted in `localStorage`.
- **Dark and light themes** — default dark; toggle persisted.
- **GSAP**: session launch animation (phone/tablet-style open), page enter transitions; respects `prefers-reduced-motion`.
- **Three.js**: animated liquid backdrop on login/register only (CSS fallback when WebGL or motion is reduced).

---

## Architecture (high level)

```mermaid
flowchart LR
  Browser[Web browser]
  Client[Vite React client]
  API[ASP.NET API]
  DB[(SQL Server)]

  Browser --> Client
  Client -->|HTTPS JSON Bearer JWT| API
  API --> DB
```

- **Client** stores tokens in `localStorage`, attaches `Authorization: Bearer`, and calls `VITE_API_BASE_URL` (see [`client/.env.example`](client/.env.example)).
- **Server** uses ASP.NET Identity + custom JWT (`server/Extensions/CustomJwtAuth.cs`), scoped repositories/services, and Swagger in Development.

### Main API areas

| Area | Base route | Purpose |
|------|------------|---------|
| Account | `/api/Account` | Register, Login, Logout, Refresh, UpdateProfile |
| Category | `/api/Category` | CRUD categories |
| Expense | `/api/Expense` | CRUD, filters, paging |
| Report | `/api/Report` | Monthly and summary reports |
| Budget | `/api/Budget` | CRUD, status by month/year |

OpenAPI/Swagger is available when the API runs in Development (see startup logs for the URL).

---

## Workflow from the beginning

### 1. One-time setup (developer)

1. **SQL Server**  
   Ensure SQL Server / Express is running. Connection string is in [`server/appsettings.json`](server/appsettings.json) (`Expense_Tracker` database). Apply migrations if needed:

   ```powershell
   cd E:\ExpenseTracker\server
   dotnet ef database update
   ```

2. **API configuration**  
   Adjust `ConnectionStrings:DefaultConnection` and `JWT` settings in `appsettings.json` / `appsettings.Development.json` for your environment (do not commit production secrets).

3. **Web client environment**  

   ```powershell
   cd E:\ExpenseTracker\client
   copy .env.example .env
   ```

   Set `VITE_API_BASE_URL` to the API base (default `http://localhost:5090`).

4. **Stitch design (optional)**  
   The UI is based on the Stitch project **Liquid Glass Arabic Expense Tracker**. Stitch is configured in your Cursor MCP settings (`stitch` server) for design reference and asset sync—not required to run the app.

### 2. Run the stack (every session)

**Terminal A — API**

```powershell
cd E:\ExpenseTracker\server
dotnet run
```

Note the listening URL (often `http://localhost:5090`). CORS allows `http://localhost:5173` by default; if Vite uses another port (e.g. `5174`), add it in [`server/Program.cs`](server/Program.cs) under the `WebClient` policy.

**Terminal B — Web**

```powershell
cd E:\ExpenseTracker\client
npm install
npm run dev
```

Open the URL Vite prints (e.g. `http://localhost:5173`).

**Production build (client only)**

```powershell
cd E:\ExpenseTracker\client
npm run build
npm run preview
```

### 3. End-user workflow (in the app)

```mermaid
flowchart TD
  Start([Open app])
  Launch[Optional launch animation once per tab]
  Auth{Signed in?}
  Register[Register account]
  Login[Sign in]
  Dash[Dashboard: month totals and budgets]
  Exp[Expenses: add filter paginate]
  Cat[Categories: organize labels]
  Bud[Budgets: monthly limits]
  Prof[Profile: account and password]
  Out[Sign out]

  Start --> Launch --> Auth
  Auth -->|No| Login
  Auth -->|No| Register
  Register --> Dash
  Login --> Dash
  Auth -->|Yes| Dash
  Dash --> Exp
  Dash --> Cat
  Dash --> Bud
  Dash --> Prof
  Prof --> Out
  Exp --> Dash
  Cat --> Dash
  Bud --> Dash
```

1. **First visit** — Launch overlay may play once per browser tab (`sessionStorage`).
2. **Auth** — Create an account or sign in (toggle password visibility as needed). Switch **العربية / English** and **dark/light** from the auth chrome or app header.
3. **Dashboard** — Review this month’s spend, averages, lifetime total, top categories, and budget meters.
4. **Categories** — Define how expenses are grouped before heavy data entry.
5. **Expenses** — Log transactions; use filters and paging for larger histories.
6. **Budgets** — Set caps for the month; monitor status and over-budget warnings.
7. **Profile** — Keep account details current; sign out when finished.

### 4. Typical data flow (example: new expense)

1. User selects a **category** (loaded via `GET /api/Category`).
2. User submits amount, optional date/description.
3. Client calls `POST /api/Expense/{categoryId}` with Bearer token.
4. Server validates user, saves to SQL Server, returns the expense.
5. Client invalidates React Query caches so **dashboard**, **reports**, and **lists** refresh.

---

## Web app structure (quick map)

| Route | Page | Main actions |
|-------|------|----------------|
| `/login`, `/register` | Auth | Sign in/up (public only) |
| `/` | Dashboard | Monthly + lifetime stats, budget progress |
| `/expenses` | Expenses | CRUD, filters, pagination |
| `/categories` | Categories | CRUD categories |
| `/budgets` | Budgets | CRUD budgets, status |
| `/profile` | Profile | Update profile / password |

Stack highlights: React 19, React Router 7, TanStack Query, `i18next`, GSAP, Three.js. Shell components live under `client/src/components/`; Stitch tokens in `client/src/styles/stitch-tokens.css`.

---

## Troubleshooting

| Issue | What to check |
|-------|----------------|
| API errors from browser | `VITE_API_BASE_URL`, API running, CORS origin matches Vite port |
| Database errors | SQL Server up, connection string, migrations applied |
| Session expired | Sign in again; refresh token may have been cleared |
| `Connection Timeout` / database errors in UI | SQL Server (SQLEXPRESS) not responding—restart the service in `services.msc`, then `dotnet ef database update` in `server/` |
| Raw SQL stack in browser | Fixed: API returns JSON `{ message, code }`; client uses `getErrorMessage` |
| Blank page after launch | Hard refresh; clear `sessionStorage` key `expense-tracker-launched` |
---

## Related docs

- [`client/README.md`](client/README.md) — minimal web setup
- **Stitch** — project name: *Liquid Glass Arabic Expense Tracker* (design source for typography, colors, and navigation labels)

---

*Last updated to reflect the liquid-glass web redesign, bilingual UI, and Stitch-aligned shell.*