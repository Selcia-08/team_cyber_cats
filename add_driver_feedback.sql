-- Add delivery status to route_assignments
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'route_assignments' AND column_name = 'delivery_status') THEN
        ALTER TABLE route_assignments ADD COLUMN delivery_status TEXT DEFAULT 'assigned' CHECK (delivery_status IN ('assigned', 'completed'));
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'route_assignments' AND column_name = 'completed_at') THEN
        ALTER TABLE route_assignments ADD COLUMN completed_at TIMESTAMPTZ;
    END IF;
END
$$;

-- Create Feedback Table
CREATE TABLE IF NOT EXISTS driver_route_feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    route_assignment_id UUID REFERENCES route_assignments(id) NOT NULL,
    driver_id UUID REFERENCES delivery_partners(id) NOT NULL,
    
    perceived_difficulty TEXT,
    issues_faced TEXT[],
    time_accuracy TEXT,
    waypoint_helpful BOOLEAN,
    additional_notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Prevent duplicate feedback for same route
    CONSTRAINT unique_feedback_per_route UNIQUE (route_assignment_id)
);