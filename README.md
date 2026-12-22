# Convenience Store

A full-stack inventory management system for a convenience store. It lets you track
products, adjust stock levels, and review the full history of stock movements.

## Tech Stack

| Layer    | Technology                                        |
| -------- | ------------------------------------------------- |
| Backend  | ASP.NET Core Web API (.NET 9)                     |
| Database | SQLite via Entity Framework Core                  |
| Frontend | React 19, TypeScript, Vite                        |
| Updates  | Velopack + GitHub Releases                        |
| Linting  | oxlint                                            |

## Project Structure

```
ConvenienceStore/
├── ConvenienceStore.slnx         # Solution file
├── .github/workflows/            # Release pipeline (tag vX.Y.Z)
├── backend/
│   └── ConvenienceStore.Api/
│       ├── Controllers/          # REST API endpoints
│       ├── Data/                 # AppDbContext (EF Core)
│       ├── Desktop/              # Tray, window launcher, auto-update, paths
│       ├── DTOs/                 # Request/response contracts
│       ├── Models/               # Product & StockMovement entities
│       ├── Migrations/           # EF Core migrations
│       ├── Services/             # Solana Pay bridge client
│       └── Assets/               # Application icon
└── frontend/
    └── src/
        ├── components/           # Modals (product form, stock adjust, movements)
        ├── api.ts                # API client
        ├── types.ts              # Shared TypeScript types
        ├── format.ts             # Currency/date/label formatting
        └── App.tsx               # Main UI (Products & Stock Movements tabs)
```

## Features

### Products
- List products (active only by default)
- Live search by name
- Create, edit, and soft-delete products
- Track price, description, and current stock quantity

### Stock
- Adjust stock with three movement types: `In`, `Out`, and `Adjustment`
- Prevents negative stock levels
- Records every change as a `StockMovement` with quantity change, resulting
  stock, and optional reason

### Sales
- Create sales with multiple items and payment methods
- Cancel a sale and return its items to stock
- View sale history with details
- Sales report by period, opened in a new tab as a printable HTML page with totals, payment breakdown, and products sold

### Cash closing
- Summary of sales since the last closing, grouped by payment method
- Cash count with change fund, expected drawer amount, and difference
- Closing history with the payment breakdown saved at closing time
- Sales are not blocked after closing; the next period starts at the closing time

### History
- Global stock movement history (most recent first)
- Per-product movement history
- Initial stock is recorded automatically when a product is created

## API Endpoints

### Products

| Method   | Endpoint                       | Description                                  |
| -------- | ------------------------------ | -------------------------------------------- |
| `GET`    | `/api/products`                | List products (`?search=` filter, `?includeInactive=true`) |
| `GET`    | `/api/products/{id}`           | Get a single product                         |
| `POST`   | `/api/products`                | Create a product (records initial stock)     |
| `PUT`    | `/api/products/{id}`           | Update a product                             |
| `DELETE` | `/api/products/{id}`           | Soft-delete a product                        |
| `POST`   | `/api/products/{id}/adjust-stock` | Adjust stock (In / Out / Adjustment)      |
| `GET`    | `/api/products/{id}/movements` | List movements for a product                 |

### Stock Movements

| Method | Endpoint               | Description                                    |
| ------ | ---------------------- | ---------------------------------------------- |
| `GET`  | `/api/stock-movements` | List movements (`?productId=`, `?limit=`)      |

### Sales

| Method | Endpoint    | Description                                            |
| ------ | ----------- | ------------------------------------------------------ |
| `POST` | `/api/sales` | Create a sale (decrements stock, records movements)    |
| `GET`  | `/api/sales` | List sales (`?limit=`)                                 |
| `GET`  | `/api/sales/{id}` | Get a single sale                                |

### Reports

| Method | Endpoint                          | Description                                                     |
| ------ | --------------------------------- | --------------------------------------------------------------- |
| `GET`  | `/api/reports/sales/print`        | Printable sales report (`?from=yyyy-MM-dd&to=yyyy-MM-dd`)       |

Payment methods: `1` = Cash, `2` = Card, `3` = Pix, `4` = Solana Pay (USDC).

### Cash Closings

| Method | Endpoint                        | Description                                             |
| ------ | ------------------------------- | ------------------------------------------------------- |
| `GET`  | `/api/cash-closings/preview`    | Summary of sales since the last closing                 |
| `POST` | `/api/cash-closings`            | Close the cash register and save the summary            |
| `GET`  | `/api/cash-closings`            | List closings (`?limit=`) with their payment breakdown  |

## Solana Pay Integration

Sales can be paid with **Solana Pay** (payment method `4`). This requires the
[SolanaPayPDVBridge](../Hackaton/SolanaPayPDVBridge) middleware running on the same
machine. The bridge shows the QR Code in a full-screen overlay on the POS computer.

Flow:

