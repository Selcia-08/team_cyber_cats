-- 1. BACKFILL SNAPSHOT DATA (Fixes 0.0 coordinates)
-- Populates the snapshot columns from the Routes table if they are missing
UPDATE route_assignments AS ra
SET
  pickup_lat = r.pickup_lat,
  pickup_lng = r.pickup_lng,
  drop_lat = r.drop_lat,
  drop_lng = r.drop_lng
FROM routes r
WHERE ra.route_id = r.id
  AND (ra.pickup_lat IS NULL OR ra.pickup_lat = 0);

-- 2. CALCULATE MISSING WAYPOINTS (Backfill Strategy)
-- If waypoints are NULL, calculate them as the midpoint between pickup and drop
UPDATE route_assignments
SET
  waypoint_lat = (pickup_lat + drop_lat) / 2,
  waypoint_lng = (pickup_lng + drop_lng) / 2,
  waypoint_reason = 'Data partial backfill (midpoint)'
WHERE
  (waypoint_lat IS NULL OR waypoint_lat = 0)
  AND pickup_lat IS NOT NULL
  AND drop_lat IS NOT NULL;

-- 3. REGENERATE URLS (Fixes formatting)
-- Now that we have data, we can strictly format the URL
UPDATE route_assignments
SET navigation_url =
  'https://www.google.com/maps/dir/?api=1'
  || '&origin=' || pickup_lat || ',' || pickup_lng
  || '&waypoints=' || waypoint_lat || ',' || waypoint_lng
  || '&destination=' || drop_lat || ',' || drop_lng
  || '&travelmode=driving'
WHERE
  pickup_lat IS NOT NULL
  AND waypoint_lat IS NOT NULL
  AND drop_lat IS NOT NULL;
