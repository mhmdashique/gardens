# GreenNest Plant & Grow Bag E-commerce Platform

A full-stack botanical e-commerce platform built with **Next.js (App Router, TypeScript)**, **Supabase (PostgreSQL, Storage, Realtime)**, **Prisma**, **Tailwind CSS**, and **Cashfree Payment Gateway**.

## Core Architecture
- **Guest-First Storefront (No Customer Login):** Visitors browse, add to cart/wishlist (`localStorage`), and check out as guests. Orders are tracked using **Order ID + Phone Number** (`/track`).
- **Protected Admin Dashboard (`/admin`):** Role-based admin authentication (`jose` JWT in `httpOnly` cookie + `middleware.ts`), live KPIs, order management, inventory, support tickets, and notification center.
- **Cashfree + COD Payments:** Server-side cart re-pricing, atomic stock reservation, Cashfree JS SDK checkout, and HMAC SHA256 webhook verification (`/api/payments/webhook`).

## Setup Instructions
1. Copy `.env.example` to `.env.local` and fill in your Supabase, Database, Admin JWT, and Cashfree credentials. Next.js does not load `.env.example`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create the application schema by running `supabase/migrations/002_care_tip_purchases.sql`,
   `supabase/migrations/003_admin_auth_schema.sql`,
   `supabase/migrations/004_admin_dashboard_schema.sql`, and
   `supabase/migrations/005_admin_full_pages.sql` in the Supabase SQL Editor
   before seeding. These migrations create the care-guide purchase table, admin
   authentication, Auth-linked user profiles, the single-store product catalog,
   inventory, orders, payments, shipping, support, and content tables. Then run
   `supabase/migrations/001_rls_and_realtime.sql` for optional Realtime setup.
4. Verify that every admin feature has its database support:
   ```bash
   npm run db:check
   ```
   It compares the live Supabase schema with every table and column the admin
   dashboard uses. If it reports missing items, apply the pending migration named
   in its output and run it again.
5. Seed the current catalog and homepage content:
   ```bash
   npm run seed
   ```
6. Start development server:
   ```bash
   npm run dev
   ```
7. Run unit tests:
   ```bash
   npm test
   ```

## Create an Admin Account
After running `supabase/migrations/003_admin_auth_schema.sql`, run the command below to create
`admin@example.test` with a generated one-time password. Save the password from
the terminal output securely. Optionally set `ADMIN_EMAIL`, `ADMIN_USERNAME`,
`ADMIN_NAME`, and `ADMIN_PASSWORD` in your local `.env.local`; a configured password
must be at least 12 characters. Existing accounts require an explicit
`ADMIN_PASSWORD` to prevent accidental password resets.

```bash
npm run admin:create
```

The script hashes the password before saving it and never uses a built-in default password.

## Cashfree Sandbox to Production Checklist
- Set `CASHFREE_ENV=production` and `NEXT_PUBLIC_CASHFREE_ENV=production`.
- Update `CASHFREE_CLIENT_ID` and `CASHFREE_CLIENT_SECRET` with production keys.
- Configure Cashfree Webhook URL to `https://your-domain.com/api/payments/webhook`.
- Configure Vercel Cron to hit `/api/cron/expire-orders` every 15 minutes with `Authorization: Bearer <CRON_SECRET>`.
