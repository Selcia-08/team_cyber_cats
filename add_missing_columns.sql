-- Migration to add missing waypoint columns
-- Run this if you encounter "column does not exist" errors

ALTER TABLE route_assignments 
ADD COLUMN IF NOT EXISTS waypoint_lat FLOAT,
ADD COLUMN IF NOT EXISTS waypoint_lng FLOAT,
ADD COLUMN IF NOT EXISTS waypoint_reason TEXT;

-- Also ensuring snapshot columns exist (just in case)
ALTER TABLE route_assignments
ADD COLUMN IF NOT EXISTS pickup_lat FLOAT,
ADD COLUMN IF NOT EXISTS pickup_lng FLOAT,
ADD COLUMN IF NOT EXISTS drop_lat FLOAT,
ADD COLUMN IF NOT EXISTS drop_lng FLOAT;
