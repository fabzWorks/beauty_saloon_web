# Beauty Salon API

Standalone Node.js, Express 5, TypeScript API scaffold. It runs alongside the existing frontend; it does not change frontend requests or behavior.

## Run locally

```sh
cd backend
cp .env.example .env
# Set the Supabase project URL and publishable key in .env
npm install
npm run dev
```

Production build and start:

```sh
npm run build
npm start
```

## Configuration

- `PORT` (defaults to `4000`)
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `CORS_ORIGINS` (comma-separated browser origins)

The API uses the caller's bearer token for authenticated operations and the publishable key for public reads/guest booking creation. It does not require or expose a Supabase service-role key, so table access remains governed by Supabase RLS policies.

## Routes

- `GET /api/health`
- `GET /api/health/ready` (checks Supabase connectivity)
- `GET /api/docs` (interactive Swagger UI)
- `GET /api/docs/openapi.json` (OpenAPI document)
- `GET /api/public/services`, `/branches`, `/bridal-packages`, `/salon-events`
- `GET /api/public/availability?date=YYYY-MM-DD&branchId=...`
- `POST /api/bookings` (guest or signed-in booking)
- `POST /api/agent/chat` (text-based booking assistant)
- `GET /api/bookings/mine` (signed-in customer)
- `GET /api/bookings`, `PATCH|DELETE /api/bookings/:id` (admin)
- `GET /api/auth/me` (signed-in user and role summary)
- `GET|PUT /api/admin/settings` (admin)
- `GET|POST /api/admin/expenses`, `PATCH|DELETE /api/admin/expenses/:id` (admin)
- `GET|POST /api/admin/customers`, `PATCH|DELETE /api/admin/customers/:id` (admin)
- `GET /api/admin/notifications`, `PATCH /api/admin/notifications/:id/read`, `PATCH /api/admin/notifications/read-all` (admin)
- `GET|POST /api/admin/{services,branches,bridal-packages,salon-events,event-branches}` and `PATCH|DELETE /api/admin/:resource/:id` (admin)

Admin access is checked through the existing `has_role` Supabase RPC. Add the deployed frontend domain to `CORS_ORIGINS` before calling this API from a browser. The frontend is not integrated with this API yet.

## Schema note

The API targets the table names and columns present in the checked-in Supabase TypeScript definitions. Confirm that your live Supabase project includes those tables and the expected RLS policies. Booking routes also require the SQL in `sql/booking_safety.sql`.

The `salon_expenses` API uses the table schema prepared for the existing expenses form. Booking totals are derived from the active service record, and booking creation uses a database function to protect slot reservations.

Apply [`sql/booking_safety.sql`](sql/booking_safety.sql) in Supabase before testing the booking endpoints. It adds branch-aware slot uniqueness and RPCs for dynamic availability and server-calculated booking totals. Availability reads `salon_settings.settings.bookingSlots` when that value is a JSON array and otherwise uses the current six booking slots.

`POST /api/bookings` expects `customerName`, `phone`, `serviceId`, `branchId`, `bookingDate` (`YYYY-MM-DD`), `slot`, `plan`, `methodId`, and optional `reference`/`transactionId`. It deliberately ignores browser-supplied prices and labels; the database resolves those from active service/branch rows and generates a reference when omitted. `GET /api/public/availability` returns the valid slots and whether each is available. A pending `onplace` booking releases its slot after 24 hours.

The text assistant is available on the frontend at `/booking-assistant` and uses `POST /api/agent/chat`. Its conversation state is sent between the browser and API, so no conversation table or additional schema is required. It uses rule-based intent matching and live database data; no paid AI, speech, or telephony service is used.

## API clients

- Swagger UI: start the API and open `http://localhost:4000/api/docs`.
- Postman: import [`postman/Lush_Beauty_Salon_API.postman_collection.json`](postman/Lush_Beauty_Salon_API.postman_collection.json), set `serviceId` and `branchId` from the public list requests, and set `accessToken` for signed-in/admin requests. The booking date is moved forward automatically by the collection pre-request script. Sample create/delete requests are marked and should be used against a development database.
