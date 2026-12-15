# Zomato Orders – Pagination Capstone Project

Full-stack project built from the capstone brief: a **Node server** that exposes
`GET /api/orders` with MySQL `LIMIT` / `OFFSET` pagination, plus a **React** frontend that uses it.

```
zomato-orders/
├── backend/     → Node + Express + MySQL   (deploy on Render)
└── frontend/    → React + Vite             (deploy on Vercel)
```

## API rules (from the brief)

| Rule | Behaviour |
|------|-----------|
| Endpoint | `GET /api/orders?limit=4&offset=1` (port 8080 locally) |
| Defaults | `offset = 0`, `limit = 10` |
| Valid values | whole numbers only (strings and floats are invalid) |
| Invalid value | **both** `limit` and `offset` fall back to the defaults |
| Response | status `200` + plain array of rows from the `orders` table (structure unchanged) |
| Database | MySQL (required) |

Examples: `?limit=4&offset=1` → 4 rows starting at row 2 · `?limit=abc` → 10 rows from 0 · `?limit=2.5&offset=3` → defaults · no params → defaults.

---

## Run locally

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env      # then edit DB_USER / DB_PASSWORD etc.
npm run setup-db          # runs createDatabase.js: creates DB + `orders` table + 25 sample rows
npm start                 # http://localhost:8080/api/orders
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev               # http://localhost:5173  (uses http://localhost:8080 by default)
```

---

## Deploy

### Step 1 – Get a hosted MySQL database
Render does not provide MySQL, so create a free/cheap MySQL database elsewhere
(e.g. **Aiven**, **TiDB Cloud**, **Railway**, **Clever Cloud**). Note the host, port, user, password and database name.

Seed it once from your computer: put those values in `backend/.env` (with `DB_SSL=true`) and run `npm run setup-db`.

### Step 2 – Backend on Render
1. Push this project to GitHub.
2. Render → **New → Web Service** → pick the repo.
3. **Root Directory:** `backend` · **Build:** `npm install` · **Start:** `npm start`
4. Add environment variables: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`
5. Deploy. Test: `https://<your-service>.onrender.com/api/orders?limit=4&offset=1`

(`render.yaml` in the project root is also included if you prefer Blueprint deploys.)

### Step 3 – Frontend on Vercel
1. Vercel → **Add New → Project** → pick the same repo.
2. **Root Directory:** `frontend` (Framework: Vite is auto-detected).
3. Environment variable: `VITE_API_URL` = your Render URL (e.g. `https://zomato-orders-backend.onrender.com`, no trailing slash).
4. Deploy.

> Render's free tier sleeps when idle, so the first request after a break can take ~30–60 seconds.

## Tech stack
Node.js · Express · MySQL (`mysql2`) · React 18 · Vite