1. The frontend sends `POST /api/sales` with `paymentMethod: 4`. The request stays
   open (long poll) until the payment ends.
2. The backend validates stock, then calls the bridge at `POST /pay`
   (`SolanaPayBridge:BaseUrl`, default `http://127.0.0.1:9000`) with the total in BRL.
3. The bridge converts BRL to USDC, shows the QR Code and polls the Solana devnet
   until the customer pays, cancels, or the QR expires.
4. On success the sale is recorded (stock decremented, movements logged) together
   with the transaction signature (`paymentSignature`). On cancel/timeout/failure
   nothing is recorded and the frontend shows the reason.

Configuration (`appsettings.json`):

```json
"SolanaPayBridge": {
  "BaseUrl": "http://127.0.0.1:9000"
}
```

See the bridge README for demo preparation (devnet wallets, faucets, token account).

## Data Model

- **Product**: `Id`, `Name`, `Description`, `Price`, `StockQuantity`, `IsActive`,
  `CreatedAt`, `UpdatedAt`
- **StockMovement**: `Id`, `ProductId`, `Type` (`In`, `Out`, `Adjustment`),
  `QuantityChange`, `StockAfter`, `Reason`, `CreatedAt`
- **CashClosing**: `Id`, `PeriodStart`, `PeriodEnd`, `SalesCount`,
  `CanceledSalesCount`, `TotalSales`, `CashSales`, `CashFund`, `CashCounted`,
  `CashDifference`, and a snapshot of payments per method

## Windows app and automatic updates

The store computer runs the app installed by **Velopack**. It hosts the API and
serves the built frontend at `http://127.0.0.1:5200`. No .NET, Node.js or
terminal is needed there.

### First install

Download `MPConvenienciaApp-win-Setup.exe` from the latest GitHub Release and run
it. The installer is one-click (no wizard) and:

- installs per user in `%LOCALAPPDATA%\MPConvenienciaApp` (no admin rights);
- creates Desktop and Start Menu shortcuts;
- enables start with Windows on first run;
- opens the system in an app-mode browser window (Edge or Chrome, no address bar);
- keeps running in the notification area, with "Abrir sistema", "Verificar
  atualizações" and "Sair";
- stores the database and `app.log` in `%LOCALAPPDATA%\MPConveniencia\data`.

### Publishing an update

The update source is the repository's GitHub Releases
(`https://github.com/JhonyTormes/ConvenienceStore`). Publish a new version by
pushing a tag:

```bash
git tag v1.0.1
git push origin v1.0.1
```

The `Release` workflow builds the frontend and backend on `windows-latest`, packs
with Velopack and publishes the GitHub Release. The installed app:

- checks for updates once a day in the background;
- applies a downloaded update on the next start, silently, before opening the
  window;
- never restarts during the day while the store is using it.

The tray menu also has **Verificar atualizações** for an immediate check and
restart.

### Local packaging

Install the Velopack CLI once and run the release script:

```powershell
dotnet tool install -g vpk --version 1.2.161
.\release.ps1 -Version 1.0.0
```

The output is written to `dist\Releases`:

- `MPConvenienciaApp-win-Setup.exe` — installer;
- `MPConvenienciaApp-1.0.0-full.nupkg` — full update package;
- `releases.win.json` — update feed.

For testing updates without publishing, set the `MPCONVENIENCIA_UPDATE_SOURCE`
environment variable to a local folder containing the Velopack release files
(e.g. `dist\Releases`) before starting the installed app.

### Data and uninstall

The database is never inside the install folder, so updates do not touch it.
Uninstalling removes only the program; the data in
`%LOCALAPPDATA%\MPConveniencia` is preserved and can be reused on a future
install.

The published build disables Solana Pay by default (`SolanaPayBridge:Enabled =
false` in `appsettings.json`). It stays enabled during development
(`appsettings.Development.json`).

## Getting Started (development)

### Prerequisites

- [.NET 9 SDK](https://dotnet.microsoft.com/download/dotnet/9.0)
- [Node.js](https://nodejs.org/) (20+)

### 1. Backend

```bash
cd backend/ConvenienceStore.Api
dotnet run
```

The API starts at `http://127.0.0.1:5200`. Database migrations are applied
automatically on startup (`conveniencestore.db`). The OpenAPI document is
available at `/openapi` in development. When running from `bin/Debug`, the
automatic updater is ignored because the app is not a Velopack installation.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

The app runs at `http://localhost:5173` and proxies `/api` requests to the
backend at `http://127.0.0.1:5200`.

## Available Scripts (frontend)

| Script           | Description                       |
| ---------------- | --------------------------------- |
| `npm run dev`    | Start the Vite dev server         |
| `npm run build`  | Type-check and build for production |
| `npm run lint`   | Run oxlint                        |
| `npm run preview`| Preview the production build      |
