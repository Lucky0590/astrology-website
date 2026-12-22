# Affiliate dashboard

Covers screens **F01 to F10**, requirements **AFF-01 to AFF-07** and **AUTH-06**, and journeys **J6** (withdrawals) and **J7** (referral loop) from the Phase 1 Product Discovery doc. Built in the website's light theme: cream and saffron page, white cards, gold line art, Playfair Display headings, Inter body, gold pill buttons.

## Screens

| ID | Screen | Route | Requirement |
|---|---|---|---|
| F01 | Programme landing and registration | `/affiliate` | AUTH-06 |
| F02 | Sign in, forgot password and reset | `/affiliate/sign-in`, `/affiliate/reset` | AUTH-06 |
| F03 | Dashboard: balances, 30-day KPIs with change, earnings chart, tier progress, set-up checklist, latest referrals | `/affiliate/dashboard` | AFF-05 |
| F04 | Links and codes: create per-channel links with a target page and custom code, copy, share, QR (SVG and PNG download), archive | `/affiliate/links` | AFF-02 |
| F05 | Referrals: status filter, search, CSV export, masked names | `/affiliate/referrals` | AFF-03 |
| F06 | Earnings and commission history: pending, available, reversed; CSV export | `/affiliate/earnings` | AFF-04 |
| F07 | Reports: 7 / 30 / 90 days / 12 months, trend chart (earnings, clicks, sign-ups), funnel, earnings by type, by-link table, CSV and print | `/affiliate/reports` | AFF-05 |
| F08 | Withdrawals: request with TDS preview and confirmation, history with UTR or rejection reason | `/affiliate/withdrawals` | AFF-06, J6 |
| F09 | Profile, PAN and bank (masked; any change goes back to verification) | `/affiliate/profile` | AFF-01 |
| F10 | Support: FAQs, raise a ticket, ticket history with replies | `/affiliate/support` | SUP-01 |
| D40-D42, D19-D21 (affiliate part) | Admin: affiliates (approve / verify / suspend), links and codes (disable / restore), commissions (reverse with reason), payout queue (approve, reject with reason, mark paid, CSV export with TDS), commission rules | `/admin/affiliates` | AFF-07, ADM-05, ADM-09 |
| — | Link tracker: records the click, remembers the code, opens the link's target page | `/r/:code` | AFF-02, AFF-03 |

Every screen has the shared states: loading skeleton, empty state with a next action, inline field errors, page error with retry, success toast, confirmation modal for destructive or money actions, and session-expired redirect to sign in. The sidebar collapses to icons on desktop and becomes a drawer on phones.

**Demo account:** `demo.affiliate@example.com` / `Affiliate@2026` (seeded with 90 days of clicks, 48 referrals, commission and payouts).

### Dummy setup until real details arrive (user decision, 22 Dec 2026)
| Piece | Now (demo) | When real details arrive |
|---|---|---|
| Admin key | `demo-admin` works when `ADMIN_KEY` is not set. With it, PAN and bank numbers are hidden on screen and in the export, so a known key cannot expose real records. | Set `ADMIN_KEY` in Vercel. Full PAN shows for tax filing. |
| Email | Welcome, password reset, password changed, withdrawal and payout-details emails are stored in the admin **Emails** tab. The reset link is shown on screen only for sample accounts on `example.com`; real accounts never see it on screen. | Set `EMAIL_PROVIDER` and add the vendor call in `server/affiliate/providers.js`. |
| Payouts | "Pay (demo transfer)" marks the withdrawal paid with a dummy `DEMO-UTR…` reference. No money moves. Admin can also type a real UTR for a transfer made outside the system. | Set `PAYOUT_PROVIDER` and add the vendor call in `providers.js`. |

## Scope of work check (section E and related items)

