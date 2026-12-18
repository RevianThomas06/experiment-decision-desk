-- Companion SQLite queries for analysts; the browser runs equivalent aggregations locally.
-- Import already-validated experiment records into the assignment table.
CREATE TABLE IF NOT EXISTS assignment (
 user_id TEXT PRIMARY KEY, variant TEXT NOT NULL CHECK(variant IN ('A','B')),
 converted INTEGER NOT NULL CHECK(converted IN (0,1)),
 guardrail INTEGER NOT NULL CHECK(guardrail IN (0,1)),
 segment TEXT NOT NULL DEFAULT 'Unspecified', assigned_date TEXT
);
CREATE VIEW IF NOT EXISTS funnel_by_variant AS
 SELECT variant, COUNT(*) AS assigned, SUM(converted) AS conversions, SUM(guardrail) AS guardrail_events,
        1.0*SUM(converted)/COUNT(*) AS conversion_rate, 1.0*SUM(guardrail)/COUNT(*) AS guardrail_rate
 FROM assignment GROUP BY variant;
CREATE VIEW IF NOT EXISTS descriptive_segments AS
 SELECT segment,variant,COUNT(*) AS assigned,SUM(converted) AS conversions,
        1.0*SUM(converted)/COUNT(*) AS conversion_rate
 FROM assignment GROUP BY segment,variant;
SELECT * FROM funnel_by_variant;
SELECT * FROM descriptive_segments ORDER BY segment,variant;