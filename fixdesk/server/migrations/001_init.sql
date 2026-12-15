CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS staff_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('staff','technician')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS appliance_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  visit_fee_cents INTEGER NOT NULL DEFAULT 0 CHECK (visit_fee_cents >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS service_areas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  postal_prefix TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS blocked_dates (
  date DATE PRIMARY KEY,
  reason TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS repair_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  tracking_token_hash TEXT NOT NULL UNIQUE,
  appliance_category_id UUID NOT NULL REFERENCES appliance_categories(id),
  issue_description TEXT NOT NULL CHECK (char_length(issue_description) BETWEEN 10 AND 2000),
  photo_key TEXT,
  photo_data BYTEA,
  photo_mime TEXT CHECK (photo_mime IN ('image/jpeg','image/png','image/webp') OR photo_mime IS NULL),
  customer_name TEXT NOT NULL CHECK (char_length(customer_name) BETWEEN 2 AND 120),
  customer_email TEXT,
  customer_phone TEXT,
  address_line TEXT NOT NULL,
  city TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  preferred_start TIMESTAMPTZ NOT NULL,
  preferred_end TIMESTAMPTZ NOT NULL,
  confirmed_start TIMESTAMPTZ,
  confirmed_end TIMESTAMPTZ,
  visit_fee_cents INTEGER NOT NULL CHECK (visit_fee_cents >= 0),
  status TEXT NOT NULL DEFAULT 'Requested' CHECK (status IN ('Requested','Visit Scheduled','Technician Assigned','On the Way','Diagnosing','Awaiting Approval','Awaiting Parts','Repair in Progress','Completed','Cancelled')),
  assigned_technician_id UUID REFERENCES staff_users(id),
  estimate_cents INTEGER,
  estimate_decision TEXT CHECK (estimate_decision IN ('approved','declined')),
  estimate_decided_at TIMESTAMPTZ,
  last_customer_action TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (preferred_end > preferred_start),
  CHECK (confirmed_end IS NULL OR confirmed_end > confirmed_start)
);

CREATE TABLE IF NOT EXISTS repair_history (
  id BIGSERIAL PRIMARY KEY,
  repair_id UUID NOT NULL REFERENCES repair_requests(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  customer_visible_note TEXT,
  internal_note TEXT,
  actor_id UUID REFERENCES staff_users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tracking_otps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  repair_id UUID NOT NULL REFERENCES repair_requests(id) ON DELETE CASCADE,
  destination_hash TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS delivery_events (
  id BIGSERIAL PRIMARY KEY,
  repair_id UUID NOT NULL REFERENCES repair_requests(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('email','sms')),
  destination TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued','sent','failed')),
  error_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS repair_requests_status_date ON repair_requests(status, preferred_start);
CREATE INDEX IF NOT EXISTS repair_requests_technician ON repair_requests(assigned_technician_id, status);
CREATE INDEX IF NOT EXISTS repair_history_repair_date ON repair_history(repair_id, created_at);
CREATE INDEX IF NOT EXISTS tracking_otps_repair_expiry ON tracking_otps(repair_id, expires_at);
