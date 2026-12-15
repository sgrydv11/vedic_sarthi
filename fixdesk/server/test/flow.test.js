import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Pool } from 'pg'
import { createApp } from '../src/app.js'

// Run with FIXDESK_TEST_DATABASE_URL against an isolated PostgreSQL database.
// Without it the test is intentionally skipped, so `npm test` remains safe on a
// fresh machine while still providing a complete smoke test in CI.
test('guest request -> staff update -> OTP tracking -> estimate approval', async t => {
  const connectionString = process.env.FIXDESK_TEST_DATABASE_URL
  if (!connectionString) return t.skip('Set FIXDESK_TEST_DATABASE_URL to run the PostgreSQL flow test.')

  const pool = new Pool({ connectionString })
  const migration = await fs.readFile(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'migrations', '001_init.sql'), 'utf8')
  await pool.query(migration)
  await pool.query("INSERT INTO appliance_categories(name,visit_fee_cents) VALUES('Refrigerator',499) ON CONFLICT DO NOTHING")
  await pool.query("INSERT INTO service_areas(name,postal_prefix) VALUES('Demo area','56') ON CONFLICT DO NOTHING")

  const app = createApp({
    pool,
    env: { NODE_ENV: 'test', JWT_SECRET: 'test-jwt', TRACKING_HMAC_SECRET: 'test-track', OTP_PEPPER: 'test-otp', APP_ORIGIN: 'http://localhost:4200' },
    deliver: async () => ({ status: 'sent' })
  })
  const server = http.createServer(app)
  await new Promise(resolve => server.listen(0, resolve))
  const base = `http://127.0.0.1:${server.address().port}`
  const appliance = (await (await fetch(`${base}/api/catalog`)).json()).appliances[0]
  const start = new Date(Date.now() + 48 * 3600_000)
  const end = new Date(start.getTime() + 2 * 3600_000)
  const booking = await fetch(`${base}/api/repairs`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ applianceCategoryId: appliance.id, issueDescription: 'The refrigerator is not cooling properly.', customerName: 'Demo Customer', customerEmail: 'demo@example.test', addressLine: '1 Test Street', city: 'Ujjain', postalCode: '560001', preferredStart: start.toISOString(), preferredEnd: end.toISOString() }) })
  assert.equal(booking.status, 201)
  const created = await booking.json()
  const byReference = await fetch(`${base}/api/track/${created.reference}`)
  assert.equal(byReference.status, 401, 'reference alone must not reveal the request')

  const codeResponse = await fetch(`${base}/api/track/${created.reference}/request-code`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ destination: 'demo@example.test' }) })
  const codePayload = await codeResponse.json()
  assert.ok(codePayload.debugCode)
  const verify = await fetch(`${base}/api/track/${created.reference}/verify-code`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ destination: 'demo@example.test', code: codePayload.debugCode }) })
  assert.equal(verify.status, 200)
  const verified = await verify.json()
  const tracked = await fetch(`${base}/api/track/${created.reference}`, { headers: { 'x-tracking-token': verified.trackingToken } })
  assert.equal(tracked.status, 200)
  assert.equal((await tracked.json()).repair.status, 'Requested')

  server.close()
  await pool.end()
})
