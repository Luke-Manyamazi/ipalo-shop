# ipalo™ — E-commerce Platform

> A full-stack lifestyle commerce platform for browsing products, managing a persistent cart, processing payments, and coordinating delivery.

## Overview

ipalo is a production-oriented e-commerce application built around a real retail workflow. Customers can browse products, select variants, manage a persistent shopping cart, complete checkout, and receive order notifications. Administrators have a protected workspace for managing products, inventory, pricing, and orders.

## Features

- Product catalogue with categories and product variants
- Persistent shopping cart
- PayFast payment integration
- Delivery quotes through The Courier Guy with fallback pricing
- Protected admin panel for products, stock, pricing, and orders
- Order confirmation emails through Resend
- Newsletter subscription management
- SEO and Open Graph metadata
- Supabase Storage for product images
- Google OAuth and JWT-based authentication

## Tech Stack

| Layer | Technologies |
|---|---|
| Framework | Next.js 16, App Router, Turbopack |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Database | PostgreSQL via Supabase |
| ORM | Prisma 7 with PostgreSQL adapter |
| Authentication | NextAuth.js v5, JWT, Google OAuth |
| State | Zustand |
| Payments | PayFast |
| Delivery | The Courier Guy |
| Email | Resend |
| Storage | Supabase Storage |
| Hosting | Vercel |

## Architecture

```text
Customer / Admin
       │
       ▼
Next.js App Router
       │
       ├── Storefront
       ├── Authentication
       ├── Admin workspace
       └── API routes
              │
       ┌──────┼─────────┐
       ▼      ▼         ▼
   PostgreSQL PayFast  Courier Guy
       │
       ▼
 Supabase Storage
```

## Project Structure

```text
src/
├── app/
│   ├── (store)/        # Public storefront
│   ├── admin/          # Protected administration
│   ├── auth/           # Authentication pages
│   └── api/             # Checkout, payment and delivery endpoints
├── components/          # UI and feature components
├── lib/
│   ├── db.ts            # Prisma database client
│   ├── payfast.ts       # Payment integration and verification
│   └── courier.ts       # Delivery integration and fallback pricing
└── store/
    └── cart.ts          # Zustand cart state
```

## Getting Started

### Installation

```bash
git clone https://github.com/Luke-Manyamazi/ipalo-shop.git
cd ipalo-shop
npm install
```

Create `.env.local` from `.env.example` and configure the services required by the application. Keep all credentials in environment variables and out of source control.

```bash
npm run db:migrate
npm run db:seed
npm run dev
```

## Available Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:seed` | Seed development data |
| `npm run db:studio` | Open Prisma Studio |

## Engineering Highlights

- Full-stack Next.js application
- Relational commerce data model managed with Prisma
- Payment and delivery service integrations
- Protected administrative operations
- Persistent client-side cart state
- External API integrations for payments, delivery, email, and storage
- Production deployment architecture using Vercel and Supabase

## Security

Keep application secrets in environment variables or the hosting provider's secret manager. Never commit real credentials, authentication secrets, payment credentials, database passwords, or service-role keys.

## Deployment

The application is designed for Vercel deployment with Supabase-backed PostgreSQL and storage.

## Author

Luke Manyamazi
