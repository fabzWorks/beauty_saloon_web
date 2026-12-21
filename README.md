# Lush Beauty Salon

A responsive website and salon management app for **Lush Beauty Salon by Hira Azhar**, serving Rawalpindi and Islamabad. Customers can explore salon services and locations, make appointment requests, and contact the salon. Staff can manage bookings and salon operations through an authenticated admin area.

## What the app includes

### Customer website

- Home page with salon information, featured services, team, gallery, and location details.
- Service catalog for bridal and event makeup, hair, and skincare, with descriptions, prices, and durations.
- Portfolio, salon tour, about, contact, and privacy pages.
- Branch details and contact actions for Commercial Market, Bahria Town, and PWD.
- Appointment booking by branch, service, date, and time. Customers choose a payment plan and method; transfer reference details can be entered where applicable.
- Booking confirmation with appointment details, a downloadable receipt, and WhatsApp contact options.
- Customer email/password sign-in and account creation at `/customer-login`.
- Protected `/my-bookings` page for the signed-in customer's appointments. New bookings made while signed in are linked to that Supabase user.

Customer sign-in, account creation, and booking history are connected to the shared API. Booking payment choices collect booking/payment details; the project does not include an integrated card payment gateway.

### Staff tools

- Staff sign-in at `/auth` through the shared API, backed by Supabase Auth.
- Protected admin dashboard at `/admin`. Admin access is checked by the API through the Supabase `has_role` RPC.
- Booking review, status updates, WhatsApp message templates, and CSV export.
- Admin sections for services, bridal packages and events, branches, customers, expenses, monthly analytics, notifications, and settings, with data requests routed through the shared API.
- A separate `/desk` demo interface and local demo state module exist alongside the Supabase-backed admin. The demo desk's login/provider routing is not fully connected, so use `/admin` for the live Supabase-backed staff workflow.

## Technology

Copy `.env.example` to `.env`, set `VITE_API_BASE_URL` to the shared backend origin, and add the website origin to backend `CORS_ORIGINS`. The API configuration and SQL setup are documented in `../backend/README.md`.

- React 19 and TypeScript
- TanStack Start and TanStack Router for server rendering and file-based routes
- TanStack Query for server state
- Supabase Auth and Postgres for staff authentication and salon data
- Tailwind CSS 4, Radix UI, and shared shadcn-style components
- Recharts for admin analytics and jsPDF for booking receipts
- Vite and Nitro for development and production builds

## Source structure

```text
src/
├── routes/                  TanStack file routes and page composition
├── features/
│   ├── admin/               Admin screens, components, and admin helpers
│   ├── booking/             Booking rules, payment calculations, receipt, server actions
│   ├── catalog/             Service catalog data
│   ├── desk/                Demo desk UI and local demo state
│   ├── salon/               Salon configuration and team data
│   └── site/                Public site layout and reusable sections
├── infrastructure/
│   └── supabase/            Supabase clients, auth middleware, generated database types
├── shared/
│   ├── components/          Components used by multiple features
│   ├── hooks/               Cross-feature React hooks
│   ├── lib/                 Shared utilities and error handling
│   └── ui/                  Reusable UI primitives
└── assets/                  Images used by the site
```

Route files stay in `src/routes/` because TanStack Router uses their filenames to define URLs. The generated `src/routeTree.gen.ts` should not be edited by hand. More detail about dependency boundaries is in [`src/ARCHITECTURE.md`](src/ARCHITECTURE.md).

## Routes

| Path | Purpose |
| --- | --- |
| `/` | Home page |
| `/services` | Service catalog |
| `/portfolio` | Salon portfolio |
| `/tour` | Salon tour |
| `/about` | About the salon and team |
| `/contact` | Contact and enquiry form |
| `/privacy` | Privacy information |
| `/booking` | Appointment request form |
| `/booking/confirmation` | Booking confirmation and receipt |
| `/customer-login` | Customer sign-in and account creation |
| `/my-bookings` | Signed-in customer's appointment history |
| `/auth` | Staff sign-in |
| `/admin` | Authenticated salon admin |
| `/desk` | Demo desk interface |

## Local development

### Requirements

- Node.js and npm
- A Supabase project for authentication and persisted booking/admin data

### Setup

```sh
npm install
cp .env.example .env
```

Set the Supabase values in `.env`:

```dotenv
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

The server-side Supabase client can also use `SUPABASE_SERVICE_ROLE_KEY` for trusted server-only operations. Never expose that key through a `VITE_` variable or commit real keys/passwords. The current booking server action uses the publishable key.

Apply the SQL migrations in `supabase/migrations/` to the connected Supabase project. Configure the Supabase Auth redirect URLs for the local and deployed site origins so customer and staff email confirmation can return to the app.

Start the development server:

```sh
npm run dev
```

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build |
| `npm run build:dev` | Build using development mode |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm run format` | Format files with Prettier |

## Data and configuration

- Salon identity, contact details, opening hours, branches, and social links: `src/features/salon/model/config.ts`.
- Static service catalog: `src/features/catalog/model/services.ts`.
- Booking calculations and available dates/slots: `src/features/booking/model/`.
- Booking server actions: `src/features/booking/api/bookings.functions.ts`.
- Customer booking ownership: `public.bookings.customer_user_id` references the Supabase auth user. Apply the SQL provided with the customer booking history change before using account-linked bookings.
- Supabase schema types: `src/infrastructure/supabase/types.ts` (generated; do not hand-edit).
- Database schema changes: `supabase/migrations/`.
- Notification feature flags and polling configuration: `VITE_NOTIFICATIONS_*` values in `.env.example`.

## Lovable project note

This repository is connected to Lovable. Commits pushed to the connected branch sync to the Lovable editor. Avoid rewriting published history with force pushes or rebases/amends/squashes of commits that have already been pushed.
# API setup

Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` to the shared backend origin (for example `http://localhost:4000`). Start the backend separately and add this web origin to the backend `CORS_ORIGINS` setting. Auth and salon data operations use the shared API; Supabase remains the web session provider.

