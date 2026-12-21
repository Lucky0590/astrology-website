# Affiliate dashboard

Covers screens **F01 to F10**, requirements **AFF-01 to AFF-07** and **AUTH-06**, and journeys **J6** (withdrawals) and **J7** (referral loop) from the Phase 1 Product Discovery doc. Built in the website's light theme: cream and saffron page, white cards, gold line art, Playfair Display headings, Inter body, gold pill buttons.

## Screens

| ID | Screen | Route | Requirement |
|---|---|---|---|
| F01 | Programme landing and registration | `/affiliate` | AUTH-06 |
| F02 | Sign in and forgot password | `/affiliate/sign-in` | AUTH-06 |
| F03 | Dashboard: balances, 30-day KPIs with change, earnings chart, tier progress, set-up checklist, latest referrals | `/affiliate/dashboard` | AFF-05 |
| F04 | Links and codes: create per-channel links with a target page and custom code, copy, share, QR (SVG and PNG download), archive | `/affiliate/links` | AFF-02 |
| F05 | Referrals: status filter, search, CSV export, masked names | `/affiliate/referrals` | AFF-03 |
| F06 | Earnings and commission history: pending, available, reversed; CSV export | `/affiliate/earnings` | AFF-04 |
| F07 | Reports: 7 / 30 / 90 days / 12 months, trend chart (earnings, clicks, sign-ups), funnel, earnings by type, by-link table, CSV and print | `/affiliate/reports` | AFF-05 |
| F08 | Withdrawals: request with TDS preview and confirmation, history with UTR or rejection reason | `/affiliate/withdrawals` | AFF-06, J6 |
| F09 | Profile, PAN and bank (masked; any change goes back to verification) | `/affiliate/profile` | AFF-01 |
| F10 | Support: FAQs, raise a ticket, ticket history with replies | `/affiliate/support` | SUP-01 |
| D40-D42, D19-D20 (affiliate part) | Admin: affiliates list with approve / verify / suspend, payout queue (approve, reject with reason, mark paid), commission rules editor | `/admin/affiliates` | AFF-07, ADM-05, ADM-09 |
| — | Link tracker: records the click, remembers the code, opens the link's target page | `/r/:code` | AFF-02, AFF-03 |

Every screen has the shared states: loading skeleton, empty state with a next action, inline field errors, page error with retry, success toast, confirmation modal for destructive or money actions, and session-expired redirect to sign in. The sidebar collapses to icons on desktop and becomes a drawer on phones.

**Demo account:** `demo.affiliate@example.com` / `Affiliate@2026` (seeded with 90 days of clicks, 48 referrals, commission and payouts). **Admin key:** set `ADMIN_KEY` in the server environment. Without a database (memory mode) the key is `demo-admin`; with a database and no `ADMIN_KEY`, admin is switched off.

## How it links to the other modules

| Module | Link to the affiliate module | Status in this build |
|---|---|---|
| **Website sign-up (AUTH-01)** | `/r/:code` stores the code for the cookie window; when the seeker finishes sign-up, `POST /api/referrals/attribute` credits the affiliate. First touch wins, self-referral blocked. | Wired (`SignInPage`) |
| **Wallet recharge (WAL-01/02)** | `store.recharge()` calls `affiliate.onPayment('recharge')` on the cash paid (bonus credit excluded). First qualifying recharge adds the flat bonus and marks the referral converted. | Wired |
| **Shop checkout (SHOP)** | `store.createOrder()` calls `onPayment('order')` on the subtotal (shipping excluded). Checkout now posts the order to `/api/orders`. | Wired |
| **Consultations, bookings, puja** | Paid from the wallet, so they are covered by the recharge commission and not counted again. | By design |
| **Refunds and cancellations (WAL-04, Q4)** | `reverseForSource(ref)` reverses commission that is not yet withdrawn; admin endpoint `POST /api/affiliate/admin/commissions/reverse`. | Ready; refund flow itself not built yet |
| **User referrals, Give ₹100 Get ₹100 (MKT-01)** | Kept separate: pays wallet credit to users. The Refer page now has a "Become an affiliate" card. A user who joined via an affiliate link stays credited to that affiliate. | Linked |
| **Admin commission rules (ADM-05)** | All rates, windows, hold days, minimum payout, TDS, tiers and auto-approve are stored in `AffiliateSettings` and edited at `/admin/affiliates`. | Wired |
| **Admin payouts and tax (ADM-09)** | Withdrawal queue approve, reject with reason, mark paid with UTR; TDS recorded per payout. Bank transfer itself is manual until a payout vendor is chosen (Q12). | Wired, manual transfer |
| **Astrologers and users who are also affiliates** | `Affiliate.type` records astrologer, user, influencer, business. `userId` / `astrologerSlug` fields are ready to join the account to a seeker or astrologer profile once real sign-in exists. Affiliate earnings stay separate from astrologer session earnings. | Data model ready; one-login linking waits for real auth |
| **Super admin panel (D01-D52)** | The admin screens live at `/admin/affiliates` until the admin panel is built, then move into it unchanged (same API). | Interim |
| **Notifications (NOT) and email** | Reset-password and payout emails need an email/SMS vendor (Q12). Forgot password returns a neutral message. | Pending vendor |
| **Footer** | "Affiliate programme" link added under Company on every website page. | Wired |

## Working assumptions for open questions

These are defaults in `DEFAULT_RULES` (`server/affiliate/service.js`) and can be changed by admin without code.

- **Q8, qualifying referral:** a person counts when they sign up within **30 days** of tapping the link (first link wins). They **convert** on the first wallet recharge of **₹100 or more** or the first shop order. The affiliate earns **₹50** on that first recharge, plus **10%** of every recharge and **5%** of every shop order (excluding shipping).
- **Q8, how long:** commission applies for **12 months** from the referral's sign-up.
- **Tiers:** Bronze 0, Silver 10+ conversions in 30 days (+2%), Gold 30+ (+5%), added to the recharge and order rates.
- **Hold:** commission is pending for **7 days** (refund window), then available.
- **Q9, approval:** new affiliates are **approved automatically** so links work at once; admin can suspend. **Payouts need PAN and bank verified by admin**, and any change to payout details sends them back to review. Switching auto-approve off makes new accounts pending, and their links do not track until approved.
- **Payouts:** minimum **₹500**, one request in process at a time, paid to bank only (not to the wallet). **TDS 2%** under section 194H is an assumption for the client's accountant to confirm.

## API

Public: `GET /api/affiliate/programme`, `POST /auth/register`, `POST /auth/login`, `POST /auth/forgot`, `POST /track/click`.
Signed in (Bearer token): `GET /me`, `GET /dashboard`, `GET|POST /links`, `PATCH /links/:id`, `GET /referrals`, `GET /commissions`, `GET /reports?days=`, `GET|POST /withdrawals`, `GET|PUT /profile`, `GET|POST /tickets`.
Admin (`x-admin-key`): `GET /admin/overview`, `PATCH /admin/affiliates/:id`, `PUT /admin/rules`, `POST /admin/withdrawals/:id`, `POST /admin/commissions/reverse`.
Seeker side: `POST /api/referrals/attribute`.

Collections: affiliates, affiliatelinks, affiliateclicks, affiliatereferrals, commissions, withdrawals, affiliatetickets, affiliatesettings. Passwords are hashed with scrypt; tokens are HMAC-signed with `AFFILIATE_SECRET` (falls back to a key derived from the database URL).
