# FixDesk

Mobile-first appliance repair booking and tracking.

## Stack

- Angular standalone client
- Express API
- PostgreSQL
- JWT sessions for staff and technicians
- HMAC-protected tracking links and expiring, peppered OTP codes for guests

## Local setup

1. Copy .env.example to .env and replace every secret.
2. Start PostgreSQL with: docker compose up -d postgres.
3. Install server dependencies with: npm install --prefix server.
4. Run migrations and seed demo data:

   npm.cmd --prefix server run migrate
   npm.cmd --prefix server run seed

5. Start the API with: npm.cmd run server.
6. Install client dependencies and start Angular with: npm.cmd --prefix client install; npm.cmd run client.

The customer flow does not require an account. Staff demo credentials are seeded only for local development:

- staff@fixdesk.test / FixDeskDemo!123
- tech@fixdesk.test / FixDeskDemo!123

Change these immediately outside local development.

## Guest flow

1. Request a Repair creates a request and returns a permanent reference such as FIX-7K4M2Q plus a private tracking URL.
2. The reference alone never returns booking details.
3. The guest requests an OTP for the email/phone used on the request, then verifies it to receive a short-lived tracking session.
4. The tracking page shows public status/history and supports estimate approval/decline, eligible cancellation, and visit-window changes.
5. Staff must accept or propose the visit window before the appointment is confirmed.

Photo uploads are stored outside public paths and served only through an authorized request endpoint. Delivery integrations are optional and never roll back a successful booking if email/SMS fails.

## Production notes

Set a managed PostgreSQL instance, rotate all secrets, configure an email/SMS provider, terminate TLS at the edge, use object storage for photos, and run migration/backup/restore procedures before accepting real requests. The demo adapters log delivery outcomes but do not send real messages.
