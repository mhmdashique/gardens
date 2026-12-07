# GreenNest Plant & Grow Bag E-commerce Platform

A full-stack botanical e-commerce platform built with **Next.js (App Router, TypeScript)**, **Supabase (PostgreSQL, Storage, Realtime)**, **Prisma**, **Tailwind CSS**, and **Cashfree Payment Gateway**.

## Core Architecture
- **Guest-First Storefront (No Customer Login):** Visitors browse, add to cart/wishlist (`localStorage`), and check out as guests. Orders are tracked using **Order ID + Phone Number** (`/track`).
- **Protected Admin Dashboard (`/admin`):** Role-based admin authentication (`jose` JWT in `httpOnly` cookie + `middleware.ts`), live KPIs, order management, inventory, support tickets, and notification center.
- **Cashfree + COD Payments:** Server-side cart re-pricing, atomic stock reservation, Cashfree JS SDK checkout, and HMAC SHA256 webhook verification (`/api/payments/webhook`).

## Setup Instructions
1. Copy `.env.example` to `.env` and fill in your Supabase, Database, Admin JWT, and Cashfree credentials.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Push schema & run Supabase RLS/Realtime SQL:
   ```bash
   npx prisma db push
   npm run seed
   ```
   Then run `supabase/migrations/001_rls_and_realtime.sql` in your Supabase SQL Editor.
4. Start development server:
   ```bash
   npm run dev
   ```
5. Run unit tests:
   ```bash
   npm test
   ```

## Cashfree Sandbox to Production Checklist
- Set `CASHFREE_ENV=production` and `NEXT_PUBLIC_CASHFREE_ENV=production`.
- Update `CASHFREE_CLIENT_ID` and `CASHFREE_CLIENT_SECRET` with production keys.
- Configure Cashfree Webhook URL to `https://your-domain.com/api/payments/webhook`.
- Configure Vercel Cron to hit `/api/cron/expire-orders` every 15 minutes with `Authorization: Bearer <CRON_SECRET>`.
