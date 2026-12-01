CREATE TABLE IF NOT EXISTS managed_catalog(
  section TEXT NOT NULL, id TEXT NOT NULL, payload TEXT NOT NULL, updated_by TEXT NOT NULL,
  updated_at TEXT NOT NULL, PRIMARY KEY(section,id)
);
