# Fleet Command 🚗

Luxury Vehicle Rental Management System — full-stack Node.js app.

## Project Structure

```
FleetCommand/
├── server.js          ← Express backend (API + serves static files)
├── package.json       ← Dependencies
├── data/
│   └── store.json     ← Auto-created: all portal data saved here
└── public/
    ├── index.html     ← Portal selector landing page
    ├── admin.html     ← Admin portal HTML shell
    ├── admin.js       ← Admin React app
    ├── broker.html    ← Broker portal HTML shell
    ├── broker.js      ← Broker React app
    ├── porter.html    ← Porter portal HTML shell
    ├── porter.js      ← Porter React app
    ├── customer.html  ← Customer portal HTML shell
    ├── customer.js    ← Customer React app
    ├── api.js         ← Shared backend sync layer
    └── styles.css     ← Shared styles
```

## Run Locally

```bash
npm install
npm start
# Open http://localhost:3000
```

## Deploy on Render.com

1. Push this folder to a GitHub repo
2. Create a new **Web Service** on Render
3. Set:
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
4. Done — Render will give you a live URL

> **Note:** Render's free tier may reset disk on sleep.
> For permanent data, upgrade to a paid plan or add a database.

## How Data Works

- All portal data is stored in `data/store.json` on the server
- The frontend uses `localStorage` for instant UI updates
- `api.js` intercepts every write and syncs it to the backend
- Every 4 seconds, all open portals poll for changes made by other portals
- Open Admin + Broker side-by-side: changes appear in both within 4 seconds

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /api/data | Get all stored data |
| GET | /api/data/:key | Get one key |
| PUT | /api/data/:key | Save a key (body: `{ "value": ... }`) |
| DELETE | /api/data/:key | Delete a key |
| DELETE | /api/data | Wipe all data (admin reset) |

## Portals

| Portal | URL | Role |
|--------|-----|------|
| Landing | / | Portal selector |
| Admin | /admin.html | Owner — full fleet management |
| Broker | /broker.html | Agent — bookings & margins |
| Porter | /porter.html | Driver — job feed & inspections |
| Customer | /customer.html | Renter — browse & book |