| SOW item | Where it is | Status |
|---|---|---|
| **E1** Develop affiliate registration | F01 sign-up form, server validation, duplicate email check | Done |
| **E1** Implement secure login | scrypt password hashing, signed 7-day sessions, 5-attempt lockout, change password and reset by link (1-hour, single use, signs out other sessions), suspended accounts locked out | Done. Emails go to the demo outbox until a vendor is chosen (Q12) |
| **E1** Affiliate profile management | F09 profile, PAN and bank with validation, masking and re-verification | Done |
| **E2** Generate unique referral links and codes | Main code on sign-up, extra links with custom or automatic codes, unique across all affiliates | Done |
| **E2** Enable referral link sharing | Copy, ready-made message, WhatsApp / native share, QR code (SVG, PNG download) | Done |
| **E2** Track referred users and registrations | `/r/:code` click tracking, 30-day memory, credited at sign-up, F05 list | Done |
| **E2** Monitor referral activity | F05 status, first payment, spend and earning window; dashboard recent-activity feed | Done |
| **E3** Calculate applicable referral commissions | Rules engine: first-recharge bonus, % of recharges and orders, tier bonus, earning window, hold, reversals | Done |
| **E3** Display earnings information | Dashboard balances, F06 available / pending / paid / lifetime | Done |
| **E3** Display commission history | F06 table with filters and CSV | Done |
| **E3** Track eligible referral conversions | Referral marked converted on qualifying payment; conversions in dashboard, reports and admin | Done |
| **E4** Display total referrals | Dashboard "All time" row (link visits) and reports | Done |
| **E4** Display successful registrations | Dashboard and reports | Done |
| **E4** Display conversion information | Conversions and rate in dashboard, funnel and per-link table | Done |
| **E4** Display referral-based earnings | Dashboard, F06, F07 | Done |
| **E4** Provide performance reports | F07: date ranges, trend, funnel, earnings by type, by link, CSV and print | Done |
| **E5** Display available earnings | Dashboard, F06, F08 | Done |
| **E5** Withdrawal request functionality | F08 with minimum, TDS preview, confirmation, one request at a time | Done |
| **E5** Display payout history | F08 history with UTR or rejection reason | Done |
| **E5** Enable admin-side payout management | `/admin/affiliates` payouts: approve, reject with reason, pay (demo transfer or typed UTR), emails to the affiliate | Done. Real transfers once a payout vendor is chosen |
| **Design step 6** (registration, profile, link generation, tracking, earnings, reports, payouts) | Screens F01-F10 | Done |
| **Admin step 17** Manage affiliate and influencer accounts | Approve, verify payout details, suspend, reactivate | Done |
| **Admin step 17** Manage referral codes and links | Admin "Links and codes" tab: search, disable, restore | Done |
| **Admin step 17** Track conversions, monitor performance | Admin affiliates table (referrals, conversions, balance) and links tab | Done |
| **Admin step 17** Manage commission structures | Admin "Rules" tab | Done |
| **Admin step 14** Affiliate payout records, commissions and deductions, tax information | Payouts tab, "Commissions" tab with reversal, CSV export with PAN, gross, TDS and net | Done |
| **Testing** Test affiliate dashboard functionality | `npm test` (9 API tests covering E1-E5 and admin) plus browser checks | Done |
| **Deployment** Deploy the affiliate dashboard | Ships with the website on Vercel when PR 1 is merged | Waiting for your go-ahead |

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
| **Notifications (NOT) and email** | Welcome, reset, password-changed, withdrawal and payout-details emails go through `providers.js`; demo outbox until an email vendor is chosen (Q12). | Demo outbox |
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

Public: `GET /api/affiliate/programme`, `POST /auth/register`, `POST /auth/login`, `POST /auth/forgot`, `POST /auth/reset`, `POST /track/click`.
Signed in (Bearer token): `GET /me`, `GET /dashboard`, `GET|POST /links`, `PATCH /links/:id`, `GET /referrals`, `GET /commissions`, `GET /reports?days=`, `GET|POST /withdrawals`, `GET|PUT /profile`, `GET|POST /tickets`.
Admin (`x-admin-key`): `GET /admin/overview`, `PATCH /admin/affiliates/:id`, `GET /admin/links`, `PATCH /admin/links/:id`, `GET /admin/commissions`, `POST /admin/commissions/:id/reverse`, `POST /admin/commissions/reverse`, `PUT /admin/rules`, `POST /admin/withdrawals/:id`, `GET /admin/payouts`, `GET /admin/outbox`.
Signed in also: `PUT /auth/password`.
Seeker side: `POST /api/referrals/attribute`.

Collections: affiliates, affiliatelinks, affiliateclicks, affiliatereferrals, commissions, withdrawals, affiliatetickets, affiliatesettings. Passwords are hashed with scrypt; tokens are HMAC-signed with `AFFILIATE_SECRET` (falls back to a key derived from the database URL).

## Affiliate inside the user's account (profile section)

A signed-in website user can work as an affiliate or influencer without a separate sign-up.

- **Where:** account menu item "Affiliate earnings" (`/account/affiliate`) on every account page, an "Affiliate and influencer" card on Profile and settings, and the "Become an affiliate" card on Refer and offers.
- **Join:** pick "Creator or influencer" or "Refer as a user", confirm the payout email, optional channel and audience size, accept terms. The affiliate account is linked to the user (`Affiliate.userId`), gets a code and a main link, and the welcome email goes to the outbox.
- **After joining:** the page shows the link (copy, WhatsApp, QR), available and pending balance, 30-day visits, sign-ups and earnings, the next setup step, and shortcuts into the full dashboard. "Open full dashboard" signs into `/affiliate/*` with the same account; its sidebar shows "Back to my account".
- **Password:** none is needed. Accounts joined this way can set one in the affiliate Profile page (no current password asked) to also sign in at `/affiliate/sign-in`. Signing in there before that shows a message pointing back to the account page.
- **Safety:** one affiliate account per user; an email already used by another affiliate is refused; self-referral blocking is unchanged.
- **API:** `GET /api/me/affiliate` (joined or not, programme terms or summary + affiliate session token), `POST /api/me/affiliate/join`.
- **Note:** the website user session is still the prototype's sample user, so in production these endpoints must sit behind real user sign-in (OTP), like the rest of `/api/me`.
