# Restaurant Management System

Production-ready full-stack web app for inventory, dishes, orders, and profit/loss tracking with role-based access.

## Tech Stack

- Frontend: React + Vite + React Router + Axios
- Backend: Node.js + Express + Prisma ORM
- Database: SQLite (easy local deployment, can be swapped to Postgres in Prisma)
- Auth: JWT + bcrypt password hashing

## Features Implemented

### 1) Inventory & Item Management
- Track purchased ingredients/supplies (`InventoryItem`, `Purchase`)
- Track dishes and ingredient requirements (`Dish`, `DishIngredient`)
- Real-time stock deduction when orders are created
- Low-stock alert based on `reorderLevel`

### 2) Financial Tracking
- Revenue calculated from served/active order totals
- Expenses include:
  - Dish production costs from ingredient consumption (`order.totalCost`)
  - Purchase expenses (`purchase.totalCost`)
- Net result:
  - `netProfit` when revenue > expenses
  - `netLoss` when expenses > revenue

### 3) Authentication & Access Control
- JWT login with secure hashed passwords
- Roles:
  - `ADMIN`: inventory, purchases, dishes, finance reports
  - `WORKER`: create and update orders
- Route-level authorization middleware enforced in backend

### 4) Order Management
- Worker/admin can create orders with multiple dishes
- Order status lifecycle: `PENDING`, `PREPARING`, `SERVED`, `CANCELLED`
- Orders record what was served and when (`servedAt`)

## Project Structure

- `backend/` Express API + Prisma schema + seed
- `frontend/` React web app

## Database Schema (Prisma)

Main models:
- `User`
- `InventoryItem`
- `Purchase`
- `Dish`
- `DishIngredient`
- `Order`
- `OrderItem`

Schema file: `backend/prisma/schema.prisma`

## API Endpoints

Base URL: `http://localhost:5000/api`

### Auth
- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me`

### Inventory (admin write, authenticated read)
- `GET /inventory`
- `POST /inventory`
- `POST /inventory/:id/purchase`

### Dishes (admin write, authenticated read)
- `GET /dishes`
- `POST /dishes`

### Orders (worker/admin)
- `GET /orders`
- `POST /orders`
- `PATCH /orders/:id/status`

### Finance (admin)
- `GET /finance/summary`

## Setup Instructions (Local)

### Prerequisites
- Node.js 18+
- npm 9+

### 1. Install dependencies
From workspace root:

```bash
npm install
npm run install:all
```

### 2. Configure environment
Create `backend/.env` (or copy from `backend/.env.example`):

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="replace-with-a-long-random-secret"
PORT=5000
```

Create `frontend/.env` (or copy from `frontend/.env.example`) to control API target dynamically:

```env
VITE_API_BASE_URL="http://localhost:5000/api"
```

### 3. Create DB + generate client + seed

```bash
cd backend
npx prisma generate
npx prisma migrate dev --name init --skip-seed
npm run prisma:seed
```

### 4. Run application
From root:

```bash
npm run dev
```

- Backend: `http://localhost:5000`
- Frontend: `http://localhost:5173`

### 5. Build for production
From root:

```bash
npm run build
```

## Seeded Accounts

- Admin: `admin@restaurant.com` / `admin123`
- Worker: `worker@restaurant.com` / `worker123`

## Deployment Notes

For production:
- Move Prisma datasource to Postgres/MySQL by editing `schema.prisma` and `DATABASE_URL`
- Store `JWT_SECRET` as a secure environment variable
- Serve frontend static build behind Nginx or host separately
- Keep backend behind HTTPS reverse proxy
