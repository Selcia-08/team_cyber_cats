-- STEP 1: VERIFY MATCHES
SELECT
  s.id          AS scan_id,
  s.user_name   AS scan_name,
  d.id          AS driver_id,
  d.name
FROM scans s
JOIN delivery_partners d
  ON LOWER(TRIM(s.user_name)) = LOWER(TRIM(d.name));

-- STEP 2: UPDATE scan IDs TO MATCH DRIVER IDs
UPDATE scans s
SET id = d.id
FROM delivery_partners d
WHERE LOWER(TRIM(s.user_name)) = LOWER(TRIM(d.name));

-- STEP 3: VERIFY RESULT
SELECT
  s.id,
  s.user_name,
  d.id AS driver_id,
  d.name
FROM scans s
JOIN delivery_partners d
  ON s.id = d.id;
