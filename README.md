# Astrology website

React (Vite) frontend + Node.js (Express) API + MongoDB (Mongoose). Deployed on Vercel.

## Structure
- `client/` React app. One page component per route in `client/src/pages/` (23 pages, converted from the design prototype).
- `server/` Express API (`app.js`), Mongoose models (`models/`), sample data (`data/sample.js`), seed script.
- `api/index.js` Vercel serverless entry that serves the Express API at `/api/*`.

## Run locally
```bash
npm install
cp .env.example .env      # add MONGODB_URI, or leave empty to use in-memory sample data
npm run dev               # React on http://localhost:5173, API on http://localhost:4000
npm test                  # affiliate API tests (in-memory data)
```
`npm run seed -- --reset` reloads the sample data into MongoDB. With a database connected, the API also seeds itself on first request if the database is empty.

## API
| Method | Path | Purpose |
|---|---|---|
| GET | /api/health | Status and data source (`mongodb` or `memory`) |
| GET | /api/astrologers?q=&skill=&language=&status=&sort=rating\|price\|experience | List astrologers |
| GET | /api/astrologers/:slug | Profile with reviews |
| GET | /api/products?category= | Shop catalogue |
| GET | /api/products/:slug | Product |
| GET | /api/me | Demo user |
| GET | /api/wallet | Balance and transactions |
| POST | /api/wallet/recharge `{amount, method, coupon}` | Demo recharge (no payment gateway yet) |
| GET/POST | /api/bookings | Scheduled sessions |
| GET | /api/consultations | Past chats and calls |
| GET/POST | /api/orders | Shop orders |
| GET | /api/referrals | Referral code and invites |
| POST | /api/referrals/attribute `{code, clickedAt}` | Credit an affiliate after sign-up |
| * | /api/affiliate/* | Affiliate dashboard and admin API, see [docs/affiliate.md](docs/affiliate.md) |

## Data model (MongoDB collections)
users, astrologers, consultations, bookings, wallettransactions, products, orders, reviews, referrals, plus the affiliate collections (affiliates, affiliatelinks, affiliateclicks, affiliatereferrals, commissions, withdrawals, affiliatetickets, affiliatesettings).

## Affiliate dashboard
Screens F01-F10 at `/affiliate`, admin at `/admin/affiliates`, tracked links at `/r/:code`. Demo sign-in `demo.affiliate@example.com` / `Affiliate@2026`. Admin key, email and payouts run in demo mode until `ADMIN_KEY`, `EMAIL_PROVIDER` and `PAYOUT_PROVIDER` are set; `AFFILIATE_SECRET` is optional. Details, module links and assumptions: [docs/affiliate.md](docs/affiliate.md).

Sign-in (phone OTP), real payments and admin roles are not built yet; the API uses one demo user.

## Deploy
Vercel builds with `npm run build` (output `dist/`). Set `MONGODB_URI` in Vercel project settings (the MongoDB Atlas integration adds it automatically).
