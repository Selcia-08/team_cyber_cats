-- Add a safety zone for Hosur (where the user's current route is)
-- Coordinates approx: 12.74, 77.82
-- Active 24/7 for testing
INSERT INTO area_safety_zones (center_lat, center_lng, radius_km, risk_level, active_hours, reason)
VALUES 
(12.74, 77.82, 20.0, 'medium', '00:00-23:59', 'High congestion reported on Hosur Road. Drive carefully.');
