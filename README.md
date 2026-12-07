# Convenience Store

A full-stack inventory management system for a convenience store. It lets you track
products, adjust stock levels, and review the full history of stock movements.

## Tech Stack

| Layer    | Technology                                        |
| -------- | ------------------------------------------------- |
| Backend  | ASP.NET Core Web API (.NET 9)                     |
| Database | SQLite via Entity Framework Core                  |
| Frontend | React 19, TypeScript, Vite                        |
| Linting  | oxlint                                            |

## Project Structure

```
ConvenienceStore/
├── ConvenienceStore.slnx         # Solution file
├── backend/
│   └── ConvenienceStore.Api/
│       ├── Controllers/          # REST API endpoints
│       ├── Data/                 # AppDbContext (EF Core)
│       ├── Desktop/              # Tray icon, window launcher, app paths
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

Payment methods: `1` = Cash, `2` = Card, `3` = Pix, `4` = Solana Pay (USDC).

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

## Windows app and installer

The store computer runs a single `.exe` that hosts the API and serves the built
frontend at `http://127.0.0.1:5200`. No .NET, Node.js or terminal is needed there.

Build everything on the developer machine with one command:

```powershell
.\release.ps1 -Version 1.0.0
```

The script builds the frontend, copies `frontend/dist` into the backend `wwwroot`,
publishes a self-contained single-file `win-x64` executable, and compiles the
installer with Inno Setup. Result: `dist\MPConveniencia-Setup-1.0.0.exe`.

Installer behavior:

- installs per user in `%LOCALAPPDATA%\Programs\MPConveniencia` (no admin rights);
- creates Desktop and Start Menu shortcuts;
- starts with Windows (checked by default);
- opens the system in an app-mode browser window (Edge or Chrome, no address bar);
- keeps running in the notification area, with "Abrir sistema" and "Sair";
- stores the database and `app.log` in `%LOCALAPPDATA%\MPConveniencia\data`;
- on uninstall, asks whether to delete all data as well.

Inno Setup 6 is only required on the developer machine:
https://jrsoftware.org/isinfo.php

The published build disables Solana Pay by default (`SolanaPayBridge:Enabled =
false` in `appsettings.json`). It stays enabled during development
(`appsettings.Development.json`).

## Getting Started (development)

### Prerequisites

- [.NET 9 SDK](https://dotnet.microsoft.com/download/dotnet/9.0)
- [Node.js](https://nodejs.org/) (18+)

### 1. Backend

```bash
cd backend/ConvenienceStore.Api
dotnet run
```

The API starts at `http://localhost:5200`. Database migrations are applied
automatically on startup (`conveniencestore.db`). The OpenAPI document is
available at `/openapi` in development.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

The app runs at `http://localhost:5173` and proxies `/api` requests to the
backend at `http://localhost:5200`.

## Available Scripts (frontend)

| Script           | Description                       |
| ---------------- | --------------------------------- |
| `npm run dev`    | Start the Vite dev server         |
| `npm run build`  | Type-check and build for production |
| `npm run lint`   | Run oxlint                        |
| `npm run preview`| Preview the production build      |
