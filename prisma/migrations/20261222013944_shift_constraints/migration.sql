-- Prisma can't model these constraints, so they live only in SQL.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Shift"
  ADD CONSTRAINT "Shift_endsAt_after_startsAt" CHECK ("endsAt" > "startsAt");

-- An employee can't have two shifts that overlap. Ranges are [start, end),
-- so a shift may start exactly when the previous one ends.
ALTER TABLE "Shift"
  ADD CONSTRAINT "Shift_no_overlap"
  EXCLUDE USING gist ("employeeId" WITH =, tstzrange("startsAt", "endsAt") WITH &&);
