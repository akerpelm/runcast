ALTER TABLE feedback ADD COLUMN worn_top TEXT;
ALTER TABLE feedback ADD COLUMN worn_bottom TEXT;

-- Daily totals only. No row ever describes one visitor.
CREATE TABLE IF NOT EXISTS visits (
  day TEXT NOT NULL,
  kind TEXT NOT NULL,
  path TEXT NOT NULL,
  source TEXT NOT NULL,
  device TEXT NOT NULL,
  country TEXT NOT NULL,
  visitor TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (day, kind, path, source, device, country, visitor)
);
