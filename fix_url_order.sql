UPDATE route_assignments
SET navigation_url =
  'https://www.google.com/maps/dir/?api=1'
  || '&origin=' || pickup_lat || ',' || pickup_lng
  || '&waypoints=' || waypoint_lat || ',' || waypoint_lng
  || '&destination=' || drop_lat || ',' || drop_lng
  || '&travelmode=driving'
WHERE
  waypoint_lat IS NOT NULL
  AND waypoint_lng IS NOT NULL;
